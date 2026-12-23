export type Region = "hair" | "beard" | "edge" | "brows" | "design" | "color";
export type Service = {
  id: string;
  name: string;
  description: string;
  cents: number;
  minutes: number;
  region: Region;
  group?: string;
  includes: string[];
  note?: string;
};
export type Professional = {
  id: string;
  name: string;
  owner?: boolean;
  skills: string[];
  start: number;
  end: number;
  breaks: { start: number; end: number }[];
};
export type Block = {
  id: string;
  professional: string;
  date: string;
  start: number;
  end: number;
  reason: string;
};
export type Booking = Block & {
  services: Service[];
  cents: number;
  customer: string;
  email: string;
  phone: string;
  cancelled: boolean;
  demo?: boolean;
  notifications: { channel: string; status: string; text: string }[];
};
export type State = {
  version: 1;
  services: Service[];
  professionals: Professional[];
  bookings: Booking[];
  blocks: Block[];
  open: number;
  close: number;
  contactPhone: string;
  contactEmail: string;
};
export const money = (c: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    c / 100,
  );
export const time = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const minutes = (t: string) =>
  Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export function nextDate(key: string, days = 1) {
  const d = new Date(
    new Date(key + "T12:00:00-03:00").getTime() + days * 86_400_000,
  );
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}
// Calendar keys belong to the studio, never to the visitor's browser timezone.
export const businessWeekday = (key: string) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
  }).format(new Date(key + "T12:00:00-03:00"));

export type CustomerFields = { customer: string; email: string; phone: string };
export type CustomerErrors = Partial<Record<keyof CustomerFields, string>>;
export function validateCustomer(input: CustomerFields): CustomerErrors {
  const errors: CustomerErrors = {};
  if (!input.customer.trim())
    errors.customer = "Informe seu nome, sem usar apenas espaços.";
  const phone = input.phone.trim();
  const digits = phone.replace(/\D/g, "").length;
  if (!/^\+?[0-9 ()-]+$/.test(phone) || digits < 10 || digits > 15)
    errors.phone =
      "Informe um telefone com DDD e 10 a 15 dígitos. Pode usar +, espaços, parênteses e hífen.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()))
    errors.email = "Informe um e-mail válido, como nome@exemplo.com.";
  return errors;
}
export const prettyDate = (key: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "numeric",
    month: "long",
    weekday: "short",
    year: "numeric",
  }).format(new Date(key + "T12:00:00-03:00"));
export const overlaps = (
  a: { start: number; end: number },
  b: { start: number; end: number },
) => a.start < b.end && b.start < a.end;
export function withHaircutFinishing(service: Service): Service {
  if (service.group !== "cut" || service.includes.includes("edge"))
    return service;
  return { ...service, includes: [...service.includes, "edge"] };
}
export function normalize(ids: string[], catalog: Service[]) {
  catalog = catalog.map(withHaircutFinishing);
  let selected: Service[] = [];
  const notices: string[] = [];
  for (const id of ids) {
    const s = catalog.find((x) => x.id === id);
    if (!s) continue;
    const alternative = selected.find(
      (x) => s.group && s.group === x.group && x.id !== s.id,
    );
    if (alternative) {
      selected = selected.filter((x) => x.id !== alternative.id);
      notices.push(`${s.name} substituiu ${alternative.name}.`);
    }
    if (!selected.some((x) => x.id === id)) selected.push(s);
  }
  const included = new Set<string>();
  const visit = (s: Service, seen = new Set<string>()) => {
    if (seen.has(s.id)) return;
    seen.add(s.id);
    for (const id of s.includes) {
      included.add(id);
      const child = catalog.find((x) => x.id === id);
      if (child) visit(child, seen);
    }
  };
  selected.forEach((s) => visit(s));
  for (const s of selected)
    if (included.has(s.id))
      notices.push(`${s.name} já está incluído, sem acréscimo.`);
  selected = selected.filter((x) => !included.has(x.id));
  return {
    services: selected,
    included: [...included],
    notices,
    cents: selected.reduce((n, s) => n + s.cents, 0),
    duration: selected.reduce((n, s) => n + s.minutes, 0),
  };
}
export const qualified = (p: Professional, ids: string[]) =>
  ids.length > 0 && ids.every((id) => p.skills.includes(id));
export function available(
  state: State,
  pid: string,
  date: string,
  start: number,
  duration: number,
  ids: string[],
  now = new Date(),
) {
  const p = state.professionals.find((x) => x.id === pid);
  const end = start + duration;
  if (
    !p ||
    !qualified(p, ids) ||
    duration <= 0 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    businessWeekday(date) === "Sun"
  )
    return false;
  if (new Date(`${date}T${time(start)}:00-03:00`).getTime() <= now.getTime())
    return false;
  if (
    start < Math.max(state.open, p.start) ||
    end > Math.min(state.close, p.end)
  )
    return false;
  const interval = { start, end };
  return (
    !p.breaks.some((b) => overlaps(interval, b)) &&
    !state.blocks.some(
      (b) => b.professional === pid && b.date === date && overlaps(interval, b),
    ) &&
    !state.bookings.some(
      (b) =>
        !b.cancelled &&
        b.professional === pid &&
        b.date === date &&
        overlaps(interval, b),
    )
  );
}
export function slots(
  state: State,
  pid: string,
  date: string,
  duration: number,
  ids: string[],
) {
  const result: number[] = [];
  for (let m = state.open; m < state.close; m += 10)
    if (available(state, pid, date, m, duration, ids)) result.push(m);
  return result;
}
export function seed(): State {
  const services: Service[] = [
    {
      id: "hair",
      name: "Cabelo",
      description: "Corte de cabelo com acabamento incluído.",
      cents: 4500,
      minutes: 40,
      region: "hair",
      group: "cut",
      includes: ["edge"],
    },
    {
      id: "afro",
      name: "Cabelo Afro Longo",
      description: "Cuidado e forma para o cabelo afro longo.",
      cents: 5000,
      minutes: 70,
      region: "hair",
      group: "cut",
      includes: ["edge"],
    },
    {
      id: "long",
      name: "Cabelo Médio/Longo",
      description: "Corte para comprimentos médios e longos.",
      cents: 5000,
      minutes: 70,
      region: "hair",
      group: "cut",
      includes: ["edge"],
    },
    {
      id: "edge",
      name: "Acabamento (Pezinho)",
      description: "Contornos e acabamento, como serviço avulso.",
      cents: 2500,
      minutes: 30,
      region: "edge",
      includes: [],
    },
    {
      id: "beard",
      name: "Barba",
      description: "Forma e cuidado da região da barba.",
      cents: 4500,
      minutes: 50,
      region: "beard",
      group: "beard",
      includes: [],
    },
    {
      id: "express",
      name: "Barba Express",
      description: "Opção express para a barba.",
      cents: 2500,
      minutes: 30,
      region: "beard",
      group: "beard",
      includes: [],
    },
    {
      id: "brows",
      name: "Sobrancelhas",
      description: "Definição dos contornos das sobrancelhas.",
      cents: 500,
      minutes: 10,
      region: "brows",
      includes: [],
    },
    {
      id: "design",
      name: "Desenhos",
      description: "Detalhes desenhados na região do cabelo.",
      cents: 500,
      minutes: 30,
      region: "design",
      includes: [],
      note: "Estimativa: R$ 5 e 30 min provisórios. Origem: 20 ou 30 min; a confirmar.",
    },
    {
      id: "color",
      name: "Pigmentação Preta",
      description: "Pigmentação na região do cabelo.",
      cents: 2000,
      minutes: 40,
      region: "color",
      includes: [],
      note: "R$ 20 e 40 min inferidos de combinação antiga; a confirmar.",
    },
  ];
  const professionals: Professional[] = [
    {
      id: "borges",
      name: "Borges",
      skills: ["hair", "edge", "beard", "express", "brows"],
      start: 540,
      end: 1140,
      breaks: [],
    },
    {
      id: "jota",
      name: "Jota Cuts",
      skills: ["hair", "afro", "edge", "design", "brows"],
      start: 540,
      end: 1140,
      breaks: [{ start: 780, end: 810 }],
    },
    {
      id: "leo",
      name: "Leo du Corte",
      owner: true,
      skills: services.map((x) => x.id),
      start: 540,
      end: 1140,
      breaks: [],
    },
    {
      id: "songs",
      name: "Songs Barber",
      skills: ["hair", "long", "edge", "beard", "express", "color"],
      start: 540,
      end: 1140,
      breaks: [],
    },
  ];
  let date = nextDate(today());
  if (businessWeekday(date) === "Sun") date = nextDate(date);
  return {
    version: 1,
    services,
    professionals,
    open: 540,
    close: 1140,
    contactPhone: "",
    contactEmail: "",
    blocks: [
      {
        id: "demo-block",
        professional: "leo",
        date,
        start: 840,
        end: 900,
        reason: "Ausência fictícia para demonstração",
      },
    ],
    bookings: [
      {
        id: "demo-booking",
        professional: "borges",
        date,
        start: 600,
        end: 640,
        reason: "Reserva fictícia",
        services: [services[0]],
        cents: 4500,
        customer: "Cliente demonstração",
        email: "",
        phone: "",
        cancelled: false,
        demo: true,
        notifications: [],
      },
    ],
  };
}
