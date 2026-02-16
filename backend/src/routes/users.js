const express = require('express');
const pool = require('../config/database');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/employees', auth, requireRole('manager'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, employee_id, department 
       FROM users 
       WHERE role = 'employee' 
       ORDER BY name`
    );
    res.json({
      success: true,
      employees: result.rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        employeeId: r.employee_id,
        department: r.department,
      })),
    });
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
