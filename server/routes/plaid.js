import 'dotenv/config';
import { Router } from 'express';
import { PlaidApi, PlaidEnvironments, Configuration, Products, CountryCode } from 'plaid';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const config = new Configuration({
  basePath: PlaidEnvironments[process.env.PLAID_ENV || 'sandbox'],
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});

const plaidClient = new PlaidApi(config);

// Map Plaid categories to Goldmine categories
const mapCategory = (primary = '') => {
  const map = {
    FOOD_AND_DRINK: 'groceries',
    TRANSPORTATION: 'transport',
    MEDICAL: 'healthcare',
    ENTERTAINMENT: 'personal',
    PERSONAL_CARE: 'personal',
    GENERAL_MERCHANDISE: 'personal',
    RENT_AND_UTILITIES: 'bills',
    LOAN_PAYMENTS: 'bills',
    TRANSFER_IN: 'income',
    TRANSFER_OUT: 'other',
    BANK_FEES: 'other',
    INCOME: 'income',
    SAVINGS: 'savings',
  };
  return map[primary.toUpperCase()] || 'other';
};

const router = Router();

router.post('/create-link-token', authenticate, async (req, res) => {
  try {
    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: String(req.user.id) },
      client_name: 'Goldmine',
      products: [Products.Transactions],
      country_codes: [CountryCode.Us],
      language: 'en',
    });
    res.json({ link_token: response.data.link_token });
  } catch (err) {
    console.error('create-link-token error:', err.response?.data || err.message);
    res.status(500).json({ error: err.message });
  }
});

router.post('/exchange-token', authenticate, async (req, res) => {
  const { public_token, institution_name } = req.body;
  try {
    const response = await plaidClient.itemPublicTokenExchange({ public_token });
    const { access_token, item_id } = response.data;

    db.prepare(
      'INSERT INTO plaid_items (user_id, access_token, item_id, institution_name) VALUES (?, ?, ?, ?)'
    ).run(req.user.id, access_token, item_id, institution_name || null);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/sync', authenticate, async (req, res) => {
  try {
    const items = db.prepare('SELECT * FROM plaid_items WHERE user_id = ?').all(req.user.id);
    if (!items.length) return res.json({ added: 0 });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const startDate = thirtyDaysAgo.toISOString().split('T')[0];
    const endDate = new Date().toISOString().split('T')[0];

    const insertTx = db.prepare(`
      INSERT OR IGNORE INTO transactions
        (user_id, description, amount, type, date, category, plaid_transaction_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    let totalAdded = 0;
    for (const item of items) {
      const response = await plaidClient.transactionsGet({
        access_token: item.access_token,
        start_date: startDate,
        end_date: endDate,
      });

      for (const tx of response.data.transactions) {
        const isExpense = tx.amount > 0; // Plaid positive = money leaving account
        const category = mapCategory(tx.personal_finance_category?.primary);
        insertTx.run(
          req.user.id,
          tx.name,
          isExpense ? -Math.abs(tx.amount) : Math.abs(tx.amount),
          isExpense ? 'expense' : 'income',
          tx.date,
          category,
          tx.transaction_id
        );
        totalAdded++;
      }
    }

    res.json({ added: totalAdded });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
