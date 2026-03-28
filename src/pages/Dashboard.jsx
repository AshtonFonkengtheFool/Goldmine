import { useState, useEffect } from "react";
import { api } from "@/api/client";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { useBudgetData } from "@/lib/useBudgetData";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, TrendingDown, TrendingUp } from "lucide-react";
import AddTransactionDialog from "@/components/transactions/AddTransactionDialog";
import SpendingAlert from "@/components/dashboard/SpendingAlert";
import ConnectBankButton from "@/components/plaid/ConnectBankButton";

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
  subscriptions: "Subs",
  personal: "Personal",
  groceries: "Groceries",
  transport: "Transport",
  healthcare: "Health",
  savings: "Savings",
  other: "Other",
};

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border rounded-xl px-3 py-2 shadow-lg">
        <p className="font-heading font-bold text-sm">{payload[0].name}</p>
        <p className="text-lg font-bold">${payload[0].value.toFixed(0)}</p>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const {
    transactions, budgetGoals, totalIncome, totalExpenses,
    spendingByCategory, isLoading, refetchTx,
  } = useBudgetData();

  const [user, setUser] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loadingAlerts, setLoadingAlerts] = useState(false);
  const [activeSlice, setActiveSlice] = useState(null);

  useEffect(() => {
    api.get("/auth/me").then(setUser).catch(() => {});
  }, []);

  useEffect(() => {
    if (transactions.length > 0 && !isLoading) {
      generateAlerts();
    }
  }, [transactions.length, isLoading]);

  const generateAlerts = async () => {
    setLoadingAlerts(true);
    const daysLeft = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() - new Date().getDate();
    const result = await api.post("/ai/alerts", {
      totalIncome,
      totalExpenses,
      daysLeft,
      spendingByCategory,
      budgetGoals: budgetGoals.map((g) => ({ category: g.category, limit: g.monthly_limit })),
    }).catch(() => ({ alerts: [] }));
    setAlerts(result.alerts || []);
    setLoadingAlerts(false);
  };

  const pieData = Object.entries(spendingByCategory)
    .filter(([, v]) => v > 0)
    .map(([key, value]) => ({
      name: CATEGORY_LABELS[key] || key,
      value: parseFloat(value.toFixed(2)),
      color: CATEGORY_COLORS[key] || "#94a3b8",
      key,
    }));

  const firstName = user?.full_name?.split(" ")[0] || "there";
  const net = totalIncome - totalExpenses;
  const isHealthy = net >= 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="px-5 pt-12 pb-4 max-w-lg mx-auto">
      {/* Greeting */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-heading font-black text-2xl text-warning">⛏ Goldmine</span>
          <ConnectBankButton onConnected={refetchTx} />
        </div>
        <h1 className="font-heading font-bold text-3xl text-foreground mt-1">
          Hello, {firstName}!
        </h1>
        <p className="text-muted-foreground text-base mt-1">Last 30 days</p>
      </motion.div>

      {/* Net summary */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className={`mt-5 rounded-2xl p-5 flex items-center justify-between ${isHealthy ? "bg-success/10" : "bg-danger/10"}`}
      >
        <div>
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Net Balance</p>
          <p className={`font-heading font-black text-4xl mt-1 ${isHealthy ? "text-success" : "text-danger"}`}>
            {isHealthy ? "+" : "-"}${Math.abs(net).toLocaleString("en-US", { minimumFractionDigits: 0 })}
          </p>
        </div>
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${isHealthy ? "bg-success" : "bg-danger"}`}>
          {isHealthy ? <TrendingUp className="w-7 h-7 text-white" /> : <TrendingDown className="w-7 h-7 text-white" />}
        </div>
      </motion.div>

      {/* Pie Chart */}
      {pieData.length > 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-6 bg-card rounded-3xl border border-border p-5"
        >
          <p className="font-heading font-bold text-lg mb-4 text-center">Spending Breakdown</p>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={3}
                dataKey="value"
                onMouseEnter={(_, i) => setActiveSlice(i)}
                onMouseLeave={() => setActiveSlice(null)}
              >
                {pieData.map((entry, i) => (
                  <Cell
                    key={entry.key}
                    fill={entry.color}
                    opacity={activeSlice === null || activeSlice === i ? 1 : 0.4}
                    stroke="none"
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>

          {/* Legend */}
          <div className="grid grid-cols-2 gap-2 mt-2">
            {pieData.map((entry) => (
              <div key={entry.key} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: entry.color }} />
                <span className="text-sm text-muted-foreground">{entry.name}</span>
                <span className="text-sm font-semibold ml-auto">${entry.value.toFixed(0)}</span>
              </div>
            ))}
          </div>
        </motion.div>
      ) : (
        <div className="mt-6 bg-card rounded-3xl border border-border p-10 text-center">
          <p className="font-heading text-xl font-semibold text-muted-foreground">No spending data yet</p>
          <p className="text-sm text-muted-foreground mt-1">Add transactions to see your breakdown</p>
        </div>
      )}

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-3 mt-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-card rounded-2xl border border-border p-4"
        >
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Income</p>
          <p className="font-heading font-black text-2xl text-success mt-1">
            ${totalIncome.toLocaleString("en-US", { minimumFractionDigits: 0 })}
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="bg-card rounded-2xl border border-border p-4"
        >
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Spent</p>
          <p className="font-heading font-black text-2xl text-foreground mt-1">
            ${totalExpenses.toLocaleString("en-US", { minimumFractionDigits: 0 })}
          </p>
        </motion.div>
      </div>

      {/* AI Alerts */}
      <div className="mt-5">
        {loadingAlerts ? (
          <div className="flex items-center gap-2 text-muted-foreground py-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">AI analyzing spending patterns…</span>
          </div>
        ) : (
          <AnimatePresence>
            {alerts.length > 0 && <SpendingAlert alerts={alerts} />}
          </AnimatePresence>
        )}
      </div>

      {/* Add transaction */}
      <div className="mt-5 flex justify-center">
        <AddTransactionDialog onAdded={refetchTx} />
      </div>
    </div>
  );
}
