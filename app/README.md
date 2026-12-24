# Estúdio Carven · protótipo local

Website e demonstração de orçamento, agendamento e gestão. React + TypeScript + Vite, sem backend e sem envio real. Todos os dados ficam neste navegador/origem, em `carven-demo-v1`. Não utilizar dados pessoais reais.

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

`node tests/capture.mjs` captura a página inicial e o modal de agendamento. `node tests/visual.mjs` verifica a composição de serviços pelo catálogo e captura a interface de gestão e do cliente. `test-results/` contém evidências locais e não é público. A URL dos testes pode ser alterada por `CARVEN_URL`.

## Organização e regras

- `src/domain.ts`: composição genérica por inclusões, alternativas, somas em centavos e disponibilidade por intervalo [início,fim). Sem dependência da interface ou navegador para as regras.
- `src/repository.ts`: leitura/gravação local, revalidação da reserva sobre o estado mais recente, snapshots e cancelamento. Falhas de gravação são apresentadas sem confirmação fictícia.
- `src/App.tsx`: website, navegação por hash, seleção/revisão, lista de reservas.
- `src/Management.tsx`: agenda, ausências por data, habilidades, escala/pausa recorrente individual, valores/durações/inclusões e contatos futuros.
- `src/Agenda.tsx` e `calendarProjection.ts`: calendário mensal e projeção dos intervalos reais da agenda, sem alterar a disponibilidade de reserva.
- `src/CustomerBookings.tsx` e `Bookings.tsx`: filtros do cliente, detalhes e cancelamento com confirmação e retorno de persistência.
- `src/Studio.tsx`: catálogo e seleção compartilhada com a reserva. A versão publicada usa um resumo de serviços e valor, sem prévia 3D. A branch `backup` preserva a implementação anterior com a caveira.

Nome precisa conter texto depois de remover espaços externos. Telefone aceita de 10 a 15 dígitos, espaços, parênteses, hífen e prefixo +. O protótipo valida formato, sem consultar o WhatsApp.

Data comercial explícita em America/Sao_Paulo; não usar data UTC como dia de atendimento. Expediente observado: segunda a sábado 09h–19h, sem pausa coletiva. Domingo sem horários até confirmação. Habilidades, pausas e ausências individuais são **demonstrativas**. Seed contém reserva e ausência fictícias no próximo dia de referência. Dados editáveis na Gestão demo, sem autenticação.

Catálogo atômico de nove serviços a partir das capturas fornecidas. Todos os cortes de cabelo, incluindo Médio/Longo e Afro Longo, incluem Pezinho, retirando cobrança/tempo redundantes independentemente da ordem. Catálogos antigos são ajustados na leitura, sem reescrever reservas históricas. Outras inclusões são editáveis apenas para exercitar regras; evitar circularidade (formulário rejeita ciclos). Tipos de corte são alternativas entre si e Barba/Express também: hipóteses reversíveis desta demo. Desenhos usa R$5/30min provisórios, origem divergente 20 ou30min. Pigmentação usa R$20/40min inferidos. A interface sinaliza as estimativas. Os valores originais das reservas são preservados quando o catálogo muda.

Cada reserva pertence integralmente a um profissional habilitado para todos os serviços. O intervalo inteiro respeita expediente comercial/individual, pausa, ausência, reservas ativas e horário atual. Adjacência e término exato no fechamento são permitidos. Cancelamento libera o intervalo. Na confirmação o repositório relê dados locais; alterações em outra aba são refletidas pelo evento storage. localStorage não oferece transação distribuída: duas gravações realmente simultâneas ainda podem competir. Produção exige transação/autorização no servidor.

WhatsApp **e** e-mail têm registros simulados, nunca envios reais. A prévia identifica serviços, profissional, data/início/fim e informa que o remetente automático não é monitorado, com Instagram confirmado para atendimento. Telefone/e-mail futuro são configuráveis, inicialmente vazios.

## Marca e ativos

- Ícones Font Awesome Free em `src/Icons.tsx`, com imports individuais dos pacotes oficiais e estilos locais. Os botões mantêm texto ou nome acessível, e os ícones decorativos ficam ocultos para leitores de tela. Evitar emojis e caracteres usados como ícones na interface.

- `public/logo.jpg`: cópia integral sem edição de `referencias/marca/logo-original.jpg`, fornecida por Nicolas. Proporção/fundo/desenho preservados; exibida com proporção quadrada em cabeçalho e rodapé.
- `src/Home.tsx` integra a abertura à capa com o símbolo original. A galeria usa três fotos do [perfil do Estúdio Carven no Google Maps](https://maps.app.goo.gl/2Njb4psFecWCt4C26?g_st=ic), em WebP local em `public/estudio`. O CSS enquadra o retrato esquerdo de cada montagem. A rolagem é estática com movimento reduzido.
- Fontes Anton e Manrope via Fontsource em WOFF2 local, sem requisições externas/CDN. Tema carvão/roxo/lima com variante clara persistente. Cores são tradução da referência, sem alegação de códigos oficiais.
- Endereço, equipe, expediente e meios de pagamento conforme capturas fornecidas. Perfil do Instagram não foi lido/importado. Nenhum depoimento ou foto do estabelecimento inventado.

## Hospedagem futura

Publicado em https://estudio-carven-gamma.vercel.app/ na Vercel, com o repositório nickkjj/Estudio-Carven conectado à branch main. Root Directory `app`, Build Command `npm run build`, Install Command `npm ci`, Output Directory `dist`, Node.js 24. Navegação por hash dispensa rewrite SPA. Cloudflare Workers Static Assets + API e D1 permanece alternativa futura. Próxima fase requer catálogo/contatos/escalas validados, API e banco compartilhados, autenticação, proteção de concorrência e contratos de WhatsApp/e-mail.

## Limites de validação

A gestão abre na linha do tempo do dia em São Carlos. Uma faixa representa o mesmo intervalo para toda a equipe, com nomes agrupados por situação e motivo. O seletor de profissional restringe a linha do tempo, o calendário e a lista de reservas. Disponível (verde), Reservado (azul), Indisponível (âmbar) e Horário passado (cinza) têm ícones Font Awesome e texto nos dois temas. O calendário mensal recolhe no celular. A lista Todas as reservas abrange todas as datas em ordem cronológica. O filtro de status atua só nas listas. Reservas seed ocupam a agenda com identidade oculta e ficam fora das contagens. O relógio da tela atualiza a cada 30 segundos. A confirmação revalida a disponibilidade no repositório.

Os componentes de conteúdo recebem uma animação de opacidade e desfoque de 480 ms ao entrar pela primeira vez na área visível. A troca de rota monta o conteúdo novamente; rolagem de retorno e atualizações de dados comuns não repetem o efeito. A navegação Voltar usa o histórico interno e retorna à página inicial em acessos diretos. Menu mobile, calendário e seletores têm transições de abertura e fechamento. Os seletores aceitam toque, clique e teclado. A preferência por movimento reduzido desativa as animações, inclusive quando alterada durante a sessão. `node tests/reveal-browser.mjs` verifica entrada, repetição, navegação, seleção e visibilidade nos três motores.

No cliente, Próximos inclui atendimentos em andamento até o término interno e ordena por início crescente. Anteriores e Cancelados usam início decrescente. A duração e o término permanecem internos. Cancelar mantém feedback visível mesmo quando o item sai do filtro atual; falha de gravação conserva a confirmação e mostra o erro.

`node --experimental-strip-types tests/agenda-browser.mjs` verifica a V2 com fixtures isoladas nos três motores e salva evidências em `test-results/agenda-v2-dev/`. Usa por padrão o build em `127.0.0.1:4173`; `CARVEN_URL` permite outro endereço local. `npm test` inclui domínio, calendário e comparação minuto a minuto da projeção com disponibilidade.

O agendamento abre em um modal com etapas de serviços, profissional/horário e revisão. Todas as telas do cliente omitem duração, minutos e horário de término. A seleção e a reserva mostram a data e o início do atendimento. A duração continua sendo usada para calcular disponibilidade e permanece visível na gestão. Por solicitação de Nicolas, a interface não exibe avisos de demonstração, estimativas ou confirmação comercial. As notas de origem e as limitações técnicas permanecem nos dados e nesta documentação. As prévias de notificações simuladas ficaram restritas aos registros internos, sem indicar envios ao cliente.

Build/TypeScript e testes de domínio/persistência; Playwright em Chromium, Firefox e WebKit; capturas 1440,768,390,320 e paisagem667×320. Resultados executados ficam em `test-results/browser-results.json`. WebKit automatizado não certifica Safari físico/iOS/macOS. Sem testes em aparelhos físicos, leitor de tela real, rede lenta ou GPU móvel. Não há pagamento, reserva comercial real, sincronização entre dispositivos, envio ou garantias de produção.
