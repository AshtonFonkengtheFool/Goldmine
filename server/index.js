import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import transactionRoutes from './routes/transactions.js';
import budgetGoalRoutes from './routes/budgetGoals.js';
import plaidRoutes from './routes/plaid.js';
import aiRoutes from './routes/ai.js';
import onboardingRoutes from './routes/onboarding.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/budget-goals', budgetGoalRoutes);
app.use('/api/plaid', plaidRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/onboarding', onboardingRoutes);

app.listen(PORT, () => {
  console.log(`Goldmine server running on http://localhost:${PORT}`);
});
