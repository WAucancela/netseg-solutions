---
name: reference-superpowers-plugin
description: "Plugin Superpowers (método de desarrollo: brainstorming, planes, TDD, depuración sistemática) instalado a nivel usuario desde el marketplace oficial"
metadata:
  node_type: memory
  type: reference
  originSessionId: 7f2dd128-1ff1-40ee-8098-c43ed3b0e4c1
  modified: 2026-11-11T21:17:12.019Z
---

El plugin `superpowers` (https://github.com/obra/superpowers, MIT) está instalado a nivel usuario desde el marketplace oficial de Anthropic: `superpowers@claude-plugins-official`, versión 7.0.0 (instalado el 2026-11-11 con `claude plugin install superpowers@claude-plugins-official --scope user`).

El usuario lo pidió tras mi recomendación como skill general para lógica, arquitectura y programación en todos sus proyectos ([[project-smarturb]], [[project-quintal-market]], [[project-finance-app-stores]]). Complementa a [[reference-security-audit-skill]] y [[reference-ui-ux-pro-max-skill]].

**Cómo aplicar:** sus skills aparecen con prefijo `superpowers:` (brainstorming, writing-plans, executing-plans, test-driven-development, systematic-debugging, verification-before-completion, requesting-code-review, subagent-driven-development, using-git-worktrees, etc.). Trae un hook de SessionStart que inyecta la skill `using-superpowers` al iniciar cada sesión. Se actualiza con `claude plugin update superpowers@claude-plugins-official`; se quita con `claude plugin uninstall`.

Las skills de stack que recomendé como complemento ya están instaladas: ver [[reference-stack-skills-react-postgres]]. **Pendiente ofrecido y no hecho:** generar un `CLAUDE.md` con `/init` en cada repo.
