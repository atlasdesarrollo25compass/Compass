import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, badRequest, serverError } from "@/lib/api-helpers"
import { writeFile, mkdir } from "fs/promises"
import path from "path"

const UPLOADS_DIR = process.env.UPLOADS_DIR || "./uploads"
const LOGO_DIR = path.join(UPLOADS_DIR, "branding")

// POST /api/settings/logo — upload logo (admin only)
export async function POST(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (user?.role !== "admin") return forbidden()

    const formData = await request.formData()
    const file = formData.get("logo") as File | null

    if (!file) return badRequest("No se proporcionó un archivo")

    // Validate it's an image
    if (!file.type.startsWith("image/")) {
      return badRequest("El archivo debe ser una imagen")
    }

    // Max 5MB
    if (file.size > 5 * 1024 * 1024) {
      return badRequest("El logo no puede superar 5MB")
    }

    // Save file
    await mkdir(LOGO_DIR, { recursive: true })
    const ext = path.extname(file.name) || ".png"
    const filename = `logo${ext}`
    const filePath = path.join(LOGO_DIR, filename)
    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(filePath, buffer)

    // Store relative path in DB
    const relativePath = `branding/${filename}`
    const config = await prisma.siteConfig.upsert({
      where: { id: "default" },
      update: { logoPath: relativePath },
      create: { id: "default", logoPath: relativePath },
    })

    return NextResponse.json(config)
  } catch (error) {
    return serverError(error)
  }
}

// GET /api/settings/logo — serve the logo image
export async function GET() {
  try {
    const config = await prisma.siteConfig.findUnique({ where: { id: "default" } })

    if (!config?.logoPath) {
      return new NextResponse(null, { status: 404 })
    }

    const filePath = path.join(UPLOADS_DIR, config.logoPath)

    try {
      const { readFile } = await import("fs/promises")
      const fileBuffer = await readFile(filePath)
      const ext = path.extname(config.logoPath).toLowerCase()
      const mimeMap: Record<string, string> = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".gif": "image/gif",
        ".webp": "image/webp",
        ".svg": "image/svg+xml",
      }
      const mime = mimeMap[ext] || "image/png"

      return new NextResponse(fileBuffer, {
        headers: {
          "Content-Type": mime,
          "Cache-Control": "public, max-age=3600",
        },
      })
    } catch {
      return new NextResponse(null, { status: 404 })
    }
  } catch {
    return new NextResponse(null, { status: 500 })
  }
}
