const express = require('express');
const pool = require('../config/database');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
const LATE_THRESHOLD = '09:15:00';

router.get('/employee', auth, requireRole('employee'), async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

    const todayRecord = await pool.query(
      'SELECT * FROM attendance WHERE user_id = $1 AND date = $2',
      [userId, today]
    );

    const monthStats = await pool.query(
      `SELECT status, COUNT(*) as count, COALESCE(SUM(total_hours), 0) as total_hrs 
       FROM attendance 
       WHERE user_id = $1 AND date >= $2 AND date <= $3 
       GROUP BY status`,
      [userId, startOfMonth, endOfMonth]
    );

    const recentAttendance = await pool.query(
      `SELECT * FROM attendance 
       WHERE user_id = $1 AND date >= $2 
       ORDER BY date DESC 
       LIMIT 7`,
      [userId, sevenDaysAgoStr]
    );

    const stats = { present: 0, absent: 0, late: 0, halfDay: 0, totalHours: 0 };
    monthStats.rows.forEach((row) => {
      const key = row.status === 'half-day' ? 'halfDay' : row.status;
      if (stats.hasOwnProperty(key)) stats[key] = parseInt(row.count, 10) || 0;
      stats.totalHours += parseFloat(row.total_hrs) || 0;
    });

    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const workedDays = monthStats.rows.reduce((acc, r) => acc + (parseInt(r.count, 10) || 0), 0);
    stats.absent = Math.max(0, daysInMonth - workedDays);

    const todayStatus = todayRecord.rows[0]
      ? todayRecord.rows[0].check_out_time
        ? 'checked_out'
        : 'checked_in'
      : 'not_checked_in';

    const todayRow = todayRecord.rows[0];
    res.json({
      success: true,
      todayStatus,
      todayAttendance: todayRow
        ? {
            date: todayRow.date ? String(todayRow.date).split('T')[0] : null,
            checkInTime: todayRow.check_in_time ? String(todayRow.check_in_time) : null,
            checkOutTime: todayRow.check_out_time ? String(todayRow.check_out_time) : null,
            status: todayRow.status || 'present',
          }
        : null,
      monthStats: stats,
      recentAttendance: recentAttendance.rows.map((r) => ({
        date: r.date ? String(r.date).split('T')[0] : null,
        checkInTime: r.check_in_time ? String(r.check_in_time) : null,
        checkOutTime: r.check_out_time ? String(r.check_out_time) : null,
        status: r.status || 'present',
        totalHours: parseFloat(r.total_hours) || 0,
      })),
    });
  } catch (error) {
    console.error('Employee dashboard error:', error.message || error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
});

router.get('/manager', auth, requireRole('manager'), async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split('T')[0];

    const totalEmployees = await pool.query(
      "SELECT COUNT(*) as count FROM users WHERE role = 'employee'"
    );

    const todayStatus = await pool.query(
      `SELECT u.id, u.name, u.department, a.status, a.check_in_time 
       FROM users u 
       LEFT JOIN attendance a ON u.id = a.user_id AND a.date = $1 
       WHERE u.role = 'employee'`,
      [today]
    );

    let presentCount = 0;
    let absentCount = 0;
    const lateToday = [];
    const absentToday = [];
    todayStatus.rows.forEach((row) => {
      if (!row.status || row.status === 'absent') {
        absentCount++;
        absentToday.push({ id: row.id, name: row.name, department: row.department });
      } else {
        presentCount++;
        if (row.status === 'late') {
          lateToday.push({
            id: row.id,
            name: row.name,
            department: row.department,
            checkInTime: row.check_in_time,
          });
        }
      }
    });

    const weeklyTrend = await pool.query(
      `SELECT date, 
        COUNT(CASE WHEN status IN ('present', 'late', 'half-day') THEN 1 END) as present,
        COUNT(CASE WHEN status = 'late' THEN 1 END) as late
       FROM attendance 
       WHERE date >= $1 
       GROUP BY date 
       ORDER BY date`,
      [weekAgoStr]
    );

    const deptAttendance = await pool.query(
      `SELECT u.department, 
        COUNT(CASE WHEN a.status IN ('present', 'late', 'half-day') AND a.date = $1 THEN 1 END) as present,
        COUNT(DISTINCT u.id) as total
       FROM users u 
       LEFT JOIN attendance a ON u.id = a.user_id AND a.date = $1 
       WHERE u.role = 'employee'
       GROUP BY u.department`,
      [today]
    );

    res.json({
      success: true,
      totalEmployees: parseInt(totalEmployees.rows[0].count),
      todayStats: {
        present: presentCount,
        absent: absentCount,
        late: lateToday.length,
      },
      lateToday,
      absentToday,
      weeklyTrend: weeklyTrend.rows.map((r) => ({
        date: r.date,
        present: parseInt(r.present),
        late: parseInt(r.late),
      })),
      departmentAttendance: deptAttendance.rows.map((r) => ({
        department: r.department || 'Unassigned',
        present: parseInt(r.present),
        total: parseInt(r.total),
        percentage: r.total > 0 ? Math.round((r.present / r.total) * 100) : 0,
      })),
    });
  } catch (error) {
    console.error('Manager dashboard error:', error.message || error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
});

module.exports = router;
