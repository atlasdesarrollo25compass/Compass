"use client"

import React, { useState, useEffect, useCallback, useRef, DragEvent } from 'react'
import {
  ArrowLeft,
  ChevronRight,
  FolderOpen,
  FileText,
  FileSpreadsheet,
  Presentation,
  ImageIcon,
  Grid3X3,
  List,
  Upload,
  FolderPlus,
  FolderUp,
  Search,
  Filter,
  SortAsc,
  MoreHorizontal,
  Download,
  Eye,
  Pencil,
  Move,
  History,
  Trash2,
  File,
  FileArchive
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Skeleton } from '@/components/ui/skeleton'
import { formatFileSize, formatRelativeTime } from '@/lib/mock-data'
import { useAuth } from '@/lib/auth-context'
import type { FileType, BreadcrumbItem as BreadcrumbItemType } from '@/lib/types'

interface ApiDocument {
  id: string
  name: string
  type: FileType
  size: number
  currentVersion: number
  groupId: string
  folderId: string | null
  uploadedBy: { id: string; name: string; email: string; role: string; status: string }
  createdAt: string
  updatedAt: string
  versions: {
    id: string
    versionNumber: number
    uploadedBy: { id: string; name: string; email: string; role: string; status: string }
    createdAt: string
    size: number
  }[]
}

interface ApiFolder {
  id: string
  name: string
  groupId: string
  parentId: string | null
  documentCount: number
  childrenCount: number
  createdAt: string
}

interface ApiGroup {
  id: string
  name: string
  color: string
}

interface FileExplorerProps {
  groupId: string
  onPreviewDocument: (doc: ApiDocument) => void
  onVersionHistory: (doc: ApiDocument) => void
}

const getFileIcon = (type: FileType) => {
  switch (type) {
    case 'pdf': return FileText
    case 'doc': return File
    case 'xls': return FileSpreadsheet
    case 'ppt': return Presentation
    case 'image': return ImageIcon
    case 'folder': return FolderOpen
    default: return FileText
  }
}

const getFileColor = (type: FileType) => {
  switch (type) {
    case 'pdf': return 'text-red-500'
    case 'doc': return 'text-blue-500'
    case 'xls': return 'text-green-500'
    case 'ppt': return 'text-orange-500'
    case 'image': return 'text-purple-500'
    case 'folder': return 'text-yellow-500'
    default: return 'text-muted-foreground'
  }
}

export function FileExplorer({ groupId, onPreviewDocument, onVersionHistory }: FileExplorerProps) {
  const { user } = useAuth()
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list')
  const [currentFolderId, setCurrentFolderId] = useState<string | undefined>()
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('name')
  const [filterType, setFilterType] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [group, setGroup] = useState<ApiGroup | null>(null)
  const [currentFolders, setCurrentFolders] = useState<ApiFolder[]>([])
  const [currentDocuments, setCurrentDocuments] = useState<ApiDocument[]>([])
  const [breadcrumbTrail, setBreadcrumbTrail] = useState<{ id: string; name: string }[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)
  const [uploadProgress, setUploadProgress] = useState('')

  // Modal states
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [deleteDocId, setDeleteDocId] = useState<string | null>(null)
  const [deleteDocName, setDeleteDocName] = useState('')
  const [isDeleteFolderOpen, setIsDeleteFolderOpen] = useState(false)
  const [deleteFolderId, setDeleteFolderId] = useState<string | null>(null)
  const [deleteFolderName, setDeleteFolderName] = useState('')
  const [isRenameOpen, setIsRenameOpen] = useState(false)
  const [renameDocId, setRenameDocId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)

  const canEdit = user?.role === 'admin' || user?.role === 'editor'

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const folderParam = currentFolderId ? `&parentId=${currentFolderId}` : ''
      const [foldersRes, docsRes] = await Promise.all([
        fetch(`/api/folders?groupId=${groupId}${folderParam}`),
        fetch(`/api/documents?groupId=${groupId}${currentFolderId ? `&folderId=${currentFolderId}` : ''}`),
      ])
      const foldersData = await foldersRes.json()
      const docsData = await docsRes.json()
      setCurrentFolders(foldersData)
      setCurrentDocuments(docsData)
    } catch (err) {
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }, [groupId, currentFolderId])

  useEffect(() => {
    fetch(`/api/groups/${groupId}`)
      .then(res => res.json())
      .then(setGroup)
      .catch(console.error)
  }, [groupId])

  useEffect(() => { fetchData() }, [fetchData])

  // Build breadcrumb
  const breadcrumbItems: BreadcrumbItemType[] = [
    { id: groupId, name: group?.name || 'Grupo', type: 'group' },
    ...breadcrumbTrail.map(item => ({ id: item.id, name: item.name, type: 'folder' as const })),
  ]

  const handleBreadcrumbClick = (item: BreadcrumbItemType) => {
    if (item.type === 'group') {
      setCurrentFolderId(undefined)
      setBreadcrumbTrail([])
    } else {
      const idx = breadcrumbTrail.findIndex(b => b.id === item.id)
      if (idx >= 0) {
        setBreadcrumbTrail(breadcrumbTrail.slice(0, idx + 1))
      }
      setCurrentFolderId(item.id)
    }
  }

  const handleFolderClick = (folder: ApiFolder) => {
    setBreadcrumbTrail(prev => [...prev, { id: folder.id, name: folder.name }])
    setCurrentFolderId(folder.id)
  }

  // Upload files using the bulk endpoint (handles ZIPs, folders, multiple files)
  const doBulkUpload = async (files: File[], relativePaths?: string[]) => {
    if (!files.length) return
    setIsUploading(true)

    const isZip = files.length === 1 && files[0].name.toLowerCase().endsWith('.zip')
    const isFolder = relativePaths && relativePaths.some(p => p.includes('/'))
    const label = isZip
      ? `Descomprimiendo "${files[0].name}"...`
      : isFolder
        ? `Subiendo carpeta (${files.length} archivos)...`
        : files.length === 1
          ? `Subiendo "${files[0].name}"...`
          : `Subiendo ${files.length} archivos...`
    setUploadProgress(label)

    const formData = new FormData()
    formData.append('groupId', groupId)
    if (currentFolderId) formData.append('folderId', currentFolderId)
    files.forEach(f => formData.append('files', f))
    if (relativePaths) {
      relativePaths.forEach(p => formData.append('relativePaths', p))
    } else {
      files.forEach(() => formData.append('relativePaths', ''))
    }

    try {
      const res = await fetch('/api/documents/upload-bulk', { method: 'POST', body: formData })
      if (res.ok) {
        const data = await res.json()
        const updatedMsg = data.updated > 0 ? `, ${data.updated} actualizado${data.updated !== 1 ? 's' : ''}` : ''
        if (isZip) {
          toast.success(`ZIP descomprimido: ${data.uploaded} nuevo${data.uploaded !== 1 ? 's' : ''}${updatedMsg}`)
        } else if (files.length === 1 && !data.updated) {
          toast.success(`"${files[0].name}" subido correctamente`)
        } else if (files.length === 1 && data.updated) {
          toast.success(`"${files[0].name}" actualizado a nueva versión`)
        } else {
          toast.success(`${data.uploaded} nuevo${data.uploaded !== 1 ? 's' : ''}${updatedMsg}`)
        }
        fetchData()
      } else {
        toast.error('Error al subir archivos')
      }
    } catch {
      toast.error('Error de conexión al subir archivos')
    } finally {
      setIsUploading(false)
      setUploadProgress('')
    }
  }

  // Single/multi file input handler
  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files
    if (!fileList || !fileList.length) return
    const files = Array.from(fileList)
    await doBulkUpload(files)
    e.target.value = ''
  }

  // Folder input handler (webkitdirectory)
  const handleUploadFolder = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files
    if (!fileList || !fileList.length) return
    const files: File[] = []
    const paths: string[] = []
    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i]
      // Skip hidden files
      if (f.name.startsWith('.')) continue
      files.push(f)
      // webkitRelativePath is like "folderName/sub/file.txt"
      paths.push((f as any).webkitRelativePath || '')
    }
    if (files.length) await doBulkUpload(files, paths)
    e.target.value = ''
  }

  // Helper: recursively collect files from a dropped directory entry
  const collectFilesFromEntry = async (entry: FileSystemEntry, basePath: string): Promise<{ file: File; path: string }[]> => {
    const results: { file: File; path: string }[] = []
    if (entry.isFile) {
      const fileEntry = entry as FileSystemFileEntry
      const file = await new Promise<File>((resolve, reject) => fileEntry.file(resolve, reject))
      if (!file.name.startsWith('.')) {
        results.push({ file, path: basePath ? `${basePath}/${file.name}` : file.name })
      }
    } else if (entry.isDirectory) {
      const dirEntry = entry as FileSystemDirectoryEntry
      const reader = dirEntry.createReader()
      const entries = await new Promise<FileSystemEntry[]>((resolve, reject) =>
        reader.readEntries(resolve, reject)
      )
      for (const child of entries) {
        const childPath = basePath ? `${basePath}/${entry.name}` : entry.name
        const childFiles = await collectFilesFromEntry(child, childPath)
        results.push(...childFiles)
      }
    }
    return results
  }

  // Drag & drop handlers
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); setIsDragOver(true) }
  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); setIsDragOver(false) }
  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragOver(false)

    // Try to read directory entries (for folder drops)
    const items = e.dataTransfer.items
    if (items && items.length > 0) {
      const allFiles: File[] = []
      const allPaths: string[] = []
      let hasDirectories = false

      for (let i = 0; i < items.length; i++) {
        const entry = items[i].webkitGetAsEntry?.()
        if (entry) {
          if (entry.isDirectory) hasDirectories = true
          const collected = await collectFilesFromEntry(entry, '')
          for (const c of collected) {
            allFiles.push(c.file)
            allPaths.push(c.path)
          }
        }
      }

      if (allFiles.length > 0) {
        await doBulkUpload(allFiles, hasDirectories ? allPaths : undefined)
        return
      }
    }

    // Fallback: regular file list
    const fileList = e.dataTransfer.files
    if (fileList.length > 0) {
      await doBulkUpload(Array.from(fileList))
    }
  }

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return
    try {
      const res = await fetch('/api/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newFolderName.trim(), groupId, parentId: currentFolderId || null }),
      })
      if (res.ok) {
        toast.success(`Carpeta "${newFolderName.trim()}" creada`)
        fetchData()
      } else {
        toast.error('Error al crear la carpeta')
      }
    } catch {
      toast.error('Error de conexión')
    }
    setNewFolderName('')
    setIsCreateFolderOpen(false)
  }

  const handleDeleteDocument = async () => {
    if (!deleteDocId) return
    try {
      const res = await fetch(`/api/documents/${deleteDocId}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('Documento eliminado')
        fetchData()
      } else {
        toast.error('Error al eliminar')
      }
    } catch {
      toast.error('Error de conexión')
    }
    setDeleteDocId(null)
    setIsDeleteOpen(false)
  }

  const handleDeleteFolder = async () => {
    if (!deleteFolderId) return
    try {
      const res = await fetch(`/api/folders/${deleteFolderId}`, { method: 'DELETE' })
      if (res.ok) {
        const data = await res.json()
        toast.success(`Carpeta "${deleteFolderName}" eliminada (${data.deleted?.documents || 0} documentos)`)
        fetchData()
      } else {
        toast.error('Error al eliminar carpeta')
      }
    } catch {
      toast.error('Error de conexión')
    }
    setDeleteFolderId(null)
    setDeleteFolderName('')
    setIsDeleteFolderOpen(false)
  }

  const handleRename = async () => {
    if (!renameDocId || !renameValue.trim()) return
    try {
      const res = await fetch(`/api/documents/${renameDocId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: renameValue.trim() }),
      })
      if (res.ok) {
        toast.success('Documento renombrado')
        fetchData()
      } else {
        toast.error('Error al renombrar')
      }
    } catch {
      toast.error('Error de conexión')
    }
    setRenameDocId(null)
    setIsRenameOpen(false)
  }

  const handleDownload = (docId: string) => {
    window.open(`/api/documents/${docId}/download`, '_blank')
  }

  const filteredDocuments = currentDocuments.filter(doc => {
    if (searchQuery && !doc.name.toLowerCase().includes(searchQuery.toLowerCase())) return false
    if (filterType !== 'all' && doc.type !== filterType) return false
    return true
  })

  const sortedItems = [...filteredDocuments].sort((a, b) => {
    switch (sortBy) {
      case 'name': return a.name.localeCompare(b.name)
      case 'date': return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      case 'size': return b.size - a.size
      default: return 0
    }
  })

  const EmptyState = () => (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="h-14 w-14 rounded-xl bg-muted/60 flex items-center justify-center mb-4">
        <FolderOpen className="h-7 w-7 text-muted-foreground/60" />
      </div>
      <h3 className="font-semibold text-base mb-1">
        {currentFolderId ? 'Carpeta vacía' : 'Sin documentos'}
      </h3>
      <p className="text-muted-foreground text-sm max-w-xs mb-5">
        {currentFolderId
          ? 'Sube archivos o crea carpetas para comenzar'
          : 'Sube tu primer documento a este grupo'}
      </p>
      {canEdit && (
        <div className="flex gap-2 flex-wrap justify-center">
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setIsCreateFolderOpen(true)}>
            <FolderPlus className="mr-1.5 h-3.5 w-3.5" />
            Nueva Carpeta
          </Button>
          <Button size="sm" className="h-8 text-xs" onClick={() => fileInputRef.current?.click()}>
            <Upload className="mr-1.5 h-3.5 w-3.5" />
            Subir Archivos
          </Button>
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => folderInputRef.current?.click()}>
            <FolderUp className="mr-1.5 h-3.5 w-3.5" />
            Subir Carpeta
          </Button>
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-4" onDragOver={canEdit ? handleDragOver : undefined} onDragLeave={canEdit ? handleDragLeave : undefined} onDrop={canEdit ? handleDrop : undefined}>
      {/* Drag & Drop Overlay */}
      {isDragOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="rounded-2xl border-2 border-dashed border-primary bg-primary/5 p-12 text-center">
            <Upload className="h-12 w-12 text-primary mx-auto mb-3" />
            <p className="text-lg font-semibold text-foreground">Suelta archivos, carpetas o ZIPs aquí</p>
            <p className="text-sm text-muted-foreground mt-1">Los archivos ZIP se descomprimirán automáticamente</p>
          </div>
        </div>
      )}

      {/* Upload indicator */}
      {isUploading && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 flex items-center gap-3">
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent" />
          <span className="text-sm text-primary font-medium">{uploadProgress || 'Subiendo...'}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          {currentFolderId && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={() => {
                if (breadcrumbTrail.length > 0) {
                  const newTrail = [...breadcrumbTrail]
                  newTrail.pop()
                  setBreadcrumbTrail(newTrail)
                  setCurrentFolderId(newTrail.length > 0 ? newTrail[newTrail.length - 1].id : undefined)
                } else {
                  setCurrentFolderId(undefined)
                }
              }}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <Breadcrumb>
            <BreadcrumbList>
              {breadcrumbItems.map((item, index) => (
                <React.Fragment key={item.id}>
                  <BreadcrumbItem>
                    {index === breadcrumbItems.length - 1 ? (
                      <BreadcrumbPage>{item.name}</BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink
                        onClick={() => handleBreadcrumbClick(item)}
                        className="cursor-pointer hover:text-foreground"
                      >
                        {item.name}
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                  {index < breadcrumbItems.length - 1 && (
                    <BreadcrumbSeparator>
                      <ChevronRight className="h-4 w-4" />
                    </BreadcrumbSeparator>
                  )}
                </React.Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
          <p className="text-sm text-muted-foreground mt-1">
            {currentFolders.length} carpetas, {filteredDocuments.length} documentos
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        {canEdit && (
          <>
            <input ref={fileInputRef} type="file" className="hidden" onChange={handleUploadFile} multiple accept="*/*" />
            {/* @ts-expect-error webkitdirectory is a non-standard attribute */}
            <input ref={folderInputRef} type="file" className="hidden" onChange={handleUploadFolder} webkitdirectory="" directory="" multiple />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="h-8 text-xs font-medium">
                  <Upload className="mr-1.5 h-3.5 w-3.5" />
                  Subir
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                  <File className="mr-2 h-4 w-4" />
                  Archivos
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => folderInputRef.current?.click()}>
                  <FolderUp className="mr-2 h-4 w-4" />
                  Carpeta completa
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => {
                  const input = document.createElement('input')
                  input.type = 'file'
                  input.accept = '.zip'
                  input.onchange = async (ev) => {
                    const f = (ev.target as HTMLInputElement).files?.[0]
                    if (f) await doBulkUpload([f])
                  }
                  input.click()
                }}>
                  <FileArchive className="mr-2 h-4 w-4" />
                  Archivo ZIP (descomprimir)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" size="sm" className="h-8 text-xs font-medium" onClick={() => setIsCreateFolderOpen(true)}>
              <FolderPlus className="mr-1.5 h-3.5 w-3.5" />
              Nueva Carpeta
            </Button>
          </>
        )}
        <div className="flex-1" />
        <div className="relative w-full sm:w-56">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Buscar archivos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-8 text-xs bg-muted/40 border-border/50 focus:bg-background"
          />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-28 h-8 text-xs">
            <Filter className="h-3.5 w-3.5 mr-1.5" />
            <SelectValue placeholder="Filtrar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="pdf">PDF</SelectItem>
            <SelectItem value="doc">Word</SelectItem>
            <SelectItem value="xls">Excel</SelectItem>
            <SelectItem value="ppt">PowerPoint</SelectItem>
            <SelectItem value="image">Imágenes</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-28 h-8 text-xs">
            <SortAsc className="h-3.5 w-3.5 mr-1.5" />
            <SelectValue placeholder="Ordenar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Nombre</SelectItem>
            <SelectItem value="date">Fecha</SelectItem>
            <SelectItem value="size">Tamaño</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex border border-border/60 rounded-lg overflow-hidden">
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-8 w-8 rounded-none"
            onClick={() => setViewMode('list')}
          >
            <List className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-8 w-8 rounded-none"
            onClick={() => setViewMode('grid')}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-4 p-3 rounded-lg border border-border">
              <Skeleton className="h-10 w-10 rounded" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && currentFolders.length === 0 && sortedItems.length === 0 && <EmptyState />}

      {/* File List */}
      {!isLoading && (currentFolders.length > 0 || sortedItems.length > 0) && (
        <>
          {viewMode === 'list' ? (
            <div className="rounded-xl border border-border/60 overflow-hidden bg-card divide-y divide-border/30">
              {/* Folders */}
              {currentFolders.map((folder) => (
                <div
                  key={folder.id}
                  className="group flex items-center gap-3 px-3 py-2 hover:bg-accent/40 cursor-pointer transition-colors"
                  onClick={() => handleFolderClick(folder)}
                >
                  <div className="h-7 w-7 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                    <FolderOpen className="h-3.5 w-3.5 text-amber-500" />
                  </div>
                  <span className="truncate text-[13px] font-medium flex-1 min-w-0">{folder.name}</span>
                  <span className="text-[11px] text-muted-foreground/50 shrink-0 hidden sm:inline">
                    {formatRelativeTime(new Date(folder.createdAt))}
                  </span>
                  {canEdit && (
                    <div onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => { setDeleteFolderId(folder.id); setDeleteFolderName(folder.name); setIsDeleteFolderOpen(true) }}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Eliminar carpeta
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}
                </div>
              ))}
              {/* Documents */}
              {sortedItems.map((doc) => {
                const FileIcon = getFileIcon(doc.type)
                return (
                  <div
                    key={doc.id}
                    className="group flex items-center gap-3 px-3 py-2 hover:bg-accent/40 transition-colors cursor-pointer"
                    onClick={() => onPreviewDocument(doc)}
                  >
                    <div className="h-7 w-7 rounded-lg bg-muted/50 flex items-center justify-center shrink-0">
                      <FileIcon className={`h-3.5 w-3.5 ${getFileColor(doc.type)}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="truncate text-[13px] block">{doc.name}</span>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground/50 mt-0.5">
                        <span>{formatFileSize(doc.size)}</span>
                        <span>·</span>
                        <span className="uppercase">{doc.type}</span>
                        <span className="hidden sm:inline">·</span>
                        <span className="hidden sm:inline">{formatRelativeTime(new Date(doc.createdAt))}</span>
                      </div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => onPreviewDocument(doc)}>
                            <Eye className="mr-2 h-4 w-4" />
                            Vista Previa
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDownload(doc.id)}>
                            <Download className="mr-2 h-4 w-4" />
                            Descargar
                          </DropdownMenuItem>
                          {canEdit && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => {
                                setRenameDocId(doc.id)
                                setRenameValue(doc.name)
                                setIsRenameOpen(true)
                              }}>
                                <Pencil className="mr-2 h-4 w-4" />
                                Renombrar
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => onVersionHistory(doc)}>
                                <History className="mr-2 h-4 w-4" />
                                Historial de Versiones
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => {
                                  setDeleteDocId(doc.id)
                                  setDeleteDocName(doc.name)
                                  setIsDeleteOpen(true)
                                }}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Eliminar
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            /* Grid View */
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {/* Folders */}
              {currentFolders.map((folder) => (
                <div
                  key={folder.id}
                  className="group relative rounded-xl border border-border/60 bg-card p-4 cursor-pointer hover:border-border hover:shadow-sm transition-all duration-200"
                  onClick={() => handleFolderClick(folder)}
                >
                  {canEdit && (
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7">
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => { setDeleteFolderId(folder.id); setDeleteFolderName(folder.name); setIsDeleteFolderOpen(true) }}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Eliminar carpeta
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}
                  <div className="flex flex-col items-center text-center">
                    <div className="h-14 w-14 rounded-xl bg-amber-500/10 flex items-center justify-center mb-3">
                      <FolderOpen className="h-7 w-7 text-amber-500" />
                    </div>
                    <p className="text-[13px] font-medium truncate w-full">{folder.name}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{folder.documentCount} elementos</p>
                  </div>
                </div>
              ))}
              {/* Documents */}
              {sortedItems.map((doc) => {
                const FileIcon = getFileIcon(doc.type)
                return (
                  <div key={doc.id} className="group relative rounded-xl border border-border/60 bg-card p-4 hover:border-border hover:shadow-sm transition-all duration-200 cursor-pointer" onClick={() => onPreviewDocument(doc)}>
                    <div className="flex flex-col items-center text-center">
                      <div className="h-14 w-14 rounded-xl bg-muted/50 flex items-center justify-center mb-3">
                        <FileIcon className={`h-7 w-7 ${getFileColor(doc.type)}`} />
                      </div>
                      <p className="text-[13px] font-medium truncate w-full">{doc.name}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{formatFileSize(doc.size)}</p>
                    </div>
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => onPreviewDocument(doc)}>
                              <Eye className="mr-2 h-4 w-4" />
                              Vista Previa
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDownload(doc.id)}>
                              <Download className="mr-2 h-4 w-4" />
                              Descargar
                            </DropdownMenuItem>
                            {canEdit && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => {
                                  setRenameDocId(doc.id)
                                  setRenameValue(doc.name)
                                  setIsRenameOpen(true)
                                }}>
                                  <Pencil className="mr-2 h-4 w-4" />
                                  Renombrar
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => onVersionHistory(doc)}>
                                  <History className="mr-2 h-4 w-4" />
                                  Historial de Versiones
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onClick={() => {
                                    setDeleteDocId(doc.id)
                                    setDeleteDocName(doc.name)
                                    setIsDeleteOpen(true)
                                  }}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Eliminar
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* Create Folder Dialog */}
      <Dialog open={isCreateFolderOpen} onOpenChange={setIsCreateFolderOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Nueva Carpeta</DialogTitle>
            <DialogDescription>Ingresa el nombre para la nueva carpeta</DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Nombre de la carpeta"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
            autoFocus
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsCreateFolderOpen(false); setNewFolderName('') }}>Cancelar</Button>
            <Button onClick={handleCreateFolder} disabled={!newFolderName.trim()}>Crear</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={(v) => { if (!v) { setIsDeleteOpen(false); setDeleteDocId(null) } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Eliminar Documento</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar &quot;{deleteDocName}&quot;? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsDeleteOpen(false); setDeleteDocId(null) }}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDeleteDocument}>Eliminar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Folder Confirmation Dialog */}
      <Dialog open={isDeleteFolderOpen} onOpenChange={(v) => { if (!v) { setIsDeleteFolderOpen(false); setDeleteFolderId(null); setDeleteFolderName('') } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Eliminar Carpeta</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar &quot;{deleteFolderName}&quot;? Se eliminarán todos los documentos y subcarpetas dentro de ella. Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsDeleteFolderOpen(false); setDeleteFolderId(null); setDeleteFolderName('') }}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDeleteFolder}>Eliminar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename Dialog */}
      <Dialog open={isRenameOpen} onOpenChange={(v) => { if (!v) { setIsRenameOpen(false); setRenameDocId(null) } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Renombrar Documento</DialogTitle>
            <DialogDescription>Ingresa el nuevo nombre para el documento</DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Nuevo nombre"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
            autoFocus
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsRenameOpen(false); setRenameDocId(null) }}>Cancelar</Button>
            <Button onClick={handleRename} disabled={!renameValue.trim()}>Renombrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
