type Stats = {
  total: number;
  Pending: number;
  "In Progress": number;
  Resolved: number;
};

export default function StatsCards({ stats }: { stats: Stats }) {
  const cards = [
    { label: "Total", value: stats.total, tone: "bg-slate-50 text-slate-700" },
    { label: "Pending", value: stats.Pending, tone: "bg-amber-50 text-amber-800" },
    { label: "In Progress", value: stats["In Progress"], tone: "bg-blue-50 text-blue-800" },
    { label: "Resolved", value: stats.Resolved, tone: "bg-green-50 text-green-800" },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
      {cards.map((c) => (
        <div
          key={c.label}
          className={`rounded-xl border border-slate-200 ${c.tone} p-4`}
        >
          <div className="text-xs uppercase tracking-wide opacity-70">{c.label}</div>
          <div className="text-2xl font-semibold mt-1">{c.value}</div>
        </div>
      ))}
    </div>
  );
}
