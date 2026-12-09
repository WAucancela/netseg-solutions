import { prisma } from "@/lib/prisma";
import { ConfiguracionForm } from "./configuracion-form";

export const dynamic = "force-dynamic";

export default async function ConfiguracionPage() {
  const config = await prisma.configuracion.findUnique({ where: { id: "global" }, select: { heroImagenUrl: true } });

  return (
    <div>
      <div className="admin-page-head">
        <h1>Configuración del sitio</h1>
      </div>
      <ConfiguracionForm heroImagenUrl={config?.heroImagenUrl ?? null} />
    </div>
  );
}
