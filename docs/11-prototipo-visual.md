# 11 — Protótipo visual (Fase 2)

> Numeração pedida na Fase 2. Fica ao lado de [11-pendencias-e-duvidas.md](11-pendencias-e-duvidas.md), da Fase 1. Sugestão: renomear as pendências para `12-` quando a Fase 2 for aprovada.

## 1. O que é
Um **frontend navegável** em `frontend/` (Next.js 16 + React 19 + TypeScript + Tailwind CSS v4 + Lucide + Motion). Ele usa **dados fictícios** (`frontend/src/lib/mock.ts`) e **não tem backend**:
- Uma faixa no topo de todas as páginas avisa que preços, horários, clientes e depoimentos são fictícios.
- Botões de ações que ainda não existem (salvar, confirmar sinal, copiar PIX, WhatsApp…) mostram o aviso **"Protótipo visual — será funcional na Fase 3. Nada foi gravado."** Nada simula uma gravação.
- O login não valida credenciais. "Confirmar solicitação" apenas leva à tela de confirmação, que avisa que nenhuma reserva foi criada.
- As regras exibidas (sinal de R$ 30, tolerância de 15 min, remarcação com 24 h, formas de pagamento, endereço) são as **confirmadas** no protocolo do Instagram.

### Como abrir
```powershell
npm --prefix frontend install
```
```powershell
npm --prefix frontend run dev
```
Depois, abra http://localhost:3000. Também há `.claude/launch.json`, com a configuração "frontend".

## 2. Telas e rotas

### Site público
| # | Tela | Rota |
|---|---|---|
| 1 | Home | `/` |
| 2 | Catálogo de serviços | `/servicos` |
| 3 | Detalhe do serviço | `/servicos/[slug]` (6 serviços pré-gerados) |
| 4 | Galeria de trabalhos | `/galeria` (lightbox + estado vazio em "Pés") |
| 5 | Sobre o estúdio | `/sobre` |
| 6 | Agendamento — serviço | `/agendar` (etapa 1; `?servico=slug` já pré-seleciona) |
| 7 | Seleção de data e horário | `/agendar`, etapa 3 (etapa 2 = profissional) |
| 8 | Formulário da cliente | `/agendar`, etapa 4 (validação de nome, WhatsApp e aceite) |
| 9 | Confirmação | `/agendamento/confirmacao` |
| 10 | Contato + políticas | `/contato` (políticas em acordeão, âncora `#politicas`) |

### Painel administrativo
| # | Tela | Rota |
|---|---|---|
| 1 | Login | `/painel/login` |
| 2 | Dashboard | `/painel` |
| 3 | Calendário (dia/semana/mês + modal de bloqueio) | `/painel/calendario` |
| 4 | Gestão de agendamentos (filtros, busca, ações, modal "Novo") | `/painel/agendamentos` (`#novo` abre o modal) |
| 5 | Serviços (tabela + modal de edição) | `/painel/servicos` |
| 6 | Categorias | `/painel/categorias` |
| 7 | Clientes (ficha em modal com abas) | `/painel/clientes` |
| 8 | Profissionais (perfil, jornada, estado vazio de equipe) | `/painel/profissionais` |
| 9 | Galeria (upload, destaque, ocultar) | `/painel/galeria` |
| 10 | Financeiro | `/painel/financeiro` |
| 11 | Relatórios | `/painel/relatorios` |
| 12 | Configurações (5 seções) | `/painel/configuracoes` |

**Extra:** `/design-system`, a página viva com cores, tipografia, botões, campos, badges, alertas, notificação, modal, dropdown, cards, tabela, calendário, carregando e vazio.

## 3. Decisões de design
1. **Editorial em vez de "salão":** serifa Bodoni grande, seções numeradas, serviços em lista, muito respiro. Nenhuma grade de três cards com ícone.
2. **Retrato real no hero:** a única foto real disponível (Olívia no estúdio) virou a peça central, dentro da forma amêndoa.
3. **Rosa contido:** Ameixa só para ação e seleção, Rosé para links e palavras em itálico, Champanhe em filetes. O Blush ficou quase só nos espaços de foto.
4. **Agendamento "sem surpresas":** preço e duração aparecem em cada serviço, no resumo e na barra móvel. A data mostra só dias com vaga, e os horários já consideram a duração total. "Remover aplicação anterior" soma tempo e valor automaticamente (regra do protocolo).
5. **Etapa Profissional mantida** para validar o desenho. Na implementação ela será pulada enquanto houver uma só profissional.
6. **Painel pensado para o celular:** barra inferior com "Novo" no centro, tabelas que viram cartões, modais em *bottom sheet* e calendário abrindo na visão Dia.
7. **Honestidade de conteúdo:** depoimentos, fotos, preços e clientes aparecem como espaços ou exemplos rotulados. Nada foi inventado como se fosse real.
8. **Acessibilidade:** link "pular para o conteúdo", foco visível em tudo, alvos de 44 px, rótulos sempre visíveis, erros ligados aos campos, calendário navegável por setas, `prefers-reduced-motion`.

## 4. Verificação feita
- `next build` sem erros (30 rotas estáticas) e `eslint` limpo.
- Inspeção visual no navegador: Home, Serviço, Agendamento, Dashboard, Calendário e Agendamentos em **1440 px**, **768 px** e **375 px**.
- Checagem automática de **rolagem horizontal** nas 21 rotas em 360, 768, 1024 e 1440 px. Corrigidos: grade da galeria da Home, cartões de indicador e gráficos do painel no mobile.
- Fluxo de agendamento percorrido no mobile: serviço → profissional → data → horários.
- **Não feito:** teste com leitor de tela, medição formal de contraste com ferramenta, Lighthouse e teste em aparelho físico.

## 5. Pendências
| Pendência | Responsável |
|---|---|
| Logotipo vetorial (hoje há um substituto provisório em Bodoni itálico) | Proprietária |
| Fotos reais: portfólio (20–30), estúdio e detalhes dos serviços | Proprietária (ou autorizar o uso das fotos do Instagram) |
| Autorização para usar o retrato do Instagram no site | Proprietária |
| Serviços, preços e durações reais | Proprietária |
| Depoimentos reais com autorização | Proprietária |
| WhatsApp, cidade/UF, horário regular, chave PIX (preferir aleatória/CNPJ) | Proprietária |
| Texto do "Sobre" | Proprietária |
| Mapa (incorporar Google Maps ou link) | Fase 3 |
| Renomear `11-pendencias-e-duvidas.md` para `12-` | Após aprovação |
| Medir contraste com ferramenta, rodar Lighthouse e axe | Fase 3 (QA) |

## 6. Próxima etapa recomendada
1. A proprietária revisa o protótipo (de preferência no celular) e envia o conteúdo real das pendências de prioridade A.
2. Ajustes visuais a partir dessa revisão, trocando os espaços de foto pelas fotos reais.
3. **Fase 3** (somente com autorização): backend Django + DRF + PostgreSQL conforme [09-arquitetura-tecnica.md](09-arquitetura-tecnica.md), começando pelo motor de agenda. Depois, ligar este frontend à API, substituindo `mock.ts` e os avisos de protótipo.
