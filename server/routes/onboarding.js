import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// Get onboarding status and answers
router.get('/', authenticate, (req, res) => {
  const row = db.prepare('SELECT * FROM onboarding WHERE user_id = ?').get(req.user.id);
  res.json(row || { completed: 0 });
});

// Save onboarding answers and generate budget goals
router.post('/', authenticate, (req, res) => {
  const {
    income_source, pay_frequency, income_range, has_dependents,
    financial_goal, housing_type, has_car_payment, spending_habits,
    has_debt, spending_weakness,
  } = req.body;

  const existing = db.prepare('SELECT id FROM onboarding WHERE user_id = ?').get(req.user.id);
  if (existing) {
    db.prepare(`UPDATE onboarding SET
      income_source=?, pay_frequency=?, income_range=?, has_dependents=?,
      financial_goal=?, housing_type=?, has_car_payment=?, spending_habits=?,
      has_debt=?, spending_weakness=?, completed=1
      WHERE user_id=?`
    ).run(
      income_source, pay_frequency, income_range, has_dependents,
      financial_goal, housing_type, has_car_payment, spending_habits,
      has_debt, spending_weakness, req.user.id
    );
  } else {
    db.prepare(`INSERT INTO onboarding
      (user_id, income_source, pay_frequency, income_range, has_dependents,
       financial_goal, housing_type, has_car_payment, spending_habits,
       has_debt, spending_weakness, completed)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`
    ).run(
      req.user.id, income_source, pay_frequency, income_range, has_dependents,
      financial_goal, housing_type, has_car_payment, spending_habits,
      has_debt, spending_weakness
    );
  }

  // Generate baseline budget goals based on income range
  const incomeMap = {
    'Under $1,000': 800,
    '$1,000 - $2,000': 1500,
    '$2,000 - $3,500': 2750,
    '$3,500 - $5,000': 4250,
    '$5,000 - $7,500': 6250,
    'Over $7,500': 8000,
  };
  const monthlyIncome = incomeMap[income_range] || 2000;

  // Build baseline budgets based on answers
  const budgets = getBaselineBudgets(monthlyIncome, {
    housing_type, has_car_payment, financial_goal,
    spending_weakness, has_dependents, has_debt,
  });

  const currentMonth = new Date().toISOString().slice(0, 7);

  // Delete existing goals for this month and insert new ones
  db.prepare('DELETE FROM budget_goals WHERE user_id = ? AND month = ?').run(req.user.id, currentMonth);
  const insert = db.prepare('INSERT INTO budget_goals (user_id, category, monthly_limit, month) VALUES (?,?,?,?)');
  for (const [category, limit] of Object.entries(budgets)) {
    if (limit > 0) insert.run(req.user.id, category, limit, currentMonth);
  }

  res.json({ success: true, budgets });
});

function getBaselineBudgets(income, { housing_type, has_car_payment, financial_goal, spending_weakness, has_dependents, has_debt }) {
  const budgets = {
    bills: Math.round(income * 0.30),
    groceries: Math.round(income * (has_dependents === 'Yes' ? 0.15 : 0.10)),
    transport: Math.round(income * (has_car_payment === 'Yes' ? 0.15 : 0.05)),
    personal: Math.round(income * 0.10),
    subscriptions: Math.round(income * 0.05),
    healthcare: Math.round(income * 0.05),
    savings: Math.round(income * 0.10),
    other: Math.round(income * 0.05),
  };

  // Adjust for financial goal
  if (financial_goal === 'Build savings fast') {
    budgets.savings = Math.round(income * 0.20);
    budgets.personal = Math.round(income * 0.07);
  } else if (financial_goal === 'Pay off debt') {
    budgets.savings = Math.round(income * 0.05);
    budgets.other = Math.round(income * 0.10); // extra for debt payments
  }

  // Bump category if it's their spending weakness
  const weaknessMap = {
    'Food & dining': 'groceries',
    'Online shopping': 'personal',
    'Entertainment': 'subscriptions',
    'Clothes': 'personal',
    'Tech & gadgets': 'personal',
  };
  const weakCat = weaknessMap[spending_weakness];
  if (weakCat) budgets[weakCat] = Math.round(budgets[weakCat] * 1.15);

  return budgets;
}

export default router;
