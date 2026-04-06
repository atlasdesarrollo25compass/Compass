import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, badRequest, serverError } from "@/lib/api-helpers"

// POST /api/documents/[id]/restore — restore a previous version as current
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const role = session.user.role
    if (role !== "admin" && role !== "editor") {
      return NextResponse.json({ error: "Sin permisos" }, { status: 403 })
    }

    const { id } = await params
    const { versionNumber } = await request.json()

    if (!versionNumber) return badRequest("versionNumber es requerido")

    const document = await prisma.document.findUnique({
      where: { id },
      include: { versions: true },
    })

    if (!document) {
      return NextResponse.json({ error: "Documento no encontrado" }, { status: 404 })
    }

    const targetVersion = document.versions.find(
      (v) => v.versionNumber === versionNumber
    )

    if (!targetVersion) {
      return NextResponse.json({ error: "Versión no encontrada" }, { status: 404 })
    }

    // Update the document's current version
    await prisma.document.update({
      where: { id },
      data: { currentVersion: versionNumber },
    })

    // Log activity
    await prisma.activity.create({
      data: {
        userId: session.user.id,
        action: "edited",
        targetType: "document",
        targetName: document.name,
        groupId: document.groupId,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    return serverError(error)
  }
}
