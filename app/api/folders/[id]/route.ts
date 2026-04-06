import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, notFound, serverError } from "@/lib/api-helpers"
import { rm } from "fs/promises"
import path from "path"

const UPLOADS_DIR = process.env.UPLOADS_DIR || "./uploads"

// Recursively collect all folder IDs (the folder itself + all descendants)
async function collectFolderIds(folderId: string): Promise<string[]> {
  const ids = [folderId]
  const children = await prisma.folder.findMany({
    where: { parentId: folderId },
    select: { id: true },
  })
  for (const child of children) {
    const childIds = await collectFolderIds(child.id)
    ids.push(...childIds)
  }
  return ids
}

// PATCH /api/folders/[id] — Rename folder
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role === "reader") return forbidden()

    const { id } = await params
    const body = await request.json()

    const existing = await prisma.folder.findUnique({ where: { id } })
    if (!existing) return notFound("Carpeta no encontrada")

    const folder = await prisma.folder.update({
      where: { id },
      data: { name: body.name },
    })

    return NextResponse.json(folder)
  } catch (error) {
    return serverError(error)
  }
}

// DELETE /api/folders/[id]
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role === "reader") return forbidden()

    const { id } = await params

    const existing = await prisma.folder.findUnique({ where: { id } })
    if (!existing) return notFound("Carpeta no encontrada")

    // Collect this folder + all descendant folder IDs
    const allFolderIds = await collectFolderIds(id)

    // Find all documents inside these folders
    const documents = await prisma.document.findMany({
      where: { folderId: { in: allFolderIds } },
      include: { versions: true },
    })

    // Delete physical files for each document
    for (const doc of documents) {
      for (const version of doc.versions) {
        try {
          const dirPath = path.dirname(path.join(UPLOADS_DIR, version.filePath))
          await rm(dirPath, { recursive: true, force: true })
        } catch { /* ignore fs errors */ }
      }
    }

    // Delete documents and their versions from DB
    const docIds = documents.map(d => d.id)
    if (docIds.length > 0) {
      await prisma.documentVersion.deleteMany({ where: { documentId: { in: docIds } } })
      await prisma.document.deleteMany({ where: { id: { in: docIds } } })
    }

    // Delete folders bottom-up (children first to respect FK constraints)
    for (const fId of allFolderIds.reverse()) {
      await prisma.folder.delete({ where: { id: fId } })
    }

    await prisma.activity.create({
      data: {
        action: "deleted",
        targetType: "folder",
        targetName: existing.name,
        userId: session.user.id,
        groupId: existing.groupId,
      },
    })

    return NextResponse.json({
      success: true,
      deleted: { folders: allFolderIds.length, documents: docIds.length },
    })
  } catch (error) {
    return serverError(error)
  }
}
