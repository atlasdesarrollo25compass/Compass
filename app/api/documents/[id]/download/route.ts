import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, notFound, serverError } from "@/lib/api-helpers"
import { readFile } from "fs/promises"
import path from "path"

const UPLOADS_DIR = process.env.UPLOADS_DIR || "./uploads"

// GET /api/documents/[id]/download?version=N
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const { id } = await params
    const { searchParams } = new URL(request.url)
    const versionParam = searchParams.get("version")

    const document = await prisma.document.findUnique({
      where: { id },
      include: { versions: { orderBy: { versionNumber: "asc" } } },
    })

    if (!document) return notFound("Documento no encontrado")

    // Find the requested version or latest
    const versionNumber = versionParam ? parseInt(versionParam) : document.currentVersion
    const version = document.versions.find((v) => v.versionNumber === versionNumber)

    if (!version) return notFound("Versión no encontrada")

    const filePath = path.join(UPLOADS_DIR, version.filePath)

    try {
      const fileBuffer = await readFile(filePath)
      const fileName = document.name

      return new NextResponse(fileBuffer, {
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="${encodeURIComponent(fileName)}"`,
          "Content-Length": fileBuffer.length.toString(),
        },
      })
    } catch {
      return notFound("Archivo no encontrado en disco")
    }
  } catch (error) {
    return serverError(error)
  }
}
