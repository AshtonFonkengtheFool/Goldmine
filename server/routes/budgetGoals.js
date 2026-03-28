import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, (req, res) => {
  const { month } = req.query;
  let query = 'SELECT * FROM budget_goals WHERE user_id = ?';
  const params = [req.user.id];

  if (month) {
    query += ' AND month = ?';
    params.push(month);
  }

  res.json(db.prepare(query).all(...params));
});

router.post('/', authenticate, (req, res) => {
  const { category, monthly_limit, month } = req.body;

  const existing = db
    .prepare('SELECT id FROM budget_goals WHERE user_id = ? AND category = ? AND month = ?')
    .get(req.user.id, category, month);

  if (existing) {
    db.prepare('UPDATE budget_goals SET monthly_limit = ? WHERE id = ?')
      .run(monthly_limit, existing.id);
    res.json({ id: existing.id, category, monthly_limit, month });
  } else {
    const result = db
      .prepare('INSERT INTO budget_goals (user_id, category, monthly_limit, month) VALUES (?, ?, ?, ?)')
      .run(req.user.id, category, monthly_limit, month);
    res.json({ id: result.lastInsertRowid, category, monthly_limit, month });
  }
});

router.delete('/:id', authenticate, (req, res) => {
  db.prepare('DELETE FROM budget_goals WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);
  res.json({ success: true });
});

export default router;
