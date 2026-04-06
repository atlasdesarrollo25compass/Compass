import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, badRequest, serverError } from "@/lib/api-helpers"
import { writeFile, mkdir } from "fs/promises"
import path from "path"
import { v4 as uuidv4 } from "uuid"

const UPLOADS_DIR = process.env.UPLOADS_DIR || "./uploads"

function getFileType(filename: string): "pdf" | "doc" | "xls" | "ppt" | "image" {
  const ext = filename.split(".").pop()?.toLowerCase() || ""
  if (ext === "pdf") return "pdf"
  if (["doc", "docx"].includes(ext)) return "doc"
  if (["xls", "xlsx", "csv"].includes(ext)) return "xls"
  if (["ppt", "pptx"].includes(ext)) return "ppt"
  if (["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"].includes(ext)) return "image"
  return "doc"
}

// POST /api/documents/upload — Upload a file
export async function POST(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role === "reader") return forbidden()

    const formData = await request.formData()
    const file = formData.get("file") as File | null
    const groupId = formData.get("groupId") as string | null
    const folderId = formData.get("folderId") as string | null

    if (!file || !groupId) return badRequest("Archivo y groupId son requeridos")

    const fileBuffer = Buffer.from(await file.arrayBuffer())
    const fileType = getFileType(file.name)

    // Check if a document with the same name already exists in the same group+folder
    const existingDoc = await prisma.document.findFirst({
      where: {
        name: file.name,
        groupId,
        folderId: folderId || null,
      },
    })

    if (existingDoc) {
      // Create a new version of the existing document
      const newVersion = existingDoc.currentVersion + 1
      const dirPath = path.join(UPLOADS_DIR, groupId, existingDoc.id, `v${newVersion}`)
      await mkdir(dirPath, { recursive: true })

      const filePath = path.join(dirPath, file.name)
      await writeFile(filePath, fileBuffer)

      const relativeFilePath = path.join(groupId, existingDoc.id, `v${newVersion}`, file.name)

      const updatedDoc = await prisma.document.update({
        where: { id: existingDoc.id },
        data: {
          size: file.size,
          currentVersion: newVersion,
          versions: {
            create: {
              versionNumber: newVersion,
              size: file.size,
              filePath: relativeFilePath,
              uploadedById: session.user.id,
            },
          },
        },
        include: {
          uploadedBy: {
            select: { id: true, name: true, email: true, role: true, status: true },
          },
          versions: {
            include: {
              uploadedBy: {
                select: { id: true, name: true, email: true, role: true, status: true },
              },
            },
          },
        },
      })

      await prisma.activity.create({
        data: {
          action: "uploaded",
          targetType: "document",
          targetName: `${file.name} (v${newVersion})`,
          userId: session.user.id,
          groupId,
        },
      })

      return NextResponse.json(updatedDoc, { status: 200 })
    }

    // New document — create from scratch
    const fileId = uuidv4()
    const dirPath = path.join(UPLOADS_DIR, groupId, fileId, "v1")
    await mkdir(dirPath, { recursive: true })

    const filePath = path.join(dirPath, file.name)
    await writeFile(filePath, fileBuffer)

    const relativeFilePath = path.join(groupId, fileId, "v1", file.name)

    const document = await prisma.document.create({
      data: {
        name: file.name,
        type: fileType,
        size: file.size,
        currentVersion: 1,
        groupId,
        folderId: folderId || null,
        uploadedById: session.user.id,
        versions: {
          create: {
            versionNumber: 1,
            size: file.size,
            filePath: relativeFilePath,
            uploadedById: session.user.id,
          },
        },
      },
      include: {
        uploadedBy: {
          select: { id: true, name: true, email: true, role: true, status: true },
        },
        versions: {
          include: {
            uploadedBy: {
              select: { id: true, name: true, email: true, role: true, status: true },
            },
          },
        },
      },
    })

    await prisma.activity.create({
      data: {
        action: "uploaded",
        targetType: "document",
        targetName: file.name,
        userId: session.user.id,
        groupId,
      },
    })

    return NextResponse.json(document, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
