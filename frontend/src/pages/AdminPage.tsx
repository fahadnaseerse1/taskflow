import type { ReactNode } from 'react'
import Sidebar from '../components/Sidebar'

export default function AdminPage({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  return (
    <div className="min-h-screen bg-page text-ink md:flex">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-9">
        <h1 className="text-3xl font-bold">{title}</h1>
        {children ?? <p className="text-muted">Coming next.</p>}
      </main>
    </div>
  )
}