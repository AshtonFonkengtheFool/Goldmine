import 'dotenv/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });

async function ask(prompt, parseJson = true) {
  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  if (!parseJson) return text;
  return JSON.parse(text.replace(/^```json\n?/, '').replace(/\n?```$/, ''));
}

const router = Router();

router.post('/categorize', authenticate, async (req, res) => {
  const { description, amount, type } = req.body;
  try {
    const data = await ask(`Categorize this transaction:
Description: "${description}"
Amount: $${amount}
Type: ${type}

Categories: bills, subscriptions, personal, groceries, transport, healthcare, savings, income, other
For subcategory be specific (e.g. "electricity", "netflix", "restaurant", "salary").
Also determine if this is likely recurring.

Respond with ONLY valid JSON: {"category":"...","subcategory":"...","is_recurring":true/false}`);
    res.json(data);
  } catch {
    res.json({ category: 'other', subcategory: '', is_recurring: false });
  }
});

router.post('/alerts', authenticate, async (req, res) => {
  const { totalIncome, totalExpenses, spendingByCategory, budgetGoals, daysLeft } = req.body;
  try {
    const data = await ask(`Analyze this budget data and predict potential overspending.

Income this month: $${totalIncome}
Expenses this month: $${totalExpenses}
Days left in month: ${daysLeft}
Spending by category: ${JSON.stringify(spendingByCategory)}
Budget goals: ${JSON.stringify(budgetGoals)}

Generate 2-3 short, specific predictions/alerts. For each:
- severity: "danger", "warning", or "success"
- title: short title (5 words max)
- message: one sentence

Respond with ONLY valid JSON: {"alerts":[{"severity":"...","title":"...","message":"..."}]}`);
    res.json(data);
  } catch {
    res.json({ alerts: [] });
  }
});

router.post('/budgets', authenticate, async (req, res) => {
  const { totalIncome, spendingByCategory, currentMonth } = req.body;
  try {
    const data = await ask(`Generate smart monthly budget goals based on this data.

Monthly income: $${totalIncome}
Current spending by category: ${JSON.stringify(spendingByCategory)}
Current month: ${currentMonth}

Be conservative if income is low. Leave buffer. Prioritize bills and necessities.
Categories: bills, subscriptions, personal, groceries, transport, healthcare, savings, other

Respond with ONLY valid JSON: {"budgets":[{"category":"...","monthly_limit":0}]}`);
    res.json(data);
  } catch {
    res.json({ budgets: [] });
  }
});

router.post('/chat', authenticate, async (req, res) => {
  const { message, context, history } = req.body;
  try {
    const data = await ask(`You are Nugget, a friendly and encouraging AI budget assistant for the app Goldmine. Be concise but insightful. Use numbers when relevant. Be honest about overspending but keep an upbeat, motivating tone.

${context}

Conversation so far:
${history}

User: ${message}

Respond helpfully. Reply with plain text or markdown — NOT JSON.`, false);
    res.json({ response: data });
  } catch (err) {
    console.error('chat error:', err.message);
    res.json({ response: "Sorry, I couldn't process that. Try again!" });
  }
});

export default router;
