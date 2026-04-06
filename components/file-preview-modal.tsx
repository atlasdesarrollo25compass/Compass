"use client"

import { useState } from 'react'
import { FileText, FileSpreadsheet, Presentation, ImageIcon, Download, File, Loader2, AlertCircle } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatFileSize, formatRelativeTime } from '@/lib/mock-data'
import type { FileType } from '@/lib/types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface FilePreviewModalProps {
  document: any | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const getFileIcon = (type: FileType) => {
  switch (type) {
    case 'pdf': return FileText
    case 'doc': return File
    case 'xls': return FileSpreadsheet
    case 'ppt': return Presentation
    case 'image': return ImageIcon
    default: return FileText
  }
}

const getFileColor = (type: FileType) => {
  switch (type) {
    case 'pdf': return 'bg-red-500/10 text-red-500'
    case 'doc': return 'bg-blue-500/10 text-blue-500'
    case 'xls': return 'bg-green-500/10 text-green-500'
    case 'ppt': return 'bg-orange-500/10 text-orange-500'
    case 'image': return 'bg-purple-500/10 text-purple-500'
    default: return 'bg-muted text-muted-foreground'
  }
}

// Check if the file name indicates an image type
const isImageFile = (name: string): boolean => {
  return /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(name)
}

// Check if the file name indicates a PDF
const isPdfFile = (name: string): boolean => {
  return /\.pdf$/i.test(name)
}


export function FilePreviewModal({ document, open, onOpenChange }: FilePreviewModalProps) {
  const [imageLoading, setImageLoading] = useState(true)
  const [imageError, setImageError] = useState(false)
  const [pdfError, setPdfError] = useState(false)

  if (!document) return null

  const FileIcon = getFileIcon(document.type)
  const colorClass = getFileColor(document.type)
  const previewUrl = `/api/documents/${document.id}/preview`

  const renderPreviewContent = () => {
    // Real image preview
    if (document.type === 'image' || isImageFile(document.name)) {
      if (imageError) {
        return (
          <div className="rounded-xl bg-muted/50 p-8 min-h-[300px] flex flex-col items-center justify-center">
            <AlertCircle className="h-10 w-10 text-muted-foreground/40 mb-3" />
            <p className="text-sm text-muted-foreground">No se pudo cargar la imagen</p>
            <Button variant="outline" size="sm" className="mt-3 h-8 text-xs" onClick={() => { setImageError(false); setImageLoading(true) }}>
              Reintentar
            </Button>
          </div>
        )
      }
      return (
        <div className="rounded-xl bg-muted/30 h-full flex items-center justify-center relative">
          {imageLoading && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground/40" />
            </div>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt={document.name}
            className="max-w-full max-h-full object-contain rounded-lg"
            onLoad={() => setImageLoading(false)}
            onError={() => { setImageLoading(false); setImageError(true) }}
          />
        </div>
      )
    }

    // Real PDF preview via iframe
    if (document.type === 'pdf' || isPdfFile(document.name)) {
      if (pdfError) {
        return (
          <div className="rounded-xl bg-muted/50 p-8 min-h-[400px] flex flex-col items-center justify-center">
            <AlertCircle className="h-10 w-10 text-muted-foreground/40 mb-3" />
            <p className="text-sm text-muted-foreground">No se pudo cargar el PDF</p>
            <div className="flex gap-2 mt-3">
              <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setPdfError(false)}>
                Reintentar
              </Button>
              <Button size="sm" className="h-8 text-xs" onClick={() => window.open(previewUrl, '_blank')}>
                Abrir en nueva pestaña
              </Button>
            </div>
          </div>
        )
      }
      return (
        <div className="rounded-xl overflow-hidden border border-border/40 bg-muted/20 h-full">
          <iframe
            src={previewUrl}
            className="w-full h-full"
            title={`Vista previa: ${document.name}`}
            onError={() => setPdfError(true)}
          />
        </div>
      )
    }

    // Fallback for non-previewable files (doc, xls, ppt, etc.)
    return (
      <div className="rounded-xl bg-muted/30 p-10 min-h-[300px] flex flex-col items-center justify-center">
        <div className={`h-16 w-16 rounded-2xl flex items-center justify-center mb-4 ${colorClass}`}>
          <FileIcon className="h-8 w-8" />
        </div>
        <p className="text-sm font-medium text-foreground mb-1">{document.name}</p>
        <p className="text-xs text-muted-foreground mb-5">
          Vista previa no disponible para archivos {document.type.toUpperCase()}
        </p>
        <Button size="sm" onClick={() => window.open(`/api/documents/${document.id}/download`, '_blank')}>
          <Download className="mr-2 h-4 w-4" />
          Descargar para ver
        </Button>
      </div>
    )
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) { setImageLoading(true); setImageError(false); setPdfError(false) } }}>
      <DialogContent className="max-w-[95vw] w-[95vw] max-h-[95vh] h-[95vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${colorClass}`}>
                <FileIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-[15px] truncate">{document.name}</DialogTitle>
                <DialogDescription className="flex items-center gap-1.5 mt-0.5 text-[12px]">
                  <span>{formatFileSize(document.size)}</span>
                  <span className="text-muted-foreground/40">·</span>
                  <span>{formatRelativeTime(new Date(document.createdAt))}</span>
                  <span className="text-muted-foreground/40">·</span>
                  <span>{document.uploadedBy?.name}</span>
                </DialogDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline" className="text-[10px] h-5">v{document.currentVersion}</Badge>
              <Button size="sm" className="h-8 text-xs" onClick={() => window.open(`/api/documents/${document.id}/download`, '_blank')}>
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Descargar
              </Button>
            </div>
          </div>
        </DialogHeader>
        <div className="flex-1 overflow-auto mt-3">
          {renderPreviewContent()}
        </div>
      </DialogContent>
    </Dialog>
  )
}
