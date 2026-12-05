---
name: project-quintal-market
description: "E-commerce del usuario para vender granos (arroz, maíz, fréjol) por quintal y fracciones — estado de avance"
metadata:
  node_type: memory
  type: project
  originSessionId: a0ff63bd-7eba-41df-9575-de7c3c45947c
  modified: 2026-11-09T21:29:34.662Z
---

E-commerce para distribuir grano (arroz, maíz, fréjol, etc.) vendido por
quintal y fracciones (1/4, 1/2, 1 qq). Separado de
[[user-telconet-smart-traffic]], [[project-finance-app-stores]] y
[[project-smarturb]] — es un negocio distinto, no tech/software como tal.

Repo en `~/source/repos/quintal-market` (Next.js 16 App Router + Cache
Components + Tailwind v4 + Supabase: Postgres/RLS/Storage). El usuario
eligió Next.js + Supabase en vez de Shopify (control total) y en vez de
Firebase (que sí usó en FinanceApp) — primera vez que usa Supabase.

**Estado al 2026-11-09 (código terminado, falta solo configuración del
usuario)**:
- Catálogo, carrito, checkout, creación de pedido con validación de
  precio/stock server-side y descuento atómico de stock (RPC Postgres).
- Panel `/admin` (protegido con contraseña única + JWT en cookie):
  pedidos (ver/cambiar estado), productos (editar precio/stock), ajustes
  (cuenta bancaria/WhatsApp que ve el cliente).
- Pago por transferencia: cliente sube comprobante (Supabase Storage,
  bucket privado) desde la página de confirmación del pedido.
- Pago con tarjeta: integración real con **PayPhone** (Botón de Pago por
  Redirección, Prepare+Confirm) usando su documentación pública. Falta que
  el usuario cree su cuenta en appdeveloper.payphonetodoesposible.com y
  registre su dominio (PayPhone rechaza localhost).
- **Datafast quedó fuera**: a diferencia de PayPhone, no tiene API pública;
  hay que escribirle a servddpago@datafast.com.ec pidiendo documentación y
  credenciales de "Dataweb" antes de poder integrarlo.

**Por qué importa**: lo que falta para "estar en producción" ya no es
código, es información que solo el usuario puede conseguir: credenciales
reales de Supabase/PayPhone, respuesta de Datafast, cuenta bancaria real,
y un dominio público donde desplegar (PayPhone no funciona en localhost).

**Cómo aplicar**: antes de asumir qué falta, releer
`~/source/repos/quintal-market/README.md` (tiene la lista exacta de
bloqueos reales vs. pendientes opcionales). Next.js 16 de este proyecto usa
"Cache Components" (`cacheComponents: true`) — páginas que leen datos no
cacheados necesitan `<Suspense>` alrededor, y una lectura de `cookies()`
antes de cualquier llamada a Supabase que pueda lanzar una excepción real
(si no, el build de producción falla al intentar prerenderizar con
variables de entorno ausentes). `src/proxy.ts` reemplaza al antiguo
`middleware.ts` en esta versión.
