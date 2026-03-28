import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, ChevronRight, ChevronLeft } from "lucide-react";
import ConnectBankButton from "@/components/plaid/ConnectBankButton";

const QUESTIONS = [
  {
    id: "income_source",
    question: "What's your primary income source?",
    options: ["Full-time job", "Part-time job", "Freelance / Self-employed", "Student", "Unemployed / Between jobs", "Other"],
  },
  {
    id: "pay_frequency",
    question: "How often do you get paid?",
    options: ["Weekly", "Bi-weekly", "Twice a month", "Monthly", "Irregular"],
  },
  {
    id: "income_range",
    question: "What's your monthly income (after tax)?",
    options: ["Under $1,000", "$1,000 - $2,000", "$2,000 - $3,500", "$3,500 - $5,000", "$5,000 - $7,500", "Over $7,500"],
  },
  {
    id: "has_dependents",
    question: "Do you support any dependents?",
    subtitle: "Children, family members, or anyone who relies on your income",
    options: ["Yes", "No"],
  },
  {
    id: "financial_goal",
    question: "What's your #1 financial goal right now?",
    options: ["Build savings fast", "Pay off debt", "Build an emergency fund", "Invest for the future", "Just stay on top of bills", "Buy a home"],
  },
  {
    id: "housing_type",
    question: "Do you own or rent your home?",
    options: ["Rent an apartment", "Rent a house", "Own a home", "Live with family", "Other"],
  },
  {
    id: "has_car_payment",
    question: "Do you have a car payment or auto loan?",
    options: ["Yes", "No — I own my car outright", "No — I don't have a car"],
  },
  {
    id: "spending_habits",
    question: "How would you describe your spending habits?",
    options: ["Very careful — I track everything", "Pretty mindful", "Moderate — I try to be careful", "I tend to overspend sometimes", "I struggle to control spending"],
  },
  {
    id: "has_debt",
    question: "Do you have any existing debt?",
    subtitle: "Credit cards, student loans, personal loans, etc.",
    options: ["No debt", "A little (under $5k)", "Some ($5k - $20k)", "Significant ($20k - $50k)", "A lot (over $50k)"],
  },
  {
    id: "spending_weakness",
    question: "What's your biggest spending weakness?",
    options: ["Food & dining", "Online shopping", "Entertainment", "Clothes", "Tech & gadgets", "I don't really have one"],
  },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [bankConnected, setBankConnected] = useState(false);
  const [answers, setAnswers] = useState({});
  const [saving, setSaving] = useState(false);

  const isIntro = step === -1;
  const isBankStep = step === QUESTIONS.length;
  const currentQ = QUESTIONS[step];
  const totalSteps = QUESTIONS.length + 1; // +1 for bank step
  const progress = isBankStep ? 100 : Math.round(((step) / QUESTIONS.length) * 100);

  const handleAnswer = (value) => {
    setAnswers((prev) => ({ ...prev, [currentQ.id]: value }));
    setTimeout(() => setStep((s) => s + 1), 200);
  };

  const handleFinish = async () => {
    setSaving(true);
    await api.post("/onboarding", answers).catch(() => {});
    setSaving(false);
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="px-5 pt-12 pb-4 max-w-lg mx-auto w-full">
        <div className="flex items-center justify-between mb-6">
          <span className="font-heading font-black text-xl text-warning">⛏ Goldmine</span>
          {!isIntro && !isBankStep && (
            <span className="text-sm text-muted-foreground">{step + 1} / {QUESTIONS.length}</span>
          )}
        </div>

        {/* Progress bar */}
        {!isIntro && (
          <div className="h-1.5 bg-muted rounded-full mb-8">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 px-5 max-w-lg mx-auto w-full">
        <AnimatePresence mode="wait">
          {isIntro ? (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center pt-8"
            >
              <div className="text-6xl mb-6">⛏</div>
              <h1 className="font-heading font-black text-4xl mb-3">Let's set you up</h1>
              <p className="text-muted-foreground text-lg mb-8">
                Answer 10 quick questions so Nugget can personalize your budget and give you smarter advice.
              </p>
              <Button size="lg" className="w-full h-14 text-lg font-heading font-bold" onClick={() => setStep(0)}>
                Let's go <ChevronRight className="w-5 h-5 ml-1" />
              </Button>
            </motion.div>
          ) : isBankStep ? (
            <motion.div
              key="bank"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="pt-4"
            >
              <h2 className="font-heading font-bold text-3xl mb-2">Connect your bank</h2>
              <p className="text-muted-foreground text-base mb-8">
                Link your bank account to automatically import transactions. You can skip this and do it later.
              </p>
              <div className="bg-card border border-border rounded-2xl p-6 mb-6 flex flex-col items-center gap-4">
                {bankConnected ? (
                  <p className="text-success font-semibold text-lg">Bank connected!</p>
                ) : (
                  <ConnectBankButton onConnected={() => setBankConnected(true)} />
                )}
              </div>
              <Button
                size="lg"
                className="w-full h-14 text-lg font-heading font-bold"
                onClick={handleFinish}
                disabled={saving}
              >
                {saving ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>{bankConnected ? "Finish setup" : "Skip for now"} <ChevronRight className="w-5 h-5 ml-1" /></>
                )}
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.2 }}
              className="pt-4"
            >
              <h2 className="font-heading font-bold text-2xl mb-1">{currentQ.question}</h2>
              {currentQ.subtitle && (
                <p className="text-muted-foreground text-sm mb-6">{currentQ.subtitle}</p>
              )}
              {!currentQ.subtitle && <div className="mb-6" />}
              <div className="space-y-3">
                {currentQ.options.map((option) => (
                  <button
                    key={option}
                    onClick={() => handleAnswer(option)}
                    className={`w-full text-left px-5 py-4 rounded-2xl border-2 transition-all font-medium text-base ${
                      answers[currentQ.id] === option
                        ? "border-primary bg-primary/10"
                        : "border-border bg-card hover:border-primary/50"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Back button */}
      {step > 0 && !isBankStep && (
        <div className="px-5 pb-8 max-w-lg mx-auto w-full">
          <button
            onClick={() => setStep((s) => s - 1)}
            className="flex items-center gap-1 text-muted-foreground text-sm mt-6"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
        </div>
      )}
    </div>
  );
}
