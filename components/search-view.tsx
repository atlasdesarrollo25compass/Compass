"use client"

import { useState, useEffect, useCallback } from 'react'
import {
  Search,
  FileText,
  FileSpreadsheet,
  Presentation,
  ImageIcon,
  File,
  X,
  Calendar,
  User
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { formatFileSize, formatRelativeTime } from '@/lib/mock-data'
import type { FileType } from '@/lib/types'

interface SearchDoc {
  id: string
  name: string
  type: FileType
  size: number
  currentVersion: number
  groupId: string
  folderId: string | null
  uploadedBy: { id: string; name: string; email: string; role: string; status: string }
  group: { id: string; name: string; color: string }
  createdAt: string
  updatedAt: string
  versions: unknown[]
}

interface SearchViewProps {
  onPreviewDocument: (doc: SearchDoc) => void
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
    case 'pdf': return 'text-red-500'
    case 'doc': return 'text-blue-500'
    case 'xls': return 'text-green-500'
    case 'ppt': return 'text-orange-500'
    case 'image': return 'text-purple-500'
    default: return 'text-muted-foreground'
  }
}

const fileTypeFilters = [
  { value: 'all', label: 'Todos' },
  { value: 'pdf', label: 'PDF' },
  { value: 'doc', label: 'Word' },
  { value: 'xls', label: 'Excel' },
  { value: 'ppt', label: 'PowerPoint' },
  { value: 'image', label: 'Imágenes' },
]

export function SearchView({ onPreviewDocument }: SearchViewProps) {
  const [query, setQuery] = useState('')
  const [selectedType, setSelectedType] = useState('all')
  const [selectedUploader, setSelectedUploader] = useState<string | null>(null)
  const [results, setResults] = useState<SearchDoc[]>([])
  const [uploaders, setUploaders] = useState<{ id: string; name: string }[]>([])

  const fetchResults = useCallback(async () => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (selectedType !== 'all') params.set('type', selectedType)
    if (selectedUploader) params.set('uploadedBy', selectedUploader)
    try {
      const res = await fetch(`/api/search?${params.toString()}`)
      const data: SearchDoc[] = await res.json()
      setResults(data)
      // Extract unique uploaders
      const uniqueUploaders = [...new Map(data.map(d => [d.uploadedBy.id, { id: d.uploadedBy.id, name: d.uploadedBy.name }])).values()]
      setUploaders(uniqueUploaders)
    } catch (err) {
      console.error(err)
    }
  }, [query, selectedType, selectedUploader])

  useEffect(() => {
    const timer = setTimeout(fetchResults, 300)
    return () => clearTimeout(timer)
  }, [fetchResults])

  const clearFilters = () => {
    setSelectedType('all')
    setSelectedUploader(null)
  }

  const hasActiveFilters = selectedType !== 'all' || selectedUploader !== null
  const filteredDocuments = results

  const NoResultsState = () => (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="h-14 w-14 rounded-xl bg-muted/60 flex items-center justify-center mb-4">
        <Search className="h-7 w-7 text-muted-foreground/60" />
      </div>
      <h3 className="font-semibold text-base mb-1">Sin resultados</h3>
      <p className="text-muted-foreground text-sm max-w-xs">
        {query
          ? `No hay documentos que coincidan con "${query}"`
          : 'Escribe para buscar documentos'}
      </p>
      {hasActiveFilters && (
        <Button variant="outline" size="sm" className="mt-4 h-8 text-xs" onClick={clearFilters}>
          Limpiar filtros
        </Button>
      )}
    </div>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Buscar</h1>
        <p className="text-sm text-muted-foreground mt-1">Encuentra documentos en todos tus grupos</p>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-muted-foreground/60" />
        <Input
          placeholder="Buscar documentos..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-11 h-11 text-[15px] bg-muted/30 border-border/50 focus:bg-background rounded-xl"
        />
        {query && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7"
            onClick={() => setQuery('')}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-muted-foreground/60 uppercase tracking-wider mr-2">Tipo:</span>
        {fileTypeFilters.map((filter) => (
          <button
            key={filter.value}
            className={`px-2.5 py-1 rounded-lg text-[12px] font-medium transition-colors ${
              selectedType === filter.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted/50 text-muted-foreground hover:bg-muted'
            }`}
            onClick={() => setSelectedType(filter.value)}
          >
            {filter.label}
          </button>
        ))}
        {uploaders.length > 0 && (
          <>
            <span className="text-border mx-1">|</span>
            {uploaders.slice(0, 3).map((uploader) => (
              <button
                key={uploader.id}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium transition-colors ${
                  selectedUploader === uploader.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                }`}
                onClick={() => setSelectedUploader(selectedUploader === uploader.id ? null : uploader.id)}
              >
                <User className="h-3 w-3" />
                {uploader.name.split(' ')[0]}
              </button>
            ))}
          </>
        )}
        {hasActiveFilters && (
          <button onClick={clearFilters} className="ml-1 text-[11px] text-primary hover:underline">
            Limpiar
          </button>
        )}
      </div>

      {/* Results Count */}
      {(query || hasActiveFilters) && filteredDocuments.length > 0 && (
        <p className="text-[12px] text-muted-foreground/70">
          {filteredDocuments.length} resultado{filteredDocuments.length !== 1 ? 's' : ''}
        </p>
      )}

      {/* Results */}
      {filteredDocuments.length === 0 ? (
        <NoResultsState />
      ) : (
        <div className="rounded-xl border border-border/60 bg-card overflow-hidden divide-y divide-border/30">
          {filteredDocuments.map((doc) => {
            const FileIcon = getFileIcon(doc.type)
            const group = doc.group

            return (
              <div
                key={doc.id}
                className="flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-accent/40 transition-colors"
                onClick={() => onPreviewDocument(doc)}
              >
                <div className="h-9 w-9 rounded-lg bg-muted/50 flex items-center justify-center shrink-0 mt-0.5">
                  <FileIcon className={`h-4.5 w-4.5 ${getFileColor(doc.type)}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium truncate">{doc.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium"
                      style={{ backgroundColor: `${group?.color}12`, color: group?.color }}
                    >
                      {group?.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 mt-1.5 text-[11px] text-muted-foreground/60">
                    <span>{formatFileSize(doc.size)}</span>
                    <span className="text-muted-foreground/30">·</span>
                    <span>{formatRelativeTime(new Date(doc.createdAt))}</span>
                    <span className="text-muted-foreground/30">·</span>
                    <span>{doc.uploadedBy.name}</span>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground/50 uppercase mt-1 shrink-0">
                  {doc.type}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
