import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, serverError } from "@/lib/api-helpers"

// GET /api/groups/[id]/members — List members of a group
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const { id } = await params

    const members = await prisma.groupMember.findMany({
      where: { groupId: id },
      include: { user: { select: { id: true, name: true, email: true, role: true, status: true } } },
    })

    return NextResponse.json(members.map((m: any) => m.user))
  } catch (error) {
    return serverError(error)
  }
}

// PUT /api/groups/[id]/members — Sync members of a group (replace all)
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
    const { userIds } = body as { userIds: string[] }

    if (!Array.isArray(userIds)) {
      return NextResponse.json({ error: "userIds debe ser un array" }, { status: 400 })
    }

    // Get the users to know their global roles
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, role: true },
    })

    // Delete all existing memberships for this group
    await prisma.groupMember.deleteMany({ where: { groupId: id } })

    // Create new memberships with the user's global role
    if (users.length > 0) {
      await prisma.groupMember.createMany({
        data: users.map((u: any) => ({
          userId: u.id,
          groupId: id,
          role: u.role,
        })),
      })
    }

    // Return updated member list
    const updatedMembers = await prisma.groupMember.findMany({
      where: { groupId: id },
      include: { user: { select: { id: true, name: true, email: true, role: true, status: true } } },
    })

    return NextResponse.json(updatedMembers.map((m: any) => m.user))
  } catch (error) {
    return serverError(error)
  }
}
