import { useState, useEffect } from "react";
import { api } from "@/api/client";
import { useNavigate } from "react-router-dom";
import { useBudgetData } from "@/lib/useBudgetData";
import { motion } from "framer-motion";
import { Loader2, User, LogOut, Sparkles, PieChart, ArrowLeftRight, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import CategoryBar from "@/components/dashboard/CategoryBar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const categories = [
  { value: "bills", label: "Bills" },
  { value: "subscriptions", label: "Subscriptions" },
  { value: "personal", label: "Personal" },
  { value: "groceries", label: "Groceries" },
  { value: "transport", label: "Transport" },
  { value: "healthcare", label: "Healthcare" },
  { value: "savings", label: "Savings" },
  { value: "other", label: "Other" },
];

export default function AccountPage() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const { budgetGoals, spendingByCategory, totalIncome, totalExpenses, transactions, currentMonth, isLoading, refetchGoals } = useBudgetData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ category: "", monthly_limit: "" });
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    api.get("/auth/me").then(setUser).catch(() => {});
  }, []);

  const handleAddBudget = async (e) => {
    e.preventDefault();
    setSaving(true);
    await api.post("/budget-goals", {
      category: form.category,
      monthly_limit: parseFloat(form.monthly_limit),
      month: currentMonth,
    });
    setForm({ category: "", monthly_limit: "" });
    setSaving(false);
    setDialogOpen(false);
    refetchGoals();
  };

  const autoGenerate = async () => {
    setAiLoading(true);
    const result = await api.post("/ai/budgets", {
      totalIncome,
      spendingByCategory,
      currentMonth,
    }).catch(() => ({ budgets: [] }));

    for (const goal of budgetGoals) await api.delete(`/budget-goals/${goal.id}`);
    for (const b of result.budgets || []) {
      await api.post("/budget-goals", { category: b.category, monthly_limit: b.monthly_limit, month: currentMonth });
    }
    setAiLoading(false);
    refetchGoals();
  };

  const handleSignOut = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const existingCategories = budgetGoals.map((g) => g.category);
  const availableCategories = categories.filter((c) => !existingCategories.includes(c.value));

  if (isLoading || !user) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="px-5 pt-12 pb-4 max-w-lg mx-auto">
      {/* Profile */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-4 mb-6"
      >
        <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center">
          <User className="w-8 h-8 text-primary-foreground" />
        </div>
        <div>
          <h1 className="font-heading font-bold text-2xl">{user.full_name || "User"}</h1>
          <p className="text-muted-foreground text-sm">{user.email}</p>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 mb-6">
        {[
          { label: "Income", value: `$${totalIncome.toFixed(0)}`, icon: DollarSign, color: "text-success" },
          { label: "Spent", value: `$${totalExpenses.toFixed(0)}`, icon: ArrowLeftRight, color: "text-foreground" },
          { label: "Transactions", value: transactions.length, icon: PieChart, color: "text-primary" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i }}
            className="bg-card rounded-2xl border border-border p-3 text-center"
          >
            <p className={`font-heading font-bold text-xl ${stat.color}`}>{stat.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Budget Goals */}
      <div className="bg-card rounded-2xl border border-border p-5 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading font-bold text-lg">Budget Goals</h2>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={autoGenerate} disabled={aiLoading} className="gap-1 text-xs">
              {aiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
              AI Auto
            </Button>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" disabled={availableCategories.length === 0} className="text-xs">+ Add</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="font-heading text-2xl">Set Budget</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddBudget} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label className="text-base font-medium">Category</Label>
                    <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                      <SelectTrigger className="h-12 text-base">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableCategories.map((c) => (
                          <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-base font-medium">Monthly Limit ($)</Label>
                    <Input
                      type="number" step="1" min="0" placeholder="500"
                      value={form.monthly_limit}
                      onChange={(e) => setForm({ ...form, monthly_limit: e.target.value })}
                      className="text-lg h-12 font-heading font-bold"
                      required
                    />
                  </div>
                  <Button type="submit" size="lg" className="w-full text-base font-heading font-semibold h-12" disabled={saving}>
                    {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : "Save Budget"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {budgetGoals.length > 0 ? (
          <div className="space-y-4">
            {budgetGoals.map((goal) => (
              <CategoryBar
                key={goal.id}
                category={goal.category}
                spent={spendingByCategory[goal.category] || 0}
                limit={goal.monthly_limit}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">
            No budgets set. Use AI Auto or add manually.
          </p>
        )}
      </div>

      {/* Sign out */}
      <Button
        variant="outline"
        size="lg"
        className="w-full gap-2 text-danger border-danger/20 hover:bg-danger/10 h-12 font-heading font-semibold text-base mt-2"
        onClick={handleSignOut}
      >
        <LogOut className="w-5 h-5" />
        Sign Out
      </Button>
    </div>
  );
}
