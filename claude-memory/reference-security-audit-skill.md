---
name: reference-security-audit-skill
description: Skill security-audit de Cloudflare instalada a nivel usuario; usarla para auditorías/revisiones de seguridad en cualquier proyecto
metadata:
  node_type: memory
  type: reference
  originSessionId: 7f2dd128-1ff1-40ee-8098-c43ed3b0e4c1
  modified: 2026-11-11T21:00:01.288Z
---

La skill `security-audit` de Cloudflare (https://github.com/cloudflare/security-audit-skill, MIT) está instalada a nivel usuario en `~/.claude/skills/security-audit/` (instalada el 2026-11-11 desde el commit c1c8a8c, copia manual del directorio `skills/security-audit` del repo).

El usuario pidió tenerla disponible para futuros proyectos (p. ej. [[project-smarturb]], [[project-quintal-market]], [[project-finance-app-stores]]).

**Cómo aplicar:** ante preguntas de seguridad, revisiones puntuales o "audita este código", invocar la skill `security-audit`. Tiene dos modos: guía (por defecto, sin crear archivos) y auditoría completa de 6 fases (solo si se pide explícitamente auditoría/pen-test completo o reportes; escribe en `~/security-audit-skill/<repo>/run-<N>`). Los validadores `.cjs` requieren Node. Para actualizarla: volver a clonar el repo y reemplazar la carpeta.
