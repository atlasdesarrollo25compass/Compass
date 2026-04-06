import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, notFound, serverError } from "@/lib/api-helpers"
import { readFile } from "fs/promises"
import path from "path"

const UPLOADS_DIR = process.env.UPLOADS_DIR || "./uploads"

const MIME_TYPES: Record<string, string> = {
  // Images
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".bmp": "image/bmp",
  ".ico": "image/x-icon",
  // PDF
  ".pdf": "application/pdf",
  // Documents (no inline preview, but serve with proper type)
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  // Text
  ".txt": "text/plain",
  ".csv": "text/csv",
  ".json": "application/json",
  ".xml": "application/xml",
  ".html": "text/html",
  ".md": "text/markdown",
}

function getMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase()
  return MIME_TYPES[ext] || "application/octet-stream"
}

// GET /api/documents/[id]/preview — serves file inline with correct Content-Type
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const { id } = await params

    const document = await prisma.document.findUnique({
      where: { id },
      include: { versions: { orderBy: { versionNumber: "desc" }, take: 1 } },
    })

    if (!document) return notFound("Documento no encontrado")

    const version = document.versions[0]
    if (!version) return notFound("Versión no encontrada")

    const filePath = path.join(UPLOADS_DIR, version.filePath)

    try {
      const fileBuffer = await readFile(filePath)
      const mimeType = getMimeType(document.name)

      return new NextResponse(fileBuffer, {
        headers: {
          "Content-Type": mimeType,
          "Content-Disposition": `inline; filename="${encodeURIComponent(document.name)}"`,
          "Content-Length": fileBuffer.length.toString(),
          "Cache-Control": "private, max-age=3600",
        },
      })
    } catch {
      return notFound("Archivo no encontrado en disco")
    }
  } catch (error) {
    return serverError(error)
  }
}
