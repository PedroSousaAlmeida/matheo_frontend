# matheo_frontend

Front-end do MATHEO, o emissor de NFS-e para MEI. Feito em React + Vite + TypeScript, seguindo os padrões de engenharia da SolutionsBI.

Back-end: [`matheo_backend`](https://github.com/PedroSousaAlmeida/matheo_backend) (API NestJS em `/api/v0`). O contrato é o `docs/openapi.json` do back.

## Rodar local

```bash
cp .env.example .env
npm install
npm run dev        # http://localhost:5173
```

### Ligado no back de verdade

Com a stack local do back no ar (API em `http://localhost:3000/api/v0`, Keycloak em `http://localhost:8080`, realm `matheo-dev`), os valores do `.env.example` já servem: `VITE_API_MOCKS=false`. O login vai para o Keycloak; dá para entrar com o usuário de dev do back (credenciais no README do back) ou criar uma conta em "Criar conta". A consulta de CNPJ, CEP e municípios é real (BrasilAPI, pelo back). Com `NFSE_ENV=fake` no back, a nota é montada e assinada, mas não vai para o governo; o certificado de teste sai de `bun run scripts/dev-certificate.ts` no repo do back.

### Modo protótipo (sem back e sem Keycloak)

Com `VITE_API_MOCKS=true` no `.env.local`, as chamadas HTTP vão para uma API falsa em memória (`src/mocks`), no formato do contrato do back, e a sessão é falsa. O estado fica salvo no navegador.

- `?cenario=novo` recomeça do onboarding (sem empresa).
- `?cenario=completo` volta aos dados de exemplo (empresa, certificado, clientes e 22 notas).
- Na emissão, uma descrição com **"rejeitar"** simula a recusa da Receita (422) e uma com **"fisco fora"** simula a Receita fora do ar (502, a nota fica aguardando).
- No envio do certificado, a senha **"errada"** simula a senha inválida.
- Consulta de CNPJ (onboarding e cadastro de cliente):
  - `48.291.037/0001-42`: MEI ativo em Campinas, preenche tudo;
  - `12.ABC.345/01DE-35`: MEI com CNPJ alfanumérico (com letras) em Curitiba;
  - `27.551.983/0001-00`: saiu do MEI (aviso);
  - `30.184.756/0001-07`: CNPJ baixado (aviso grave);
  - `61.330.842/0001-04`: sem município (pede para escolher);
  - `99.999.999/0001-91`: consulta fora do ar (preenchimento à mão);
  - qualquer outro CNPJ válido: não encontrado.

Com a variável desligada, a API falsa não entra no build.

## Scripts

| Comando                 | Faz                                     |
| ----------------------- | --------------------------------------- |
| `npm run lint`          | ESLint (`any` é erro)                   |
| `npm run format`        | Prettier                                |
| `npm run typecheck`     | `tsc -b`                                |
| `npm run test:coverage` | Vitest com o mínimo de 80% de cobertura |
| `npm run build`         | build de produção                       |
