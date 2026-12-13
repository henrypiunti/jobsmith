# Jobsmith

> Fonte única de instruções para assistentes de IA (Claude, Gemini, Codex, Cursor...). `CLAUDE.md` e `GEMINI.md` apenas importam este arquivo: **edite somente aqui.**

**Jobsmith** é o nome do projeto (open source). O nome é em inglês; os textos da interface continuam em pt-BR.

App desktop que centraliza vagas, feito com **Electron + React 19 + TypeScript**, usando electron-vite:

- **Vagas** chegam por integrações com APIs ou são criadas pela própria pessoa no app, com o **navegador integrado**, quando não há API.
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
  src/components/app-sidebar.tsx     sidebar de navegação (abas e tipo `Page`)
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

Estilo **moderno e minimalista**. Toda tela ou componente novo deve seguir:

### Base
- **Tailwind CSS v4 + shadcn/ui** (estilo new-york). Use os componentes shadcn antes de criar algo do zero. Não adicione outras bibliotecas de UI nem CSS avulso.
- **Use sempre os tokens do tema** (`bg-background`, `text-foreground`, `bg-primary`, `text-muted-foreground`, `border-border`, `bg-card`...). **Nunca use cores fixas** (`bg-blue-600`, `#2563EB`, `text-gray-500`). As cores são definidas só em `src/renderer/src/index.css`.
- Modo claro, escuro e sistema: controlado pelo `ThemeProvider` (classe `dark` no `<html>`, escolha salva no localStorage). **Toda tela deve funcionar nos dois modos**; usando os tokens isso é automático. Telas principais devem ter acesso ao `<ThemeToggle />`.

### Cores
- Interface em **tons neutros frios** (branco, cinzas levemente azulados da escala *slate*, quase preto). Paleta "Aço".
- **Azul-aço (`primary`: #2563EB no claro, #60A5FA no escuro) é a única cor de destaque**, usada com moderação: ação principal, links, item ativo, foco.
- `destructive` só para ações destrutivas e erros. Não crie novas cores de destaque.

### Tipografia
- Fonte **Inter** (local, `font-sans`, já aplicada no body).
- Hierarquia por **tamanho e peso**, não por cor: títulos `font-semibold tracking-tight`; texto secundário `text-sm text-muted-foreground`.
- Evite `font-bold` e `font-black`. Prefira `font-medium` / `font-semibold`.

### Layout e espaçamento
- **Muito espaço em branco.** Use espaçamentos generosos e consistentes (escala do Tailwind: `gap-4`, `gap-6`, `p-6`, `p-8`).
- Conteúdo com largura máxima (ex.: `max-w-6xl mx-auto`) e alinhamento consistente.
- Cantos arredondados pelos tokens de raio (`rounded-md`, `rounded-lg`, `rounded-xl`). O raio base é 0.75rem.

### Superfícies e detalhes
- Separe áreas com **bordas finas (`border`)** ou leve contraste de fundo (`bg-muted`), não com sombras fortes. No máximo `shadow-sm`.
- Sem gradientes, sem excesso de ícones ou decoração. Ícones só da **lucide-react**, pequenos (`size-4`) e com função clara.
- **Exceção: logos de marca** (ex.: Claude) ficam em `src/components/logos/`, como SVG oficial e na cor oficial da marca. Use só para identificar a marca, nunca como ícone de ação.
- Animações discretas e curtas (transições de hover e foco). Nada chamativo.
- Um botão de ação principal (`primary`) por área. As demais ações em `variant="outline"`, `"ghost"` ou `"secondary"`.

### Acessibilidade
- Contraste adequado (os tokens já garantem). Todo elemento interativo com foco visível (`ring`).
- Botões só com ícone precisam de `aria-label`.
