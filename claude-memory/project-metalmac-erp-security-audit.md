---
name: project-metalmac-erp-security-audit
description: "Security audit completado para MetalMAC-ERP (run-1), resultados y hallazgos clave"
metadata:
  node_type: memory
  type: project
  originSessionId: 7f259bd4-a471-40f7-ac73-3eec021401e5
  modified: 2026-12-05T14:40:41.903Z
---

Auditoría de seguridad completa (skill security-audit, perfil `standard`, sin límite de budget) corrida sobre https://github.com/WAucancela/MetalMAC-ERP.git, commit `1ca11a1a8964d0b1baae64258d45499623680d0f`. Resultados finales (`run_status: complete`) guardados en `C:\Users\waucancela\security-audit-skill\MetalMAC-ERP\run-1\`: `REPORT.md`, `FINDINGS-DETAIL.md`, `NEEDS-VALIDATION.md`, `findings.json`, `coverage-ledger.json`.

**Resultado:** 26 hallazgos confirmados (1 HIGH, 18 MEDIUM, 7 LOW), 1 needs_validation, 4 rechazados tras validación independiente. Auditoría solo de código fuente (sin sandbox disponible en este host Windows — no Docker/Supabase CLI/node_modules — ningún código del target se ejecutó).

**El único HIGH:** carrera no-atómica (check-then-act) en `app/api/contabilidad/facturas-venta/[id]/emitir/route.ts` que puede generar dos facturas SRI-AUTORIZADO reales y válidas para una misma venta si hay doble-submit o retry — el advisory lock del RPC de secuencial no reserva el valor, solo serializa la lectura.

**Patrón dominante (la mayoría de los MEDIUM):** rutas GET o policies RLS a las que simplemente nunca se les agregó el mismo gate `puedeGestionarFinanzas`/role-aware que ya usan sus rutas hermanas — cualquier empleado autenticado (BODEGUERO/PRODUCCION incluidos) puede leer datos financieros (bancos, caja chica, cobros/pagos, cuentas por cobrar/pagar, gastos, reportes financieros) que la propia app documenta como GERENTE/CONTABILIDAD-only.

**El needs_validation:** posible header injection vía Resend SDK en emails de cron (`cron-email-resend-backend-header-injection`) — bloqueado porque depende del comportamiento interno de Resend (SaaS de terceros, código no visible, no verificable solo con fuente).

**Why:** el usuario invocó `/security-audit` sobre este repo para una revisión de seguridad completa antes de continuar con el desarrollo.

**How to apply:** si el usuario pregunta por el estado de seguridad de MetalMAC-ERP o pide priorizar fixes, referenciar este resultado — empezar por el HIGH (race condition SRI) y luego los gates de rol faltantes (patrón repetido, fix mecánico una vez corregido en un módulo). Ver [[project-metalmac-erp-product-source]] para contexto de que el ERP es la fuente de verdad de productos en este mismo repo.
