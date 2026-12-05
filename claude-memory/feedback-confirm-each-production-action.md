---
name: feedback-confirm-each-production-action
description: "El usuario quiere confirmación explícita y separada para cada acción sobre producción, aunque ya haya aprobado una acción similar antes en la misma conversación"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 5da02f39-9ea6-4a58-94ac-94430f5237c6
  modified: 2026-12-05T14:44:37.509Z
---

No extender una aprobación anterior ("sí", "si hazlo") a la siguiente acción sobre producción — cada `git push` a producción, cada cambio directo a una base de datos de producción (migraciones de schema, SQL), y cada deploy, se confirma por separado, aunque sea en la misma conversación, sobre el mismo repo, e incluso del mismo tipo de acción que la anterior ya aprobada.

Why: confirmado repetidamente a través de varias rondas en [[project-netseg-solutions]] (PDF fix → deploy; luego cambio de schema Prisma → `db push`; luego F1/F2 → commit/push; luego F3/F4 → commit/push) — el usuario confirma cada vez puntualmente, nunca da luz verde de una sola vez para todo el trabajo futuro de la sesión.
How to apply: antes de cualquier `git push` a producción o cambio directo sobre una BD de producción, preguntar explícitamente por esa acción concreta (qué se va a subir/cambiar) y esperar una confirmación clara ("sí", "ok", "procedemos", etc. en respuesta directa a esa pregunta) antes de ejecutarla — no asumir que vale para la próxima ronda de cambios.
