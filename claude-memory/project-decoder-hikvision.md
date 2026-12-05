---
name: project-decoder-hikvision
description: "Decoder Hikvision — sistema de video wall (decodificador DS-6908UDI(B)) en D:\\Desarrollos\\Decoder Hikvision, backend Python + frontend Angular, control OBS, motor de reglas"
metadata:
  node_type: memory
  type: project
  originSessionId: 4f71db6f-57c2-4fa0-ac3f-7802e5d1975d
  modified: 2026-11-30T16:23:48.758Z
---

Proyecto "Decoder Hikvision": sistema de video wall controlado vía ISAPI
sobre un decodificador Hikvision DS-6908UDI(B). Repo local en
`D:\Desarrollos\Decoder Hikvision` (git sin remoto configurado todavía).

Estructura: `backend/` (Python, paquete `videowall`, maneja fuentes,
zonas, escenas, reglas, normalización de eventos de alarma vía
`backend/src/videowall/events/normalizer.py`), `frontend/` (Angular,
7 pantallas de administración + dashboard + historial de alarmas),
`docs/` (reportes de avance fechados + `docs/superpowers/plans` y
`docs/superpowers/specs` siguiendo el método [[reference-superpowers-plugin]]).

Funcionalidad clave:
- Motor de reglas (`RuleEngine`) activa escenas del decodificador según
  zona/alarma; una Escena es solo un puntero a una "foto" guardada en el
  propio decodificador.
- Integración de control de OBS (`frontend/src/app/obs-control/`) vía
  `obs-websocket-js`, conectando directo desde el navegador del operador a
  `ws://localhost:<puerto>` (misma máquina), para que un operador no
  técnico comparta ventanas sin usar la interfaz de OBS directamente.
- Tema claro/oscuro, badges de estado, pipes de nombre (resuelven IDs a
  nombres legibles) agregados en rediseño visual de UI (nov 2026).

**Why importa:** el repo tenía meses de trabajo viviendo solo en la rama
`angular-frontend` (nunca mergeado a `master`) hasta el 28 de noviembre de
2026, cuando se mergeó todo (frontend completo + OBS + rediseño UI) tras
verificar tests en verde (backend 123/123, frontend 149/149→155/155).

**Resuelto (30 nov 2026):** el problema de ventanas superpuestas al
cambiar de escena (activar una escena no cerraba ventanas ajenas) se
arregló con la opción A — el usuario la eligió sobre la B (tabla nueva de
estado). Implementado con TDD en worktree propio
(`docs/superpowers/specs/2026-11-30-close-windows-before-scene.md` +
`docs/superpowers/plans/2026-11-30-close-windows-before-scene.md`),
revisión final con modelo fresco (Opus), 1 fix real aplicado (si el
cierre de ventanas tiene éxito pero la activación de escena que sigue
falla, el muro queda vacío sin aviso — se agregó log de error), y
mergeado a `master` (fast-forward, commit `5e7af5f`). Suite backend en
131/131. Nuevo endpoint ISAPI usado:
`DELETE /ISAPI/DisplayDev/VideoWall/<id>/windows` (cierra todas las
ventanas del muro) — **verificado en vivo el 30 de noviembre** contra el
decodificador real del laboratorio (IP `192.168.100.8`, DS-6908UDI(B),
firmware V2.6.4, user `admin`): cerró 2 ventanas abiertas y
`activate_scene` sobre la escena `videowall_test_normal` (id 4) las
restauró igual. El decodificador tiene 6 escenas guardadas:
`scene01`, `respaldo_api`, `VISTA LABRLAN`, `videowall_test_normal`,
`videowall_test_alarm`, `camara_y_pc`. Sin riesgos pendientes de este fix.

**Pendientes de limpieza:** rama y worktree `angular-frontend` (de la
integración de nov 2026, ya mergeada dos veces) listos para borrar, pero
el intento automático fue bloqueado por el sistema de permisos (acción
destructiva) — requiere que el usuario lo autorice o lo haga él mismo. El
repo tampoco tiene remoto configurado aún (subir a algún hosting sigue
pendiente).

**Nota de proceso:** este proyecto usa worktrees manuales en
`.worktrees/<rama>/` (no el `EnterWorktree` nativo del harness, que falla
aquí porque la carpeta de trabajo primaria de la sesión no es el repo).
El venv de Python vive en `backend/.venv/` del checkout principal — los
worktrees nuevos no lo traen; apuntar `pytest` ahí
(`backend/.venv/Scripts/python.exe -m pytest`) en vez de reinstalar
dependencias. `tests/events/test_listener.py::test_listener_reconnects_after_error`
es un flake conocido por timing bajo carga, no relacionado con cambios en
`rules`/`isapi` — ya documentado en reportes anteriores, reaparece
ocasionalmente y pasa solo o en una corrida posterior.

**How to apply:** al retomar este proyecto, leer el reporte de avance más
reciente en `docs/reporte-avance-*.md` (orden por fecha) para contexto
actualizado antes de asumir el estado — este resumen puede quedar
desactualizado rápido dado el ritmo de la sesión (docs/plans nuevos cada
pocos días).
