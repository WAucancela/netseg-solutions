import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "netseg_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 dias

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("Falta SESSION_SECRET en las variables de entorno");
  }
  return new TextEncoder().encode(secret);
}

export type Rol = "ADMIN" | "VENDEDOR" | "TECNICO" | "CLIENTE";

export type SessionPayload = {
  usuarioId: string;
  email: string;
  rol: Rol;
  clienteId: string | null;
  sessionVersion: number;
};

export async function signSession(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.usuarioId === "string" &&
      typeof payload.email === "string" &&
      (payload.rol === "ADMIN" || payload.rol === "VENDEDOR" || payload.rol === "TECNICO" || payload.rol === "CLIENTE")
    ) {
      return {
        usuarioId: payload.usuarioId,
        email: payload.email,
        rol: payload.rol,
        clienteId: typeof payload.clienteId === "string" ? payload.clienteId : null,
        sessionVersion: typeof payload.sessionVersion === "number" ? payload.sessionVersion : 0,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function createSessionCookie(payload: SessionPayload) {
  const token = await signSession(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function destroySessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

// Dominio comercial (prospectos, solicitudes, clientes, cotizaciones): ADMIN y VENDEDOR
// comparten el mismo nivel de acceso; el resto del admin sigue siendo solo ADMIN.
export function puedeVender(session: SessionPayload | null): boolean {
  return session?.rol === "ADMIN" || session?.rol === "VENDEDOR";
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  // Round-trip contra la BD: si el usuario fue desactivado, cambió de rol o cambió su
  // contraseña después de emitido este token, sessionVersion ya no calza y la sesión se
  // revoca sin esperar a que el JWT expire por tiempo.
  const usuario = await prisma.usuario.findUnique({
    where: { id: payload.usuarioId },
    select: { activo: true, sessionVersion: true },
  });
  if (!usuario || !usuario.activo || usuario.sessionVersion !== payload.sessionVersion) {
    return null;
  }

  return payload;
}
