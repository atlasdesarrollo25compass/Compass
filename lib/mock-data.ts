import type { User, Group, Document, Folder, Activity, Notification } from './types'

export const currentUser: User = {
  id: '1',
  name: 'Juan Pérez',
  email: 'juan.perez@empresa.com',
  role: 'admin',
  status: 'active',
  avatar: undefined
}

export const users: User[] = [
  currentUser,
  { id: '2', name: 'María García', email: 'maria.garcia@empresa.com', role: 'editor', status: 'active' },
  { id: '3', name: 'Carlos López', email: 'carlos.lopez@empresa.com', role: 'reader', status: 'active' },
  { id: '4', name: 'Ana Martínez', email: 'ana.martinez@empresa.com', role: 'editor', status: 'inactive' },
  { id: '5', name: 'Pedro Sánchez', email: 'pedro.sanchez@empresa.com', role: 'reader', status: 'active' },
  { id: '6', name: 'Laura Rodríguez', email: 'laura.rodriguez@empresa.com', role: 'admin', status: 'active' },
]

export const groups: Group[] = [
  { id: '1', name: 'Marketing', description: 'Documentos y recursos del equipo de marketing', color: '#6366f1', memberCount: 12, documentCount: 45, createdAt: new Date('2024-01-15') },
  { id: '2', name: 'Ingeniería', description: 'Documentación técnica y especificaciones', color: '#22c55e', memberCount: 24, documentCount: 128, createdAt: new Date('2024-01-10') },
  { id: '3', name: 'Recursos Humanos', description: 'Políticas de RRHH y documentos de empleados', color: '#f59e0b', memberCount: 6, documentCount: 32, createdAt: new Date('2024-02-01') },
  { id: '4', name: 'Finanzas', description: 'Reportes financieros y presupuestos', color: '#ef4444', memberCount: 8, documentCount: 56, createdAt: new Date('2024-01-20') },
  { id: '5', name: 'Legal', description: 'Contratos y documentos legales', color: '#8b5cf6', memberCount: 4, documentCount: 89, createdAt: new Date('2024-02-15') },
  { id: '6', name: 'Diseño', description: 'Recursos de diseño y guías de marca', color: '#ec4899', memberCount: 10, documentCount: 67, createdAt: new Date('2024-03-01') },
]

export const folders: Folder[] = [
  { id: 'f1', name: 'Campañas Q1', parentId: undefined, groupId: '1', documentCount: 12, createdAt: new Date('2024-01-20') },
  { id: 'f2', name: 'Recursos de Marca', parentId: undefined, groupId: '1', documentCount: 8, createdAt: new Date('2024-01-25') },
  { id: 'f3', name: 'Redes Sociales', parentId: 'f1', groupId: '1', documentCount: 5, createdAt: new Date('2024-02-01') },
  { id: 'f4', name: 'Documentación API', parentId: undefined, groupId: '2', documentCount: 23, createdAt: new Date('2024-01-15') },
  { id: 'f5', name: 'Arquitectura', parentId: undefined, groupId: '2', documentCount: 15, createdAt: new Date('2024-01-18') },
]

export const documents: Document[] = [
  {
    id: 'd1',
    name: 'Estrategia de Marketing 2024.pdf',
    type: 'pdf',
    size: 2456000,
    uploadedBy: users[1],
    uploadedAt: new Date('2024-03-15'),
    groupId: '1',
    folderId: 'f1',
    versions: [
      { id: 'v1', versionNumber: 1, uploadedBy: users[1], uploadedAt: new Date('2024-03-10'), size: 2100000 },
      { id: 'v2', versionNumber: 2, uploadedBy: users[1], uploadedAt: new Date('2024-03-15'), size: 2456000 },
    ],
    currentVersion: 2
  },
  {
    id: 'd2',
    name: 'Guía de Marca.doc',
    type: 'doc',
    size: 1234000,
    uploadedBy: users[0],
    uploadedAt: new Date('2024-03-12'),
    groupId: '1',
    folderId: 'f2',
    versions: [{ id: 'v3', versionNumber: 1, uploadedBy: users[0], uploadedAt: new Date('2024-03-12'), size: 1234000 }],
    currentVersion: 1
  },
  {
    id: 'd3',
    name: 'Análisis de Presupuesto Q1.xls',
    type: 'xls',
    size: 567000,
    uploadedBy: users[3],
    uploadedAt: new Date('2024-03-18'),
    groupId: '4',
    versions: [{ id: 'v4', versionNumber: 1, uploadedBy: users[3], uploadedAt: new Date('2024-03-18'), size: 567000 }],
    currentVersion: 1
  },
  {
    id: 'd4',
    name: 'Presentación General API.ppt',
    type: 'ppt',
    size: 8900000,
    uploadedBy: users[2],
    uploadedAt: new Date('2024-03-20'),
    groupId: '2',
    folderId: 'f4',
    versions: [
      { id: 'v5', versionNumber: 1, uploadedBy: users[2], uploadedAt: new Date('2024-03-15'), size: 7800000 },
      { id: 'v6', versionNumber: 2, uploadedBy: users[2], uploadedAt: new Date('2024-03-18'), size: 8500000 },
      { id: 'v7', versionNumber: 3, uploadedBy: users[2], uploadedAt: new Date('2024-03-20'), size: 8900000 },
    ],
    currentVersion: 3
  },
  {
    id: 'd5',
    name: 'Foto del Equipo.jpg',
    type: 'image',
    size: 3450000,
    uploadedBy: users[4],
    uploadedAt: new Date('2024-03-22'),
    groupId: '3',
    versions: [{ id: 'v8', versionNumber: 1, uploadedBy: users[4], uploadedAt: new Date('2024-03-22'), size: 3450000 }],
    currentVersion: 1
  },
  {
    id: 'd6',
    name: 'Plantilla de Contrato.doc',
    type: 'doc',
    size: 890000,
    uploadedBy: users[5],
    uploadedAt: new Date('2024-03-19'),
    groupId: '5',
    versions: [{ id: 'v9', versionNumber: 1, uploadedBy: users[5], uploadedAt: new Date('2024-03-19'), size: 890000 }],
    currentVersion: 1
  },
]

export const activities: Activity[] = [
  { id: 'a1', user: users[1], action: 'uploaded', targetType: 'document', targetName: 'Estrategia de Marketing 2024.pdf', groupName: 'Marketing', timestamp: new Date(Date.now() - 1000 * 60 * 15) },
  { id: 'a2', user: users[0], action: 'edited', targetType: 'document', targetName: 'Guía de Marca.doc', groupName: 'Marketing', timestamp: new Date(Date.now() - 1000 * 60 * 45) },
  { id: 'a3', user: users[2], action: 'created', targetType: 'folder', targetName: 'Documentación API', groupName: 'Ingeniería', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2) },
  { id: 'a4', user: users[3], action: 'uploaded', targetType: 'document', targetName: 'Análisis de Presupuesto Q1.xls', groupName: 'Finanzas', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5) },
  { id: 'a5', user: users[4], action: 'moved', targetType: 'document', targetName: 'Foto del Equipo.jpg', groupName: 'Recursos Humanos', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8) },
  { id: 'a6', user: users[5], action: 'renamed', targetType: 'document', targetName: 'Plantilla de Contrato.doc', groupName: 'Legal', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24) },
]

export const notifications: Notification[] = [
  { id: 'n1', message: 'María García subió un nuevo documento', groupName: 'Marketing', timestamp: new Date(Date.now() - 1000 * 60 * 15), read: false },
  { id: 'n2', message: 'Fuiste agregado al grupo Finanzas', groupName: 'Finanzas', timestamp: new Date(Date.now() - 1000 * 60 * 60), read: false },
  { id: 'n3', message: 'Carlos López comentó en Presentación General API', groupName: 'Ingeniería', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3), read: true },
  { id: 'n4', message: 'Nueva versión de Plantilla de Contrato disponible', groupName: 'Legal', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24), read: true },
]

export function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) return 'Ahora mismo'
  if (diffMins < 60) return `hace ${diffMins}m`
  if (diffHours < 24) return `hace ${diffHours}h`
  if (diffDays < 7) return `hace ${diffDays}d`
  return date.toLocaleDateString('es-ES')
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}
