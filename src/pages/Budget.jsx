import { useState } from "react";
import { api } from "@/api/client";
import { useBudgetData } from "@/lib/useBudgetData";
import CategoryBar from "@/components/dashboard/CategoryBar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Loader2, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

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

export default function Budget() {
  const { budgetGoals, spendingByCategory, totalIncome, totalExpenses, currentMonth, isLoading, refetchGoals } = useBudgetData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ category: "", monthly_limit: "" });
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const handleAdd = async (e) => {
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

    // Delete existing goals for this month and replace with AI-generated ones
    for (const goal of budgetGoals) {
      await api.delete(`/budget-goals/${goal.id}`);
    }
    for (const budget of result.budgets || []) {
      await api.post("/budget-goals", {
        category: budget.category,
        monthly_limit: budget.monthly_limit,
        month: currentMonth,
      });
    }
    setAiLoading(false);
    refetchGoals();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const totalBudget = budgetGoals.reduce((s, g) => s + g.monthly_limit, 0);
  const existingCategories = budgetGoals.map((g) => g.category);
  const availableCategories = categories.filter((c) => !existingCategories.includes(c.value));

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="font-heading font-bold text-3xl md:text-4xl">Budget</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="lg"
            className="font-heading font-semibold text-base gap-2"
            onClick={autoGenerate}
            disabled={aiLoading}
          >
            {aiLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
            AI Auto-Budget
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="font-heading font-semibold text-base gap-2" disabled={availableCategories.length === 0}>
                <Plus className="w-5 h-5" /> Add Budget
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="font-heading text-2xl">Set Category Budget</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAdd} className="space-y-5 mt-4">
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
                    type="number"
                    step="1"
                    min="0"
                    placeholder="500"
                    value={form.monthly_limit}
                    onChange={(e) => setForm({ ...form, monthly_limit: e.target.value })}
                    className="text-lg h-12 font-heading font-bold"
                    required
                  />
                </div>
                <Button type="submit" size="lg" className="w-full text-lg font-heading font-semibold h-12" disabled={saving}>
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : "Set Budget"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card rounded-2xl border border-border p-6 md:p-8"
      >
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
          <div>
            <p className="text-sm text-muted-foreground uppercase tracking-wider">Total Budget</p>
            <p className="font-heading font-bold text-3xl md:text-4xl mt-1">${totalBudget.toFixed(0)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground uppercase tracking-wider">Total Spent</p>
            <p className="font-heading font-bold text-3xl md:text-4xl mt-1">${totalExpenses.toFixed(0)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground uppercase tracking-wider">Left to Spend</p>
            <p className={`font-heading font-bold text-3xl md:text-4xl mt-1 ${totalBudget - totalExpenses >= 0 ? "text-success" : "text-danger"}`}>
              ${Math.abs(totalBudget - totalExpenses).toFixed(0)}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Category Budgets */}
      {budgetGoals.length > 0 ? (
        <div className="bg-card rounded-2xl border border-border p-6">
          <h3 className="font-heading font-bold text-xl mb-6">Category Budgets</h3>
          <div className="space-y-6">
            {budgetGoals.map((goal) => (
              <CategoryBar
                key={goal.id}
                category={goal.category}
                spent={spendingByCategory[goal.category] || 0}
                limit={goal.monthly_limit}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-16 text-muted-foreground bg-card rounded-2xl border border-border">
          <p className="font-heading text-2xl font-semibold mb-2">No budgets set</p>
          <p className="text-base mb-6">Set manual budgets or let AI create them based on your income</p>
          <Button onClick={autoGenerate} disabled={aiLoading} size="lg" className="gap-2">
            {aiLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
            Auto-Generate with AI
          </Button>
        </div>
      )}
    </div>
  );
}
