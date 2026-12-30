const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const requireAdmin = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!username || !password) return res.status(400).json({ message: 'Username and password are required.' });
    const admin = await Admin.findOne({ username });
    if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }
    const token = jwt.sign({ sub: admin._id.toString(), username: admin.username, role: admin.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, admin: { username: admin.username, role: admin.role } });
  } catch (error) { next(error); }
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({ admin: { username: req.admin.username, role: req.admin.role } });
});

module.exports = router;
