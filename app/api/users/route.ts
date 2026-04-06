import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, badRequest, serverError } from "@/lib/api-helpers"
import bcrypt from "bcryptjs"

// GET /api/users — List all users (admin only)
export async function GET() {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role !== "admin") return forbidden()

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        avatar: true,
        createdAt: true,
      },
      orderBy: { name: "asc" },
    })

    return NextResponse.json(users)
  } catch (error) {
    return serverError(error)
  }
}

// POST /api/users — Create a new user (admin only)
export async function POST(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role !== "admin") return forbidden()

    const body = await request.json()
    const { name, email, password, role } = body

    if (!name || !email || !password) {
      return badRequest("Nombre, correo y contraseña son requeridos")
    }

    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser) {
      return badRequest("Ya existe un usuario con ese correo")
    }

    const hashedPassword = await bcrypt.hash(password, 12)

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: role || "reader",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
    })

    return NextResponse.json(user, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
