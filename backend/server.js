const express = require('express');
const cors = require('cors');
const pool = require('./db');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ message: 'Charity API running' }));

app.post('/api/users/register', async (req, res) => {
  try {
    const { name, email, password, role = 'donor' } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'All fields are required' });
    const [result] = await pool.execute(
      'INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)',
      [name, email, password, role]
    );
    res.status(201).json({ id: result.insertId, message: 'User registered' });
  } catch (err) {
    res.status(500).json({ message: err.code === 'ER_DUP_ENTRY' ? 'Email already exists' : err.message });
  }
});

app.post('/api/users/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.execute(
      'SELECT id,name,email,role FROM users WHERE email=? AND password=?',
      [email, password]
    );
    if (!rows.length) return res.status(401).json({ message: 'Invalid credentials' });
    res.json({ user: rows[0] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/campaigns', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM campaigns ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/campaigns', async (req, res) => {
  try {
    const { blockchain_id, title, description, target_eth, beneficiary_wallet } = req.body;
    if (!title || !target_eth || !beneficiary_wallet) {
      return res.status(400).json({ message: 'Title, target and beneficiary wallet are required' });
    }
    const [result] = await pool.execute(
      `INSERT INTO campaigns (blockchain_id,title,description,target_eth,beneficiary_wallet)
       VALUES (?,?,?,?,?)`,
      [blockchain_id || null, title, description || '', target_eth, beneficiary_wallet]
    );
    res.status(201).json({ id: result.insertId, message: 'Campaign saved' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/donations', async (req, res) => {
  try {
    const { campaign_id, donor_wallet, amount_eth, tx_hash } = req.body;
    if (!campaign_id || !donor_wallet || !amount_eth || !tx_hash) {
      return res.status(400).json({ message: 'Donation details are required' });
    }
    const [result] = await pool.execute(
      `INSERT INTO donations (campaign_id,donor_wallet,amount_eth,tx_hash)
       VALUES (?,?,?,?)`,
      [campaign_id, donor_wallet, amount_eth, tx_hash]
    );
    res.status(201).json({ id: result.insertId, message: 'Donation recorded' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/donations', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT d.*, c.title AS campaign_title
      FROM donations d JOIN campaigns c ON c.id=d.campaign_id
      ORDER BY d.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
