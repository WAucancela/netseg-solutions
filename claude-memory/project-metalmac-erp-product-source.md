---
name: project-metalmac-erp-product-source
description: "MetalMAC-ERP is the system of record for Taller MAC's products; the public site must publish from there, not duplicate entries"
metadata:
  node_type: memory
  type: project
  originSessionId: e280c0fd-53ac-4428-a97a-5b98d4140ee2
  modified: 2026-11-19T20:46:06.247Z
---

MetalMAC-ERP (repo `C:\Users\waucancela\MetalMAC-ERP`, Next.js, Supabase) is the system of
record for Taller MAC's product catalog. The owner (2026-11-19) stated that once
tallermac.com migrates to the new Next.js marketing site (tallermac-web.vercel.app), products
must be added **and published** from the ERP — not re-entered or managed directly in the
public site or in WooCommerce.

**Current state found in the ERP repo (2026-11-19):** the WooCommerce integration only goes
one direction — `app/api/webhooks/woocommerce` receives order webhooks from the old
WordPress/WooCommerce site and matches line items to `productos.codigo` by SKU
(`lib/services/woocommerce.service.ts`). There is no existing path for the ERP to push or
publish products *out* to a public site. `app/(dashboard)/productos` and `app/api/productos`
manage products internally only.

**Why:** avoids a second, divergent source of truth for products (price, description, stock)
once the public catalog goes live — the exact kind of mismatch [[reference-...]] off-site
listing problems are made of, but internal this time (ERP vs. public site instead of ERP vs.
Google/Meta).

**How to apply:** before implementing the 14-product migration for the public site's
`/tienda` catalog, the open architecture question is how the new site will read ERP's
product data — e.g. a public read endpoint in ERP's API, or both sites sharing the same
Supabase project with RLS exposing a published subset. This decision needs the owner (no
access to the tallermac-web.vercel.app repo from this session). Related: the SEO audit
artifact's "14 productos reales" panel (https://claude.ai/artifact/NaLr3g9cswZdXmZk33CiRs)
assumed the products would simply move to the new site's catalog — that assumption is now
superseded by this ERP-as-source-of-truth requirement.
