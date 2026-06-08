# Diagnóstico Financeiro — O2 Inc + G4

Ferramenta pública de captação de leads. O cliente faz um diagnóstico financeiro,
vê o grau de maturidade e a estimativa de perdas, e pode exportar o resultado em PDF.
Todas as respostas ficam salvas no Supabase, consultáveis pelo painel admin.

## Stack
Vite + React + TypeScript + TanStack Router + Tailwind + shadcn/ui + Supabase.

## Rodando localmente
```bash
bun install
bun run dev
```

As credenciais do Supabase ficam no `.env` (`VITE_SUPABASE_URL` e
`VITE_SUPABASE_PUBLISHABLE_KEY`).

## Rotas
- `/` — home (logos G4 + O2 e chamada para o diagnóstico)
- `/diagnostico` — formulário de captação + perguntas
- `/resultados` — grau de maturidade, perdas estimadas e export em PDF
- `/admin` — painel com todas as respostas (protegido por login)
- `/admin/login` — login do admin

> O link divulgado para clientes é apenas o `/` (ou `/diagnostico`).
> O `/admin` não aparece em nenhum menu — só quem tem o endereço e login acessa.

## Configuração do Supabase (passos manuais)

Feito uma única vez no painel do projeto Supabase:

### 1. Criar a tabela e as políticas
Abra **SQL Editor → New query**, cole o conteúdo de
[`supabase/migration.sql`](./supabase/migration.sql) e clique em **Run**.

Isso cria a tabela `diagnostics` com RLS:
- qualquer visitante pode **enviar** um diagnóstico (insert anônimo);
- apenas usuários **autenticados** (admins) podem **ler** as respostas.

### 2. Criar o(s) usuário(s) admin
Em **Authentication → Users → Add user**, crie um usuário com e-mail e senha
(ex.: `nome@o2inc.com.br`). Esse será o login do painel `/admin`.

### 3. Bloquear cadastros públicos
Em **Authentication → Providers → Email**, desative **"Allow new users to sign up"**.
Assim, só os admins criados manualmente conseguem entrar — ninguém de fora
consegue criar conta e ler os leads.

## Build
```bash
bun run build      # gera dist/
bun run test:run   # testes
```
