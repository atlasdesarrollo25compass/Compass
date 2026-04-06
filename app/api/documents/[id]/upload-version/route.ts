import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, notFound, serverError } from "@/lib/api-helpers"
import { writeFile, mkdir } from "fs/promises"
import path from "path"

const UPLOADS_DIR = process.env.UPLOADS_DIR || "./uploads"

// POST /api/documents/[id]/upload-version — Upload a new version
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role === "reader") return forbidden()

    const { id } = await params

    const document = await prisma.document.findUnique({
      where: { id },
      include: { versions: { orderBy: { versionNumber: "desc" }, take: 1 } },
    })

    if (!document) return notFound("Documento no encontrado")

    const formData = await request.formData()
    const file = formData.get("file") as File | null

    if (!file) {
      return NextResponse.json({ error: "Archivo requerido" }, { status: 400 })
    }

    const newVersionNumber = document.currentVersion + 1
    const fileBuffer = Buffer.from(await file.arrayBuffer())

    // Create directory for new version
    const dirPath = path.join(UPLOADS_DIR, document.groupId, document.id, `v${newVersionNumber}`)
    await mkdir(dirPath, { recursive: true })

    const filePath = path.join(dirPath, file.name)
    await writeFile(filePath, fileBuffer)

    const relativeFilePath = path.join(document.groupId, document.id, `v${newVersionNumber}`, file.name)

    // Create version and update document
    const [updatedDoc] = await prisma.$transaction([
      prisma.document.update({
        where: { id },
        data: {
          size: file.size,
          currentVersion: newVersionNumber,
          name: file.name,
        },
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
      }),
      prisma.documentVersion.create({
        data: {
          versionNumber: newVersionNumber,
          size: file.size,
          filePath: relativeFilePath,
          documentId: id,
          uploadedById: session.user.id,
        },
      }),
      prisma.activity.create({
        data: {
          action: "uploaded",
          targetType: "document",
          targetName: `${file.name} (v${newVersionNumber})`,
          userId: session.user.id,
          groupId: document.groupId,
        },
      }),
    ])

    return NextResponse.json(updatedDoc)
  } catch (error) {
    return serverError(error)
  }
}
