---
name: reference-stack-skills-react-postgres
description: "Skills de stack instaladas a nivel usuario desde los repos de Vercel y Supabase (React/Next.js, React Native, Postgres, Supabase, despliegue en Vercel)"
metadata:
  node_type: memory
  type: reference
  originSessionId: 7f2dd128-1ff1-40ee-8098-c43ed3b0e4c1
  modified: 2026-11-11T21:20:08.304Z
---

Instaladas el 2026-11-11 a nivel usuario en `~/.claude/skills/`, por copia manual. El usuario pidió primero las dos que recomendé y luego "las otras" de esos repos, así que están todas las de ambos.

De https://github.com/vercel-labs/agent-skills (commit 1a2c79d):
- `vercel-react-best-practices` — rendimiento React/Next.js (70 reglas)
- `vercel-composition-patterns` — arquitectura de componentes React
- `vercel-react-native-skills` — React Native / Expo
- `vercel-react-view-transitions` — animaciones con View Transition API
- `deploy-to-vercel`, `vercel-cli-with-tokens` — despliegue con Vercel CLI
- `vercel-optimize` — optimización de costo/rendimiento de proyectos desplegados en Vercel (única con scripts Node; necesita Vercel CLI y un proyecto enlazado)
- `web-design-guidelines`, `writing-guidelines` — revisan UI/textos descargando las reglas de GitHub (vercel-labs) en cada uso

De https://github.com/supabase/agent-skills (commit c9be0e9, MIT):
- `supabase-postgres-best-practices` (v1.1.1) — esquema, índices, RLS, migraciones
- `supabase` — cualquier tarea de Supabase (Auth, Edge Functions, Storage, CLI)

Complemento de [[reference-superpowers-plugin]]; pensadas para [[project-quintal-market]] (Next.js + Supabase), [[project-finance-app-stores]] (Next.js) y las apps móviles de [[project-smarturb]].

**Cómo aplicar:** invocar la skill que corresponda al tocar ese tema. Para actualizar: re-clonar el repo y reemplazar la carpeta. No se instalaron los plugins oficiales `vercel`/`supabase` del marketplace (traen servidores MCP), ni las seis skills extra del repo de [[reference-ui-ux-pro-max-skill]].
