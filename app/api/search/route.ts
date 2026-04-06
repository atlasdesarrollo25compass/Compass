import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, serverError } from "@/lib/api-helpers"

// GET /api/search?q=xxx&type=pdf&uploadedBy=xxx
export async function GET(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const { searchParams } = new URL(request.url)
    const query = searchParams.get("q") || ""
    const type = searchParams.get("type")
    const uploadedBy = searchParams.get("uploadedBy")

    const where: Record<string, unknown> = {}

    if (query) {
      where.name = { contains: query, mode: "insensitive" }
    }

    if (type && type !== "all") {
      where.type = type
    }

    if (uploadedBy) {
      where.uploadedById = uploadedBy
    }

    const documents = await prisma.document.findMany({
      where,
      include: {
        uploadedBy: {
          select: { id: true, name: true, email: true, role: true, status: true },
        },
        group: {
          select: { id: true, name: true, color: true },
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
      orderBy: { updatedAt: "desc" },
      take: 50,
    })

    return NextResponse.json(documents)
  } catch (error) {
    return serverError(error)
  }
}
