import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, badRequest, notFound, serverError } from "@/lib/api-helpers"
import bcrypt from "bcryptjs"

// GET /api/users/[id]
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const { id } = await params

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        avatar: true,
        createdAt: true,
      },
    })

    if (!user) return notFound("Usuario no encontrado")

    return NextResponse.json(user)
  } catch (error) {
    return serverError(error)
  }
}

// PATCH /api/users/[id] — Update user (admin only)
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role !== "admin") return forbidden()

    const { id } = await params
    const body = await request.json()
    const { name, email, password, role, status } = body

    const existing = await prisma.user.findUnique({ where: { id } })
    if (!existing) return notFound("Usuario no encontrado")

    if (email && email !== existing.email) {
      const emailTaken = await prisma.user.findUnique({ where: { email } })
      if (emailTaken) return badRequest("Ya existe un usuario con ese correo")
    }

    const updateData: Record<string, unknown> = {}
    if (name) updateData.name = name
    if (email) updateData.email = email
    if (role) updateData.role = role
    if (status) updateData.status = status
    if (password) updateData.password = await bcrypt.hash(password, 12)

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
    })

    return NextResponse.json(user)
  } catch (error) {
    return serverError(error)
  }
}

// DELETE /api/users/[id] — Delete user (admin only)
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role !== "admin") return forbidden()

    const { id } = await params

    if (id === session.user.id) {
      return badRequest("No puedes eliminarte a ti mismo")
    }

    const existing = await prisma.user.findUnique({ where: { id } })
    if (!existing) return notFound("Usuario no encontrado")

    await prisma.user.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    return serverError(error)
  }
}
