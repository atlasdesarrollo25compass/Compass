import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, serverError } from "@/lib/api-helpers"

// GET /api/settings — public (any authenticated user can read)
export async function GET() {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    let config = await prisma.siteConfig.findUnique({ where: { id: "default" } })

    // Create default if not exists
    if (!config) {
      config = await prisma.siteConfig.create({
        data: { id: "default" },
      })
    }

    return NextResponse.json(config)
  } catch (error) {
    return serverError(error)
  }
}

// PUT /api/settings — admin only
export async function PUT(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    // Check admin
    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (user?.role !== "admin") return forbidden()

    const body = await request.json()
    const { siteName, primaryColor, accentColor } = body

    const config = await prisma.siteConfig.upsert({
      where: { id: "default" },
      update: {
        ...(siteName !== undefined && { siteName }),
        ...(primaryColor !== undefined && { primaryColor }),
        ...(accentColor !== undefined && { accentColor }),
      },
      create: {
        id: "default",
        ...(siteName && { siteName }),
        ...(primaryColor && { primaryColor }),
        ...(accentColor && { accentColor }),
      },
    })

    return NextResponse.json(config)
  } catch (error) {
    return serverError(error)
  }
}
