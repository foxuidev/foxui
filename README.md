English | [O'zbekcha](README.uz.md)

# FoxUI — Free Core

Brand-agnostic web design system built for AI agents and modern web apps. This package is **free and open-source (MIT)**: design tokens, light/dark color themes, 291 components with zero-dependency JS behaviors, guard CLI, and a local MCP server (`npx -y foxuidev mcp` — includes all free components in this package).

## Quick Start

```bash
npm i foxuidev
npx foxuidev init
npx foxuidev list   # list free components
```

```css
@import "foxuidev";
```

Generate a full theme (neutral + brand scale + pastels + light/dark AA contrast) from your brand color:

```bash
npx foxuidev theme --brand "#2563EB"
```

## Local MCP Server (Free Core)

Connect any MCP-compatible AI client (Claude, Cursor, VS Code, Windsurf, Codex, Gemini CLI):

```bash
npx -y foxuidev mcp
```

## Pro (foxui.dev)

**Pro** adds 15 complex data & workspace widgets (`board`, `datagrid`, `editor`, `flowchart`, `gantt`, `globe`, `globus`, `graph`, `imagecrop`, `import`, `orgchart`, `schedule`, `signature`, `treegrid`, `virtuallist`), ready-made application templates (CRM, admin, finance, tasks, LMS), brand-inspired themes, hosted Pro MCP, and weekly updates: https://foxui.dev/narxlar/

Icons: Phosphor Icons 2.1.1 (MIT — `LICENSE-phosphor.txt`).
