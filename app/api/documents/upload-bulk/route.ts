import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuthSession, unauthorized, forbidden, badRequest, serverError } from "@/lib/api-helpers"
import { writeFile, mkdir } from "fs/promises"
import path from "path"
import { v4 as uuidv4 } from "uuid"
import AdmZip from "adm-zip"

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

// Recursively find or create folders based on a path like "folder1/folder2"
async function ensureFolderPath(
  folderPath: string,
  groupId: string,
  parentFolderId: string | null
): Promise<string | null> {
  if (!folderPath) return parentFolderId

  const parts = folderPath.split("/").filter(Boolean)
  let currentParentId = parentFolderId

  for (const part of parts) {
    // Check if folder already exists
    let folder = await prisma.folder.findFirst({
      where: { name: part, groupId, parentId: currentParentId },
    })

    if (!folder) {
      folder = await prisma.folder.create({
        data: { name: part, groupId, parentId: currentParentId },
      })
    }

    currentParentId = folder.id
  }

  return currentParentId
}

async function saveDocument(
  fileBuffer: Buffer,
  fileName: string,
  fileSize: number,
  groupId: string,
  folderId: string | null,
  userId: string
): Promise<{ isNewVersion: boolean }> {
  // Ensure fileName is always just the base name (no slashes from ZIP entries)
  const safeName = path.basename(fileName.replace(/\\/g, "/"))
  const fileType = getFileType(safeName)

  // Check if a document with the same name already exists in the same group+folder
  const existingDoc = await prisma.document.findFirst({
    where: {
      name: safeName,
      groupId,
      folderId: folderId || null,
    },
  })

  if (existingDoc) {
    // Create a new version of the existing document
    const newVersion = existingDoc.currentVersion + 1
    const dirPath = path.join(UPLOADS_DIR, groupId, existingDoc.id, `v${newVersion}`)
    await mkdir(dirPath, { recursive: true })

    const filePath = path.join(dirPath, safeName)
    await writeFile(filePath, fileBuffer)

    const relativeFilePath = path.join(groupId, existingDoc.id, `v${newVersion}`, safeName)

    await prisma.document.update({
      where: { id: existingDoc.id },
      data: {
        size: fileSize,
        currentVersion: newVersion,
        versions: {
          create: {
            versionNumber: newVersion,
            size: fileSize,
            filePath: relativeFilePath,
            uploadedById: userId,
          },
        },
      },
    })

    return { isNewVersion: true }
  }

  // New document
  const fileId = uuidv4()
  const dirPath = path.join(UPLOADS_DIR, groupId, fileId, "v1")
  await mkdir(dirPath, { recursive: true })

  const filePath = path.join(dirPath, safeName)
  await writeFile(filePath, fileBuffer)

  const relativeFilePath = path.join(groupId, fileId, "v1", safeName)

  await prisma.document.create({
    data: {
      name: safeName,
      type: fileType,
      size: fileSize,
      currentVersion: 1,
      groupId,
      folderId: folderId || null,
      uploadedById: userId,
      versions: {
        create: {
          versionNumber: 1,
          size: fileSize,
          filePath: relativeFilePath,
          uploadedById: userId,
        },
      },
    },
  })

  return { isNewVersion: false }
}

// POST /api/documents/upload-bulk — Upload multiple files, folders, and ZIPs
export async function POST(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session) return unauthorized()
    if (session.user.role === "reader") return forbidden()

    const formData = await request.formData()
    const groupId = formData.get("groupId") as string | null
    const baseFolderId = formData.get("folderId") as string | null

    if (!groupId) return badRequest("groupId es requerido")

    const files = formData.getAll("files") as File[]
    const relativePaths = formData.getAll("relativePaths") as string[]

    if (!files.length) return badRequest("No se enviaron archivos")

    let totalUploaded = 0
    let totalUpdated = 0
    let totalFolders = 0

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const relativePath = relativePaths[i] || ""
      const fileBuffer = Buffer.from(await file.arrayBuffer())

      const isZip = file.name.toLowerCase().endsWith(".zip")

      if (isZip) {
        // Extract ZIP file
        try {
          const zip = new AdmZip(fileBuffer)
          const entries = zip.getEntries()

          // Create a root folder named after the ZIP (without .zip extension)
          const zipFolderName = file.name.replace(/\.zip$/i, "")
          const zipRootFolderId = await ensureFolderPath(zipFolderName, groupId, baseFolderId)
          totalFolders++

          for (const entry of entries) {
            // Skip directories themselves and hidden/system files
            if (entry.isDirectory) continue
            // Normalize path separators (some ZIPs use backslashes)
            const entryName = entry.entryName.replace(/\\/g, "/")
            if (entryName.startsWith("__MACOSX") || entryName.startsWith(".")) continue

            const entryFileName = entryName.split("/").pop() || ""
            if (!entryFileName || entryFileName.startsWith(".")) continue

            // Get the folder path within the ZIP (without the filename)
            const entryDir = entryName.includes("/")
              ? entryName.substring(0, entryName.lastIndexOf("/"))
              : ""

            // Create subfolder structure from ZIP inside the root ZIP folder
            let targetFolderId = zipRootFolderId
            if (entryDir) {
              targetFolderId = await ensureFolderPath(entryDir, groupId, zipRootFolderId)
            }

            const entryData = entry.getData()
            const result = await saveDocument(
              entryData,
              entryFileName,
              entryData.length,
              groupId,
              targetFolderId,
              session.user.id
            )
            if (result.isNewVersion) totalUpdated++
            else totalUploaded++
          }
        } catch (zipErr) {
          console.error("Error extracting ZIP:", zipErr)
          // If ZIP extraction fails, save as regular file
          const fallbackResult = await saveDocument(fileBuffer, file.name, file.size, groupId, baseFolderId, session.user.id)
          if (fallbackResult.isNewVersion) totalUpdated++
          else totalUploaded++
        }
      } else {
        // Regular file — check if it has a relative path (from folder upload)
        let targetFolderId = baseFolderId

        if (relativePath) {
          // relativePath is like "folderName/subFolder/file.txt"
          const dirPart = path.dirname(relativePath)
          if (dirPart && dirPart !== ".") {
            targetFolderId = await ensureFolderPath(dirPart, groupId, baseFolderId)
          }
        }

        const fileResult = await saveDocument(fileBuffer, file.name, file.size, groupId, targetFolderId, session.user.id)
        if (fileResult.isNewVersion) totalUpdated++
        else totalUploaded++
      }
    }

    // Log activity
    await prisma.activity.create({
      data: {
        action: "uploaded",
        targetType: "document",
        targetName: `${totalUploaded} archivo${totalUploaded !== 1 ? "s" : ""}`,
        userId: session.user.id,
        groupId,
      },
    })

    return NextResponse.json({
      success: true,
      uploaded: totalUploaded,
      updated: totalUpdated,
      foldersCreated: totalFolders,
    }, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
