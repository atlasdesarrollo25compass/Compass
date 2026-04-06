"use client"

import { useState } from 'react'
import { Users } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { users } from '@/lib/mock-data'
import type { Group, UserRole } from '@/lib/types'

interface PermissionsModalProps {
  group: Group | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

type MemberRole = UserRole | 'none'

interface MemberPermission {
  userId: string
  role: MemberRole
}

export function PermissionsModal({ group, open, onOpenChange }: PermissionsModalProps) {
  const [permissions, setPermissions] = useState<MemberPermission[]>(
    users.map((user, index) => ({
      userId: user.id,
      role: index < 3 ? (index === 0 ? 'admin' : index === 1 ? 'editor' : 'reader') : 'none'
    }))
  )

  const handleRoleChange = (userId: string, role: MemberRole) => {
    setPermissions(prev =>
      prev.map(p => p.userId === userId ? { ...p, role } : p)
    )
  }

  const handleSave = () => {
    // In a real app, this would save to the backend
    onOpenChange(false)
  }

  if (!group) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Gestionar Permisos
          </DialogTitle>
          <DialogDescription>
            Asigna roles a los usuarios para el grupo &quot;{group.name}&quot;
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto py-4">
          <div className="space-y-3">
            {users.map((user) => {
              const permission = permissions.find(p => p.userId === user.id)
              return (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-border"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-primary/10 text-primary text-sm">
                        {user.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">{user.name}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <Select
                    value={permission?.role || 'none'}
                    onValueChange={(value) => handleRoleChange(user.id, value as MemberRole)}
                  >
                    <SelectTrigger className="w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="editor">Editor</SelectItem>
                      <SelectItem value="reader">Lector</SelectItem>
                      <SelectItem value="none">Ninguno</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )
            })}
          </div>
        </div>

        <DialogFooter className="flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave}>
            Guardar Cambios
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
