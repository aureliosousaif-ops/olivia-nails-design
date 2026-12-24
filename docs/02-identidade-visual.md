# 02 — Identidade visual

## Parte A — Análise do que existe hoje (Instagram)

### Logotipo (confirmado por foto, sem arquivo original)
- Versão atual (placa do estúdio, out/2026): **"Olívia"** em caligrafia script com um pequeno coração no final do traço, **dourado metálico**; abaixo, **"NAILS DESIGNER"** em versalete serifado espaçado; e o slogan "UNHAS QUE ABRAÇAM A SUA MELHOR VERSÃO" com um coração pequeno.
- Versão anterior (abr/2026): "Olívia" script **preto** + "Nail Designer" em script menor, adesivada na parede.
- Foto de perfil: profissional de jaleco branco com bordado "Olívia Nails Design".
- **Pendência:** não há arquivo vetorial; o site precisará do logo em SVG/PNG transparente fornecido pela proprietária (ou redesenho autorizado).

### Cores observadas
| Ambiente | Cores |
|---|---|
| Estúdio novo | Bege/areia, madeira clara ripada, luz quente âmbar, branco, rosa-blush (tapete de mesa, caderno, caneca), dourado do logo |
| Posts promocionais | Lilás/lavanda claro, roxo-ametista, prata, branco perolado; verde-pinheiro só como decoração sazonal |
| Unhas | Nude/rosado, francesinha azul, perolado/cromado, vinho |

*Os valores hexadecimais abaixo são aproximações a partir das fotos, não uma paleta oficial.*

### Tipografia observada
- Posts: serifa de alto contraste (estilo Didone) com caixa-alta e **letras com floreio** (o "C" de "Calendário", o "F" de "Formas"), combinada com sans-serif fina para o corpo.
- Logo: script caligráfica.

### Estilo fotográfico
- Fotos e reels feitos com celular, close nas mãos, fundo de **pelúcia branca** ou bancada; luz natural/ambiente.
- Retrato da profissional no estúdio (marca pessoal forte).
- Ponto de atenção: a qualidade e a luz variam bastante entre posts. O site deve usar uma **seleção curada** e um tratamento leve e consistente (mesmo enquadramento, mesmo fundo quando possível).

### Tom de voz (confirmado nas legendas)
Carinhoso, próximo, em primeira pessoa, com emojis: "Olá, maravilhosa!", "Sua beleza, meu cuidado e um toque de magia em cada detalhe". Ao mesmo tempo, firme nas regras ("Não realizo atendimentos fiados").

---

## Parte B — Identidade proposta para o site: "Pérola & Ameixa"

### Conceito
Unir os dois mundos que a marca já usa — o **estúdio quente** (blush, areia, dourado) e a **comunicação lilás** (ameixa, lavanda) — numa linguagem só, mais madura e premium, sem parecer template.

**Sensação:** um abraço bem-cuidado — acolhedor, limpo, delicado, confiável.

### Elemento marcante (um só): a forma amêndoa
A unha em formato **amêndoa** vira a assinatura visual do site: máscara das fotos principais, moldura do retrato da profissional, marcador de etapa no agendamento, indicador do dia selecionado no calendário. Ela também conversa com o **arco** já usado no post "Informações de atendimento". Todo o resto fica contido: muito respiro, tipografia elegante, poucas cores.

### Paleta proposta
| Papel | Nome | Hex | Uso |
|---|---|---|---|
| Fundo | Pérola | `#FBF7F4` | Fundo geral |
| Superfície | Porcelana | `#FFFFFF` | Cards, campos |
| Superfície 2 | Areia | `#F1E8E1` | Seções alternadas, rodapé |
| Texto | Ameixa noite | `#2E1F31` | Títulos e texto principal |
| Texto 2 | Ameixa suave | `#6B5A6E` | Texto secundário |
| Primária (ação) | Ameixa | `#5B3A63` | Botão principal, links ativos |
| Destaque | Rosé | `#A8566B` | Links, preço, detalhes (4,7:1 sobre Pérola) |
| Delicado | Blush | `#EFD3D2` | Fundos de destaque, chips, seleção |
| Lavanda | Lavanda | `#E7DDF0` | Fundos de estado "disponível", sazonais |
| Ouro | Champanhe | `#B8966A` | Somente filetes, ícones e logo (não usar em texto pequeno) |
| Sucesso | Sálvia | `#3F7A5A` | Confirmado/pago |
| Alerta | Âmbar | `#9A6510` | Pendente/sinal aguardando |
| Erro | Granada | `#B3261E` | Erros, cancelado |

Regra: a cor **Ameixa** é reservada à ação principal de cada tela ("Agendar"). Rosé e Champanhe nunca competem com ela.

### Tipografia proposta (Google Fonts, licença livre)
| Papel | Fonte | Por quê |
|---|---|---|
| Display / títulos | **Bodoni Moda** (itálico para palavras de destaque) | Mesmo DNA Didone dos posts, com mais elegância |
| Texto / interface | **Manrope** | Legível em telas pequenas, moderna, números tabulares para horários e valores |
| Logo | Arte original da proprietária (imagem) | Não substituir a caligrafia do logo por fonte |

Combinação de assinatura: título em Bodoni Moda com **uma palavra em itálico rosé** — ex.: "Unhas que *abraçam* a sua melhor versão".

### Fotografia (diretriz para a seleção da galeria)
- Proporção 4:5 (galeria) e 3:4 (destaques), recorte centrado nas mãos.
- Fundo neutro (pelúcia branca, bancada clara); evitar fundos poluídos.
- Leve correção para tom quente consistente; nada de filtros pesados que alterem a cor do esmalte.
- Retrato da profissional no estúdio novo (placa dourada ao fundo) como foto principal do hero da Home; fotos de mãos ficam para serviços e galeria.

### Iconografia
Ícones de traço fino (1,5 px), cantos arredondados — biblioteca **Lucide**. Nada de emoji como ícone na interface (emojis ficam para o tom de voz em textos curtos, se a proprietária quiser).

### O que evitar
Gradiente roxo genérico, glitter/brilho digital, fundo preto, excesso de rosa-chiclete, grade de três cards iguais com ícone, fotos de banco de imagens.

---

## Parte C — Fase 2: identidade aplicada no protótipo (24/12/2026)

### Direção editorial premium
O protótipo em `frontend/` aplica a identidade "Pérola & Ameixa" com uma leitura **editorial**, inspirada em marcas de cosmético de luxo e revistas, e não em sites de salão:
- **Títulos grandes em Bodoni Moda** com uma única palavra em itálico rosé por título ("Unhas que *abraçam*…", "Escolha o seu *cuidado*").
- **Seções numeradas** (01 Serviços, 02 Portfólio…) com filete dourado e rótulo em caixa-alta: dão ritmo de revista.
- **Serviços em lista editorial** (número, nome, duração, preço), não em grade de cards com ícone.
- **Fotografia real como protagonista**: o retrato da Olívia no estúdio, com a placa dourada ao fundo, ocupa o hero dentro da forma amêndoa, com um contorno dourado deslocado.
- **Rodapé em Ameixa noite** com a assinatura "Olívia" em itálico e a frase da marca. É o único bloco escuro do site.

### Uso de cor (regra aplicada)
- Pérola e Porcelana em ~85% da área; Areia para alternar seções.
- **Ameixa só na ação principal** (botão "Agendar") e em estados selecionados. O Rosé fica nos links e nas palavras em itálico. Champanhe só aparece em filetes, números e contornos.
- **Blush quase não aparece.** Ficou restrito aos tons dos espaços de foto, atendendo à orientação de não exagerar no rosa.
- Sem degradês decorativos, brilhos ou glitter. A única textura é um brilho suave nos espaços de foto ainda vazios.

### Referências pesquisadas (sem copiar nenhuma)
| Tipo | O que foi aproveitado |
|---|---|
| Templates e estúdios de nail design premium (ex.: listagens Framer/Webflow "Maison Ongle", "Nailora", roundups da Colorlib e HubSpot) | Hero editorial, tipografia serifada, CTA de agendamento sempre visível, foco no trabalho |
| Marcas de cosmético de luxo (estética editorial em geral) | Muito respiro, poucas cores, numeração e filetes finos, foto como peça central |
| Boas práticas de agendamento (Zenoti, Rework, Appy Pie) | Ordem serviço → profissional → horário → dados; preço e duração visíveis desde o início; indicador de progresso; sem obrigar a criar conta |
| Dashboards SaaS modernos (padrões gerais do mercado) | Sidebar agrupada, cabeçalho com busca e perfil, cartões de indicadores, tabelas leves, gavetas e modais |

A pesquisa foi rápida e apoiada sobretudo em listas e blogs de fornecedores. Serve como direção, não como estudo comparativo.

### Pendências de identidade
- Logotipo vetorial: o protótipo usa "Olívia" em Bodoni itálico como **substituto provisório** do logo caligráfico real.
- Fotos reais do portfólio e do estúdio (hoje há só uma foto real, o retrato do hero).
- Aprovação da proprietária para usar a foto do Instagram no site.
