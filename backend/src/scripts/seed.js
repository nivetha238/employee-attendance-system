require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const initDb = require('../config/initDb');

const departments = ['Engineering', 'Marketing', 'Sales', 'HR', 'Finance', 'Operations'];

const employees = [
  { name: 'Alice Johnson', email: 'alice@company.com', department: 'Engineering' },
  { name: 'Bob Smith', email: 'bob@company.com', department: 'Engineering' },
  { name: 'Carol Williams', email: 'carol@company.com', department: 'Marketing' },
  { name: 'David Brown', email: 'david@company.com', department: 'Sales' },
  { name: 'Eva Davis', email: 'eva@company.com', department: 'HR' },
  { name: 'Frank Miller', email: 'frank@company.com', department: 'Finance' },
  { name: 'Grace Wilson', email: 'grace@company.com', department: 'Operations' },
  { name: 'Henry Lee', email: 'henry@company.com', department: 'Engineering' },
  { name: 'Ivy Chen', email: 'ivy@company.com', department: 'Marketing' },
  { name: 'Jack Taylor', email: 'jack@company.com', department: 'Sales' },
];

const managers = [
  { name: 'Admin Manager', email: 'manager@company.com' },
  { name: 'Sarah Lead', email: 'sarah@company.com' },
];

const password = 'Password123';

async function seed() {
  try {
    await initDb();
    const hashedPassword = await bcrypt.hash(password, 10);

    const managerIds = [];
    for (let i = 0; i < managers.length; i++) {
      const m = managers[i];
      const check = await pool.query('SELECT id FROM users WHERE email = $1', [m.email]);
      let id;
      if (check.rows.length > 0) {
        await pool.query('UPDATE users SET password = $1 WHERE email = $2', [hashedPassword, m.email]);
        id = check.rows[0].id;
      } else {
        const result = await pool.query(
          `INSERT INTO users (name, email, password, role, department) 
           VALUES ($1, $2, $3, 'manager', 'Management') RETURNING id`,
          [m.name, m.email, hashedPassword]
        );
        id = result.rows[0].id;
      }
      managerIds.push(id);
    }

    const employeeIds = [];
    for (let i = 0; i < employees.length; i++) {
      const e = employees[i];
      const empId = `EMP${String(i + 1).padStart(3, '0')}`;
      const check = await pool.query('SELECT id FROM users WHERE email = $1', [e.email]);
      let id;
      if (check.rows.length > 0) {
        await pool.query('UPDATE users SET employee_id = $1, password = $2 WHERE email = $3',
          [empId, hashedPassword, e.email]);
        id = check.rows[0].id;
      } else {
        const result = await pool.query(
          `INSERT INTO users (name, email, password, role, employee_id, department) 
           VALUES ($1, $2, $3, 'employee', $4, $5) RETURNING id`,
          [e.name, e.email, hashedPassword, empId, e.department]
        );
        id = result.rows[0].id;
      }
      employeeIds.push(id);
    }

    const today = new Date();
    for (let i = 0; i < employeeIds.length; i++) {
      const userId = employeeIds[i];
      for (let d = -30; d <= 2; d++) {
        const date = new Date(today);
        date.setDate(date.getDate() + d);
        const dayOfWeek = date.getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) continue;

        const dateStr = date.toISOString().split('T')[0];
        const isLate = Math.random() > 0.85;
        const checkIn = isLate ? '09:45:00' : '08:30:00';
        const checkOut = '18:00:00';
        const status = isLate ? 'late' : 'present';
        const totalHours = 9.5;

        await pool.query(
          `INSERT INTO attendance (user_id, date, check_in_time, check_out_time, status, total_hours)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (user_id, date) DO NOTHING`,
          [userId, dateStr, checkIn, checkOut, status, totalHours]
        );
      }
    }

    console.log('Seed completed successfully!');
    console.log('\n--- Login Credentials ---');
    console.log('Manager: manager@company.com / Password123');
    console.log('Employee: alice@company.com / Password123');
    console.log('(All users use password: Password123)\n');
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
}

seed();
