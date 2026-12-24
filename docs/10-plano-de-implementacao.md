# 10 — Plano de implementação

**Nada começa antes da aprovação explícita desta Fase 1.**

## 1. Fases

```mermaid
gantt
    dateFormat  YYYY-MM-DD
    title Fases (durações estimadas, início após aprovação)
    section Base
    F2 Fundação (repo, design system, modelos)   :f2, 2027-01-04, 7d
    section Núcleo
    F3 Catálogo + site público                   :f3, after f2, 7d
    F4 Motor de agenda + fluxo de agendamento    :f4, after f2, 10d
    section Painel
    F5 Painel (agenda, calendário, serviços, clientes, galeria) :f5, after f4, 10d
    F6 Financeiro + relatórios + configurações   :f6, after f5, 6d
    section Entrega
    F7 QA, segurança, acessibilidade, conteúdo real :f7, after f6, 5d
    F8 Publicação (staging → produção)           :f8, after f7, 2d
```
*Datas ilustrativas; dependem das respostas da proprietária e do ritmo de revisão.*

| Fase | Entregas | Critério de pronto |
|---|---|---|
| F2 Fundação | Monorepo, docker-compose, Next.js + tokens + componentes `ui/`, Django com apps e modelos, migrações, CI | Lint/testes verdes; design system navegável |
| F3 Site público | Home, Serviços, Detalhe, Galeria, Sobre, Contato, Políticas com conteúdo real | Lighthouse ≥ 90, 4 larguras verificadas |
| F4 Agenda | Disponibilidade, criação com anti-conflito, confirmação, gerenciar (remarcar/cancelar), expiração do sinal, e-mails | Testes de regras e concorrência; E2E de agendamento |
| F5 Painel I | Login, Dashboard, Agendamentos, Calendário, Bloqueios, Serviços, Categorias, Clientes, Profissionais, Galeria | Proprietária consegue operar um dia inteiro pelo celular |
| F6 Painel II | Pagamentos, Despesas, Relatórios, Configurações | Resumo do mês confere com lançamentos |
| F7 QA | Revisão de segurança, acessibilidade, carga leve, testes com a proprietária | Sem falhas críticas |
| F8 Publicação | Domínio, staging, produção, backup, monitoramento | Somente com autorização explícita |

## 2. Agentes especializados (ETAPA 9)

Nesta fase nenhum agente foi criado (não era necessário). Divisão proposta para a implementação, usando no máximo 3 em paralelo e **um único escritor por pasta**:

| # | Papel | Responsabilidades | Pode alterar | Depende de |
|---|---|---|---|---|
| 1 | Arquiteto de software (sessão principal) | Decisões, contratos de API (OpenAPI), revisão de todos os diffs, integração | Tudo (revisão), `docs/` | — |
| 2 | Designer UI/UX | Ajuste fino dos tokens, componentes `ui/`, verificação visual e de acessibilidade | `frontend/src/styles`, `frontend/src/components/ui` | 1 (aprovação do design) |
| 3 | Desenvolvedor frontend | Páginas públicas, fluxo de agendamento, painel | `frontend/src/app`, `components/site|booking|admin`, `lib` | 2 (componentes), 4 (API) |
| 4 | Desenvolvedor Django | Apps, serializers, views, permissões, notificações | `backend/apps/*` exceto `scheduling/services` | 5 (modelos) |
| 5 | Engenheiro de banco | Modelos, migrações, restrições, índices, consultas de relatório | `backend/apps/*/models.py`, `migrations/` | 1 |
| 6 | Especialista em agendamento | Motor de disponibilidade, transições de estado, concorrência, expiração | `backend/apps/scheduling/services.py`, `selectors.py`, testes do app | 5 |
| 7 | QA e segurança | Testes e2e, revisão de segurança (somente leitura no código de produção), acessibilidade | `*/tests/`, `frontend/tests` | 3, 4, 6 |

### Ordem de execução
```mermaid
flowchart LR
    A1[1 Arquiteto: contratos] --> A5[5 Banco: modelos]
    A1 --> A2[2 UI/UX: design system]
    A5 --> A6[6 Agendamento: motor]
    A5 --> A4[4 Django: APIs]
    A2 --> A3[3 Frontend]
    A4 --> A3
    A6 --> A4
    A3 --> A7[7 QA e segurança]
    A4 --> A7
    A6 --> A7
```
Paralelismo seguro: (2) com (5); depois (6) com (3, usando API simulada a partir do OpenAPI). O arquiteto confere diff e testes de cada agente antes de integrar.

## 3. Riscos
| Risco | Mitigação |
|---|---|
| Conteúdo real (preços, durações, fotos) atrasar | Começar pela lista de pendências; site funciona com serviços marcados como "a confirmar" ocultos |
| Sinal via PIX manual gerar atrito | Botão "enviar comprovante" + confirmação em 1 toque; gateway automático na v2 |
| Fotos com qualidade irregular | Curadoria de 20–30 fotos e orientação de padrão de foto |
| Proprietária não adotar o painel | Painel mobile-first, testes com ela já na F5 |
