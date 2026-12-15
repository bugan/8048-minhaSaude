# MinhaSaúde

App front-end de acompanhamento de saúde pessoal (glicemia e peso).

**Stack:** Vite + React + TypeScript, Supabase (Auth + Postgres com RLS), Dexie (IndexedDB, dados legados), Recharts.

## Como rodar

```bash
npm install
cp .env.example .env.local   # preencha com a URL e a chave *publishable* do seu projeto Supabase
npm run dev
```

As tabelas e políticas RLS estão em `supabase/migrations/`.

## Segurança

- Use apenas a chave **publishable/anon** no front-end; nunca a `service_role`.
- `.env.local` e demais arquivos `.env*` (exceto `.env.example`) estão no `.gitignore`.
- O acesso aos dados é protegido por Row Level Security no Supabase.

## Scripts

- `npm run dev` — servidor de desenvolvimento
- `npm run build` — build de produção (`tsc -b && vite build`)
