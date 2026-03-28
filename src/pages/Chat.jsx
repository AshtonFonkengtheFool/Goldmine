import ChatInterface from "@/components/chat/ChatInterface";
import { useBudgetData } from "@/lib/useBudgetData";
import { Loader2 } from "lucide-react";

export default function Chat() {
  const { transactions, budgetGoals, isLoading } = useBudgetData();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-warning flex items-center justify-center text-xl">⛏</div>
        <h1 className="font-heading font-bold text-3xl">Nugget</h1>
      </div>
      <p className="text-muted-foreground text-sm -mt-1">Your AI budget assistant</p>
      <ChatInterface transactions={transactions} budgetGoals={budgetGoals} />
    </div>
  );
}
