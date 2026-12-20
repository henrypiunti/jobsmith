# Jobsmith

> Fonte única de instruções para assistentes de IA (Claude, Gemini, Codex, Cursor...). `CLAUDE.md` e `GEMINI.md` apenas importam este arquivo: **edite somente aqui.**

**Jobsmith** é o nome do projeto (open source). O nome é em inglês; os textos da interface continuam em pt-BR.

App desktop que centraliza vagas, feito com **Electron + React 19 + TypeScript**, usando electron-vite:

- **Vagas** são criadas pela própria pessoa no app, com o **navegador integrado**: ela abre a página da vaga em qualquer site e salva com o texto da própria página.
- A pessoa **seleciona as vagas que lhe interessam**.
- O **Claude Code** instalado na máquina da pessoa lê o currículo dela (numa pasta local) e a descrição de cada vaga, e gera uma **versão adaptada do currículo** para a vaga, sem inventar experiências e sem sobrescrever o original.

## Regras de trabalho

- **Não crie telas, componentes nem instale dependências sem pedido explícito.** Proponha e pergunte antes.
- Fase atual: **só o front-end**. O backend será integrado depois. Os dados das telas devem passar por uma camada isolada (`src/renderer/src/services/`), para depois trocar a origem dos dados sem mexer nas telas. **Não simule nada**: sem dados fictícios (mock) e sem atrasos artificiais.
- Textos da interface em **português (pt-BR)**.
- **Banco de dados (SQLite) em inglês**: nomes de tabelas, colunas e valores guardados (ex.: `status = 'interested'`). Todo o resto do código fica em português; a conversão entre os dois é feita nos módulos de `src/main/` que acessam o banco.

## Commits

- Siga **Conventional Commits**: `tipo(escopo opcional): descrição`, com a descrição em português, no imperativo e em minúsculas. Exemplos: `feat: adiciona tela de login`, `fix(auth): corrige validação de e-mail`.
- Tipos: `feat`, `fix`, `style`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`.
- **Commits pequenos e separados por assunto**: um commit por mudança lógica.
- **Nunca adicione `Co-Authored-By`** nem qualquer outra linha de coautoria ou assinatura de IA na mensagem do commit ou do PR.
- Só faça commit ou push quando for pedido.

## Estrutura

```
src/main/       processo principal do Electron (janelas, IPC, banco SQLite em banco.ts)
src/preload/    ponte segura main ↔ renderer (`window.api`, tipada em index.d.ts)
src/shared/     tipos compartilhados entre main, preload e renderer (só tipos)
src/renderer/   app React
  src/components/ui/   componentes shadcn (gerados pelo CLI)
  src/components/theme-provider.tsx  tema claro/escuro/sistema (useTheme)
  src/components/theme-toggle.tsx    botão de troca de tema
  src/components/controles-janela.tsx  minimizar, maximizar e fechar no cabeçalho (Windows e Linux)
  src/components/app-sidebar.tsx     sidebar de navegação (abas e tipo `Page`)
  src/components/onboarding/         guia rápido (abre no 1º uso e pelo botão de ajuda)
  src/components/secao.tsx           seção de tela de configurações (título à esquerda)
  src/components/vagas/              lista de triagem (vaga-linha), detalhe (vaga-painel), aviso de desfazer, menu de ações (menu-acoes-vaga, com os diálogos de editar e excluir vaga)
  src/components/adaptacoes/         currículo adaptado e carta: revisões, diálogos, palavras-chave, andamento, aviso global
  src/hooks/                         use-selecao (item selecionado), use-geracoes (adaptações em andamento), use-contagens-por-vaga (versões de currículo e carta), use-desfazer (aviso de desfazer)
  src/pages/                         telas
  src/lib/utils.ts     helper cn()
  src/index.css        tema (variáveis de cor, fonte, raio)
```

Alias `@/` → `src/renderer/src`.

## Comandos

- `npm run dev`: desenvolvimento com atualização automática da tela
- `npm run build`: typecheck + build em `out/`
- `npm run typecheck`: só a checagem do TypeScript
- `npx shadcn@latest add <componente>`: adiciona um componente shadcn

## Padrão de design (obrigatório)

Direção **"bancada de ferreiro"**: o app é uma **ferramenta de trabalho**, não uma landing page. Denso, calmo, com identidade própria. **Evite a "cara de IA"**: o tema de fábrica do shadcn (Inter + slate + azul), o mesmo molde título/subtítulo/botão em toda seção, ícone dentro de quadradinho arredondado em estado vazio, ✨ para "IA", pílulas e cantos muito redondos, gradientes, animação em tudo, textos genéricos ("Boas-vindas ao…", "Vamos lá").

### Base
- **Tailwind CSS v4 + shadcn/ui** (estilo new-york). Use os componentes shadcn antes de criar algo do zero. Não adicione outras bibliotecas de UI nem CSS avulso.
- **Use sempre os tokens do tema** (`bg-background`, `text-foreground`, `bg-primary`, `text-muted-foreground`, `border-border`, `bg-card`...). **Nunca use cores fixas** (`bg-orange-600`, `#bd5524`, `text-gray-500`). As cores são definidas só em `src/renderer/src/index.css`.
- Modo claro, escuro e sistema: controlado pelo `ThemeProvider` (classe `dark` no `<html>`, escolha salva no localStorage). **Toda tela deve funcionar nos dois modos**; usando os tokens isso é automático.

### Cores (paleta "Forja")
- Neutros **quentes**: papel no claro (`background` #fbfaf7, `card` branco) e grafite no escuro (#171413). A sidebar fica um tom abaixo do fundo.
- **Brasa (`primary`: #bd5524 no claro, #ec8a4b no escuro) é a única cor de destaque**, com moderação: ação principal, item ativo (marca lateral, ícone), foco, números de passo. Texto corrido e títulos nunca ficam em `primary`.
- `destructive` só para ações destrutivas e erros. Não crie novas cores de destaque.

### Tipografia
- **IBM Plex Sans** (`font-sans`) para a interface e **IBM Plex Mono** (`font-mono`) para metadados: datas, contagens (`tabular-nums`), URLs, rótulos de ficha.
- Rótulo de ficha: `font-mono text-[11px] uppercase tracking-wider text-muted-foreground` (ex.: CARGO, DESCRIÇÃO).
- Hierarquia por **tamanho e peso**: títulos `font-semibold tracking-tight`; texto secundário `text-sm text-muted-foreground`. Evite `font-bold` e `font-black`.
- Textos diretos, que dizem o que fazer. Não repita na tela o título que já está no cabeçalho.

### Layout
- **Densidade de ferramenta.** Listas em linhas com divisórias (`divide-y`), não um card por item.
- **Triagem (Vagas, Selecionadas):** lista compacta à esquerda e detalhe fixo à direita; a seleção fica na mesma posição quando um item sai da lista (`useSelecao`).
- **Configurações (Perfil, Agentes):** use `<Secao>` (`components/secao.tsx`): título e explicação à esquerda, conteúdo à direita, seções separadas por borda.
- O app tem altura fixa: cada tela rola por dentro. Barras de cabeçalho com `h-12`.
- **Barra de título própria** (Windows e Linux): não há barra do sistema; os botões de minimizar, maximizar e fechar são desenhados pela tela no canto direito do cabeçalho (`components/controles-janela.tsx`, ações em `services/janela.ts`), com as cores do tema. Cabeçalhos do topo usam `arrasta-janela` (arrastam a janela). No macOS fica a barra do sistema.
- Estado vazio: texto curto que diz o próximo passo, com o botão da ação quando houver. Sem ícone decorativo.

### Superfícies e detalhes
- Raio base pequeno (0.375rem): `rounded-md` na maioria das coisas, `rounded-sm` em badges. Nada de `rounded-full` em badge.
- Separe áreas com **bordas finas** ou leve contraste de fundo (`bg-card` sobre `bg-background`, `bg-muted`). No máximo `shadow-sm`, e só no que flutua (avisos, menus).
- Ícones só da **lucide-react**, pequenos (`size-4`) e com função clara. Não use ícones de "IA" (Sparkles, Wand).
- **Exceção: logos de marca** (ex.: Claude) ficam em `src/components/logos/`, como SVG oficial e na cor oficial da marca. Use só para identificar a marca, nunca como ícone de ação. A marca do app é a bigorna (`Anvil`) em `primary` + "jobsmith" em mono.
- Um botão `primary` por área. As demais ações em `outline`, `ghost` ou `secondary`. Botão de salvar fica `outline` até haver o que salvar.

### Movimento
- **Só onde tem significado:** confirmar uma ação (ícone que "estala" com `animate-destacar`), mostrar progresso (`animate-progresso`), tempo para desfazer (`animate-contagem`), troca de conteúdo (fade curto com `animate-aparecer` e `key`). **Não anime a entrada de listas e seções**, nem em sequência.
- Classes prontas em `src/renderer/src/index.css` (bloco `@theme` de movimento): `animate-aparecer`, `animate-surgir` (só para o que flutua, como avisos), `animate-destacar`, `animate-progresso`, `animate-contagem` (defina `animationDuration`). `ease-out-expo` para entradas; saídas mais rápidas, com `ease-in`.
- As entradas usam fill-mode `backwards`: não deixam `transform` no elemento depois (seguro com dnd-kit).
- No navegador integrado, não desloque (translate) a área da página nativa: ela é posicionada pelas medidas da área.
- Duração de até ~300ms. `prefers-reduced-motion` já desliga as animações no `index.css`.

### Teclado
- **Sem atalhos de teclado** no app: todas as ações são feitas por botões, sem dicas de tecla (`<Kbd>`). Ficam só os comportamentos nativos (Tab, Enter e Espaço em botões, Esc fecha diálogos e menus, setas em menus e selects).

### Acessibilidade
- Contraste adequado (os tokens já garantem). Todo elemento interativo com foco visível (`ring`).
- Botões só com ícone precisam de `aria-label`.
