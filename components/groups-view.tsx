"use client"

import { useState, useEffect, useCallback } from 'react'
import { FolderOpen, Users, FileText, Plus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/lib/auth-context'
import { toast } from 'sonner'

interface GroupData {
  id: string
  name: string
  description: string
  color: string
  memberCount: number
  documentCount: number
  createdAt: string
}

interface GroupsViewProps {
  onSelectGroup: (groupId: string) => void
  onGroupChange?: () => void
}

export function GroupsView({ onSelectGroup, onGroupChange }: GroupsViewProps) {
  const { user } = useAuth()
  const [groups, setGroups] = useState<GroupData[]>([])
  const [loading, setLoading] = useState(true)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState<GroupData | null>(null)
  const [newGroup, setNewGroup] = useState({ name: '', description: '' })

  const fetchGroups = useCallback(() => {
    fetch('/api/groups')
      .then(res => res.json())
      .then(setGroups)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchGroups() }, [fetchGroups])

  const isAdmin = user?.role === 'admin'

  const handleCreateGroup = async () => {
    if (newGroup.name) {
      try {
        const res = await fetch('/api/groups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newGroup),
        })
        if (res.ok) {
          toast.success(`Grupo "${newGroup.name}" creado`)
          setNewGroup({ name: '', description: '' })
          setIsCreateOpen(false)
          fetchGroups()
          onGroupChange?.()
        } else {
          toast.error('Error al crear grupo')
        }
      } catch {
        toast.error('Error de conexión')
      }
    }
  }

  const handleDeleteGroup = async () => {
    if (selectedGroup) {
      try {
        const res = await fetch(`/api/groups/${selectedGroup.id}`, { method: 'DELETE' })
        if (res.ok) {
          toast.success('Grupo eliminado')
          setSelectedGroup(null)
          setIsDeleteOpen(false)
          fetchGroups()
          onGroupChange?.()
        } else {
          toast.error('Error al eliminar grupo')
        }
      } catch {
        toast.error('Error de conexión')
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Grupos</h1>
          <p className="text-muted-foreground">Explora y administra tus grupos de documentos</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Crear Grupo
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((group) => (
          <div
            key={group.id}
            className="group relative rounded-xl border border-border/60 bg-card overflow-hidden cursor-pointer hover:border-border hover:shadow-sm transition-all duration-200"
            onClick={() => onSelectGroup(group.id)}
          >
            {/* Color accent bar */}
            <div className="absolute top-0 left-0 w-1 h-full rounded-l-xl" style={{ backgroundColor: group.color }} />

            <div className="p-5 pl-6">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${group.color}12` }}
                  >
                    <FolderOpen className="h-5 w-5" style={{ color: group.color }} />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-semibold tracking-tight">{group.name}</h3>
                  </div>
                </div>
                {isAdmin && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={(e) => e.stopPropagation()}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedGroup(group)
                          setIsDeleteOpen(true)
                        }}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>

              <p className="text-[13px] text-muted-foreground line-clamp-2 mb-4 min-h-[2.5rem]">
                {group.description || 'Sin descripción'}
              </p>

              <div className="flex items-center gap-4 text-[12px] text-muted-foreground/70">
                <div className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  <span>{group.memberCount} {group.memberCount === 1 ? 'miembro' : 'miembros'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5" />
                  <span>{group.documentCount} docs</span>
                </div>
              </div>
            </div>
          </div>
        ))}

        {groups.length === 0 && !loading && (
          <div className="sm:col-span-2 lg:col-span-3 flex flex-col items-center justify-center py-16 text-center">
            <div className="h-12 w-12 rounded-xl bg-muted/60 flex items-center justify-center mb-3">
              <FolderOpen className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">Sin grupos</p>
            <p className="text-xs text-muted-foreground mt-1">Crea tu primer grupo para empezar</p>
          </div>
        )}
      </div>

      {/* Create Group Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear Nuevo Grupo</DialogTitle>
            <DialogDescription>
              Agrega un nuevo grupo de documentos para tu equipo
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium">Nombre</label>
              <Input
                id="name"
                placeholder="Ingresa el nombre del grupo"
                value={newGroup.name}
                onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-medium">Descripción</label>
              <Textarea
                id="description"
                placeholder="Ingresa la descripción del grupo"
                value={newGroup.description}
                onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreateGroup}>Crear Grupo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar Grupo</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar &quot;{selectedGroup?.name}&quot;? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteGroup}>
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
