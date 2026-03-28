import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { format, startOfMonth, endOfMonth } from "date-fns";

export function useBudgetData() {
  const currentMonth = format(new Date(), "yyyy-MM");

  const { data: transactions = [], isLoading: loadingTx, refetch: refetchTx } = useQuery({
    queryKey: ["transactions", currentMonth],
    queryFn: () => {
      const start = format(startOfMonth(new Date()), "yyyy-MM-dd");
      const end = format(endOfMonth(new Date()), "yyyy-MM-dd");
      return api.get(`/transactions?start=${start}&end=${end}`);
    },
  });

  const { data: budgetGoals = [], isLoading: loadingGoals, refetch: refetchGoals } = useQuery({
    queryKey: ["budgetGoals", currentMonth],
    queryFn: () => api.get(`/budget-goals?month=${currentMonth}`),
  });

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const totalBudget = budgetGoals.reduce((sum, g) => sum + g.monthly_limit, 0);
  const budgetUsedPct = totalBudget > 0 ? (totalExpenses / totalBudget) * 100 : 0;

  const spendingByCategory = {};
  transactions
    .filter((t) => t.type === "expense")
    .forEach((t) => {
      const cat = t.category || "other";
      spendingByCategory[cat] = (spendingByCategory[cat] || 0) + Math.abs(t.amount);
    });

  return {
    transactions,
    budgetGoals,
    totalIncome,
    totalExpenses,
    totalBudget,
    budgetUsedPct,
    spendingByCategory,
    currentMonth,
    isLoading: loadingTx || loadingGoals,
    refetchTx,
    refetchGoals,
  };
}
