# 05 — Design system "Pérola & Ameixa"

Tokens pensados para virar variáveis CSS + tema do Tailwind na implementação. Fundamentos de marca em [02-identidade-visual.md](02-identidade-visual.md).

## 1. Cores (tokens)
```css
--color-bg: #FBF7F4;        /* Pérola */
--color-surface: #FFFFFF;   /* Porcelana */
--color-surface-2: #F1E8E1; /* Areia */
--color-text: #2E1F31;      /* Ameixa noite */
--color-text-muted: #6B5A6E;
--color-primary: #5B3A63;   /* Ameixa — ação principal */
--color-primary-hover: #482C4F;
--color-on-primary: #FBF7F4;
--color-accent: #A8566B;    /* Rosé */
--color-blush: #EFD3D2;
--color-lavender: #E7DDF0;
--color-gold: #B8966A;      /* só decoração */
--color-border: #E4D9D2;
--color-success: #3F7A5A;  --color-warning: #9A6510;  --color-danger: #B3261E;
--color-focus: #5B3A63;
```
Contraste: texto `#2E1F31` e `#6B5A6E` sobre Pérola passam AA; Rosé (4,7:1) apenas para links e destaques; Champanhe nunca em texto abaixo de 24 px. **A validar com ferramenta na implementação.**

**Painel:** mesmo sistema, com fundo `--color-surface-2` mais neutro e mais densidade. Cores de status da agenda: aguardando sinal (Âmbar sobre `#FBEFD9`), confirmado (Sálvia sobre `#E3F0E8`), concluído (Ameixa suave), cancelado/falta (Granada sobre `#F8E1DF`), bloqueio (hachura cinza).

## 2. Tipografia
| Token | Fonte | Tamanho/linha (mobile → desktop) | Uso |
|---|---|---|---|
| display | Bodoni Moda 500 | 40/44 → 72/76 | Título do hero |
| h1 | Bodoni Moda 500 | 32/38 → 48/56 | Título de página |
| h2 | Bodoni Moda 500 | 26/32 → 36/44 | Seções |
| h3 | Manrope 600 | 18/26 → 20/28 | Títulos de card |
| body | Manrope 400 | 16/26 | Texto |
| small | Manrope 500 | 14/20 | Meta, legenda |
| overline | Manrope 600, caixa-alta, +12% espaçamento | 12/16 | Rótulos ("NAIL DESIGNER") |
| num | Manrope 600, `tabular-nums` | — | Horários, preços |

Escala fluida com `clamp()`. Itálico Bodoni em Rosé para uma única palavra de destaque por título.

## 3. Espaçamento (base 4)
`0 · 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128` px.
- Entre seções: 96 desktop / 64 mobile.
- Margem lateral: 24 mobile / 48 tablet / auto (container 1200) desktop.

## 4. Bordas e raios
| Token | Valor | Uso |
|---|---|---|
| radius-sm | 8 px | Campos, chips |
| radius-md | 16 px | Cards |
| radius-pill | 999 px | Botões, chips de horário |
| radius-almond | `50% 50% 46% 46% / 62% 62% 38% 38%` | Máscara amêndoa (fotos, retrato, marcador) |
| border | 1 px `--color-border` | Divisórias e cards |

Raios **não** iguais em tudo: botões são pílula, cards são suaves, fotos de destaque são amêndoa, tabelas do painel são retas.

## 5. Sombras
Uso econômico; a hierarquia vem de espaço e borda.
- `shadow-1`: `0 1px 2px rgb(46 31 49 / .06)` — cards em repouso.
- `shadow-2`: `0 8px 24px -8px rgb(46 31 49 / .18)` — hover de card, gavetas, popovers.
- `shadow-focus`: `0 0 0 3px #FBF7F4, 0 0 0 5px #5B3A63` — anel de foco.

## 6. Botões
| Variante | Visual | Uso |
|---|---|---|
| Primário | Fundo Ameixa, texto Pérola, pílula, 48 px de altura | Uma ação principal por tela |
| Secundário | Contorno Ameixa 1,5 px, texto Ameixa | Ações de apoio |
| Texto | Rosé com sublinhado no hover + seta → | "Ver todos" |
| Perigo | Contorno/fundo Granada | Cancelar agendamento, excluir |
| Ícone | 44×44 mínimo, rótulo acessível | Painel |

Estados: normal, hover (escurece 8% / seta desloca 2 px), foco (anel), ativo (escala .98), desabilitado (40% opacidade, sem cursor), carregando (spinner + texto "Confirmando…", largura fixa).

## 7. Campos
- Altura 48 px, raio 8, borda 1 px, rótulo **sempre visível** acima (sem placeholder como rótulo).
- Texto de ajuda abaixo; erro em Granada com ícone e mensagem específica ("Informe um WhatsApp com DDD").
- Máscara de telefone BR; `inputmode="tel"`, `autocomplete="tel"`, `autocomplete="name"`.
- Checkbox/radio 24 px com área de toque de 44 px.
- Chip de horário: pílula 44 px; estados disponível (contorno), selecionado (Ameixa cheio), indisponível (riscado, não focável).

## 8. Cards
- **ServiceCard:** foto 3:4 no topo, nome (h3), duração · preço (num), link "Agendar". Sem ícone decorativo.
- **ServiceRow:** versão em linha para o catálogo (mais escaneável).
- **SummaryCard:** fundo Porcelana, filete Champanhe no topo.
- **StatCard (painel):** rótulo small, valor grande num, variação opcional.
- **AppointmentItem (painel):** barra de cor do status à esquerda, hora, cliente, serviço, ações rápidas.

## 9. Ícones
Lucide, traço 1,5 px, 20 px (interface) / 24 px (navegação). Conjunto previsto: `calendar`, `clock`, `map-pin`, `phone`, `instagram`*, `sparkles` (uso pontual), `scissors`… Ícone sempre acompanhado de texto ou `aria-label`.
*Ícones de marca de terceiros conforme diretrizes da marca.

## 10. Animações
| Token | Valor | Uso |
|---|---|---|
| dur-fast | 150 ms | Hover, foco |
| dur-base | 250 ms | Abrir gaveta, trocar etapa |
| dur-slow | 450 ms | Entrada de seções |
| ease-out | `cubic-bezier(.2,.8,.2,1)` | Padrão |

- Entrada de seções: fade + 12 px de deslocamento, uma vez.
- Máscara amêndoa do hero: leve "respiro" de escala (1 → 1.02) no carregamento.
- Troca de etapa do agendamento: deslize lateral curto.
- Confirmação: o ◇ se desenha (traço) e o ✓ aparece.
- `prefers-reduced-motion`: tudo vira fade simples ou nenhuma animação.

## 11. Layout
**Desktop (≥1024):** container 1200 px, grade 12 colunas, gutter 24. Hero 7/5 colunas (texto/foto). Agendamento 8/4 (etapas/resumo fixo). Painel: barra lateral 248 px + conteúdo fluido.

**Tablet (768–1023):** grade 8 colunas; painel com barra lateral recolhida (ícones).

**Mobile (<768, base 360):** grade 4 colunas, margem 24; barra fixa inferior de ação; navegação em gaveta; painel com barra inferior de 5 itens; tabelas viram listas de cartões.

Pontos de verificação obrigatórios: 360, 768, 1024, 1440 px.

## 12. Acessibilidade (mínimo)
WCAG 2.2 AA; navegação completa por teclado; foco visível; alvos ≥ 44 px; textos alternativos nas fotos da galeria; mensagens de erro ligadas aos campos (`aria-describedby`); calendário navegável por setas; idioma `pt-BR`.

## 13. Componentes reutilizáveis (inventário)
Público: Header, MobileNav, StickyCTA, Footer, HeroAmendoa, ServiceCard, ServiceRow, CategoryChips, GalleryGrid, Lightbox, Stepper, Calendar, TimeSlotGrid, SummaryCard, Field, Checkbox, Button, Accordion, InfoBlock, EmptyState, Toast.
Painel: Sidebar, BottomTabBar, StatCard, DataTable/ListCards, Drawer, AgendaView (dia/semana/mês), StatusBadge, ConfirmDialog, Filters, ImageUploader, Chart (barras simples).

---

## 14. Fase 2 — implementação no protótipo

Os tokens agora existem em código: `frontend/src/app/globals.css` (bloco `@theme` do Tailwind v4). A página viva com todos os componentes fica em **`/design-system`**.

### Tokens adicionados ou ajustados
| Token | Valor | Motivo |
|---|---|---|
| `mist` | `#F7F3F0` | Fundo do painel (mais neutro que Pérola) |
| `ink-soft` | `#8F8191` | Texto terciário: placeholders, rótulos de eixo e itens desabilitados. **Não usar em texto essencial** |
| `warning` | `#8A5A0C` | Escurecido em relação ao `#9A6510` para melhorar o contraste sobre `warning-bg` |
| `success-bg`, `warning-bg`, `danger-bg` | `#E3F0E8`, `#FBEFD9`, `#F8E1DF` | Fundos dos badges e alertas |
| `--shadow-soft`, `--shadow-lift` | ver CSS | Repouso e elevação (modais, menus, toasts) |
| `.eyebrow` | 12/16, 600, +0,16em, caixa-alta | Rótulos de seção. Renomeado de "overline", que colidia com o utilitário `overline` do Tailwind |
| `.almond` | raio amêndoa | Assinatura: foto do hero, retratos, etapas, dia selecionado, estados vazios |

### Componentes implementados (`frontend/src/components`)
| Componente | Arquivo | Estados cobertos |
|---|---|---|
| Button / ButtonLink | `ui/button.tsx` | primário, secundário, fantasma, perigo, link, inverso; sm/md/lg; hover, foco, ativo, desabilitado, carregando |
| Field, TextArea, Select | `ui/primitives.tsx` | rótulo visível, opcional, ajuda, erro (`aria-invalid` + `aria-describedby`), desabilitado |
| Check, Switch, Chip | `ui/primitives.tsx` | marcado/desmarcado, `role="switch"`, `aria-pressed` |
| StatusBadge | `ui/primitives.tsx` | aguardando, confirmado, concluído, faltou, cancelado, pendente, pago, retido, ativo, inativo |
| Alert | `ui/primitives.tsx` | info, sucesso, atenção, erro |
| Toast (notificação) | `ui/toast.tsx` | `aria-live`, some sozinho em ~4 s, botão fechar |
| Modal | `ui/primitives.tsx` | `<dialog>` nativo (foco preso, Esc, clique fora); vira *bottom sheet* no mobile |
| Dropdown | `ui/primitives.tsx` | `aria-expanded`, fecha com Esc e clique fora |
| Calendar | `ui/calendar.tsx` | dias com vaga (ponto dourado), sem vaga (riscado), selecionado (amêndoa ameixa), navegação por setas |
| Skeleton, EmptyState | `ui/primitives.tsx` | carregando; vazio com explicação e próxima ação |
| PhotoSlot | `ui/primitives.tsx` | espaço de foto ainda não fornecida, com rótulo honesto |
| Header, MobileNav, StickyCTA, Footer, ProtoBanner | `site/` | menu em tela cheia no mobile; CTA fixo inferior |
| SectionHead, ServiceRow, ArrowLink | `site/section.tsx` | padrão editorial numerado |
| AdminShell (Sidebar, Drawer, BottomTabBar, Header com perfil) | `admin/shell.tsx` | item ativo, badge de contagem |
| PageHeader, Panel, StatCard, BarChart, HBar, DataTable | `admin/kit.tsx` | DataTable vira lista de cartões abaixo de 768 px |

### Movimento
- Biblioteca **Motion** (`motion/react`) só em dois lugares: a transição entre etapas do agendamento (deslize de 24 px, 250 ms) e o desenho do ◇✓ na confirmação.
- Entradas usam a classe `.rise` (CSS). Tudo respeita `prefers-reduced-motion`.

### Responsividade (não é só encolher)
| Área | Desktop | Tablet | Mobile |
|---|---|---|---|
| Site | Hero 7/5, nav no header | Hero 7/5 mais compacto, menu hambúrguer | Retrato antes do título, CTA fixo no rodapé, menu em tela cheia com tipografia grande |
| Agendamento | Etapas + resumo fixo à direita | Resumo vai para a barra inferior | Uma coluna; barra inferior com total, duração, "Ver resumo" e Continuar; preço e duração abaixo do nome do serviço |
| Painel | Sidebar fixa de 248 px | Sidebar vira gaveta | Barra inferior de 5 atalhos com "Novo" central; tabelas viram cartões; modais viram *bottom sheet*; Calendário abre na visão Dia |
