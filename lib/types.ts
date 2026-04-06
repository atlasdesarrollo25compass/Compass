export type UserRole = 'admin' | 'editor' | 'reader'
export type UserStatus = 'active' | 'inactive'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  status: UserStatus
  avatar?: string
}

export interface Group {
  id: string
  name: string
  description: string
  color: string
  memberCount: number
  documentCount: number
  createdAt: Date
}

export type FileType = 'pdf' | 'doc' | 'xls' | 'ppt' | 'image' | 'folder'

export interface DocumentVersion {
  id: string
  versionNumber: number
  uploadedBy: User
  uploadedAt: Date
  size: number
}

export interface Document {
  id: string
  name: string
  type: FileType
  size: number
  uploadedBy: User
  uploadedAt: Date
  groupId: string
  folderId?: string
  versions: DocumentVersion[]
  currentVersion: number
}

export interface Folder {
  id: string
  name: string
  parentId?: string
  groupId: string
  documentCount: number
  createdAt: Date
}

export interface Activity {
  id: string
  user: User
  action: 'uploaded' | 'edited' | 'deleted' | 'created' | 'moved' | 'renamed'
  targetType: 'document' | 'folder' | 'group'
  targetName: string
  groupName: string
  timestamp: Date
}

export interface Notification {
  id: string
  message: string
  groupName: string
  timestamp: Date
  read: boolean
}

export interface BreadcrumbItem {
  id: string
  name: string
  type: 'group' | 'folder'
}
