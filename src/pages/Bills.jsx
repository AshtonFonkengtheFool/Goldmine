import { useBudgetData } from "@/lib/useBudgetData";
import { motion } from "framer-motion";
import { Loader2, Zap, Flame, Home, Car, Tv, Wifi, Shield, Heart } from "lucide-react";
import { format } from "date-fns";
import AddTransactionDialog from "@/components/transactions/AddTransactionDialog";
import CategoryBar from "@/components/dashboard/CategoryBar";

const SUBCATEGORY_ICONS = {
  electricity: Zap,
  "natural gas": Flame,
  gas: Flame,
  mortgage: Home,
  rent: Home,
  "car insurance": Car,
  insurance: Shield,
  internet: Wifi,
  netflix: Tv,
  hulu: Tv,
  spotify: Tv,
  healthcare: Heart,
};

const getSubIcon = (sub) => {
  const key = (sub || "").toLowerCase();
  for (const [k, Icon] of Object.entries(SUBCATEGORY_ICONS)) {
    if (key.includes(k)) return Icon;
  }
  return Zap;
};

export default function BillsPage() {
  const { transactions, budgetGoals, spendingByCategory, isLoading, refetchTx } = useBudgetData();

  const bills = transactions.filter((t) => t.category === "bills" && t.type === "expense");
  const subs = transactions.filter((t) => t.category === "subscriptions" && t.type === "expense");
  const totalBills = bills.reduce((s, t) => s + Math.abs(t.amount), 0);
  const totalSubs = subs.reduce((s, t) => s + Math.abs(t.amount), 0);

  const billsGoal = budgetGoals.find((g) => g.category === "bills");
  const subsGoal = budgetGoals.find((g) => g.category === "subscriptions");

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const TransactionRow = ({ tx, i }) => {
    const Icon = getSubIcon(tx.subcategory);
    return (
      <motion.div
        key={tx.id}
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: i * 0.04 }}
        className="flex items-center gap-4 bg-card rounded-2xl border border-border p-4"
      >
        <div className="w-10 h-10 rounded-xl bg-danger/10 flex items-center justify-center">
          <Icon className="w-5 h-5 text-danger" />
        </div>
        <div className="flex-1">
          <p className="font-semibold text-base">{tx.description}</p>
          <p className="text-sm text-muted-foreground capitalize">
            {tx.subcategory}{tx.is_recurring ? " · monthly" : ""} · {format(new Date(tx.date), "MMM d")}
          </p>
        </div>
        <p className="font-heading font-bold text-xl">${Math.abs(tx.amount).toFixed(0)}</p>
      </motion.div>
    );
  };

  return (
    <div className="px-5 pt-12 pb-4 max-w-lg mx-auto">
      <motion.h1
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="font-heading font-bold text-3xl"
      >
        Bills & Subs
      </motion.h1>
      <p className="text-muted-foreground text-base mt-1">This month</p>

      {/* Totals */}
      <div className="grid grid-cols-2 gap-3 mt-5">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-danger/10 rounded-2xl p-5"
        >
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Bills</p>
          <p className="font-heading font-black text-3xl text-danger mt-1">${totalBills.toFixed(0)}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-purple-500/10 rounded-2xl p-5"
        >
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Subscriptions</p>
          <p className="font-heading font-black text-3xl mt-1 text-purple-500">${totalSubs.toFixed(0)}</p>
        </motion.div>
      </div>

      {/* Budget bars */}
      {(billsGoal || subsGoal) && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-4 bg-card rounded-2xl border border-border p-5 space-y-4"
        >
          {billsGoal && (
            <CategoryBar category="bills" spent={spendingByCategory["bills"] || 0} limit={billsGoal.monthly_limit} />
          )}
          {subsGoal && (
            <CategoryBar category="subscriptions" spent={spendingByCategory["subscriptions"] || 0} limit={subsGoal.monthly_limit} />
          )}
        </motion.div>
      )}

      {/* Bills list */}
      {bills.length > 0 && (
        <div className="mt-6">
          <h2 className="font-heading font-bold text-lg mb-3">Bills</h2>
          <div className="space-y-2">
            {bills.map((tx, i) => <TransactionRow key={tx.id} tx={tx} i={i} />)}
          </div>
        </div>
      )}

      {/* Subscriptions list */}
      {subs.length > 0 && (
        <div className="mt-6">
          <h2 className="font-heading font-bold text-lg mb-3">Subscriptions</h2>
          <div className="space-y-2">
            {subs.map((tx, i) => <TransactionRow key={tx.id} tx={tx} i={i} />)}
          </div>
        </div>
      )}

      {bills.length === 0 && subs.length === 0 && (
        <div className="mt-8 text-center py-10 bg-card rounded-2xl border border-border">
          <p className="font-heading text-xl font-semibold text-muted-foreground">No bills yet</p>
          <p className="text-sm text-muted-foreground mt-1">Add bills and subscriptions below</p>
        </div>
      )}

      <div className="mt-5 flex justify-center">
        <AddTransactionDialog onAdded={refetchTx} />
      </div>
    </div>
  );
}
