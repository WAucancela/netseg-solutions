---
name: project-finance-app-stores
description: "FinanceApp (Next.js+Firebase en Desktop\\finance-app) — meta publicarla en Play Store vía PWA/TWA, iOS después"
metadata: 
  node_type: memory
  type: project
  originSessionId: 2a7756fa-7f5f-4f3d-8680-21339410c926
---

El usuario desarrolló "FinanceApp — Control Financiero Personal": Next.js 14 + Firebase, código en `C:\Users\waucancela\Desktop\finance-app`, repo GitHub `WAucancela/finance-app`, desplegada en https://finance-app-theta-orpin.vercel.app (Vercel auto-despliega al hacer push a main).

Meta (julio 2026): publicarla en Google Play Store empaquetándola como TWA con PWABuilder; App Store de iOS queda para una segunda fase (requiere cuenta $99/año, Mac o build en la nube, y funcionalidad nativa extra por la regla 4.2 de Apple).

Hecho el 2026-07-17: se crearon los íconos PWA faltantes (icon-192/512, apple-touch-icon — diseño provisional: gradiente índigo con símbolo $), metadatos iOS/themeColor en layout.tsx, y registro global del service worker. Todo desplegado y verificado en producción.

También el 2026-07-17: página pública de política de privacidad en https://finance-app-theta-orpin.vercel.app/privacidad (ruta agregada a isPublicRoute en AuthProvider, enlazada desde el login; contacto: el gmail del usuario), desplegada y verificada.

Pendiente: cuenta Google Play Console ($25, requiere prueba cerrada con 12 testers por 14 días — la abre el usuario), generar AAB con PWABuilder, subir `.well-known/assetlinks.json` al sitio.
