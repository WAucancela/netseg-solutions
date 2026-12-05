---
name: reference-ui-ux-pro-max-skill
description: "Skill ui-ux-pro-max (diseño UI/UX) instalada a nivel usuario; usarla al diseñar, construir o revisar interfaces en cualquier proyecto"
metadata:
  node_type: memory
  type: reference
  originSessionId: 7f2dd128-1ff1-40ee-8098-c43ed3b0e4c1
  modified: 2026-11-11T21:08:37.317Z
---

La skill `ui-ux-pro-max` (https://github.com/nextlevelbuilder/ui-ux-pro-max-skill, MIT, v2.15.0) está instalada a nivel usuario en `~/.claude/skills/ui-ux-pro-max/` (instalada el 2026-11-11 desde el commit 6ae86f6, copia manual de `.claude/skills/ui-ux-pro-max` del repo). El usuario la llama "ui-ux-design-pro" / "iu-ix-design-pro".

Instalada junto con [[reference-security-audit-skill]] para usarla en futuros proyectos (p. ej. [[project-smarturb]], [[project-quintal-market]], [[project-finance-app-stores]]).

**Cómo aplicar:** al diseñar o revisar UI (páginas, componentes, paletas, tipografía, accesibilidad), invocar la skill y usar su buscador: `python "C:/Users/waucancela/.claude/skills/ui-ux-pro-max/scripts/search.py" "<consulta>" --domain <dominio>` (o `--design-system`, `--stack`). En esta máquina usar `python` (3.14); `python3` no existe.

**Detalle no obvio:** el `SKILL.md` original usa `${CLAUDE_PLUGIN_ROOT}/.claude/skills/ui-ux-pro-max/...`, que solo funciona instalada como plugin; en la copia instalada reemplacé esas rutas por la ruta absoluta. Al actualizar la skill (re-clonar y reemplazar la carpeta) hay que repetir ese reemplazo. Solo se instaló esta skill; el repo trae otras (`design`, `brand`, `design-system`, `ui-styling`, `slides`, `banner-design`) que no se instalaron.
