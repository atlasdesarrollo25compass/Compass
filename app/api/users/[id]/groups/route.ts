import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, serverError } from "@/lib/api-helpers"

// GET /api/users/[id]/groups — List groups a user belongs to
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const { id } = await params

    const memberships = await prisma.groupMember.findMany({
      where: { userId: id },
      include: {
        group: {
          select: { id: true, name: true, description: true, color: true },
        },
      },
    })

    return NextResponse.json(memberships.map((m: any) => m.group))
  } catch (error) {
    return serverError(error)
  }
}

// PUT /api/users/[id]/groups — Sync groups for a user (replace all)
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role !== "admin") return forbidden()

    const { id } = await params
    const body = await request.json()
    const { groupIds } = body as { groupIds: string[] }

    if (!Array.isArray(groupIds)) {
      return NextResponse.json({ error: "groupIds debe ser un array" }, { status: 400 })
    }

    // Get user's global role
    const user = await prisma.user.findUnique({
      where: { id },
      select: { role: true },
    })

    if (!user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }

    // Delete all existing memberships for this user
    await prisma.groupMember.deleteMany({ where: { userId: id } })

    // Create new memberships with the user's global role
    if (groupIds.length > 0) {
      await prisma.groupMember.createMany({
        data: groupIds.map((groupId: string) => ({
          userId: id,
          groupId,
          role: user.role,
        })),
      })
    }

    // Return updated group list
    const updatedMemberships = await prisma.groupMember.findMany({
      where: { userId: id },
      include: {
        group: {
          select: { id: true, name: true, description: true, color: true },
        },
      },
    })

    return NextResponse.json(updatedMemberships.map((m: any) => m.group))
  } catch (error) {
    return serverError(error)
  }
}
