export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'USER'
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE'
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH'

export interface RoleRef {
  id: string
  name: string
}

export interface User {
  id: string
  name: string
  email: string
  role: Role
  isActive: boolean
  roleId?: string | null
  accessRole?: RoleRef | null
  // Filled in for the signed-in person only
  permissions?: string[]
  createdAt: string
  updatedAt: string
}

export interface AccessRole {
  id: string
  name: string
  description: string | null
  isSystem: boolean
  permissions: string[]
  userCount: number
}

export interface PermissionInfo {
  key: string
  module: string
  label: string
}

export interface Task {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  createdBy: User
  createdById: string
  assignedTo: User | null
  assignedToId: string | null
  createdAt: string
  updatedAt: string
}

export interface AppNotification {
  id: string
  type: string
  message: string
  taskId: string | null
  isRead: boolean
  createdAt: string
}

export interface TaskComment {
  id: string
  taskId: string
  content: string
  mentions: string[]
  createdAt: string
  author: { id: string; name: string }
}

export interface AuthResponse {
  accessToken: string
  user: User
}