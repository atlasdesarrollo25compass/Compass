import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, badRequest, serverError } from "@/lib/api-helpers"

// GET /api/groups — List groups (admin sees all, others see only their own)
export async function GET() {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const isAdmin = session.user.role === "admin"

    const groups = await prisma.group.findMany({
      where: isAdmin
        ? {}
        : { members: { some: { userId: session.user.id } } },
      include: {
        _count: {
          select: {
            members: true,
            documents: true,
          },
        },
      },
      orderBy: { name: "asc" },
    })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = groups.map((g: any) => ({
      id: g.id,
      name: g.name,
      description: g.description,
      color: g.color,
      memberCount: g._count.members,
      documentCount: g._count.documents,
      createdAt: g.createdAt,
    }))

    return NextResponse.json(result)
  } catch (error) {
    return serverError(error)
  }
}

// POST /api/groups — Create a new group (admin only)
export async function POST(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role !== "admin") return forbidden()

    const body = await request.json()
    const { name, description, color } = body

    if (!name) return badRequest("El nombre es requerido")

    const group = await prisma.group.create({
      data: {
        name,
        description: description || "",
        color: color || `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0")}`,
        members: {
          create: {
            userId: session.user.id,
            role: "admin",
          },
        },
      },
      include: {
        _count: { select: { members: true, documents: true } },
      },
    })

    return NextResponse.json(
      {
        id: group.id,
        name: group.name,
        description: group.description,
        color: group.color,
        memberCount: group._count.members,
        documentCount: group._count.documents,
        createdAt: group.createdAt,
      },
      { status: 201 }
    )
  } catch (error) {
    return serverError(error)
  }
}
