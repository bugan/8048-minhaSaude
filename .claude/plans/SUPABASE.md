# Plano — Backend com Supabase

## Contexto
Hoje o app guarda tudo no IndexedDB (Dexie, `src/lib/db.ts`), sem backend. Decisão nova do usuário (2026-12-15): usar **Supabase** como backend/banco real (Postgres). Isso substitui a decisão "100% local" do PLANO.md e puxa para o presente itens que estavam em "Futuro" (login, multi-dispositivo).

## Decisões propostas (confirmar)
- **Auth:** Supabase Auth com e-mail + senha (ou magic link). Dado de saúde é sensível, então cada linha pertence a um usuário e é protegida por **RLS**.
- **Offline:** Dexie vira cache local; Supabase é a fonte da verdade. Escrita otimista, com sincronização ao voltar a conexão. (Alternativa mais simples: Supabase direto, sem offline.)
- **Migração:** botão para enviar os dados já existentes no IndexedDB para a conta, na primeira entrada.
- **Backup JSON:** continua funcionando.

## Esquema (SQL)
```sql
create table measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  type text not null check (type in ('glucose','weight')),
  value numeric not null,
  timestamp timestamptz not null,
  context text check (context in ('jejum','pre-refeicao','pos-refeicao','antes-dormir','madrugada')),
  note text,
  created_at timestamptz not null default now()
);
create index on measurements (user_id, timestamp desc);

create table user_prefs (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  settings jsonb not null default '{}',
  goals jsonb not null default '{}',
  theme text not null default 'system'
);

alter table measurements enable row level security;
alter table user_prefs enable row level security;
create policy "own rows" on measurements for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own prefs" on user_prefs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
```
Observação: `Measurement.id` hoje é string gerada no cliente; garantir que seja UUID.

## Etapas
1. Criar projeto Supabase; rodar o SQL acima (migration versionada em `supabase/migrations/`).
2. `npm i @supabase/supabase-js`; `.env.local` com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (nunca a service_role key); `.env.local` fora do versionamento.
3. `src/lib/supabase.ts` (cliente) e camada de dados com a mesma interface de `db.ts` (`loadAll`, `putMeasurement`, `deleteMeasurement`, `saveKV`...), para o `App.tsx` mudar pouco.
4. Tela de login/cadastro/sair + guarda de sessão.
5. Importar dados locais (Dexie → Supabase) uma vez.
6. (Opcional) cache offline + fila de sincronização.
7. Atualizar aviso de privacidade (dados agora vão ao Supabase) e o PLANO.md.

## Verificação
- `npx tsc -b` e `npm run build` sem erros.
- `npm run dev`: cadastrar, logar, criar/editar/excluir registro, recarregar e ver persistência; conferir a linha no painel do Supabase.
- Testar RLS: com o usuário B, não enxergar registros do usuário A.
- Console do navegador sem erros.

## Pendências do usuário
- Projeto Supabase criado? URL e anon key (vão no `.env.local`, não no chat).
- Confirmar auth (e-mail/senha ou magic link) e se quer offline.
