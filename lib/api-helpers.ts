import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"

export async function getAuthSession() {
  const session = await auth()
  if (!session?.user?.id) {
    return null
  }
  return session
}

export function unauthorized() {
  return NextResponse.json({ error: "No autorizado" }, { status: 401 })
}

export function forbidden() {
  return NextResponse.json({ error: "Sin permisos" }, { status: 403 })
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 })
}

export function notFound(message = "No encontrado") {
  return NextResponse.json({ error: message }, { status: 404 })
}

export function serverError(error: unknown) {
  console.error("Server error:", error)
  return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
}
