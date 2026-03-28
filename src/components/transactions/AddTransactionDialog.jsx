import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Loader2 } from "lucide-react";
import { api } from "@/api/client";
import { format } from "date-fns";

export default function AddTransactionDialog({ onAdded }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    description: "",
    amount: "",
    type: "expense",
    date: format(new Date(), "yyyy-MM-dd"),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Ask the server to categorize via Claude
    const categorization = await api.post("/ai/categorize", {
      description: form.description,
      amount: form.amount,
      type: form.type,
    }).catch(() => ({ category: "other", subcategory: "", is_recurring: false }));

    await api.post("/transactions", {
      description: form.description,
      amount: form.type === "expense" ? -Math.abs(parseFloat(form.amount)) : Math.abs(parseFloat(form.amount)),
      type: form.type,
      date: form.date,
      category: categorization.category,
      subcategory: categorization.subcategory,
      is_recurring: categorization.is_recurring,
    });

    setForm({ description: "", amount: "", type: "expense", date: format(new Date(), "yyyy-MM-dd") });
    setLoading(false);
    setOpen(false);
    onAdded?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="font-heading font-semibold text-lg gap-2">
          <Plus className="w-5 h-5" />
          Add Transaction
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">New Transaction</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5 mt-4">
          <div className="space-y-2">
            <Label className="text-base font-medium">What was it?</Label>
            <Input
              placeholder="e.g. Netflix, Electric bill, Salary..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="text-lg h-12"
              required
            />
          </div>
          <div className="space-y-2">
            <Label className="text-base font-medium">Amount ($)</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="text-lg h-12 font-heading font-bold"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-base font-medium">Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger className="h-12 text-base">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="expense">Expense</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-base font-medium">Date</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="h-12 text-base"
                required
              />
            </div>
          </div>
          <Button type="submit" size="lg" className="w-full text-lg font-heading font-semibold h-12" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                AI is categorizing...
              </>
            ) : (
              "Add Transaction"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
