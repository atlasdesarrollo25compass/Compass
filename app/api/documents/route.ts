import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, badRequest, serverError } from "@/lib/api-helpers"

// GET /api/documents?groupId=xxx&folderId=xxx
export async function GET(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const { searchParams } = new URL(request.url)
    const groupId = searchParams.get("groupId")
    const folderId = searchParams.get("folderId")

    if (!groupId) return badRequest("groupId es requerido")

    const documents = await prisma.document.findMany({
      where: {
        groupId,
        folderId: folderId || null,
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
      orderBy: { name: "asc" },
    })

    return NextResponse.json(documents)
  } catch (error) {
    return serverError(error)
  }
}
