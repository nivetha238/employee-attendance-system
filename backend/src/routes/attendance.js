const express = require('express');
const { body, query, validationResult } = require('express-validator');
const pool = require('../config/database');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
const LATE_THRESHOLD = '09:15:00';
const HALF_DAY_HOURS = 4;

const calculateStatus = (checkInTime) => {
  if (!checkInTime) return 'absent';
  const [h, m] = checkInTime.split(':').map(Number);
  if (h > 9 || (h === 9 && m > 15)) return 'late';
  return 'present';
};

const calculateTotalHours = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  let hours = (outH * 60 + outM - inH * 60 - inM) / 60;
  return Math.max(0, Math.round(hours * 100) / 100);
};

const determineFinalStatus = (checkIn, checkOut, totalHours) => {
  const baseStatus = calculateStatus(checkIn);
  if (totalHours > 0 && totalHours < HALF_DAY_HOURS) return 'half-day';
  return baseStatus;
};

router.post('/checkin', auth, requireRole('employee'), async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const existing = await pool.query(
      'SELECT * FROM attendance WHERE user_id = $1 AND date = $2',
      [req.user.id, today]
    );

    if (existing.rows.length > 0) {
      if (existing.rows[0].check_in_time) {
        return res.status(400).json({ success: false, message: 'Already checked in today' });
      }
    }

    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0];
    const status = calculateStatus(timeStr);

    if (existing.rows.length > 0) {
      await pool.query(
        `UPDATE attendance SET check_in_time = $1, status = $2, updated_at = CURRENT_TIMESTAMP 
         WHERE user_id = $3 AND date = $4`,
        [timeStr, status, req.user.id, today]
      );
    } else {
      await pool.query(
        `INSERT INTO attendance (user_id, date, check_in_time, status)
         VALUES ($1, $2, $3, $4)`,
        [req.user.id, today, timeStr, status]
      );
    }

    const result = await pool.query(
      'SELECT * FROM attendance WHERE user_id = $1 AND date = $2',
      [req.user.id, today]
    );

    res.json({
      success: true,
      message: 'Check-in recorded',
      attendance: formatAttendance(result.rows[0]),
    });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.post('/checkout', auth, requireRole('employee'), async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const result = await pool.query(
      'SELECT * FROM attendance WHERE user_id = $1 AND date = $2',
      [req.user.id, today]
    );

    if (result.rows.length === 0 || !result.rows[0].check_in_time) {
      return res.status(400).json({ success: false, message: 'Check in first before checking out' });
    }

    if (result.rows[0].check_out_time) {
      return res.status(400).json({ success: false, message: 'Already checked out today' });
    }

    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0];
    const row = result.rows[0];
    const totalHours = calculateTotalHours(row.check_in_time, timeStr);
    const status = determineFinalStatus(row.check_in_time, timeStr, totalHours);

    await pool.query(
      `UPDATE attendance SET check_out_time = $1, total_hours = $2, status = $3, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $4 AND date = $5`,
      [timeStr, totalHours, status, req.user.id, today]
    );

    const updated = await pool.query(
      'SELECT * FROM attendance WHERE user_id = $1 AND date = $2',
      [req.user.id, today]
    );

    res.json({
      success: true,
      message: 'Check-out recorded',
      attendance: formatAttendance(updated.rows[0]),
    });
  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/today', auth, requireRole('employee'), async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const result = await pool.query(
      'SELECT * FROM attendance WHERE user_id = $1 AND date = $2',
      [req.user.id, today]
    );

    if (result.rows.length === 0) {
      return res.json({
        success: true,
        attendance: null,
        message: 'No attendance record for today',
      });
    }

    res.json({
      success: true,
      attendance: formatAttendance(result.rows[0]),
    });
  } catch (error) {
    console.error('Today attendance error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/my-history', auth, requireRole('employee'),
  [query('month').optional().isInt({ min: 1, max: 12 })],
  async (req, res) => {
    try {
      const { month, year } = req.query;
      const now = new Date();
      const targetMonth = month ? parseInt(month) : now.getMonth() + 1;
      const targetYear = year ? parseInt(year) : now.getFullYear();
      const startDate = `${targetYear}-${String(targetMonth).padStart(2, '0')}-01`;
      const endDate = new Date(targetYear, targetMonth, 0).toISOString().split('T')[0];

      const result = await pool.query(
        `SELECT * FROM attendance 
         WHERE user_id = $1 AND date >= $2 AND date <= $3 
         ORDER BY date DESC`,
        [req.user.id, startDate, endDate]
      );

      res.json({
        success: true,
        attendance: result.rows.map(formatAttendance),
        month: targetMonth,
        year: targetYear,
      });
    } catch (error) {
      console.error('My history error:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

router.get('/my-summary', auth, requireRole('employee'),
  [query('month').optional().isInt({ min: 1, max: 12 })],
  async (req, res) => {
    try {
      const { month, year } = req.query;
      const now = new Date();
      const targetMonth = month ? parseInt(month) : now.getMonth() + 1;
      const targetYear = year ? parseInt(year) : now.getFullYear();
      const startDate = `${targetYear}-${String(targetMonth).padStart(2, '0')}-01`;
      const endDate = new Date(targetYear, targetMonth, 0).toISOString().split('T')[0];

      const result = await pool.query(
        `SELECT status, COUNT(*) as count, COALESCE(SUM(total_hours), 0) as total_hrs 
         FROM attendance 
         WHERE user_id = $1 AND date >= $2 AND date <= $3 
         GROUP BY status`,
        [req.user.id, startDate, endDate]
      );

      const summary = { present: 0, absent: 0, late: 0, halfDay: 0, totalHours: 0 };
      result.rows.forEach((row) => {
        const key = row.status === 'half-day' ? 'halfDay' : row.status;
        if (summary.hasOwnProperty(key)) summary[key] = parseInt(row.count);
        summary.totalHours += parseFloat(row.total_hrs) || 0;
      });

      const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
      const workingDays = result.rows.reduce((acc, r) => acc + parseInt(r.count), 0);
      summary.absent = Math.max(0, daysInMonth - workingDays);

      res.json({
        success: true,
        summary,
        month: targetMonth,
        year: targetYear,
      });
    } catch (error) {
      console.error('My summary error:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

router.get('/all', auth, requireRole('manager'),
  [
    query('employeeId').optional().trim(),
    query('startDate').optional().isDate(),
    query('endDate').optional().isDate(),
    query('status').optional().isIn(['present', 'absent', 'late', 'half-day']),
  ],
  async (req, res) => {
    try {
      const { employeeId, startDate, endDate, status } = req.query;
      let queryText = `
        SELECT a.*, u.name, u.employee_id, u.department 
        FROM attendance a 
        JOIN users u ON a.user_id = u.id 
        WHERE u.role = 'employee'
      `;
      const params = [];
      let paramIndex = 1;

      if (employeeId) {
        queryText += ` AND u.employee_id = $${paramIndex++}`;
        params.push(employeeId);
      }
      if (startDate) {
        queryText += ` AND a.date >= $${paramIndex++}`;
        params.push(startDate);
      }
      if (endDate) {
        queryText += ` AND a.date <= $${paramIndex++}`;
        params.push(endDate);
      }
      if (status) {
        queryText += ` AND a.status = $${paramIndex++}`;
        params.push(status);
      }

      queryText += ' ORDER BY a.date DESC, u.name LIMIT 500';

      const result = await pool.query(queryText, params);
      res.json({
        success: true,
        attendance: result.rows.map((r) => ({
          ...formatAttendance(r),
          employeeName: r.name,
          employeeId: r.employee_id,
          department: r.department,
        })),
      });
    } catch (error) {
      console.error('All attendance error:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

router.get('/employee/:id', auth, requireRole('manager'), async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;
    
    let queryText = `
      SELECT a.*, u.name, u.employee_id, u.department 
      FROM attendance a 
      JOIN users u ON a.user_id = u.id 
      WHERE a.user_id = $1
    `;
    const params = [id];
    if (startDate) {
      params.push(startDate);
      queryText += ` AND a.date >= $${params.length}`;
    }
    if (endDate) {
      params.push(endDate);
      queryText += ` AND a.date <= $${params.length}`;
    }
    queryText += ' ORDER BY a.date DESC LIMIT 365';

    const result = await pool.query(queryText, params);
    if (result.rows.length === 0) {
      const userCheck = await pool.query('SELECT id, name FROM users WHERE id = $1 AND role = $2', [id, 'employee']);
      if (userCheck.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Employee not found' });
      }
    }

    res.json({
      success: true,
      attendance: result.rows.map((r) => ({
        ...formatAttendance(r),
        employeeName: r.name,
        employeeId: r.employee_id,
        department: r.department,
      })),
    });
  } catch (error) {
    console.error('Employee attendance error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/summary', auth, requireRole('manager'),
  [query('startDate').optional(), query('endDate').optional()],
  async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const now = new Date();
      const start = startDate || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
      const end = endDate || now.toISOString().split('T')[0];

      const result = await pool.query(
        `SELECT u.department, a.status, COUNT(*) as count 
         FROM attendance a 
         JOIN users u ON a.user_id = u.id 
         WHERE u.role = 'employee' AND a.date >= $1 AND a.date <= $2
         GROUP BY u.department, a.status`,
        [start, end]
      );

      const byDept = {};
      result.rows.forEach((row) => {
        if (!byDept[row.department]) byDept[row.department] = { present: 0, absent: 0, late: 0, halfDay: 0 };
        const key = row.status === 'half-day' ? 'halfDay' : row.status;
        if (byDept[row.department].hasOwnProperty(key)) byDept[row.department][key] = parseInt(row.count);
      });

      res.json({ success: true, summary: byDept, startDate: start, endDate: end });
    } catch (error) {
      console.error('Summary error:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

router.get('/today-status', auth, requireRole('manager'), async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const result = await pool.query(
      `SELECT u.id, u.name, u.employee_id, u.department, a.status, a.check_in_time, a.check_out_time 
       FROM users u 
       LEFT JOIN attendance a ON u.id = a.user_id AND a.date = $1 
       WHERE u.role = 'employee'
       ORDER BY a.check_in_time NULLS LAST, u.name`,
      [today]
    );

    const present = [];
    const absent = [];
    const late = [];
    result.rows.forEach((row) => {
      const item = { id: row.id, name: row.name, employeeId: row.employee_id, department: row.department };
      if (!row.status || row.status === 'absent') {
        absent.push({ ...item, checkIn: null, checkOut: null });
      } else if (row.status === 'late') {
        late.push({ ...item, checkIn: row.check_in_time, checkOut: row.check_out_time });
      } else {
        present.push({ ...item, checkIn: row.check_in_time, checkOut: row.check_out_time });
      }
    });

    res.json({
      success: true,
      date: today,
      present,
      absent,
      late,
      stats: { present: present.length, absent: absent.length, late: late.length },
    });
  } catch (error) {
    console.error('Today status error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/export', auth, requireRole('manager'),
  [query('startDate').optional(), query('endDate').optional(), query('employeeId').optional()],
  async (req, res) => {
    try {
      const { startDate, endDate, employeeId } = req.query;
      const now = new Date();
      const start = startDate || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
      const end = endDate || now.toISOString().split('T')[0];

      let queryText = `
        SELECT u.name, u.employee_id, u.department, a.date, a.check_in_time, a.check_out_time, a.status, a.total_hours 
        FROM attendance a 
        JOIN users u ON a.user_id = u.id 
        WHERE u.role = 'employee' AND a.date >= $1 AND a.date <= $2
      `;
      const params = [start, end];
      if (employeeId) {
        params.push(employeeId);
        queryText += ` AND u.employee_id = $${params.length}`;
      }
      queryText += ' ORDER BY a.date DESC, u.name';

      const result = await pool.query(queryText, params);
      const csv = [
        'Employee Name,Employee ID,Department,Date,Check In,Check Out,Status,Total Hours',
        ...result.rows.map(
          (r) =>
            `"${r.name}","${r.employee_id || ''}","${r.department || ''}","${r.date}","${r.check_in_time || ''}","${r.check_out_time || ''}","${r.status}","${r.total_hours || 0}"`
        ),
      ].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=attendance-${start}-${end}.csv`);
      res.send(csv);
    } catch (error) {
      console.error('Export error:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

function formatAttendance(row) {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.date,
    checkInTime: row.check_in_time,
    checkOutTime: row.check_out_time,
    status: row.status,
    totalHours: parseFloat(row.total_hours) || 0,
  };
}

module.exports = router;
