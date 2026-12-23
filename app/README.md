# Estúdio Carven · protótipo local

Website e demonstração de orçamento, agendamento e gestão. React + TypeScript + Vite + Three.js, sem backend e sem envio real. Todos os dados ficam neste navegador/origem, em `carven-demo-v1`. Não utilizar dados pessoais reais.

## Executar

Node 24 usado nesta entrega. Na pasta `app/`:

```powershell
npm ci
npm run dev
npm run build
npm test
npm run preview
```

O build verifica TypeScript e produz apenas `app/dist/`. O servidor é restrito à pasta app. Não servir a raiz do workspace, que contém referências e documentos internos. A prévia de produção é preferível para avaliar o peso real, pois o servidor de desenvolvimento entrega módulos sem minificação.

Testes de navegador (com o servidor em 127.0.0.1:5173):

```powershell
npx playwright install chromium firefox webkit
npm run test:browser
```

Neste computador, C: estava sem espaço para os browsers. Foram instalados, sem mudanças globais, em `D:/codex-estudio-carven-playwright/browsers`. Para reutilizar:

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH='D:/codex-estudio-carven-playwright/browsers'
$env:TEMP='D:/codex-estudio-carven-playwright/temp'
$env:TMP=$env:TEMP
npm run test:browser
```

`node scripts/sculpt.mjs` gera a malha local do crânio. Com o servidor de desenvolvimento rodando, `node tests/capture.mjs --export` renderiza as camadas WebP do modelo. `node tests/visual.mjs` verifica a composição de serviços pelo catálogo e captura a interface de gestão e do cliente. `test-results/` contém evidências locais e não é público. A URL dos testes pode ser alterada por `CARVEN_URL`.

## Organização e regras

- `src/domain.ts`: composição genérica por inclusões, alternativas, somas em centavos e disponibilidade por intervalo [início,fim). Sem dependência da interface ou navegador para as regras.
- `src/repository.ts`: leitura/gravação local, revalidação da reserva sobre o estado mais recente, snapshots e cancelamento. Falhas de gravação são apresentadas sem confirmação fictícia.
- `src/App.tsx`: website, navegação por hash, seleção/revisão, lista de reservas.
- `src/Management.tsx`: agenda, ausências por data, habilidades, escala/pausa recorrente individual, valores/durações/inclusões e contatos futuros.
- `src/Studio.tsx` reúne a abertura, o catálogo e a seleção compartilhada com a reserva. A prévia em `src/Preview.tsx`, `src/Poster.tsx`, `src/Sculpture.ts` e `src/Mannequin.tsx` usa Three em módulo separado. No celular, a imagem responde à seleção por camadas pré-renderizadas. O giro em 3D só carrega ao tocar em Explorar em 3D. O fluxo funciona sem WebGL. Renderização apenas por interação/resize/seleção; sem loop, rotação automática ou animação. DPR limitado a 1,5. Recursos liberados ao desmontar.

Nome precisa conter texto depois de remover espaços externos. Telefone aceita de 10 a 15 dígitos, espaços, parênteses, hífen e prefixo +. O protótipo valida formato, sem consultar o WhatsApp.

Data comercial explícita em America/Sao_Paulo; não usar data UTC como dia de atendimento. Expediente observado: segunda a sábado 09h–19h, sem pausa coletiva. Domingo sem horários até confirmação. Habilidades, pausas e ausências individuais são **demonstrativas**. Seed contém reserva e ausência fictícias no próximo dia de referência. Dados editáveis na Gestão demo, sem autenticação.

Catálogo atômico de nove serviços a partir das capturas fornecidas. Cabelo inclui Pezinho, retirando cobrança/tempo redundantes independentemente da ordem. Outras inclusões são editáveis apenas para exercitar regras; evitar circularidade (formulário rejeita ciclos). Tipos de corte são alternativas entre si e Barba/Express também: hipóteses reversíveis desta demo. Desenhos usa R$5/30min provisórios, origem divergente 20 ou30min. Pigmentação usa R$20/40min inferidos. A interface sinaliza as estimativas. Os valores originais das reservas são preservados quando o catálogo muda.

Cada reserva pertence integralmente a um profissional habilitado para todos os serviços. O intervalo inteiro respeita expediente comercial/individual, pausa, ausência, reservas ativas e horário atual. Adjacência e término exato no fechamento são permitidos. Cancelamento libera o intervalo. Na confirmação o repositório relê dados locais; alterações em outra aba são refletidas pelo evento storage. localStorage não oferece transação distribuída: duas gravações realmente simultâneas ainda podem competir. Produção exige transação/autorização no servidor.

WhatsApp **e** e-mail têm registros simulados, nunca envios reais. A prévia identifica serviços, profissional, data/início/fim e informa que o remetente automático não é monitorado, com Instagram confirmado para atendimento. Telefone/e-mail futuro são configuráveis, inicialmente vazios.

## Marca e ativos

- `public/logo.jpg`: cópia integral sem edição de `referencias/marca/logo-original.jpg`, fornecida por Nicolas. Proporção/fundo/desenho preservados; exibida com proporção quadrada em cabeçalho e rodapé.
- `public/skull.bin` e `public/skull/*.webp` são criações próprias, geradas pelo script de escultura e pela renderização local da cena. A cor roxa indica a região do serviço, sem simular um resultado exato de corte.
- `public/carven-*.webp` é uma foto editorial ilustrativa gerada por IA para o protótipo. Não retrata o estúdio, seus profissionais nem clientes reais.
- Fontes Anton e Manrope via Fontsource em WOFF2 local, sem requisições externas/CDN. Tema carvão/roxo/lima com variante clara persistente. Cores são tradução da referência, sem alegação de códigos oficiais.
- Endereço, equipe, expediente e meios de pagamento conforme capturas fornecidas. Perfil do Instagram não foi lido/importado. Nenhum depoimento ou foto do estabelecimento inventado.

## Hospedagem futura

Publicado em https://estudio-carven-gamma.vercel.app/ na Vercel, com o repositório nickkjj/Estudio-Carven conectado à branch main. Root Directory `app`, Build Command `npm run build`, Install Command `npm ci`, Output Directory `dist`, Node.js 24. Navegação por hash dispensa rewrite SPA. Cloudflare Workers Static Assets + API e D1 permanece alternativa futura. Próxima fase requer catálogo/contatos/escalas validados, API e banco compartilhados, autenticação, proteção de concorrência e contratos de WhatsApp/e-mail.

## Limites de validação

O agendamento abre em um modal com etapas de serviços, profissional/horário e revisão. Todas as telas do cliente omitem duração, minutos e horário de término. A seleção e a reserva mostram a data e o início do atendimento. A duração continua sendo usada para calcular disponibilidade e permanece visível na gestão. Por solicitação de Nicolas, a interface não exibe avisos de demonstração, estimativas ou confirmação comercial. As notas de origem e as limitações técnicas permanecem nos dados e nesta documentação. As prévias de notificações simuladas ficaram restritas aos registros internos, sem indicar envios ao cliente.

Build/TypeScript e testes de domínio/persistência; Playwright em Chromium, Firefox e WebKit; capturas 1440,768,390,320 e paisagem667×320. Resultados executados ficam em `test-results/browser-results.json`. WebKit automatizado não certifica Safari físico/iOS/macOS. Sem testes em aparelhos físicos, leitor de tela real, rede lenta ou GPU móvel. Não há pagamento, reserva comercial real, sincronização entre dispositivos, envio ou garantias de produção.
