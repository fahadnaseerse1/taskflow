import type { ActivityEvent } from '../hooks/useActivity'

export const EVENT_LABEL: Record<string, string> = {
  TASK_CREATED: 'Task created',
  TASK_UPDATED: 'Task updated',
  TASK_ASSIGNED: 'Task assigned',
  TASK_DELETED: 'Task deleted',
  USER_CREATED: 'User created',
  USER_UPDATED: 'User edited',
  USER_ROLE_CHANGED: 'Role changed',
  USER_DEACTIVATED: 'User deactivated',
  USER_REACTIVATED: 'User reactivated',
  USER_REGISTERED: 'User registered',
  USER_LOGIN: 'User signed in',
}

export const EVENT_TYPES = Object.keys(EVENT_LABEL)

export function eventClass(type: string): string {
  if (type === 'TASK_DELETED' || type === 'USER_DEACTIVATED') {
    return 'bg-[#FECACA] text-[#7F1D1D]'
  }
  if (type.startsWith('TASK_')) return 'bg-[#BFDBFE] text-[#1E3A8A]'
  if (type === 'USER_ROLE_CHANGED') return 'bg-[#DDD6FE] text-[#4C1D95]'
  return 'bg-[#BBF7D0] text-[#14532D]'
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export function describeEvent(event: ActivityEvent): string {
  const p = event.payload ?? {}

  switch (event.type) {
    case 'TASK_CREATED':
      return `Created "${text(p.title)}"`
    case 'TASK_DELETED':
      return `Deleted "${text(p.title)}"`
    case 'TASK_ASSIGNED':
      return `Assigned "${text(p.title)}" to ${text(p.assigneeEmail)}`
    case 'TASK_UPDATED': {
      const changes = p.changes
      const keys =
        changes && typeof changes === 'object' ? Object.keys(changes) : []
      return keys.length > 0 ? `Changed ${keys.join(', ')}` : 'Updated a task'
    }
    case 'USER_CREATED':
      return `Created ${text(p.email)} as ${text(p.role)}`
    case 'USER_UPDATED': {
      const changed = Array.isArray(p.changed) ? p.changed.join(', ') : ''
      return changed ? `Edited user (${changed})` : 'Edited a user'
    }
    case 'USER_ROLE_CHANGED':
      return `${text(p.email)}: ${text(p.from)} → ${text(p.to)}`
    case 'USER_DEACTIVATED':
      return `Deactivated ${text(p.email)}`
    case 'USER_REACTIVATED':
      return `Reactivated ${text(p.email)}`
    default:
      return ''
  }
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}