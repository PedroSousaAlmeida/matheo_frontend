# matheo_frontend

Front-end do MATHEO, o emissor de NFS-e para MEI. Feito em React + Vite + TypeScript, seguindo os padrões de engenharia da SolutionsBI.

Back-end: [`matheo_backend`](https://github.com/PedroSousaAlmeida/matheo_backend) (API NestJS em `/api/v0`). O contrato é o `docs/openapi.json` do back.

## Rodar local

```bash
cp .env.example .env
npm install
npm run dev        # http://localhost:5173
```

### Ligado no back

O front só fala com a API real do back: não existe API falsa nem modo protótipo.

Com a stack local do back no ar (API em `http://localhost:3000/api/v0`, Keycloak em `http://localhost:8080`, realm `matheo-dev`), os valores do `.env.example` já servem. O login vai para o Keycloak; dá para entrar com o usuário de dev do back (credenciais no README do back) ou criar uma conta em "Criar conta". A consulta de CNPJ, CEP e municípios é real (BrasilAPI, pelo back). Com `NFSE_ENV=fake` no back, a nota é montada e assinada, mas não vai para o governo; o certificado de teste sai de `bun run scripts/dev-certificate.ts` no repo do back.

## Scripts

| Comando                 | Faz                                     |
| ----------------------- | --------------------------------------- |
| `npm run lint`          | ESLint (`any` é erro)                   |
| `npm run format`        | Prettier                                |
| `npm run typecheck`     | `tsc -b`                                |
| `npm run test:coverage` | Vitest com o mínimo de 80% de cobertura |
| `npm run build`         | build de produção                       |
