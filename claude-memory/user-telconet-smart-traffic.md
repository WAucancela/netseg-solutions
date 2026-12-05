---
name: user-telconet-smart-traffic
description: Usuario trabaja en Telconet (Ecuador) y explora proponer internamente un proyecto de semaforización inteligente
metadata: 
  node_type: memory
  type: project
  originSessionId: 2a9a7fb8-2894-48ca-b3a2-bc8c4549a20a
  modified: 2026-09-02T17:37:28.089Z
---

El usuario trabaja en Telconet (telco/ISP ecuatoriana, dueña de Netlife). Está explorando (julio 2026) la idea de semaforización inteligente para ciudades latinoamericanas — visión por computadora + edge computing + servicio recurrente a municipios — y quiere presentarla internamente en Telconet como nueva línea de negocio. Se le asesoró sobre factibilidad, modelo de negocio B2G y estrategia de pitch interno.

**Investigación de mercado (sep 2026):**
- Ecuador ya tiene 2 clientes potenciales activos invirtiendo: Quito/EPMMOP (USD 2,1M, 899 cámaras IA en 250 intersecciones, escalando a 1.000, sincronización aún en progreso) y Guayaquil/ATM (USD 4,9M, 55 intersecciones, fase 3).
- Mercado global dominado por SWARCO, Siemens/Yunex Traffic, Econolite, Kapsch TrafficCom, Cubic — ninguno es telco; todos dependen de conectividad de terceros. Ahí está el hueco para Telconet: la fibra+5G como backbone es la barrera de entrada real, no la IA de control.
- Algoritmos: clásicos SCOOT/SCATS (caros, requieren detección densa) vs. nuevos con reinforcement learning/deep learning (hasta 27% menos espera vehicular).
- **Caso de alerta clave para el pitch: Cali, Colombia** — pagaron >80% de un contrato de ~USD 10M (50 intersecciones) y 15 meses después seguía funcionando como semáforo tradicional. Causa raíz: equipos de distintas marcas/contratistas no interoperables + sin interventoría técnica desde el inicio. Argumento fuerte a favor de un integrador único de punta a punta (conectividad+hardware+software+soporte), que es el perfil natural de Telconet.
- Modelos de negocio en LatAm: licitación de suministro+integración (Cali, Cd. Juárez) vs. concesión a largo plazo con ingreso recurrente (Rosario 5+2 años, Dosquebradas propone 15 años) — el segundo modelo encaja mejor con lo que Telconet ya sabe vender (conectividad como servicio).
- [[project-smarturb]] es referencia de que el usuario ya construye software B2G/SaaS para el mercado ecuatoriano — reforzar ese ángulo de credibilidad interna en el pitch.

**Hoja de ruta de desarrollo acordada (sep 2026):** Fase 0 pitch interno (usar caso Cali como advertencia, Quito/Guayaquil como oportunidad) → Fase 1 PoC en simulación con SUMO + sumo-rl (sin hardware) → Fase 2 piloto físico de 1 intersección controlada con Jetson Orin Nano/Hailo-8 + YOLOv8 (arquitectura de referencia: NoTraffic, startup que fusiona visión+radar en Jetson) → Fase 3 piloto real con EPMMOP o ATM (3-5 intersecciones) → Fase 4 escalar como servicio gestionado multianual tipo concesión (no venta de hardware única). Decisión pendiente de negocio: build vs. partner para el software de control adaptativo central — la ventaja competitiva real de Telconet es fibra+edge+integración de punta a punta, no necesariamente el algoritmo de IA en sí.
