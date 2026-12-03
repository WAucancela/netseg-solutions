import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { count } = await prisma.cotizacion.updateMany({
    where: { estado: "ENVIADA", validaHasta: { lt: new Date() } },
    data: { estado: "VENCIDA" },
  });

  return Response.json({ ok: true, vencidas: count, timestamp: new Date().toISOString() });
}
