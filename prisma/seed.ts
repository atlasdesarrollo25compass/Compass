import { PrismaClient } from "../lib/generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import bcrypt from "bcryptjs"

const adapter = new PrismaPg(process.env.DATABASE_URL as string)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log("🌱 Seeding database...")

  // ─── Create Users ────────────────────────────────────────
  const adminPassword = await bcrypt.hash("admin123", 12)
  const userPassword = await bcrypt.hash("user123", 12)

  const admin = await prisma.user.upsert({
    where: { email: "admin@docmanager.com" },
    update: {},
    create: {
      name: "Juan Pérez",
      email: "admin@docmanager.com",
      password: adminPassword,
      role: "admin",
      status: "active",
    },
  })

  const maria = await prisma.user.upsert({
    where: { email: "maria.garcia@empresa.com" },
    update: {},
    create: {
      name: "María García",
      email: "maria.garcia@empresa.com",
      password: userPassword,
      role: "editor",
      status: "active",
    },
  })

  const carlos = await prisma.user.upsert({
    where: { email: "carlos.lopez@empresa.com" },
    update: {},
    create: {
      name: "Carlos López",
      email: "carlos.lopez@empresa.com",
      password: userPassword,
      role: "reader",
      status: "active",
    },
  })

  const ana = await prisma.user.upsert({
    where: { email: "ana.martinez@empresa.com" },
    update: {},
    create: {
      name: "Ana Martínez",
      email: "ana.martinez@empresa.com",
      password: userPassword,
      role: "editor",
      status: "inactive",
    },
  })

  const pedro = await prisma.user.upsert({
    where: { email: "pedro.sanchez@empresa.com" },
    update: {},
    create: {
      name: "Pedro Sánchez",
      email: "pedro.sanchez@empresa.com",
      password: userPassword,
      role: "reader",
      status: "active",
    },
  })

  const laura = await prisma.user.upsert({
    where: { email: "laura.rodriguez@empresa.com" },
    update: {},
    create: {
      name: "Laura Rodríguez",
      email: "laura.rodriguez@empresa.com",
      password: userPassword,
      role: "admin",
      status: "active",
    },
  })

  console.log("✅ Users created")

  // ─── Create Groups ───────────────────────────────────────
  const groups = await Promise.all([
    prisma.group.create({
      data: {
        name: "Marketing",
        description: "Documentos y recursos del equipo de marketing",
        color: "#6366f1",
      },
    }),
    prisma.group.create({
      data: {
        name: "Ingeniería",
        description: "Documentación técnica y especificaciones",
        color: "#22c55e",
      },
    }),
    prisma.group.create({
      data: {
        name: "Recursos Humanos",
        description: "Políticas de RRHH y documentos de empleados",
        color: "#f59e0b",
      },
    }),
    prisma.group.create({
      data: {
        name: "Finanzas",
        description: "Reportes financieros y presupuestos",
        color: "#ef4444",
      },
    }),
    prisma.group.create({
      data: {
        name: "Legal",
        description: "Contratos y documentos legales",
        color: "#8b5cf6",
      },
    }),
    prisma.group.create({
      data: {
        name: "Diseño",
        description: "Recursos de diseño y guías de marca",
        color: "#ec4899",
      },
    }),
  ])

  console.log("✅ Groups created")

  // ─── Add Members to Groups ───────────────────────────────
  const allUsers = [admin, maria, carlos, ana, pedro, laura]
  for (const group of groups) {
    for (const user of allUsers) {
      await prisma.groupMember.create({
        data: {
          userId: user.id,
          groupId: group.id,
          role: user.role,
        },
      })
    }
  }

  console.log("✅ Group memberships created")

  // ─── Create Folders ──────────────────────────────────────
  const marketing = groups[0]
  const engineering = groups[1]

  const campaignsFolder = await prisma.folder.create({
    data: { name: "Campañas Q1", groupId: marketing.id },
  })

  const brandFolder = await prisma.folder.create({
    data: { name: "Recursos de Marca", groupId: marketing.id },
  })

  const socialFolder = await prisma.folder.create({
    data: { name: "Redes Sociales", groupId: marketing.id, parentId: campaignsFolder.id },
  })

  const apiDocsFolder = await prisma.folder.create({
    data: { name: "Documentación API", groupId: engineering.id },
  })

  const archFolder = await prisma.folder.create({
    data: { name: "Arquitectura", groupId: engineering.id },
  })

  console.log("✅ Folders created")

  // ─── Create Documents with Versions ──────────────────────
  await prisma.document.create({
    data: {
      name: "Estrategia de Marketing 2024.pdf",
      type: "pdf",
      size: 2456000,
      currentVersion: 2,
      groupId: marketing.id,
      folderId: campaignsFolder.id,
      uploadedById: maria.id,
      versions: {
        create: [
          { versionNumber: 1, uploadedById: maria.id, size: 2100000, filePath: "seed/placeholder.pdf" },
          { versionNumber: 2, uploadedById: maria.id, size: 2456000, filePath: "seed/placeholder.pdf" },
        ],
      },
    },
  })

  await prisma.document.create({
    data: {
      name: "Guía de Marca.doc",
      type: "doc",
      size: 1234000,
      currentVersion: 1,
      groupId: marketing.id,
      folderId: brandFolder.id,
      uploadedById: admin.id,
      versions: {
        create: [
          { versionNumber: 1, uploadedById: admin.id, size: 1234000, filePath: "seed/placeholder.doc" },
        ],
      },
    },
  })

  await prisma.document.create({
    data: {
      name: "Análisis de Presupuesto Q1.xls",
      type: "xls",
      size: 567000,
      currentVersion: 1,
      groupId: groups[3].id,
      uploadedById: ana.id,
      versions: {
        create: [
          { versionNumber: 1, uploadedById: ana.id, size: 567000, filePath: "seed/placeholder.xls" },
        ],
      },
    },
  })

  await prisma.document.create({
    data: {
      name: "Presentación General API.ppt",
      type: "ppt",
      size: 8900000,
      currentVersion: 3,
      groupId: engineering.id,
      folderId: apiDocsFolder.id,
      uploadedById: carlos.id,
      versions: {
        create: [
          { versionNumber: 1, uploadedById: carlos.id, size: 7800000, filePath: "seed/placeholder.ppt" },
          { versionNumber: 2, uploadedById: carlos.id, size: 8500000, filePath: "seed/placeholder.ppt" },
          { versionNumber: 3, uploadedById: carlos.id, size: 8900000, filePath: "seed/placeholder.ppt" },
        ],
      },
    },
  })

  await prisma.document.create({
    data: {
      name: "Foto del Equipo.jpg",
      type: "image",
      size: 3450000,
      currentVersion: 1,
      groupId: groups[2].id,
      uploadedById: pedro.id,
      versions: {
        create: [
          { versionNumber: 1, uploadedById: pedro.id, size: 3450000, filePath: "seed/placeholder.jpg" },
        ],
      },
    },
  })

  await prisma.document.create({
    data: {
      name: "Plantilla de Contrato.doc",
      type: "doc",
      size: 890000,
      currentVersion: 1,
      groupId: groups[4].id,
      uploadedById: laura.id,
      versions: {
        create: [
          { versionNumber: 1, uploadedById: laura.id, size: 890000, filePath: "seed/placeholder.doc" },
        ],
      },
    },
  })

  console.log("✅ Documents & versions created")

  // ─── Create Activities ───────────────────────────────────
  await prisma.activity.createMany({
    data: [
      { action: "uploaded", targetType: "document", targetName: "Estrategia de Marketing 2024.pdf", userId: maria.id, groupId: marketing.id },
      { action: "edited", targetType: "document", targetName: "Guía de Marca.doc", userId: admin.id, groupId: marketing.id },
      { action: "created", targetType: "folder", targetName: "Documentación API", userId: carlos.id, groupId: engineering.id },
      { action: "uploaded", targetType: "document", targetName: "Análisis de Presupuesto Q1.xls", userId: ana.id, groupId: groups[3].id },
      { action: "moved", targetType: "document", targetName: "Foto del Equipo.jpg", userId: pedro.id, groupId: groups[2].id },
      { action: "renamed", targetType: "document", targetName: "Plantilla de Contrato.doc", userId: laura.id, groupId: groups[4].id },
    ],
  })

  console.log("✅ Activities created")

  // ─── Create Notifications ────────────────────────────────
  await prisma.notification.createMany({
    data: [
      { message: "María García subió un nuevo documento", userId: admin.id, groupId: marketing.id, read: false },
      { message: "Fuiste agregado al grupo Finanzas", userId: admin.id, groupId: groups[3].id, read: false },
      { message: "Carlos López comentó en Presentación General API", userId: admin.id, groupId: engineering.id, read: true },
      { message: "Nueva versión de Plantilla de Contrato disponible", userId: admin.id, groupId: groups[4].id, read: true },
    ],
  })

  console.log("✅ Notifications created")
  console.log("\n🎉 Seed completed!")
  console.log("─────────────────────────────────────")
  console.log("Admin login: admin@docmanager.com / admin123")
  console.log("User login:  maria.garcia@empresa.com / user123")
  console.log("─────────────────────────────────────")
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
