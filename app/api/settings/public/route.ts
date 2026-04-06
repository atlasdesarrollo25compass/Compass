import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// GET /api/settings/public — no auth required, returns only public branding info
export async function GET() {
  try {
    let config = await prisma.siteConfig.findUnique({ where: { id: "default" } })

    if (!config) {
      config = await prisma.siteConfig.create({ data: { id: "default" } })
    }

    return NextResponse.json({
      siteName: config.siteName,
      primaryColor: config.primaryColor,
      accentColor: config.accentColor,
      hasLogo: !!config.logoPath,
    })
  } catch {
    // If DB not ready, return defaults
    return NextResponse.json({
      siteName: "Compass Point",
      primaryColor: "#4F46E5",
      accentColor: "#F59E0B",
      hasLogo: false,
    })
  }
}
