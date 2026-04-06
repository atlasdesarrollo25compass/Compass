"use client"

import { useState } from 'react'
import { Download, RotateCcw, History, Loader2 } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { formatFileSize, formatRelativeTime } from '@/lib/mock-data'
import { useAuth } from '@/lib/auth-context'
import { toast } from 'sonner'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface VersionHistoryPanelProps {
  document: any | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function VersionHistoryPanel({ document, open, onOpenChange }: VersionHistoryPanelProps) {
  const { user } = useAuth()
  const [restoringVersion, setRestoringVersion] = useState<number | null>(null)
  const canRestore = user?.role === 'admin' || user?.role === 'editor'

  const handleRestore = async (versionNumber: number) => {
    setRestoringVersion(versionNumber)
    try {
      const res = await fetch(`/api/documents/${document.id}/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ versionNumber }),
      })
      if (res.ok) {
        toast.success(`Versión ${versionNumber} restaurada`)
        onOpenChange(false)
      } else {
        toast.error('Error al restaurar la versión')
      }
    } catch {
      toast.error('Error de conexión')
    } finally {
      setRestoringVersion(null)
    }
  }

  if (!document) return null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Historial de Versiones
          </SheetTitle>
          <SheetDescription>Ver y gestionar versiones del documento</SheetDescription>
        </SheetHeader>
        <div className="mt-4">
          <div className="mb-4">
            <p className="font-medium text-foreground">{document.name}</p>
            <p className="text-sm text-muted-foreground">
              {document.versions.length} versión{document.versions.length !== 1 ? 'es' : ''}
            </p>
          </div>

          <div className="space-y-3">
            {[...document.versions].reverse().map((version, index) => {
              const isLatest = version.versionNumber === document.currentVersion
              return (
                <div
                  key={version.id}
                  className={`p-4 rounded-lg border ${isLatest ? 'border-primary bg-primary/5' : 'border-border'}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Badge variant={isLatest ? 'default' : 'outline'}>
                        v{version.versionNumber}
                      </Badge>
                      {isLatest && (
                        <Badge variant="secondary" className="text-xs">Actual</Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatFileSize(version.size)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mb-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                        {version.uploadedBy.name.split(' ').map((n: string) => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">{version.uploadedBy.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatRelativeTime(new Date(version.createdAt))}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => window.open(`/api/documents/${document.id}/download?version=${version.versionNumber}`, '_blank')}
                    >
                      <Download className="mr-2 h-3.5 w-3.5" />
                      Descargar
                    </Button>
                    {canRestore && !isLatest && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        disabled={restoringVersion === version.versionNumber}
                        onClick={() => handleRestore(version.versionNumber)}
                      >
                        {restoringVersion === version.versionNumber ? (
                          <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RotateCcw className="mr-2 h-3.5 w-3.5" />
                        )}
                        Restaurar
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
