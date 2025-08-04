const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const database = require('../config/database');
const { auth: authenticate, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();
const db = database.getDB();

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, role, fullName, phone, specialization } = req.body;

    // Check if user exists
    db.get(
      'SELECT * FROM users WHERE username = ? OR email = ?',
      [username, email],
      async (err, existingUser) => {
        if (err) {
          return res.status(500).json({ message: 'Database error' });
        }

        if (existingUser) {
          return res.status(400).json({ message: 'User already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Insert user
        const stmt = db.prepare(`
          INSERT INTO users (username, email, password, role, full_name, phone, specialization)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
          [username, email, hashedPassword, role, fullName, phone, specialization],
          function(err) {
            if (err) {
              return res.status(500).json({ message: 'Error creating user' });
            }

            const token = jwt.sign(
              { id: this.lastID, username, role },
              JWT_SECRET,
              { expiresIn: '24h' }
            );

            res.status(201).json({
              message: 'User created successfully',
              token,
              user: {
                id: this.lastID,
                username,
                email,
                role,
                fullName,
                phone,
                specialization
              }
            });
          }
        );

        stmt.finalize();
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Login
router.post('/login', (req, res) => {
  try {
    const { username, password } = req.body;

    db.get(
      'SELECT * FROM users WHERE username = ?',
      [username],
      async (err, user) => {
        if (err) {
          return res.status(500).json({ message: 'Database error' });
        }

        if (!user) {
          return res.status(400).json({ message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
          return res.status(400).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign(
          { id: user.id, username: user.username, role: user.role },
          JWT_SECRET,
          { expiresIn: '24h' }
        );

        res.json({
          message: 'Login successful',
          token,
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            fullName: user.full_name,
            phone: user.phone,
            specialization: user.specialization
          }
        });
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all doctors
router.get('/doctors', (req, res) => {
  db.all(
    'SELECT id, username, full_name, specialization FROM users WHERE role = "doctor"',
    [],
    (err, doctors) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }
      res.json(doctors);
    }
  );
});

// Search patients by name (for doctors)
router.get('/patients/search', authenticate, (req, res) => {
  const { role } = req.user;
  const { query } = req.query;

  if (role !== 'doctor') {
    return res.status(403).json({ message: 'Only doctors can search patients' });
  }

  if (!query || query.trim().length < 2) {
    return res.json([]);
  }

  const searchTerm = `%${query.trim()}%`;
  
  db.all(
    'SELECT id, full_name, phone, email FROM users WHERE role = "patient" AND full_name LIKE ? ORDER BY full_name LIMIT 10',
    [searchTerm],
    (err, patients) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }
      res.json(patients);
    }
  );
});

// Create new patient (for doctors)
router.post('/patients', authenticate, (req, res) => {
  const { role } = req.user;
  const { fullName, phone, email } = req.body;

  if (role !== 'doctor') {
    return res.status(403).json({ message: 'Only doctors can create patients' });
  }

  if (!fullName || !phone) {
    return res.status(400).json({ message: 'Full name and phone are required' });
  }

  // Generate username from full name
  const username = fullName.toLowerCase().replace(/\s+/g, '') + Date.now();
  // Generate a temporary password
  const tempPassword = 'temp' + Date.now();

  bcrypt.hash(tempPassword, 10, (hashErr, hashedPassword) => {
    if (hashErr) {
      return res.status(500).json({ message: 'Error creating patient' });
    }

    db.run(
      `INSERT INTO users (username, email, password, role, full_name, phone)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [username, email || null, hashedPassword, 'patient', fullName, phone],
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(400).json({ message: 'Patient with this information already exists' });
          }
          return res.status(500).json({ message: 'Error creating patient' });
        }

        res.status(201).json({
          id: this.lastID,
          full_name: fullName,
          phone: phone,
          email: email || null,
          username: username,
          tempPassword: tempPassword
        });
      }
    );
  });
});

module.exports = router;
