import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, badRequest, serverError } from "@/lib/api-helpers"

// GET /api/folders?groupId=xxx&parentId=xxx
export async function GET(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const { searchParams } = new URL(request.url)
    const groupId = searchParams.get("groupId")
    const parentId = searchParams.get("parentId")

    if (!groupId) return badRequest("groupId es requerido")

    const folders = await prisma.folder.findMany({
      where: {
        groupId,
        parentId: parentId || null,
      },
      include: {
        _count: { select: { documents: true, children: true } },
      },
      orderBy: { name: "asc" },
    })

    const result = folders.map((f) => ({
      id: f.id,
      name: f.name,
      groupId: f.groupId,
      parentId: f.parentId,
      documentCount: f._count.documents,
      childrenCount: f._count.children,
      createdAt: f.createdAt,
    }))

    return NextResponse.json(result)
  } catch (error) {
    return serverError(error)
  }
}

// POST /api/folders — Create folder
export async function POST(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    if (session.user.role === "reader") {
      return NextResponse.json({ error: "Sin permisos" }, { status: 403 })
    }

    const body = await request.json()
    const { name, groupId, parentId } = body

    if (!name || !groupId) return badRequest("Nombre y groupId son requeridos")

    const folder = await prisma.folder.create({
      data: {
        name,
        groupId,
        parentId: parentId || null,
      },
    })

    // Log activity
    await prisma.activity.create({
      data: {
        action: "created",
        targetType: "folder",
        targetName: name,
        userId: session.user.id,
        groupId,
      },
    })

    return NextResponse.json(folder, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
