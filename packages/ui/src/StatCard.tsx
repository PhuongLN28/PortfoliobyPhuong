type StatCardProps = { value: string; label: string };

export function StatCard({ value, label }: StatCardProps) {
  return (
    <div className="flex flex-col gap-2 rounded-card border border-border bg-surface p-7 shadow-card">
      <p className="font-display text-h1 leading-[1.27] text-accent">{value}</p>
      <p className="font-sans text-[15px] leading-[150%] text-muted">{label}</p>
    </div>
  );
}
