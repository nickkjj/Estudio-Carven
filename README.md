# Estúdio Carven

Protótipo de website, orçamento e agendamento para o Estúdio Carven.

A aplicação está em [app/](app/), com instruções de execução e limites em [app/README.md](app/README.md).

## Executar localmente

Requer Node.js 24 e npm. Na pasta do repositório, execute

```sh
cd app
npm ci
npm run dev
```

## Verificar

Na pasta `app`, execute

```sh
npm test
npm run build
```

## Preparação para hospedagem

Para uma futura publicação na Vercel, usar `app` como Root Directory, `npm run build` como Build Command e `dist` como Output Directory. Nenhum deploy foi realizado.

## Estado do protótipo

Inclui catálogo combinável, orçamento, prévia visual de serviços, seleção de profissional e horário, reservas e gestão demonstrativas. Tema escuro e claro, interface móvel e visualização 3D opcional no celular.

Os dados são salvos no navegador por localStorage. Os avisos de WhatsApp e e-mail são simulados. Preços estimados e escalas ilustrativas precisam de validação do estúdio antes do uso comercial.

A foto de abertura é uma ilustração gerada para o protótipo. O modelo 3D e as prévias foram criados no projeto. A logo foi fornecida pelo responsável pelo projeto.

Referências, planilhas, evidências de teste e arquivos locais permanecem fora do versionamento.
