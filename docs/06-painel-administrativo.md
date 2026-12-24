# 06 — Painel administrativo

Rota: `/painel` (Next.js) consumindo a API Django. Uso principal **no celular**, entre atendimentos. Wireframes em [04-wireframes.md](04-wireframes.md#painel-administrativo).

## 1. Módulos

| Módulo | Função | Principais ações |
|---|---|---|
| **Dashboard** | Visão do dia | Atendimentos de hoje, sinais pendentes, pedidos de remarcação/cancelamento, receita do mês, atalho "+ Agendamento" |
| **Agendamentos** | Lista e gestão | Filtrar por status/data/cliente; confirmar sinal; marcar concluído, falta ou cancelado; remarcar; registrar pagamento final; criar agendamento manual (cliente que chamou no WhatsApp) |
| **Calendário** | Visão dia/semana/mês | Ver ocupação; criar bloqueio (almoço, folga, feriado, curso); arrastar para remarcar; abrir/fechar agenda online por período |
| **Serviços** | Catálogo | CRUD; duração; intervalo após; preço fixo ou "a partir de"; sinal; visível no site; agendável online; fotos; profissionais que executam |
| **Categorias** | Organização | CRUD; ordem de exibição; ativa/inativa |
| **Clientes** | Fichas | Busca por nome/telefone; histórico; faltas; observações (alergias, preferências); fotos de referência; consentimento LGPD; exportar/excluir dados a pedido |
| **Profissionais** | Equipe (v1: uma) | Perfil; serviços que realiza; jornada semanal; exceções; cor na agenda; vínculo com usuário |
| **Galeria** | Portfólio | Upload; legenda e texto alternativo; categoria/estilo; vincular a serviço; destaque na Home; ordem; publicar/ocultar |
| **Financeiro** | Caixa | Receitas (sinais + pagamento final) e despesas; formas de pagamento; taxa de cartão; resumo mensal |
| **Relatórios** | Análise | Faturamento por período/serviço/forma; taxa de faltas; serviços mais procurados; clientes recorrentes; horários de pico |
| **Configurações** | Regras do negócio | Dados do estúdio, endereço, contatos; horário padrão; antecedência mínima/máxima; tolerância; prazo de remarcação; valor e prazo do sinal; chave PIX; textos das políticas; notificações; usuários |

## 2. Perfis e permissões

| Recurso | Proprietária (admin) | Profissional | Recepção (futuro) |
|---|---|---|---|
| Dashboard | Tudo | Só a própria agenda | Agenda geral, sem valores consolidados |
| Agendamentos | CRUD total | Os seus: ver, concluir, falta | CRUD, confirmar sinal |
| Calendário / bloqueios | Todos | Os seus | Todos |
| Serviços / Categorias | CRUD | Ver | Ver |
| Clientes | CRUD + exportar/excluir | Ver clientes atendidas, editar observações | Ver/criar/editar |
| Profissionais | CRUD | Ver/editar o próprio perfil | Ver |
| Galeria | CRUD | Enviar fotos (aprovação da admin) | — |
| Financeiro / Relatórios | Tudo | Só os próprios atendimentos | Registrar pagamentos, sem relatórios |
| Configurações / Usuários | Tudo | — | — |

Implementação: grupos do Django (`admin`, `profissional`, `recepcao`) + permissões por objeto na camada de API (filtro por `professional_id`). No MVP só existe a proprietária, mas a regra já nasce pronta.

## 3. Relacionamentos entre módulos

```mermaid
flowchart LR
    CFG[Configurações] --> AG[Agendamentos]
    CFG --> CAL[Calendário]
    CAT[Categorias] --> SRV[Serviços]
    SRV --> AG
    PRO[Profissionais] --> SRV
    PRO --> CAL
    CAL -->|disponibilidade e bloqueios| AG
    CLI[Clientes] --> AG
    AG -->|sinal e pagamento| FIN[Financeiro]
    FIN --> REL[Relatórios]
    AG --> REL
    CLI --> REL
    GAL[Galeria] --> SRV
    AG --> DASH[Dashboard]
    FIN --> DASH
```

- O **Calendário** é a fonte da disponibilidade: jornada do profissional − bloqueios − agendamentos ativos.
- Um **Agendamento** gera lançamentos no **Financeiro** (sinal recebido; pagamento final; estorno quando houver).
- **Relatórios** são somente leitura sobre Agendamentos, Financeiro e Clientes.
- Desativar um serviço o tira do site, mas mantém o histórico.

## 4. Regras de UX do painel
- "Hoje" é a tela inicial no celular.
- Ações frequentes em 1 toque: confirmar sinal, abrir WhatsApp da cliente, concluir atendimento.
- Toda ação destrutiva com confirmação e, quando possível, "desfazer".
- Auditoria simples: quem alterou o quê e quando nos agendamentos e no financeiro.
