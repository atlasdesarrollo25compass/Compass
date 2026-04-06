import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, serverError } from "@/lib/api-helpers"

// GET /api/notifications
export async function GET() {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const notifications = await prisma.notification.findMany({
      where: { userId: session.user.id },
      include: {
        group: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    })

    const result = notifications.map((n) => ({
      id: n.id,
      message: n.message,
      groupId: n.group.id,
      groupName: n.group.name,
      timestamp: n.createdAt,
      read: n.read,
    }))

    return NextResponse.json(result)
  } catch (error) {
    return serverError(error)
  }
}

// PATCH /api/notifications — Mark all as read
export async function PATCH() {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    await prisma.notification.updateMany({
      where: { userId: session.user.id, read: false },
      data: { read: true },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    return serverError(error)
  }
}
