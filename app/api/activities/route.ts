import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, serverError } from "@/lib/api-helpers"

// GET /api/activities?limit=N
export async function GET(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get("limit") || "20")

    const activities = await prisma.activity.findMany({
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true, status: true },
        },
        group: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    })

    const result = activities.map((a) => ({
      id: a.id,
      user: a.user,
      action: a.action,
      targetType: a.targetType,
      targetName: a.targetName,
      groupName: a.group.name,
      timestamp: a.createdAt,
    }))

    return NextResponse.json(result)
  } catch (error) {
    return serverError(error)
  }
}
