import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, serverError } from "@/lib/api-helpers"

// GET /api/dashboard — Stats for dashboard
export async function GET() {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const [documentCount, groupCount, activities, recentGroups] = await Promise.all([
      prisma.document.count(),
      prisma.group.count({
        where: { members: { some: { userId: session.user.id } } },
      }),
      prisma.activity.findMany({
        include: {
          user: {
            select: { id: true, name: true, email: true, role: true, status: true },
          },
          group: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.group.findMany({
        where: { members: { some: { userId: session.user.id } } },
        include: {
          _count: { select: { documents: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 3,
      }),
    ])

    // Calculate total storage
    const storageResult = await prisma.document.aggregate({
      _sum: { size: true },
    })

    const totalStorage = storageResult._sum.size || 0

    return NextResponse.json({
      stats: {
        documentCount,
        groupCount,
        totalStorage,
        activityCount: activities.length,
      },
      activities: activities.map((a) => ({
        id: a.id,
        user: a.user,
        action: a.action,
        targetType: a.targetType,
        targetName: a.targetName,
        groupName: a.group.name,
        timestamp: a.createdAt,
      })),
      recentGroups: recentGroups.map((g) => ({
        id: g.id,
        name: g.name,
        description: g.description,
        color: g.color,
        documentCount: g._count.documents,
      })),
    })
  } catch (error) {
    return serverError(error)
  }
}
