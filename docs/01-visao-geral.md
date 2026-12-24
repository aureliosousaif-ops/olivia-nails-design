# 01 — Visão geral do projeto

> Fase 1 — Planejamento. Nada aqui é implementação definitiva.
> Data: 24/12/2026. Fonte da pesquisa: perfil público [@olivia_nailsdesign](https://www.instagram.com/olivia_nailsdesign) (acesso sem login).

## 1. O negócio

**Olívia Nails Design** é um estúdio de nail design com atendimento individual, agendado com antecedência. A comunicação no Instagram é feita em primeira pessoa pela profissional ("Será um prazer recebê-la em meu espaço"), o que indica um negócio de **uma profissional**, com relação próxima e afetiva com as clientes.

## 2. Pesquisa — o que foi confirmado

| Item | Informação confirmada | Onde |
|---|---|---|
| Nome comercial | "Olívia Nails Design" (legenda); placa do estúdio: "Olívia — Nails Designer" | Legenda de 04/11/2026; foto do estúdio |
| Bio | "Nails Design 💅🏼" | Perfil |
| Seguidores | 303 seguidores, 320 seguindo (em 24/12/2026) | Perfil |
| Slogan | "Unhas que abraçam a sua melhor versão" (placa do estúdio) | Post de 09/10/2026 |
| Assinatura de legenda | "Sua beleza, meu cuidado e um toque de magia em cada detalhe!" | Legenda de 04/11/2026 |
| Nome da profissional | "Olivia Rodrigues" aparece no cabeçalho do post de protocolo | Post de 04/11/2026 |
| Tolerância de atraso | 15 minutos; depois disso o horário é cancelado | Protocolo de atendimento |
| Sinal | R$ 30,00 para confirmar o horário, abatido do valor total no dia | Protocolo |
| Sinal não reembolsável | Em desistência, cancelamento ou ausência | Protocolo |
| Remarcação | Pedido com no mínimo 24 h de antecedência, sujeito à disponibilidade | Protocolo |
| Remoção de aplicação anterior | Deve ser informada com antecedência para reservar o tempo necessário | Protocolo |
| Informação prévia | Cliente deve informar o procedimento e o modelo/formato desejado ao agendar | Protocolo |
| Fiado | "Não realizo atendimentos fiados" | Protocolo |
| Formas de pagamento | Dinheiro (levar troco), cartão de débito/crédito (com taxa da maquininha repassada), PIX | Protocolo |
| Horário (dezembro/2026) | 01–18/12: 08h–21h · 19–30/12: 08h–20h · 24/12: 08h–17h; domingos e 31/12 sem atendimento | Calendário do protocolo |
| Endereço | Rua 01 esquina com a Rua 13, nº 55, em frente ao Campo da Trimil, próximo ao Colégio Integral Rita Andrade, Setor Jardim América | Protocolo |
| Agendamento atual | "Entre em contato e reserve seu horário" (sem canal especificado no texto público) | Legenda |
| Serviços vistos nas fotos | Unhas em gel/alongamento, francesinha colorida, nail art com pedrarias, esmaltação em cor sólida (vinho), efeito cromado/perolado | Reels e fotos |
| Parceria | Post colaborativo com @oliviaarrudalash ("Olívia Arruda \| Lash") — extensão de cílios | Grade do perfil |

## 3. O que NÃO foi confirmado (depende da proprietária)

Lista completa e priorizada em [11-pendencias-e-duvidas.md](11-pendencias-e-duvidas.md). Principais: tabela de serviços e preços, duração de cada serviço, cidade/UF, WhatsApp, horário regular (fora de dezembro), se há outras profissionais, se a parceria de cílios entra no site, arquivo vetorial do logotipo.

## 4. Público-alvo aparente

- Mulheres que buscam unhas bem-feitas, delicadas e com personalidade, para o dia a dia e datas especiais ("unhas impecáveis para as festas").
- Clientes de bairro/região (endereço por referências locais: "em frente ao campo", "próximo ao colégio").
- Valorizam autocuidado e acolhimento ("seu momento de autocuidado merece ser especial").

*Faixa etária, renda e ticket médio não são informados — inferência a validar.*

## 5. Posicionamento

Atendimento **acolhedor, pessoal e organizado**: tom carinhoso ("Olá, maravilhosa!"), regras claras e profissionais (sinal, tolerância, protocolo mensal). A evolução do estúdio — de uma bancada simples (abr/2026) para um espaço com painel ripado, iluminação quente e logotipo dourado (out/2026) — mostra uma marca em **ascensão para o segmento premium acessível**.

## 6. Objetivos da plataforma

1. **Agendamento online 24 h** com sinal, substituindo a troca manual de mensagens.
2. **Vitrine profissional** (serviços, galeria, regras) que transmita o novo patamar do estúdio.
3. **Painel administrativo** simples, usado principalmente no celular: agenda, clientes, serviços, financeiro.
4. **Reduzir faltas e atrasos** com confirmação, lembretes e políticas aceitas no ato do agendamento.

## 7. Escopo — MVP x evolução

| MVP (v1) | Evolução (v2+) |
|---|---|
| Site público, catálogo, galeria, políticas | Avaliações publicadas no site |
| Agendamento com regras de duração, intervalo e bloqueio | Lista de espera para horários |
| Sinal via PIX com confirmação manual no painel | PIX automático (gateway com webhook) |
| Painel: agenda, calendário, serviços, categorias, clientes, galeria | Pacotes/manutenção recorrente, fidelidade |
| Financeiro básico (receitas, despesas, resumo do mês) | Relatórios avançados, exportação |
| Notificação por e-mail + link de WhatsApp | Lembretes automáticos por WhatsApp (API oficial) |
| Uma profissional (estrutura pronta para várias) | Várias profissionais e comissões |

## 8. Mapa dos documentos

| Doc | Conteúdo |
|---|---|
| [02](02-identidade-visual.md) | Análise da identidade atual e identidade proposta |
| [03](03-mapa-do-site.md) | Mapa de navegação e detalhamento das páginas |
| [04](04-wireframes.md) | Wireframes das telas públicas e do painel |
| [05](05-design-system.md) | Tokens, componentes e layout |
| [06](06-painel-administrativo.md) | Módulos, permissões e relações |
| [07](07-fluxo-agendamento.md) | Fluxo completo e regras de agenda |
| [08](08-modelagem-banco.md) | Entidades e diagrama ER |
| [09](09-arquitetura-tecnica.md) | Stack, diretórios, APIs, segurança, hospedagem, testes |
| [10](10-plano-de-implementacao.md) | Fases, agentes e ordem de execução |
| [11](11-pendencias-e-duvidas.md) | O que a proprietária precisa confirmar |
| [prototipo/index.html](prototipo/index.html) | Protótipo visual descartável (Home + design system) |
