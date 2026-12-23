import {
  seed,
  available,
  normalize,
  prettyDate,
  time,
  validateCustomer,
  withHaircutFinishing,
} from "./domain.ts";
import type { State, Booking } from "./domain";
export const STORAGE_KEY = "carven-demo-v1";
export function load(): State {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return seed();
  try {
    const s = JSON.parse(raw);
    if (
      s.version !== 1 ||
      !Array.isArray(s.services) ||
      !Array.isArray(s.bookings) ||
      !Array.isArray(s.professionals) ||
      !Array.isArray(s.blocks)
    )
      throw Error();
    return { ...s, services: s.services.map(withHaircutFinishing) };
  } catch {
    throw new Error(
      "Não foi possível carregar os agendamentos. Preserve os dados e verifique o armazenamento do navegador.",
    );
  }
}
export function save(s: State) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    throw new Error(
      "Não foi possível gravar neste navegador. Nenhuma reserva foi confirmada. Verifique espaço e permissões.",
    );
  }
  return s;
}
export function update(fn: (s: State) => State) {
  return save(fn(load()));
}
export function reserve(input: {
  ids: string[];
  professional: string;
  date: string;
  start: number;
  customer: string;
  email: string;
  phone: string;
}) {
  const errors = validateCustomer(input);
  if (Object.keys(errors).length)
    throw new Error(Object.values(errors).join(" "));
  input = {
    ...input,
    customer: input.customer.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
  };
  return update((s) => {
    const quote = normalize(input.ids, s.services);
    if (
      !available(
        s,
        input.professional,
        input.date,
        input.start,
        quote.duration,
        quote.services.map((x) => x.id),
      )
    )
      throw new Error(
        "Este intervalo não está mais disponível. Escolha outro horário.",
      );
    const body = `Reserva demonstrativa: ${quote.services.map((x) => x.name).join(", ")}${quote.included.includes("edge") ? " (Pezinho incluído)" : ""}. ${prettyDate(input.date)}, ${time(input.start)} às ${time(input.start + quote.duration)}, com ${s.professionals.find((p) => p.id === input.professional)?.name}. Este remetente automático não é monitorado. Para atendimento: https://www.instagram.com/estudiocarven/ .${s.contactPhone ? " Telefone: " + s.contactPhone + "." : ""}${s.contactEmail ? " E-mail: " + s.contactEmail + "." : ""}`;
    const booking: Booking = {
      ...input,
      id: crypto.randomUUID(),
      end: input.start + quote.duration,
      reason: "Reserva local",
      services: structuredClone(quote.services),
      cents: quote.cents,
      cancelled: false,
      notifications: ["WhatsApp", "E-mail"].map((channel) => ({
        channel,
        status: "Simulado · não enviado",
        text: body,
      })),
    };
    return { ...s, bookings: [...s.bookings, booking] };
  });
}
export const cancel = (id: string) =>
  update((s) => ({
    ...s,
    bookings: s.bookings.map((b) =>
      b.id === id ? { ...b, cancelled: true } : b,
    ),
  }));
