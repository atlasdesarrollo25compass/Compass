import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, badRequest, notFound, serverError } from "@/lib/api-helpers"

// GET /api/groups/[id]
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const { id } = await params

    const group = await prisma.group.findUnique({
      where: { id },
      include: {
        _count: { select: { members: true, documents: true } },
      },
    })

    if (!group) return notFound("Grupo no encontrado")

    return NextResponse.json({
      id: group.id,
      name: group.name,
      description: group.description,
      color: group.color,
      memberCount: group._count.members,
      documentCount: group._count.documents,
      createdAt: group.createdAt,
    })
  } catch (error) {
    return serverError(error)
  }
}

// PATCH /api/groups/[id] — Update group (admin only)
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role !== "admin") return forbidden()

    const { id } = await params
    const body = await request.json()
    const { name, description, color } = body

    const existing = await prisma.group.findUnique({ where: { id } })
    if (!existing) return notFound("Grupo no encontrado")

    const updateData: Record<string, unknown> = {}
    if (name) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (color) updateData.color = color

    const group = await prisma.group.update({
      where: { id },
      data: updateData,
      include: { _count: { select: { members: true, documents: true } } },
    })

    return NextResponse.json({
      id: group.id,
      name: group.name,
      description: group.description,
      color: group.color,
      memberCount: group._count.members,
      documentCount: group._count.documents,
      createdAt: group.createdAt,
    })
  } catch (error) {
    return serverError(error)
  }
}

// DELETE /api/groups/[id] — Delete group (admin only)
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role !== "admin") return forbidden()

    const { id } = await params

    const existing = await prisma.group.findUnique({ where: { id } })
    if (!existing) return notFound("Grupo no encontrado")

    await prisma.group.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    return serverError(error)
  }
}
