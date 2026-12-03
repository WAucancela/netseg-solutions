import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getSession, puedeVender } from "@/lib/auth";

export async function POST(request: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!puedeVender(session)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = (await request.json()) as HandleUploadBody;

  const jsonResponse = await handleUpload({
    body,
    request,
    onBeforeGenerateToken: async () => ({
      allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"],
      addRandomSuffix: true,
      maximumSizeInBytes: 15 * 1024 * 1024,
    }),
    onUploadCompleted: async () => {},
  });

  return NextResponse.json(jsonResponse);
}
