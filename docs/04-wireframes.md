# 04 — Wireframes

Wireframes de baixa fidelidade (estrutura, não estética). A versão visual com cores e tipografia está no protótipo descartável [prototipo/index.html](prototipo/index.html) — abra no navegador.

Legenda: `[Botão]` · `( )` campo · `◇` forma amêndoa · `▦` foto · `≡` menu.

---

## 1. Home — desktop
```
┌──────────────────────────────────────────────────────────────────────┐
│ Olívia(logo)        Serviços  Galeria  Sobre  Contato   [Agendar]    │
├──────────────────────────────────────────────────────────────────────┤
│                                                     ◇◇◇◇◇◇◇◇         │
│  NAIL DESIGNER · <CIDADE>                          ◇ ▦ retrato ◇     │
│  Unhas que *abraçam*                               ◇  Olívia   ◇     │
│  a sua melhor versão.                              ◇          ◇      │
│  Texto curto de acolhimento (2 linhas)              ◇◇◇◇◇◇◇◇         │
│  [Agendar horário]   Ver serviços →                                  │
├──────────────────────────────────────────────────────────────────────┤
│  Serviços                                          Ver todos →       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐                  │
│  │▦         │ │▦         │ │▦         │ │▦         │                  │
│  │Nome      │ │Nome      │ │Nome      │ │Nome      │                  │
│  │1h30 · R$ │ │2h · R$   │ │ ...      │ │ ...      │                  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘                  │
├──────────────────────────────────────────────────────────────────────┤
│  ▦ ▦ ▦ ▦ ▦ ▦ ▦   (faixa da galeria, rolagem lateral)  Ver galeria →  │
├──────────────────────────────────────────────────────────────────────┤
│   ◇ retrato ◇     Prazer, eu sou a Olívia.                           │
│                   História curta (texto da proprietária).            │
├──────────────────────────────────────────────────────────────────────┤
│  Como funciona: 1 Escolha → 2 Data e hora → 3 Sinal de R$ 30 via PIX │
├──────────────────────────────────────────────────────────────────────┤
│  Endereço + referências        Horários           [Como chegar]      │
├──────────────────────────────────────────────────────────────────────┤
│ Rodapé: Instagram · WhatsApp · Políticas · Área da profissional      │
└──────────────────────────────────────────────────────────────────────┘
```

## 1b. Home — mobile (360 px)
```
┌────────────────────────┐
│ Olívia      [Agendar] ≡│
├────────────────────────┤
│ NAIL DESIGNER          │
│ Unhas que *abraçam*    │
│ a sua melhor versão.   │
│    ◇ ▦ retrato ◇       │
│ [ Agendar horário    ] │
│   Ver serviços         │
├────────────────────────┤
│ Serviços  ← carrossel →│
│ ┌──────┐┌──────┐┌──    │
├────────────────────────┤
│ ▦ ▦                    │
│ ▦ ▦   Ver galeria      │
├────────────────────────┤
│ ...                    │
├────────────────────────┤
│▓ [ Agendar horário ]  ▓│ ← barra fixa
└────────────────────────┘
```

## 2. Catálogo de serviços
```
┌──────────────────────────────────────────────────────────────┐
│ Serviços                                                     │
│ (Todos) (Alongamento) (Manutenção) (Esmaltação) (Nail art)   │
├──────────────────────────────────────────────────────────────┤
│ ALONGAMENTO                                                  │
│ ▦  Nome do serviço            2h00     a partir de R$ —     │
│    Descrição em uma linha               [Agendar] Detalhes   │
│ ──────────────────────────────────────────────────────────── │
│ ▦  Nome do serviço            1h30     R$ —                 │
│ ──────────────────────────────────────────────────────────── │
│ MANUTENÇÃO …                                                 │
├──────────────────────────────────────────────────────────────┤
│ ⓘ Valores podem variar conforme o modelo. Remoção de        │
│   aplicação anterior deve ser informada no agendamento.     │
└──────────────────────────────────────────────────────────────┘
```

## 3. Galeria
```
┌──────────────────────────────────────────────────────────────┐
│ Galeria   (Todos) (Francesinha) (Nail art) (Cor) (Cromado)   │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐                                   │
│ │ ▦  │ │ ▦  │ │ ▦  │ │ ▦  │   grade 4:5, 4 col desktop        │
│ └────┘ └────┘ └────┘ └────┘   2 col mobile                     │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐                                   │
│          [Carregar mais]                                     │
└──────────────────────────────────────────────────────────────┘
Lightbox:  ◀  ▦ foto grande  ▶   Legenda · Serviço: X  [Quero este estilo]
```

## 4. Agendamento (etapas)
```
┌──────────────────────────────────────────────┬─────────────────────┐
│ ◆─◇─◇─◇─◇  Serviço · Data · Horário · Dados  │ RESUMO              │
│                                              │ Serviço: —          │
│ Etapa 3 — Escolha a data                     │ Duração: —          │
│      Dezembro 2026        ‹  ›               │ Data: —  Hora: —    │
│  D  S  T  Q  Q  S  S                         │ Total: R$ —         │
│  ░  1  2  3  4  5  6   ░ indisponível        │ Sinal: R$ 30,00     │
│  ░  8  9 10 11 12 13   ◇ selecionado          │                     │
│ ...                                          │                     │
│ Etapa 4 — Horários em 12/12                  │                     │
│  Manhã  [08:00] [09:30] [ 11:00 ]            │                     │
│  Tarde  [14:00] [15:30]                      │                     │
│  Noite  [18:00] [19:00]                      │                     │
│                                              │                     │
│ [Voltar]                       [Continuar]   │                     │
└──────────────────────────────────────────────┴─────────────────────┘
Etapa 5: (Nome) (WhatsApp) (E-mail opcional) (Modelo desejado / foto)
         [ ] Preciso remover aplicação anterior
         [ ] Li e aceito as políticas (link)      [Revisar e confirmar]
Mobile: uma etapa por tela; resumo vira barra inferior "2h · R$ — ⌃".
```

## 5. Confirmação
```
┌──────────────────────────────────────────────┐
│            ◇ ✓ ◇                             │
│  Solicitação recebida!                       │
│  Código: OLV-7F3K                            │
│  Status: aguardando sinal (até 2 h)          │
├──────────────────────────────────────────────┤
│  Serviço · Sáb, 12/12 · 14:00–16:00          │
│  Total R$ —  ·  Sinal R$ 30,00 (abatido)     │
│  Endereço + referências                      │
├──────────────────────────────────────────────┤
│  PIX: chave •••••••   [Copiar chave]         │
│  [Enviar comprovante no WhatsApp]            │
│  [Adicionar à agenda] [Como chegar]          │
├──────────────────────────────────────────────┤
│  ⓘ Tolerância 15 min · Remarcação 24 h antes │
│  Remarcar ou cancelar →                      │
└──────────────────────────────────────────────┘
```

---

## Painel administrativo
Layout do painel: desktop com barra lateral; **mobile com barra inferior** (Hoje · Agenda · + · Clientes · Mais), porque a profissional vai usar o celular entre atendimentos.

## 6. Dashboard
```
┌────────┬─────────────────────────────────────────────────────────┐
│ Olívia │ Bom dia, Olívia · quinta, 24/12          [+ Agendamento] │
│        ├─────────────────────────────────────────────────────────┤
│ Hoje   │ Hoje: 5 atend. │ Sinais pendentes: 2 │ Receita do mês: R$│
│ Agenda ├─────────────────────────────────────────────────────────┤
│ Calend.│ PRÓXIMOS DE HOJE              │ PENDÊNCIAS              │
│ Serviç.│ 08:00 Nome · Serviço ● conf.  │ ● Sinal de Fulana (1h)  │
│ Client.│ 10:00 Nome · Serviço ● aguard.│ ● Pedido de remarcação  │
│ Galeria│ 14:00 —— bloqueio ——          │                         │
│ Financ.│                               │ SEMANA (mini gráfico)   │
│ Relat. │                               │ ▁▃▅▂▆▇▁                 │
│ Config.│                               │                         │
└────────┴─────────────────────────────────────────────────────────┘
```

## 7. Calendário administrativo
```
┌──────────────────────────────────────────────────────────────────┐
│ ‹ 21–27 dez 2026 ›   (Dia)(Semana)(Mês)   [Bloquear horário] [+] │
├──────┬──────┬──────┬──────┬──────┬──────┬──────┬────────────────┤
│      │ Seg  │ Ter  │ Qua  │ Qui  │ Sex  │ Sáb  │ Dom            │
│ 08h  │▓Ana  │      │▓Bia  │▓Cris │      │▓Duda │ ░ fechado      │
│ 09h  │▓     │ ▒blq │▓     │      │▓Eva  │▓     │ ░              │
│ ...  │      │      │      │ 17h ░│      │      │                │
└──────┴──────┴──────┴──────┴──────┴──────┴──────┴────────────────┘
▓ agendado (cor por status)  ▒ bloqueio  ░ fora do expediente
Clique no vazio → novo agendamento/bloqueio. Arrastar → remarcar (com confirmação).
Mobile: visão Dia em lista com faixa de dias rolável no topo.
```

## 8. Cadastro de serviços
```
┌──────────────────────────────────────────────────────────────┐
│ Serviços  (Buscar…)  Categoria ▾         [+ Novo serviço]    │
│ ▦ Nome          Categoria   Duração  Preço   Ativo  ⋯        │
├──────────────────────────────────────────────────────────────┤
│ Formulário (gaveta lateral / tela cheia no mobile):          │
│ (Nome) (Categoria ▾) (Descrição curta) (Descrição completa)  │
│ (Duração min) (Intervalo após min) (Preço) [x] "a partir de" │
│ (Sinal: padrão R$ 30 / personalizado) [x] Visível no site    │
│ [x] Agendável online   Fotos: [+ adicionar]  Profissionais ▾ │
│                         [Cancelar]  [Salvar serviço]         │
└──────────────────────────────────────────────────────────────┘
```

## 9. Cadastro de clientes
```
┌──────────────────────────────────────────────────────────────┐
│ Clientes (Buscar nome/telefone)            [+ Nova cliente]  │
│ Nome        WhatsApp     Última visita  Visitas  Faltas  ⋯   │
├──────────────────────────────────────────────────────────────┤
│ Ficha: Nome · WhatsApp · E-mail · Aniversário                │
│ Observações (alergias, preferências) · Consentimento LGPD    │
│ Abas: Histórico | Próximos | Pagamentos | Fotos de referência│
│ [Agendar para esta cliente] [Abrir WhatsApp]                 │
└──────────────────────────────────────────────────────────────┘
```

## 10. Financeiro
```
┌──────────────────────────────────────────────────────────────┐
│ Financeiro   ‹ Dezembro 2026 ›         [+ Receita] [+ Despesa]│
│ Receitas R$ —  │ Despesas R$ —  │ Saldo R$ —  │ Sinais R$ —  │
├──────────────────────────────────────────────────────────────┤
│ Por forma: PIX ▇▇▇▇  Cartão ▇▇  Dinheiro ▇                   │
├──────────────────────────────────────────────────────────────┤
│ Data   Descrição          Tipo     Forma   Valor   Status    │
│ 12/12  Sinal — Fulana     Sinal    PIX     30,00   ✓ conf.   │
│ 12/12  Material (gel)     Despesa  Cartão  —       pago      │
└──────────────────────────────────────────────────────────────┘
```

---

## Fase 2 — dos wireframes ao protótipo navegável

Os wireframes acima foram implementados em alta fidelidade em `frontend/` (Next.js). Mudanças em relação à Fase 1:

| Tela | Mudança |
|---|---|
| Home | Hero com o **retrato da Olívia** (no lugar da foto de mãos); faixa com 3 regras confirmadas (sinal, tolerância, remarcação); novas seções de Diferenciais, Depoimentos (espaços para depoimentos reais), Instagram e Contato com mapa; rodapé escuro |
| Serviços | Lista editorial agrupada por categoria, com chips fixos que acompanham a rolagem |
| Detalhe do serviço | Foto grande + painel fixo com duração, preço e "Agendar"; no mobile, barra inferior com preço e botão |
| Galeria | Grade em colunas (masonry) + visualizador em modal com "Quero este estilo"; estado vazio no filtro "Pés" |
| Agendamento | 5 etapas (Serviço · Profissional · Data e horário · Seus dados · Revisão), resumo fixo à direita no desktop e **barra inferior expansível** no mobile |
| Profissional | Etapa mantida no protótipo para mostrar o desenho; com uma profissional, será pulada |
| Painel | Sidebar agrupada (Operação, Catálogo, Gestão); no mobile, barra inferior com "Hoje · Agenda · Novo · Clientes · Mais" |

Telas adicionadas que não tinham wireframe: Detalhe do serviço, Sobre, Contato + Políticas, Login, Agendamentos (lista), Categorias, Profissionais, Galeria (admin), Relatórios, Configurações e a página de Design System.

Mapa completo das rotas e decisões: [11-prototipo-visual.md](11-prototipo-visual.md).
