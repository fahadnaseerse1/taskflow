import type { TaskPriority, TaskStatus } from '../types'

export const STATUS_LABEL: Record<TaskStatus, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
}

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
}

export const STATUS_CLASS: Record<TaskStatus, string> = {
  TODO: 'bg-[#E2E8F0] text-[#1E293B]',
  IN_PROGRESS: 'bg-[#BFDBFE] text-[#1E3A8A]',
  DONE: 'bg-[#BBF7D0] text-[#14532D]',
}

export const PRIORITY_CLASS: Record<TaskPriority, string> = {
  HIGH: 'bg-[#FECACA] text-[#7F1D1D]',
  MEDIUM: 'bg-[#FDE68A] text-[#78350F]',
  LOW: 'bg-[#BBF7D0] text-[#14532D]',
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export function formatDue(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}