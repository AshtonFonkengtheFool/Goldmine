import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, (req, res) => {
  const { start, end } = req.query;
  let query = 'SELECT * FROM transactions WHERE user_id = ?';
  const params = [req.user.id];

  if (start && end) {
    query += ' AND date >= ? AND date <= ?';
    params.push(start, end);
  }
  query += ' ORDER BY date DESC LIMIT 200';

  res.json(db.prepare(query).all(...params));
});

router.post('/', authenticate, (req, res) => {
  const { description, amount, type, date, category, subcategory, is_recurring, plaid_transaction_id } = req.body;

  const result = db.prepare(`
    INSERT INTO transactions
      (user_id, description, amount, type, date, category, subcategory, is_recurring, plaid_transaction_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    req.user.id,
    description,
    amount,
    type,
    date,
    category || 'other',
    subcategory || null,
    is_recurring ? 1 : 0,
    plaid_transaction_id || null
  );

  res.json({ id: result.lastInsertRowid, ...req.body });
});

router.delete('/:id', authenticate, (req, res) => {
  db.prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);
  res.json({ success: true });
});

export default router;
