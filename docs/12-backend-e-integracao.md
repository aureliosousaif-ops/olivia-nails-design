# 12 — Fase 3: backend e integração

Estado em 24/12/2026. O site e o painel funcionam ponta a ponta com dados reais do banco local. O protótipo com dados fictícios (`src/lib/mock.ts`) foi aposentado e há uma cópia em `_backup/mock.ts`.

## Como rodar (desenvolvimento)

Requisitos: Python 3.13 com [uv](https://docs.astral.sh/uv/) e Node 20 ou mais novo.

```powershell
cd backend
uv sync
copy .env.example .env      # depois preencha DJANGO_SECRET_KEY
uv run python manage.py migrate
uv run python manage.py seed_demo   # só com DEBUG; catálogo, admin e jornada de exemplo
uv run python manage.py runserver 127.0.0.1:8000
```

```powershell
cd frontend
npm install
npm run dev     # http://localhost:3000; /api e /media são repassados ao Django
```

- **Painel:** `/painel/login`. O admin de desenvolvimento vem de `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` no `.env`.
- **Documentação da API:** `/api/v1/docs`. **Django admin:** `/django-admin/`.
- **Testes:** `uv run pytest` (38 testes: motor de agenda e API) e `uv run ruff check .`. No frontend: `npx tsc --noEmit`, `npx eslint src` e `npx next build`.
- **Rotina periódica:** `uv run python manage.py expire_deposits` libera os horários cujo sinal venceu. A disponibilidade já ignora esses horários mesmo sem a rotina, então ela só serve para atualizar o status.

## Decisões

| Tema | Decisão |
|---|---|
| Banco | SQLite local (pedido do usuário: sem Docker). `DATABASE_URL` aponta para PostgreSQL em produção. |
| Conflito de horário | Checagem dentro de uma transação na camada de serviço: SQLite em modo `IMMEDIATE`, PostgreSQL com `select_for_update`. Em produção com PostgreSQL, somar uma constraint `EXCLUDE` de intervalo. |
| Autenticação | Sessão do Django com CSRF; login com limite de tentativas e mensagem genérica. |
| Perfis | Ver "Quem pode fazer o quê" abaixo. |
| Erros | Todos no formato `{code, message, fields}`; conflitos de regra de negócio devolvem 409. |
| Link da cliente | Código `OLV-XXXX` mais token secreto (só o hash fica no banco), enviado no fragmento `#` da URL, que não vai para o servidor nem para logs. |
| Fotos | Validadas (JPG, PNG ou WEBP de até 5 MB), regravadas sem EXIF (remove a localização GPS) e limitadas a 2400 px. O arquivo é apagado junto com a foto. |
| Serviços | Excluir arquiva (`is_active=False`) para preservar o histórico. Cada agendamento guarda uma cópia do serviço no momento da reserva. |
| Clientes | Sem exclusão pelo painel; pedidos LGPD são atendidos manualmente para preservar registros financeiros. |

## Quem pode fazer o quê

| Área | Proprietária | Desenvolvedor | Profissional / Recepção |
|---|---|---|---|
| Conteúdo do site: serviços, categorias, galeria, perfil das profissionais | edita | edita | só vê |
| Dados do estúdio: nome, contatos, endereço | edita | edita | — |
| Regras de agenda, sinal (padrão e por serviço), chave PIX, agenda online, jornada e datas especiais | edita | — | — |
| Agenda, agendamentos, clientes, dashboard | acessa | — (sem dados de clientes) | acessa (profissional: só a própria agenda) |
| Financeiro e relatórios | acessa | — | — |

As regras são aplicadas na API (`apps/core/permissions.py`) e espelhadas no painel. Conta de superusuário do Django equivale à proprietária.

Para criar um acesso, rode o comando abaixo. Ele pede a senha no terminal, sem mostrar. Se o e-mail já existir, só troca o papel.

```powershell
uv run python manage.py create_panel_user dev@exemplo.com --role desenvolvedor --name "Nome"
```

## Endpoints

- **Públicos** (`/api/v1/public/`): `settings`, `catalog`, `services/<slug>`, `professionals`, `gallery`, `availability/days`, `availability/slots`, `appointments` (POST) e `appointments/{lookup|cancel|reschedule}`.
- **Autenticação** (`/api/v1/auth/`): `csrf`, `login`, `logout` e `me`.
- **Painel** (`/api/v1/admin/`):
  - `dashboard`, `calendar`, `slots`
  - `appointments`, com as ações `confirm-deposit`, `cancel`, `reschedule`, `complete`, `no-show` e `notes`
  - `blocks`, `professionals` (`rules`, `exceptions`)
  - `categories`, `services`, `clients`, `gallery`
  - `finance/payments`, `finance/expenses`, `finance/expense-categories` e `finance/summary` (as listas são filtradas por `?month=AAAA-MM`)
  - `reports?from&to`, `settings`

## Pendências antes de publicar

1. **Dados da proprietária:**
   - WhatsApp, cidade/UF, preços reais e chave PIX (preferir chave aleatória ou CNPJ; nunca o CPF). Tudo se edita em Painel → Configurações e Serviços.
   - Fotos do portfólio, enviadas pela Galeria (cada foto do Instagram precisa de permissão).
   - Foto de perfil da profissional (o painel mostra a inicial enquanto não há foto).
2. **Produção** (só com `/deploy`, acionado pelo usuário):
   - PostgreSQL com constraint `EXCLUDE`.
   - `DEBUG=false`, `SECRET_KEY` forte, HTTPS, `ALLOWED_HOSTS` e origens CSRF/CORS do domínio real.
   - Agendar `expire_deposits` (a cada 10–15 min).
   - Cache compartilhado (Redis) para o limite de tentativas funcionar com mais de um processo.
   - Armazenamento de mídia persistente.
   - Liberar a indexação (`robots` em `src/app/layout.tsx`).
3. **Fora do escopo desta fase:**
   - Avisos automáticos por WhatsApp ou e-mail (o modelo de dados já guarda os eventos).
   - Avaliações de clientes.
   - Exportação e anonimização LGPD pelo painel.
   - Edição de mais de uma faixa de horário por dia na jornada (o banco aceita; o painel edita uma por dia).
   - Convite de novas profissionais pelo painel.
4. **Banco local:** um agendamento de teste (`OLV-K9HH`, "Cliente Teste"), um serviço arquivado "Serviço QA" e a categoria de despesa "Material" vieram dos testes manuais. Remova-os ou recrie o banco antes de usar com dados reais.
