# Olívia Nails Design

Site e painel administrativo do estúdio de unhas da Olívia, com agendamento online, sinal via PIX, agenda, clientes, catálogo, galeria e financeiro.

- **Frontend:** Next.js 16, React 19, Tailwind CSS v4 (`frontend/`)
- **Backend:** Django 5.2 + Django REST Framework (`backend/`), SQLite em desenvolvimento e PostgreSQL em produção
- **Documentação:** `docs/`. Comece por [docs/12-backend-e-integracao.md](docs/12-backend-e-integracao.md), que explica como rodar, as permissões e as pendências.

## Rodar localmente

```bash
cd backend
uv sync
cp .env.example .env        # preencha DJANGO_SECRET_KEY e, se quiser, SEED_ADMIN_PASSWORD
uv run python manage.py migrate
uv run python manage.py seed_demo
uv run python manage.py runserver 127.0.0.1:8000
```

```bash
cd frontend
npm install
npm run dev                 # http://localhost:3000
```

Fotos e textos do estúdio pertencem à Olívia Nails Design e não podem ser reutilizados sem autorização.
