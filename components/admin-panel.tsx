"use client"

import { useState, useEffect, useCallback } from 'react'
import {
  Users,
  Users2,
  FolderOpen,
  Activity,
  Plus,
  MoreHorizontal,
  Pencil,
  UserX,
  Trash2,
  Download,
  Search
} from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from '@/components/ui/skeleton'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import { formatRelativeTime } from '@/lib/mock-data'
import { toast } from 'sonner'

interface AdminUser {
  id: string
  name: string
  email: string
  role: string
  status: string
  avatar?: string
  createdAt: string
}

interface AdminGroup {
  id: string
  name: string
  description: string
  color: string
  memberCount: number
  documentCount: number
  createdAt: string
}

interface AdminActivity {
  id: string
  user: { id: string; name: string }
  action: string
  targetType: string
  targetName: string
  groupName: string
  timestamp: string
}

const getRoleLabel = (role: string) => {
  switch (role) {
    case 'admin': return 'Admin'
    case 'editor': return 'Editor'
    case 'reader': return 'Lector'
    default: return role
  }
}

const getStatusLabel = (status: string) => {
  switch (status) {
    case 'active': return 'Activo'
    case 'inactive': return 'Inactivo'
    default: return status
  }
}

const getActionLabel = (action: string) => {
  switch (action) {
    case 'uploaded': return 'subió'
    case 'edited': return 'editó'
    case 'deleted': return 'eliminó'
    case 'created': return 'creó'
    case 'moved': return 'movió'
    case 'renamed': return 'renombró'
    default: return action
  }
}

interface AdminPanelProps {
  onGroupChange?: () => void
}

export function AdminPanel({ onGroupChange }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState('users')
  const [users, setUsers] = useState<AdminUser[]>([])
  const [groups, setGroups] = useState<AdminGroup[]>([])
  const [activities, setActivities] = useState<AdminActivity[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateUserOpen, setIsCreateUserOpen] = useState(false)
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<AdminUser | AdminGroup | null>(null)
  const [deleteType, setDeleteType] = useState<'user' | 'group'>('user')

  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'reader' })
  const [newGroup, setNewGroup] = useState({ name: '', description: '' })

  // Edit states
  const [isEditUserOpen, setIsEditUserOpen] = useState(false)
  const [editUser, setEditUser] = useState<{ id: string; name: string; email: string; role: string } | null>(null)
  const [isEditGroupOpen, setIsEditGroupOpen] = useState(false)
  const [editGroup, setEditGroup] = useState<{ id: string; name: string; description: string } | null>(null)

  // Membership management state
  const [isManageGroupsOpen, setIsManageGroupsOpen] = useState(false)
  const [isManageMembersOpen, setIsManageMembersOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null)
  const [selectedGroup, setSelectedGroup] = useState<AdminGroup | null>(null)
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([])
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
  const [allGroups, setAllGroups] = useState<AdminGroup[]>([])
  const [savingMembership, setSavingMembership] = useState(false)

  const fetchUsers = useCallback(() => {
    fetch('/api/users').then(r => r.json()).then(setUsers).catch(console.error)
  }, [])

  const fetchGroups = useCallback(() => {
    fetch('/api/groups').then(r => r.json()).then(setGroups).catch(console.error)
  }, [])

  const fetchActivities = useCallback(() => {
    fetch('/api/activities?limit=50').then(r => r.json()).then(setActivities).catch(console.error)
  }, [])

  useEffect(() => {
    fetchUsers()
    fetchGroups()
    fetchActivities()
  }, [fetchUsers, fetchGroups, fetchActivities])

  const handleCreateUser = async () => {
    if (newUser.name && newUser.email && newUser.password) {
      try {
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUser),
        })
        if (res.ok) {
          toast.success(`Usuario "${newUser.name}" creado`)
          setNewUser({ name: '', email: '', password: '', role: 'reader' })
          setIsCreateUserOpen(false)
          fetchUsers()
        } else {
          const data = await res.json()
          toast.error(data.error || 'Error al crear usuario')
        }
      } catch { toast.error('Error de conexión') }
    }
  }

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
          setIsCreateGroupOpen(false)
          fetchGroups()
          onGroupChange?.()
        } else {
          toast.error('Error al crear grupo')
        }
      } catch { toast.error('Error de conexión') }
    }
  }

  const handleToggleUserStatus = async (userId: string) => {
    const user = users.find(u => u.id === userId)
    if (!user) return
    const newStatus = user.status === 'active' ? 'inactive' : 'active'
    try {
      await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      toast.success(`Usuario ${newStatus === 'active' ? 'activado' : 'desactivado'}`)
      fetchUsers()
    } catch { toast.error('Error de conexión') }
  }

  const handleEditUser = async () => {
    if (!editUser) return
    try {
      const res = await fetch(`/api/users/${editUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editUser.name, email: editUser.email, role: editUser.role }),
      })
      if (res.ok) {
        toast.success('Usuario actualizado')
        setIsEditUserOpen(false)
        setEditUser(null)
        fetchUsers()
      } else {
        toast.error('Error al actualizar')
      }
    } catch { toast.error('Error de conexión') }
  }

  const handleEditGroup = async () => {
    if (!editGroup) return
    try {
      const res = await fetch(`/api/groups/${editGroup.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editGroup.name, description: editGroup.description }),
      })
      if (res.ok) {
        toast.success('Grupo actualizado')
        setIsEditGroupOpen(false)
        setEditGroup(null)
        fetchGroups()
        onGroupChange?.()
      } else {
        toast.error('Error al actualizar')
      }
    } catch { toast.error('Error de conexión') }
  }

  const handleExportCSV = () => {
    const header = 'Usuario,Acción,Objetivo,Grupo,Fecha'
    const rows = filteredActivities.map(a =>
      `"${a.user.name}","${getActionLabel(a.action)}","${a.targetName}","${a.groupName}","${new Date(a.timestamp).toLocaleString('es-CL')}"`
    )
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `actividad-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('CSV exportado')
  }

  // Membership handlers
  const handleOpenManageGroups = async (user: AdminUser) => {
    setSelectedUser(user)
    try {
      // Fetch all groups (not just user's)
      const allRes = await fetch('/api/groups')
      const allData = await allRes.json()
      setAllGroups(allData)
      // Fetch groups this user belongs to
      const userRes = await fetch(`/api/users/${user.id}/groups`)
      const userGroups = await userRes.json()
      setSelectedGroupIds(userGroups.map((g: { id: string }) => g.id))
      setIsManageGroupsOpen(true)
    } catch (err) { console.error(err) }
  }

  const handleSaveUserGroups = async () => {
    if (!selectedUser) return
    setSavingMembership(true)
    try {
      const res = await fetch(`/api/users/${selectedUser.id}/groups`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ groupIds: selectedGroupIds }),
      })
      if (res.ok) toast.success('Grupos actualizados')
      else toast.error('Error al guardar')
      setIsManageGroupsOpen(false)
      fetchGroups()
    } catch { toast.error('Error de conexión') }
    setSavingMembership(false)
  }

  const handleOpenManageMembers = async (group: AdminGroup) => {
    setSelectedGroup(group)
    try {
      // Fetch members of this group
      const res = await fetch(`/api/groups/${group.id}/members`)
      const members = await res.json()
      setSelectedUserIds(members.map((u: { id: string }) => u.id))
      setIsManageMembersOpen(true)
    } catch (err) { console.error(err) }
  }

  const handleSaveGroupMembers = async () => {
    if (!selectedGroup) return
    setSavingMembership(true)
    try {
      const res = await fetch(`/api/groups/${selectedGroup.id}/members`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userIds: selectedUserIds }),
      })
      if (res.ok) toast.success('Miembros actualizados')
      else toast.error('Error al guardar')
      setIsManageMembersOpen(false)
      fetchGroups()
    } catch { toast.error('Error de conexión') }
    setSavingMembership(false)
  }

  const handleDelete = async () => {
    if (!selectedItem) return
    try {
      const endpoint = deleteType === 'user' ? `/api/users/${selectedItem.id}` : `/api/groups/${selectedItem.id}`
      const res = await fetch(endpoint, { method: 'DELETE' })
      if (res.ok) {
        toast.success(`${deleteType === 'user' ? 'Usuario' : 'Grupo'} eliminado`)
      } else {
        toast.error('Error al eliminar')
      }
      setSelectedItem(null)
      setIsDeleteOpen(false)
      if (deleteType === 'user') {
        fetchUsers()
      } else {
        fetchGroups()
        onGroupChange?.()
      }
    } catch { toast.error('Error de conexión') }
  }

  const filteredUsers = users.filter((u: AdminUser) =>
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredGroups = groups.filter((g: AdminGroup) =>
    g.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredActivities = activities.filter((a: AdminActivity) =>
    a.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.targetName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Administración</h1>
        <p className="text-sm text-muted-foreground mt-1">Usuarios, grupos y registro de actividades</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid h-9">
          <TabsTrigger value="users" className="gap-2 text-[13px]">
            <Users className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Usuarios</span>
          </TabsTrigger>
          <TabsTrigger value="groups" className="gap-2 text-[13px]">
            <FolderOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Grupos</span>
          </TabsTrigger>
          <TabsTrigger value="activity" className="gap-2 text-[13px]">
            <Activity className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Actividad</span>
          </TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Buscar usuarios..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-xs bg-muted/40 border-border/50"
              />
            </div>
            <Button size="sm" className="h-8 text-xs font-medium" onClick={() => setIsCreateUserOpen(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Crear Usuario
            </Button>
          </div>

          <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario</TableHead>
                  <TableHead className="hidden sm:table-cell">Rol</TableHead>
                  <TableHead className="hidden md:table-cell">Estado</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-primary/10 text-primary text-sm">
                            {user.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{user.name}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                        {getRoleLabel(user.role)}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant={user.status === 'active' ? 'outline' : 'secondary'}>
                        {getStatusLabel(user.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleOpenManageGroups(user)}>
                            <FolderOpen className="mr-2 h-4 w-4" />
                            Gestionar Grupos
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            setEditUser({ id: user.id, name: user.name, email: user.email, role: user.role })
                            setIsEditUserOpen(true)
                          }}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleToggleUserStatus(user.id)}>
                            <UserX className="mr-2 h-4 w-4" />
                            {user.status === 'active' ? 'Desactivar' : 'Activar'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => {
                              setSelectedItem(user)
                              setDeleteType('user')
                              setIsDeleteOpen(true)
                            }}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Groups Tab */}
        <TabsContent value="groups" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Buscar grupos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-xs bg-muted/40 border-border/50"
              />
            </div>
            <Button size="sm" className="h-8 text-xs font-medium" onClick={() => setIsCreateGroupOpen(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Crear Grupo
            </Button>
          </div>

          <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Grupo</TableHead>
                  <TableHead className="hidden sm:table-cell">Miembros</TableHead>
                  <TableHead className="hidden md:table-cell">Documentos</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredGroups.map((group) => (
                  <TableRow key={group.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div
                          className="h-9 w-9 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: `${group.color}20` }}
                        >
                          <FolderOpen className="h-5 w-5" style={{ color: group.color }} />
                        </div>
                        <div>
                          <p className="font-medium">{group.name}</p>
                          <p className="text-sm text-muted-foreground line-clamp-1">{group.description}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{group.memberCount}</TableCell>
                    <TableCell className="hidden md:table-cell">{group.documentCount}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleOpenManageMembers(group)}>
                            <Users2 className="mr-2 h-4 w-4" />
                            Gestionar Miembros
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            setEditGroup({ id: group.id, name: group.name, description: group.description })
                            setIsEditGroupOpen(true)
                          }}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => {
                              setSelectedItem(group)
                              setDeleteType('group')
                              setIsDeleteOpen(true)
                            }}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Activity Log Tab */}
        <TabsContent value="activity" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Buscar actividad..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-xs bg-muted/40 border-border/50"
              />
            </div>
            <Button variant="outline" size="sm" className="h-8 text-xs font-medium" onClick={handleExportCSV}>
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Exportar CSV
            </Button>
          </div>

          <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Acción</TableHead>
                  <TableHead className="hidden sm:table-cell">Objetivo</TableHead>
                  <TableHead className="hidden md:table-cell">Grupo</TableHead>
                  <TableHead className="hidden lg:table-cell">Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredActivities.map((activity) => (
                  <TableRow key={activity.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                            {activity.user.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{activity.user.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{getActionLabel(activity.action)}</Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <span className="truncate max-w-[200px] block">{activity.targetName}</span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{activity.groupName}</TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">
                      {formatRelativeTime(new Date(activity.timestamp))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Create User Dialog */}
      <Dialog open={isCreateUserOpen} onOpenChange={setIsCreateUserOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear Nuevo Usuario</DialogTitle>
            <DialogDescription>Agrega un nuevo usuario al sistema</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Nombre</label>
              <Input
                placeholder="Ingresa el nombre"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Correo electrónico</label>
              <Input
                type="email"
                placeholder="Ingresa el correo"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Contraseña</label>
              <Input
                type="password"
                placeholder="Ingresa la contraseña"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Rol</label>
              <Select value={newUser.role} onValueChange={(value: string) => setNewUser({ ...newUser, role: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Administrador</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                  <SelectItem value="reader">Lector</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateUserOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateUser}>Crear Usuario</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Group Dialog */}
      <Dialog open={isCreateGroupOpen} onOpenChange={setIsCreateGroupOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear Nuevo Grupo</DialogTitle>
            <DialogDescription>Agrega un nuevo grupo de documentos</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Nombre</label>
              <Input
                placeholder="Ingresa el nombre del grupo"
                value={newGroup.name}
                onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Descripción</label>
              <Input
                placeholder="Ingresa la descripción"
                value={newGroup.description}
                onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateGroupOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateGroup}>Crear Grupo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar {deleteType === 'user' ? 'Usuario' : 'Grupo'}</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar &quot;{(selectedItem as AdminUser)?.name || (selectedItem as AdminGroup)?.name}&quot;?
              Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDelete}>Eliminar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage Groups for User Dialog */}
      <Dialog open={isManageGroupsOpen} onOpenChange={setIsManageGroupsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Gestionar Grupos</DialogTitle>
            <DialogDescription>
              Selecciona los grupos a los que pertenece <strong>{selectedUser?.name}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[300px] overflow-y-auto py-2">
            {allGroups.map((group) => (
              <label
                key={group.id}
                className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-accent/50 transition-colors"
              >
                <Checkbox
                  checked={selectedGroupIds.includes(group.id)}
                  onCheckedChange={(checked) => {
                    setSelectedGroupIds(prev =>
                      checked
                        ? [...prev, group.id]
                        : prev.filter(id => id !== group.id)
                    )
                  }}
                />
                <div
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: group.color }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{group.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{group.description}</p>
                </div>
              </label>
            ))}
            {allGroups.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No hay grupos disponibles</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsManageGroupsOpen(false)}>Cancelar</Button>
            <Button onClick={handleSaveUserGroups} disabled={savingMembership}>
              {savingMembership ? 'Guardando...' : 'Guardar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage Members for Group Dialog */}
      <Dialog open={isManageMembersOpen} onOpenChange={setIsManageMembersOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Gestionar Miembros</DialogTitle>
            <DialogDescription>
              Selecciona los usuarios que pertenecen al grupo <strong>{selectedGroup?.name}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[300px] overflow-y-auto py-2">
            {users.map((user) => (
              <label
                key={user.id}
                className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-accent/50 transition-colors"
              >
                <Checkbox
                  checked={selectedUserIds.includes(user.id)}
                  onCheckedChange={(checked) => {
                    setSelectedUserIds(prev =>
                      checked
                        ? [...prev, user.id]
                        : prev.filter(id => id !== user.id)
                    )
                  }}
                />
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">
                    {user.name.split(' ').map((n: string) => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                <Badge variant="secondary" className="text-xs shrink-0">
                  {getRoleLabel(user.role)}
                </Badge>
              </label>
            ))}
            {users.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No hay usuarios disponibles</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsManageMembersOpen(false)}>Cancelar</Button>
            <Button onClick={handleSaveGroupMembers} disabled={savingMembership}>
              {savingMembership ? 'Guardando...' : 'Guardar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={isEditUserOpen} onOpenChange={(v) => { if (!v) { setIsEditUserOpen(false); setEditUser(null) } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Usuario</DialogTitle>
            <DialogDescription>Modifica los datos del usuario</DialogDescription>
          </DialogHeader>
          {editUser && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Nombre</label>
                <Input value={editUser.name} onChange={(e) => setEditUser({ ...editUser, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Correo electrónico</label>
                <Input type="email" value={editUser.email} onChange={(e) => setEditUser({ ...editUser, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Rol</label>
                <Select value={editUser.role} onValueChange={(value: string) => setEditUser({ ...editUser, role: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Administrador</SelectItem>
                    <SelectItem value="editor">Editor</SelectItem>
                    <SelectItem value="reader">Lector</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsEditUserOpen(false); setEditUser(null) }}>Cancelar</Button>
            <Button onClick={handleEditUser}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Group Dialog */}
      <Dialog open={isEditGroupOpen} onOpenChange={(v) => { if (!v) { setIsEditGroupOpen(false); setEditGroup(null) } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Grupo</DialogTitle>
            <DialogDescription>Modifica los datos del grupo</DialogDescription>
          </DialogHeader>
          {editGroup && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Nombre</label>
                <Input value={editGroup.name} onChange={(e) => setEditGroup({ ...editGroup, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Descripción</label>
                <Textarea value={editGroup.description} onChange={(e) => setEditGroup({ ...editGroup, description: e.target.value })} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsEditGroupOpen(false); setEditGroup(null) }}>Cancelar</Button>
            <Button onClick={handleEditGroup}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
