const CATEGORY_COLORS = {
  bills: "#ef4444",
  subscriptions: "#a855f7",
  personal: "#3b82f6",
  groceries: "#22c55e",
  transport: "#f59e0b",
  healthcare: "#ec4899",
  savings: "#14b8a6",
  other: "#94a3b8",
};

const CATEGORY_LABELS = {
  bills: "Bills",
  subscriptions: "Subscriptions",
  personal: "Personal",
  groceries: "Groceries",
  transport: "Transport",
  healthcare: "Healthcare",
  savings: "Savings",
  other: "Other",
};

export default function CategoryBar({ category, spent, limit }) {
  const pct = Math.min((spent / limit) * 100, 100);
  const isOver = spent > limit;
  const color = CATEGORY_COLORS[category] || "#94a3b8";

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-medium text-sm">{CATEGORY_LABELS[category] || category}</span>
        <span className={`text-sm font-semibold ${isOver ? "text-danger" : "text-muted-foreground"}`}>
          ${spent.toFixed(0)} / ${limit.toFixed(0)}
        </span>
      </div>
      <div className="h-2.5 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: isOver ? "#ef4444" : color }}
        />
      </div>
      {isOver && (
        <p className="text-xs text-danger mt-1">Over by ${(spent - limit).toFixed(0)}</p>
      )}
    </div>
  );
}
