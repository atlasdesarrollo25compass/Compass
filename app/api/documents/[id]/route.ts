import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, notFound, serverError } from "@/lib/api-helpers"
import { unlink } from "fs/promises"
import path from "path"

const UPLOADS_DIR = process.env.UPLOADS_DIR || "./uploads"

// GET /api/documents/[id]
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const { id } = await params

    const document = await prisma.document.findUnique({
      where: { id },
      include: {
        uploadedBy: {
          select: { id: true, name: true, email: true, role: true, status: true },
        },
        versions: {
          include: {
            uploadedBy: {
              select: { id: true, name: true, email: true, role: true, status: true },
            },
          },
          orderBy: { versionNumber: "asc" },
        },
      },
    })

    if (!document) return notFound("Documento no encontrado")

    return NextResponse.json(document)
  } catch (error) {
    return serverError(error)
  }
}

// PATCH /api/documents/[id] — Rename or move document
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role === "reader") return forbidden()

    const { id } = await params
    const body = await request.json()

    const existing = await prisma.document.findUnique({ where: { id } })
    if (!existing) return notFound("Documento no encontrado")

    const updateData: Record<string, unknown> = {}
    let action: "renamed" | "moved" = "renamed"

    if (body.name) updateData.name = body.name
    if (body.folderId !== undefined) {
      updateData.folderId = body.folderId || null
      action = "moved"
    }

    const document = await prisma.document.update({
      where: { id },
      data: updateData,
      include: {
        uploadedBy: {
          select: { id: true, name: true, email: true, role: true, status: true },
        },
        versions: {
          include: {
            uploadedBy: {
              select: { id: true, name: true, email: true, role: true, status: true },
            },
          },
          orderBy: { versionNumber: "asc" },
        },
      },
    })

    await prisma.activity.create({
      data: {
        action,
        targetType: "document",
        targetName: document.name,
        userId: session.user.id,
        groupId: existing.groupId,
      },
    })

    return NextResponse.json(document)
  } catch (error) {
    return serverError(error)
  }
}

// DELETE /api/documents/[id]
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role === "reader") return forbidden()

    const { id } = await params

    const existing = await prisma.document.findUnique({
      where: { id },
      include: { versions: true },
    })
    if (!existing) return notFound("Documento no encontrado")

    // Delete physical files
    for (const version of existing.versions) {
      try {
        await unlink(path.join(UPLOADS_DIR, version.filePath))
      } catch {
        // File may not exist, continue
      }
    }

    await prisma.document.delete({ where: { id } })

    await prisma.activity.create({
      data: {
        action: "deleted",
        targetType: "document",
        targetName: existing.name,
        userId: session.user.id,
        groupId: existing.groupId,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    return serverError(error)
  }
}
