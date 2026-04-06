import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { getAuthSession, unauthorized, badRequest, serverError } from "@/lib/api-helpers"

// POST /api/auth/change-password
export async function POST(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()

    const { currentPassword, newPassword } = await request.json()

    if (!newPassword || newPassword.length < 6) {
      return badRequest("La nueva contraseña debe tener al menos 6 caracteres")
    }

    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!user) return unauthorized()

    // Forced password change (first login) — no current password needed
    if (user.mustChangePassword) {
      // Skip current password validation entirely
    } else if (currentPassword) {
      // Voluntary change — validate current password
      const isValid = await bcrypt.compare(currentPassword, user.password)
      if (!isValid) {
        return badRequest("La contraseña actual es incorrecta")
      }
    } else {
      return badRequest("Debes proporcionar tu contraseña actual")
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12)

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        mustChangePassword: false,
      },
    })

    return NextResponse.json({ success: true, message: "Contraseña actualizada correctamente" })
  } catch (error) {
    return serverError(error)
  }
}
