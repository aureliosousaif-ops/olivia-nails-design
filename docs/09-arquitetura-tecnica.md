# 09 — Arquitetura técnica

> Versões exatas e APIs das bibliotecas serão conferidas na documentação oficial no início da implementação.

## 1. Visão geral

```mermaid
flowchart LR
    U[Cliente - navegador] --> FE[Next.js + TypeScript + Tailwind<br/>site público + /painel]
    A[Proprietária - celular] --> FE
    FE -->|HTTPS JSON| API[Django + DRF<br/>api.dominio]
    API --> DB[(PostgreSQL)]
    API --> ST[(Armazenamento de imagens<br/>S3 compatível)]
    API --> MAIL[Serviço de e-mail transacional]
    API --> JOB[Tarefas agendadas<br/>expirar sinais, lembretes]
    FE --> CDN[CDN / otimização de imagens]
    CDN --> ST
```

- **Next.js (App Router):** páginas públicas renderizadas no servidor com revalidação (serviços, galeria, políticas mudam pouco → rápidas e boas para SEO); fluxo de agendamento e painel como componentes cliente.
- **Django + DRF:** dono das regras de negócio (disponibilidade, conflitos, estados, financeiro). O frontend nunca calcula disponibilidade sozinho.
- **Django Admin:** mantido apenas como ferramenta de suporte técnico, não como painel da proprietária.

## 2. Estrutura de diretórios (monorepo)

```
olivia/
├── docs/                         # esta documentação
├── frontend/                     # Next.js
│   ├── src/app/
│   │   ├── (site)/               # Home, servicos, galeria, sobre, contato, politicas
│   │   ├── agendar/              # fluxo em etapas
│   │   ├── agendamento/[codigo]/ # confirmação e gerenciar
│   │   └── painel/               # login + módulos administrativos
│   ├── src/components/
│   │   ├── ui/                   # Button, Field, Chip, Card, Drawer… (design system)
│   │   ├── site/                 # Hero, ServiceCard, GalleryGrid…
│   │   ├── booking/              # Stepper, Calendar, TimeSlotGrid, Summary
│   │   └── admin/                # AgendaView, StatCard, DataTable…
│   ├── src/lib/                  # cliente da API (tipos gerados do OpenAPI), formatação, datas
│   ├── src/styles/tokens.css     # tokens do design system
│   └── tests/                    # unitários e e2e
├── backend/                      # Django
│   ├── config/                   # settings (base/dev/prod), urls, asgi/wsgi
│   ├── apps/
│   │   ├── accounts/             # usuários, papéis, login
│   │   ├── catalog/              # categorias e serviços
│   │   ├── staff/                # profissionais, jornada, exceções
│   │   ├── scheduling/           # bloqueios, disponibilidade, agendamentos, eventos
│   │   ├── clients/              # clientes, LGPD
│   │   ├── finance/              # pagamentos, despesas
│   │   ├── gallery/              # fotos e tags
│   │   ├── reviews/              # avaliações
│   │   ├── reports/              # consultas agregadas
│   │   ├── notifications/        # e-mail, links de WhatsApp
│   │   └── core/                 # settings do negócio, utilitários, auditoria
│   └── tests/
├── infra/                        # docker-compose (dev), Dockerfile do backend
└── .github/workflows/            # CI: lint, testes, build
```

Cada app Django segue: `models.py`, `services.py` (regras de negócio), `selectors.py` (consultas), `serializers.py`, `views.py`, `permissions.py`, `tests/`. Regras ficam em `services`, não nas views.

## 3. APIs previstas (`/api/v1`)

**Públicas (sem login, com limite de requisições)**
| Método | Rota | Uso |
|---|---|---|
| GET | `/categories` | Categorias ativas |
| GET | `/services`, `/services/{slug}` | Catálogo |
| GET | `/professionals?service=` | Profissionais que fazem o serviço |
| GET | `/gallery?tag=&service=` | Galeria publicada |
| GET | `/availability/days?services=&professional=&month=` | Dias com vaga no mês |
| GET | `/availability/slots?services=&professional=&date=` | Horários livres do dia |
| POST | `/appointments` | Criar solicitação (retorna código + token de gestão) |
| GET | `/appointments/{code}` | Resumo (exige token) |
| POST | `/appointments/{code}/reschedule` | Remarcar (token, regra 24 h) |
| POST | `/appointments/{code}/cancel` | Cancelar (token) |
| POST | `/appointments/{code}/reference-images` | Foto de referência |
| GET | `/settings/public` | Endereço, horários, contatos, políticas |

**Painel (autenticadas, por papel)**
`/admin/dashboard` · `/admin/appointments` (CRUD + ações `confirm-deposit`, `complete`, `no-show`, `cancel`, `reschedule`) · `/admin/calendar?from=&to=` · `/admin/blocks` · `/admin/services` · `/admin/categories` · `/admin/clients` (+ `export`, `anonymize`) · `/admin/professionals` (+ `availability`, `exceptions`) · `/admin/gallery` (+ upload) · `/admin/payments` · `/admin/expenses` · `/admin/reports/{tipo}` · `/admin/settings` · `/auth/login`, `/auth/logout`, `/auth/me`, `/auth/password-reset`.

Contrato documentado em OpenAPI (drf-spectacular) e tipos TypeScript gerados a partir dele. Erros em formato único `{code, message, fields}`; paginação por cursor nas listas.

## 4. Autenticação
- **Painel:** sessão do Django em **cookie httpOnly, Secure, SameSite=Lax**, com CSRF; front e API no mesmo domínio-pai (`dominio` e `api.dominio`). Nada de token em `localStorage`.
- Senhas com o hasher padrão forte do Django; bloqueio progressivo após tentativas falhas; redefinição por e-mail; 2FA (TOTP) recomendado para a proprietária na v2.
- **Cliente:** sem conta no MVP. Gestão do agendamento por **código + token aleatório** enviado no link (salvo como hash, expira após a data do atendimento).

## 5. Segurança
- HTTPS obrigatório, HSTS, cabeçalhos de segurança (CSP, X-Content-Type-Options, Referrer-Policy).
- CORS restrito ao domínio do site.
- Limite de requisições nos endpoints públicos (criar agendamento, slots, login); proteção anti-bot discreta no formulário de agendamento.
- Validação no servidor de tudo (telefone, datas, serviços ativos, regra de 24 h, antecedência).
- Concorrência garantida no banco (restrição de exclusão + transação).
- Uploads: só imagem (verificação de tipo real), tamanho máximo, reprocessamento e remoção de metadados EXIF (localização).
- Segredos em variáveis de ambiente; nunca no repositório. Chave PIX tratada como configuração.
- LGPD: consentimento no agendamento, política de privacidade, exportação e anonimização de dados, mínimo de dados coletados, logs sem dados pessoais.
- Auditoria (`APPOINTMENT_EVENT`) de alterações de agendamento e pagamentos.
- Backup diário automático do PostgreSQL com retenção e teste de restauração.

## 6. Armazenamento de imagens
- Bucket compatível com S3 (ex.: Cloudflare R2 ou AWS S3) via `django-storages`.
- Pastas: `gallery/`, `services/`, `references/` (privado — fotos enviadas pelas clientes, acesso por URL assinada de curta duração).
- Upload do painel direto para o bucket com URL pré-assinada (não passa pelo servidor), depois a API registra e gera variações (thumb 400 px, média 1200 px, WebP/AVIF).
- Entrega pública via CDN + `next/image`.

## 7. Hospedagem (proposta)
| Camada | Opção recomendada | Alternativa |
|---|---|---|
| Frontend Next.js | Vercel | Netlify |
| Backend Django | Render ou Railway (container, região Brasil/EUA-leste) | Fly.io, VPS com Docker |
| PostgreSQL | Gerenciado (Neon, Render ou Supabase Postgres) com backup | — |
| Imagens | Cloudflare R2 (sem custo de saída) | AWS S3 |
| E-mail | Provedor transacional (Resend, Brevo ou Amazon SES) | — |
| Tarefas agendadas | Cron do provedor do backend chamando comandos Django | Celery + Redis (só se crescer) |
| Domínio | A definir pela proprietária | — |

Ambientes: `dev` (docker-compose local), `staging`, `produção`. Custos e escolha final dependem do orçamento (ver pendências).

## 8. Estratégia de testes
| Nível | Ferramenta | Foco |
|---|---|---|
| Unitário backend | pytest + pytest-django | Cálculo de disponibilidade (jornada, exceções, bloqueios, intervalos, antecedência), transições de estado, regras de 24 h e tolerância |
| Integração backend | pytest + APIClient + PostgreSQL real | Endpoints, permissões por papel, concorrência (dois agendamentos simultâneos), restrição de exclusão |
| Unitário frontend | Vitest + Testing Library | Componentes do design system, Stepper, Calendar, formatação de moeda/hora |
| E2E | Playwright | Agendar do início ao fim (mobile e desktop), remarcar, cancelar, painel confirmar sinal |
| Acessibilidade | axe (no Playwright) + teste manual por teclado | Telas públicas e fluxo de agendamento |
| Visual | Verificação em 360/768/1024/1440 px | Telas principais |
| CI | GitHub Actions | lint (ruff, eslint), type-check (mypy opcional, tsc), testes, build |

Meta: cobertura alta no app `scheduling` (núcleo do produto); testes de data fixando o relógio.
