# 07 — Fluxo de agendamento

## 1. Fluxo principal

```mermaid
flowchart TD
    A[Cliente acessa o site] --> B[Escolhe serviço ou serviços]
    B --> C{Mais de uma profissional executa?}
    C -- sim --> D[Escolhe profissional ou 'sem preferência']
    C -- não --> E
    D --> E[Seleciona data]
    E --> F[API calcula horários livres]
    F --> G{Há horários?}
    G -- não --> E2[Sugere próximas datas com vaga] --> E
    G -- sim --> H[Escolhe horário]
    H --> I[Informa dados: nome, WhatsApp, e-mail opcional, modelo/foto, remoção?]
    I --> J[Aceita as políticas]
    J --> K[Confirma solicitação]
    K --> L{Horário ainda livre? transação}
    L -- não --> F
    L -- sim --> M[Cria agendamento: AGUARDANDO_SINAL + reserva temporária]
    M --> N[Tela de confirmação + resumo + instruções do PIX]
    N --> O[Cliente paga e envia comprovante]
    O --> P[Profissional confirma o sinal no painel]
    P --> Q[CONFIRMADO + notificação]
    M -. prazo do sinal expira .-> X[EXPIRADO: horário liberado]
```

## 2. Estados do agendamento

```mermaid
stateDiagram-v2
    [*] --> AGUARDANDO_SINAL
    AGUARDANDO_SINAL --> CONFIRMADO: sinal confirmado
    AGUARDANDO_SINAL --> EXPIRADO: prazo do sinal vencido
    AGUARDANDO_SINAL --> CANCELADO: cliente ou profissional cancela
    CONFIRMADO --> CONCLUIDO: atendimento realizado
    CONFIRMADO --> FALTOU: ausência ou atraso > tolerância
    CONFIRMADO --> CANCELADO: cancelamento (sinal retido)
    CONFIRMADO --> CONFIRMADO: remarcado (≥ 24 h, nova data)
    CONCLUIDO --> [*]
    FALTOU --> [*]
    CANCELADO --> [*]
    EXPIRADO --> [*]
```

Agendamentos criados pela profissional no painel podem nascer direto em `CONFIRMADO` (ex.: cliente pagou pessoalmente).

## 3. Cálculo de horários disponíveis

**Entradas:** serviço(s) → duração total + intervalo após; profissional; data.

1. **Jornada do dia** = regra semanal do profissional (ex.: seg–sáb 08h–21h) **ou** exceção da data (ex.: 24/12 08h–17h; 31/12 fechado). Exceções sempre vencem.
2. Subtrair **bloqueios** (almoço, folga, compromisso) e **agendamentos ativos** (`AGUARDANDO_SINAL` dentro do prazo, `CONFIRMADO`), cada um ocupando `início → fim + intervalo`.
3. Gerar candidatos a cada **passo de grade** (configurável, padrão 30 min) a partir do início da jornada.
4. Um candidato é válido se `início + duração` cabe inteiro num intervalo livre e termina até o fim da jornada.
5. Aplicar **antecedência mínima** (ex.: 2 h a partir de agora) e **janela máxima** (ex.: 60 dias).
6. Se "sem preferência" de profissional: união dos horários; ao confirmar, o sistema atribui a profissional livre (menor ocupação no dia).

**Duração:** soma das durações dos serviços escolhidos. Se a cliente marcar **"preciso remover aplicação anterior"**, soma a duração do serviço de remoção (regra do protocolo: o tempo precisa ser reservado).

**Intervalo:** cada serviço tem `intervalo_apos` (higienização/preparo); o maior intervalo entre os escolhidos é aplicado no fim.

## 4. Conflitos de horário
- O cálculo é só uma sugestão; a **garantia** é feita no banco: ao criar/remarcar, transação com bloqueio da linha do profissional e **restrição de exclusão no PostgreSQL** (`EXCLUDE USING gist` sobre `tstzrange(inicio, fim_com_intervalo)` por profissional, apenas para status ativos).
- Duas clientes no mesmo horário: a primeira vence; a segunda recebe "Este horário acabou de ser reservado" e volta à lista atualizada.
- **Reserva temporária**: `AGUARDANDO_SINAL` segura o horário pelo **prazo do sinal** (proposta: 2 h; a confirmar). Expirou → `EXPIRADO`, horário liberado, cliente avisada.
- Criar um **bloqueio** sobre um horário já agendado é recusado: o painel lista os conflitos e pede para remarcar antes.

## 5. Bloqueio de agenda
Tipos: pontual (data e hora), dia inteiro, período (férias), recorrente (ex.: almoço diário 12h–13h). Opcional: "fechar agenda online" para um período, mantendo o agendamento manual pelo painel.

## 6. Cancelamento
- **Pela cliente:** link "Gerenciar agendamento" (código + confirmação pelo WhatsApp/e-mail informado). Exibe a regra antes de confirmar: *o sinal não é reembolsável em desistência, cancelamento ou ausência* (protocolo confirmado).
- **Pela profissional:** pelo painel, com motivo; se a culpa for do estúdio, opção de **devolver o sinal** ou **manter como crédito** (a confirmar com a proprietária).
- Horário liberado na hora; lançamento financeiro do sinal fica como "retido" ou "estornado".

## 7. Remarcação
- Permitida com **≥ 24 h** de antecedência (protocolo), sujeita à disponibilidade. O sinal é transferido para a nova data.
- Com menos de 24 h: o site não permite; mostra o WhatsApp para tratar diretamente.
- Limite de remarcações por agendamento (proposta: 1; a confirmar).

## 8. Atrasos e faltas
- Tolerância de **15 min** (protocolo). Passado esse tempo, a profissional marca `FALTOU` ou cancela; sinal retido.
- Contador de faltas na ficha da cliente (para decisão manual — sem bloqueio automático no MVP).

## 9. Notificações (MVP)
| Evento | Cliente | Profissional |
|---|---|---|
| Solicitação criada | Tela + e-mail (se informado) + link WhatsApp com resumo | Notificação no painel/e-mail |
| Sinal confirmado | E-mail/WhatsApp manual com 1 toque | — |
| Lembrete 24 h antes | E-mail (v1); WhatsApp automático (v2) | — |
| Expirado / cancelado / remarcado | Aviso | Aviso |

## 10. Casos de borda
- Fuso horário fixo do estúdio (`America/Sao_Paulo` ou o da cidade — confirmar); tudo salvo em UTC.
- Serviço sem duração definida não aparece para agendamento online.
- Feriados entram como exceção de jornada.
- Mudança de jornada não afeta agendamentos já existentes (painel avisa os que ficaram fora).
- Mesmo WhatsApp com dois pedidos pendentes no mesmo dia: alerta para a profissional.
