import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Loader2, Bot, User } from "lucide-react";
import { api } from "@/api/client";
import ReactMarkdown from "react-markdown";
import { motion } from "framer-motion";

export default function ChatInterface({ transactions, budgetGoals }) {
  const [onboarding, setOnboarding] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hey! I'm Nugget, your Goldmine budget assistant ⛏ Ask me anything about your spending, budgets, or financial goals — I'll help you strike gold!"
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    api.get("/onboarding").then(setOnboarding).catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const buildContext = () => {
    const totalIncome = transactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const totalExpenses = transactions.filter(t => t.type === "expense").reduce((s, t) => s + Math.abs(t.amount), 0);

    const categorySpending = {};
    transactions.filter(t => t.type === "expense").forEach(t => {
      categorySpending[t.category] = (categorySpending[t.category] || 0) + Math.abs(t.amount);
    });

    const profile = onboarding?.completed ? `
User profile:
- Income source: ${onboarding.income_source}
- Pay frequency: ${onboarding.pay_frequency}
- Monthly income range: ${onboarding.income_range}
- Has dependents: ${onboarding.has_dependents}
- Financial goal: ${onboarding.financial_goal}
- Housing: ${onboarding.housing_type}
- Has car payment: ${onboarding.has_car_payment}
- Spending habits: ${onboarding.spending_habits}
- Existing debt: ${onboarding.has_debt}
- Spending weakness: ${onboarding.spending_weakness}` : '';

    return `User's financial data this month:
- Total Income: $${totalIncome.toFixed(2)}
- Total Expenses: $${totalExpenses.toFixed(2)}
- Net: $${(totalIncome - totalExpenses).toFixed(2)}
- Spending by category: ${JSON.stringify(categorySpending)}
- Budget goals: ${JSON.stringify(budgetGoals.map(b => ({ category: b.category, limit: b.monthly_limit })))}
- Recent transactions: ${JSON.stringify(transactions.slice(0, 20).map(t => ({ desc: t.description, amount: t.amount, category: t.category, date: t.date })))}
${profile}`;
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMsg = { role: "user", content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    const conversationHistory = messages.slice(-6).map(m => `${m.role}: ${m.content}`).join("\n");

    const result = await api.post("/ai/chat", {
      message: input,
      context: buildContext(),
      history: conversationHistory,
    }).catch(() => ({ response: "Sorry, I couldn't process that. Try again!" }));

    setMessages(prev => [...prev, { role: "assistant", content: result.response }]);
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] md:h-[calc(100vh-8rem)]">
      <div className="flex-1 overflow-y-auto space-y-4 pb-4">
        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-1">
                <Bot className="w-4 h-4 text-primary-foreground" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border"
              }`}
            >
              {msg.role === "user" ? (
                <p className="text-base">{msg.content}</p>
              ) : (
                <ReactMarkdown className="text-base prose prose-sm max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                  {msg.content}
                </ReactMarkdown>
              )}
            </div>
            {msg.role === "user" && (
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0 mt-1">
                <User className="w-4 h-4 text-muted-foreground" />
              </div>
            )}
          </motion.div>
        ))}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-primary-foreground" />
            </div>
            <div className="bg-card border border-border rounded-2xl px-4 py-3">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
        className="flex gap-2 pt-4 border-t border-border"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your budget..."
          className="text-base h-12 flex-1"
          disabled={loading}
        />
        <Button type="submit" size="lg" className="h-12 px-4" disabled={loading || !input.trim()}>
          <Send className="w-5 h-5" />
        </Button>
      </form>
    </div>
  );
}
