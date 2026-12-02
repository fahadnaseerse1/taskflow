export default function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-line bg-side p-4">
      <span className="text-3xl font-bold">{value}</span>
      <span className="text-sm text-muted">{label}</span>
    </div>
  )
}