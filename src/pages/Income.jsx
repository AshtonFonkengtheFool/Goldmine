import { useBudgetData } from "@/lib/useBudgetData";
import { motion } from "framer-motion";
import { Loader2, TrendingUp, Repeat } from "lucide-react";
import { format } from "date-fns";
import AddTransactionDialog from "@/components/transactions/AddTransactionDialog";
import ConnectBankButton from "@/components/plaid/ConnectBankButton";

export default function IncomePage() {
  const { transactions, totalIncome, totalExpenses, isLoading, refetchTx } = useBudgetData();

  const incomeTransactions = transactions.filter((t) => t.type === "income");
  const recurringIncome = incomeTransactions.filter((t) => t.is_recurring);
  const oneTimeIncome = incomeTransactions.filter((t) => !t.is_recurring);
  const net = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? ((net / totalIncome) * 100).toFixed(0) : 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="px-5 pt-12 pb-4 max-w-lg mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="font-heading font-bold text-3xl">Income & Bank</h1>
          <p className="text-muted-foreground text-base mt-1">This month</p>
        </div>
        <ConnectBankButton onConnected={refetchTx} />
      </motion.div>

      {/* Big income number */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mt-5 bg-success/10 rounded-2xl p-6"
      >
        <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Total Income</p>
        <p className="font-heading font-black text-5xl text-success mt-2">
          ${totalIncome.toLocaleString("en-US", { minimumFractionDigits: 0 })}
        </p>
      </motion.div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 mt-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-card rounded-2xl border border-border p-4"
        >
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">After Expenses</p>
          <p className={`font-heading font-black text-2xl mt-1 ${net >= 0 ? "text-success" : "text-danger"}`}>
            {net >= 0 ? "+" : ""}{net >= 0 ? "$" : "-$"}{Math.abs(net).toFixed(0)}
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-2xl border border-border p-4"
        >
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Savings Rate</p>
          <p className={`font-heading font-black text-2xl mt-1 ${savingsRate >= 20 ? "text-success" : savingsRate >= 10 ? "text-warning" : "text-danger"}`}>
            {savingsRate}%
          </p>
        </motion.div>
      </div>

      {/* Income sources */}
      {recurringIncome.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center gap-2 mb-3">
            <Repeat className="w-4 h-4 text-muted-foreground" />
            <h2 className="font-heading font-bold text-lg">Regular Income</h2>
          </div>
          <div className="space-y-2">
            {recurringIncome.map((tx, i) => (
              <motion.div
                key={tx.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.05 }}
                className="flex items-center gap-4 bg-card rounded-2xl border border-border p-4"
              >
                <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-success" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-base">{tx.description}</p>
                  <p className="text-sm text-muted-foreground">{tx.subcategory} · {format(new Date(tx.date), "MMM d")}</p>
                </div>
                <p className="font-heading font-bold text-xl text-success">+${tx.amount.toFixed(0)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {oneTimeIncome.length > 0 && (
        <div className="mt-6">
          <h2 className="font-heading font-bold text-lg mb-3">One-Time Income</h2>
          <div className="space-y-2">
            {oneTimeIncome.map((tx, i) => (
              <motion.div
                key={tx.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.05 }}
                className="flex items-center gap-4 bg-card rounded-2xl border border-border p-4"
              >
                <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-success" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-base">{tx.description}</p>
                  <p className="text-sm text-muted-foreground">{tx.subcategory} · {format(new Date(tx.date), "MMM d")}</p>
                </div>
                <p className="font-heading font-bold text-xl text-success">+${tx.amount.toFixed(0)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {incomeTransactions.length === 0 && (
        <div className="mt-8 text-center py-10 bg-card rounded-2xl border border-border">
          <p className="font-heading text-xl font-semibold text-muted-foreground">No income recorded</p>
          <p className="text-sm text-muted-foreground mt-1">Connect your bank or add income manually</p>
        </div>
      )}

      <div className="mt-5 flex justify-center">
        <AddTransactionDialog onAdded={refetchTx} />
      </div>
    </div>
  );
}
