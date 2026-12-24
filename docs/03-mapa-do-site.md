# 03 — Mapa do site

## Mapa de navegação

```mermaid
flowchart TD
    H[Home /] --> S[Serviços /servicos]
    S --> SD[Detalhe do serviço /servicos/:slug]
    H --> G[Galeria /galeria]
    H --> A[Sobre /sobre]
    H --> AG[Agendar /agendar]
    SD --> AG
    G -->|"Quero este estilo"| AG
    AG --> C[Confirmação /agendamento/:codigo]
    C --> MA[Meu agendamento: remarcar ou cancelar /agendamento/:codigo/gerenciar]
    H --> CT[Contato /contato]
    H --> P[Políticas /politicas]
    AG -.aceite.-> P
    subgraph Painel /painel
      L[Login] --> D[Dashboard]
    end
```

**Navegação principal (header):** Serviços · Galeria · Sobre · Contato · botão **Agendar**.
**Rodapé:** endereço, horários, Instagram, WhatsApp, Políticas, link discreto "Área da profissional".
**Mobile:** header com logo + botão "Agendar"; menu em gaveta; **barra fixa inferior "Agendar horário"** em todas as páginas públicas, exceto no próprio fluxo de agendamento.

---

## 1. Home `/`
- **Objetivo:** apresentar a marca em 5 segundos e levar ao agendamento.
- **Seções:** (1) Hero — título com slogan, retrato da Olívia em máscara amêndoa, botões; (2) Serviços em destaque (até 4, por categoria); (3) Galeria — faixa com 6 a 8 fotos; (4) Sobre — foto do estúdio + texto curto da profissional; (5) Como funciona — 3 passos do agendamento + aviso do sinal; (6) Avaliações (somente quando houver avaliações reais aprovadas); (7) Localização e horários; (8) CTA final.
- **Componentes:** Header, HeroAmendoa, ServiceCard, GalleryStrip, StepList, InfoBlock (endereço/horário), Footer.
- **Botões:** "Agendar horário" (primário), "Ver serviços" (secundário), "Ver galeria" (link).
- **Mobile:** hero empilhado (texto → foto); serviços em carrossel horizontal com indicação de rolagem; galeria em grade 2 colunas.

## 2. Serviços `/servicos`
- **Objetivo:** permitir comparar serviços, preço e duração.
- **Seções:** título; filtro por categoria (chips); lista agrupada por categoria; aviso "valores podem variar conforme o modelo".
- **Componentes:** CategoryChips, ServiceRow (nome, descrição curta, duração, "a partir de R$"), EmptyState.
- **Botões:** "Agendar" em cada serviço (leva ao fluxo com o serviço já escolhido); "Detalhes".
- **Mobile:** chips roláveis no topo e fixos ao rolar; linhas em vez de cards, para leitura rápida.

## 3. Detalhe do serviço `/servicos/:slug`
- **Objetivo:** tirar dúvidas e converter.
- **Seções:** galeria do serviço; descrição; duração; preço; o que inclui; cuidados/manutenção; "Remoção de aplicação anterior" (regra do protocolo); serviços relacionados.
- **Botões:** "Agendar este serviço" (primário), "Voltar aos serviços".
- **Mobile:** fotos em carrossel no topo; botão fixo inferior com preço + "Agendar".

## 4. Galeria `/galeria`
- **Objetivo:** prova visual do trabalho.
- **Seções:** filtros por categoria/estilo (francesinha, nail art, cor sólida, cromado…); grade; visualizador (lightbox).
- **Componentes:** FilterChips, MasonryGrid, Lightbox (com legenda e serviço vinculado).
- **Botões:** "Quero este estilo" no lightbox (abre o agendamento com o serviço e a foto anexada como referência).
- **Mobile:** grade 2 colunas; lightbox em tela cheia com deslizar.

## 5. Sobre `/sobre`
- **Objetivo:** criar confiança e conexão pessoal.
- **Seções:** retrato e história (texto da proprietária); o estúdio (fotos do espaço); valores/cuidados de biossegurança (somente o que a proprietária confirmar); CTA.
- **Mobile:** retrato no topo, texto em blocos curtos.

## 6. Agendamento `/agendar`
- **Objetivo:** concluir uma solicitação sem atrito, em até 5 etapas.
- **Etapas:** (1) Serviço(s) → (2) Profissional *(só aparece se houver mais de uma)* → (3) Data → (4) Horário → (5) Seus dados + aceite das políticas → Revisão.
- **Componentes:** Stepper amêndoa, ServicePicker, Calendar, TimeSlotGrid, Form, SummaryCard (sempre visível no desktop, recolhível no mobile).
- **Botões:** "Continuar", "Voltar", "Confirmar solicitação".
- **Mobile:** uma etapa por tela; resumo como barra inferior expansível com total e duração.
- Detalhes em [07-fluxo-agendamento.md](07-fluxo-agendamento.md).

## 7. Confirmação `/agendamento/:codigo`
- **Objetivo:** dar segurança e orientar o pagamento do sinal.
- **Seções:** status ("Solicitação recebida — aguardando sinal"); resumo (serviço, data, hora, duração, valor, endereço); instruções do sinal (valor, chave PIX, prazo); botões; lembretes das regras (tolerância de 15 min, remarcação 24 h).
- **Botões:** "Copiar chave PIX", "Enviar comprovante pelo WhatsApp", "Adicionar à agenda" (.ics), "Como chegar", "Remarcar ou cancelar".
- **Mobile:** botões grandes empilhados; código do agendamento em destaque.

## 8. Contato `/contato`
- **Objetivo:** canais diretos e localização.
- **Seções:** WhatsApp, Instagram, endereço com pontos de referência, mapa, horários.
- **Botões:** "Chamar no WhatsApp", "Abrir no mapa", "Agendar online".
- Sem formulário de contato no MVP (o WhatsApp é o canal natural do negócio) — a confirmar.

## 9. Políticas `/politicas`
- **Objetivo:** deixar as regras claras e aceitas antes do agendamento.
- **Seções (do protocolo confirmado):** sinal (R$ 30,00, abatido no dia, não reembolsável em desistência/cancelamento/ausência); tolerância de 15 min; remarcação com 24 h; remoção de aplicação anterior; informar o modelo desejado; formas de pagamento e taxa do cartão; não realiza fiado; privacidade (LGPD) e uso de dados.
- **Componentes:** Accordion, InfoBlock.
- **Mobile:** acordeão com âncoras.

## Páginas de sistema
- 404 com atalhos para Serviços e Agendar.
- Página de manutenção/agenda fechada (quando a profissional fecha a agenda online).
