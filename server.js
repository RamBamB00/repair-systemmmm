require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-key';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  next();
});

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }

  try {
    const user = jwt.verify(token, JWT_SECRET);
    req.user = user;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Недействительный токен' });
  }
}

function authorize(roles = []) {
  if (typeof roles === 'string') {
    roles = [roles];
  }

  return [
    authenticateToken,
    (req, res, next) => {
      if (roles.length && !roles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Недостаточно прав доступа' });
      }
      next();
    }
  ];
}

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Укажите логин и пароль' });
  }

  try {
    const result = await db.query('SELECT * FROM users WHERE username = $1 LIMIT 1', [username]);
    const user = result.rows[0];

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }

    const token = jwt.sign({ 
      userId: user.id, 
      username: user.username,
      role: user.role 
    }, JWT_SECRET, { expiresIn: '24h' });

    res.json({
      token,
      user: { 
        id: user.id, 
        username: user.username, 
        fullName: user.full_name,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Ошибка входа:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/auth/register', async (req, res) => {
  const { username, password, fullName } = req.body;
  if (!username || !password || !fullName) {
    return res.status(400).json({ error: 'Заполните все поля' });
  }

  try {
    const existing = await db.query('SELECT id FROM users WHERE username = $1 LIMIT 1', [username]);
    if (existing.rows[0]) {
      return res.status(400).json({ error: 'Пользователь с таким логином уже существует' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const result = await db.insert('users', {
      username,
      password_hash: passwordHash,
      full_name: fullName,
      role: 'user'
    });

    const token = jwt.sign({ 
      userId: result.id, 
      username: result.username,
      role: result.role 
    }, JWT_SECRET, { expiresIn: '24h' });

    res.status(201).json({
      token,
      user: { 
        id: result.id, 
        username: result.username, 
        fullName: result.full_name,
        role: result.role
      },
      message: 'Регистрация успешна'
    });
  } catch (err) {
    console.error('Ошибка регистрации:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await db.get('users', req.user.userId);
    if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json({ 
      id: user.id, 
      username: user.username, 
      full_name: user.full_name,
      role: user.role
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/stats', authenticateToken, async (req, res) => {
  try {
    const stats = {
      totalEquipment: await db.count('equipment'),
      activeEquipment: await db.count('equipment', 'status = $1', ['active']),
      repairEquipment: await db.count('equipment', 'status = $1', ['repair']),
      totalRequests: await db.count('repair_requests'),
      pendingRequests: await db.count('repair_requests', 'status = $1', ['pending']),
      inProgressRequests: await db.count('repair_requests', 'status = $1', ['in_progress']),
      completedRequests: await db.count('repair_requests', 'status = $1', ['completed']),
      totalEmployees: await db.count('employees'),
      totalHistory: await db.count('repair_history')
    };
    res.json(stats);
  } catch (err) {
    console.error('Ошибка получения статистики:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/equipment', authenticateToken, async (req, res) => {
  const { search, type, status, condition } = req.query;
  try {
    let rows = await db.all('equipment');
    if (search) {
      const s = search.toLowerCase();
      rows = rows.filter((r) => r.name.toLowerCase().includes(s) || r.inventory_number.toLowerCase().includes(s));
    }
    if (type) rows = rows.filter((r) => r.type === type);
    if (status) rows = rows.filter((r) => r.status === status);
    if (condition) rows = rows.filter((r) => r.condition === condition);
    rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    res.json(rows);
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка получения данных' });
  }
});

app.get('/api/equipment/types', authenticateToken, async (req, res) => {
  try {
    const types = await db.distinct('equipment', 'type');
    res.json(types);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения типов' });
  }
});

app.get('/api/equipment/:id', authenticateToken, async (req, res) => {
  try {
    const row = await db.get('equipment', parseInt(req.params.id, 10));
    if (!row) return res.status(404).json({ error: 'Техника не найдена' });
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/equipment', authenticateToken, async (req, res) => {
  const { name, inventory_number, type, status, condition } = req.body;
  if (!name || !inventory_number || !type) {
    return res.status(400).json({ error: 'Заполните обязательные поля' });
  }

  try {
    const existing = await db.query('SELECT id FROM equipment WHERE inventory_number = $1 LIMIT 1', [inventory_number]);
    if (existing.rows[0]) {
      return res.status(400).json({ error: 'Инвентарный номер должен быть уникальным' });
    }

    const result = await db.insert('equipment', {
      name,
      inventory_number,
      type,
      status: status || 'active',
      condition: condition || 'good'
    });

    res.status(201).json({ id: result.id, message: 'Техника добавлена' });
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка создания записи' });
  }
});

app.put('/api/equipment/:id', authorize('admin'), async (req, res) => {
  const { name, inventory_number, type, status, condition } = req.body;
  if (!name || !inventory_number || !type) {
    return res.status(400).json({ error: 'Заполните обязательные поля' });
  }

  try {
    const id = parseInt(req.params.id, 10);
    const existing = await db.query('SELECT id FROM equipment WHERE inventory_number = $1 AND id <> $2 LIMIT 1', [inventory_number, id]);
    if (existing.rows[0]) {
      return res.status(400).json({ error: 'Инвентарный номер должен быть уникальным' });
    }

    const result = await db.update('equipment', id, { name, inventory_number, type, status, condition });
    if (!result) return res.status(404).json({ error: 'Техника не найдена' });
    res.json({ message: 'Техника обновлена' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка обновления записи' });
  }
});

app.delete('/api/equipment/:id', authorize('admin'), async (req, res) => {
  try {
    const success = await db.delete('equipment', parseInt(req.params.id, 10));
    if (!success) return res.status(404).json({ error: 'Техника не найдена' });
    res.json({ message: 'Техника удалена' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка удаления записи' });
  }
});

app.get('/api/employees', authenticateToken, async (req, res) => {
  const { search } = req.query;
  try {
    let rows = await db.all('employees');
    if (search) {
      const s = search.toLowerCase();
      rows = rows.filter((r) => r.full_name.toLowerCase().includes(s) || r.position.toLowerCase().includes(s));
    }
    rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения данных' });
  }
});

app.get('/api/employees/:id', authenticateToken, async (req, res) => {
  try {
    const row = await db.get('employees', parseInt(req.params.id, 10));
    if (!row) return res.status(404).json({ error: 'Сотрудник не найден' });
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/employees', authenticateToken, async (req, res) => {
  const { full_name, position, phone } = req.body;
  if (!full_name || !position) {
    return res.status(400).json({ error: 'Заполните обязательные поля' });
  }
  try {
    const result = await db.insert('employees', { full_name, position, phone: phone || '' });
    res.status(201).json({ id: result.id, message: 'Сотрудник добавлен' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка создания записи' });
  }
});

app.put('/api/employees/:id', authorize('admin'), async (req, res) => {
  const { full_name, position, phone } = req.body;
  if (!full_name || !position) {
    return res.status(400).json({ error: 'Заполните обязательные поля' });
  }

  try {
    const result = await db.update('employees', parseInt(req.params.id, 10), { full_name, position, phone });
    if (!result) return res.status(404).json({ error: 'Сотрудник не найден' });
    res.json({ message: 'Сотрудник обновлён' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка обновления записи' });
  }
});

app.delete('/api/employees/:id', authorize('admin'), async (req, res) => {
  try {
    const success = await db.delete('employees', parseInt(req.params.id, 10));
    if (!success) return res.status(404).json({ error: 'Сотрудник не найден' });
    res.json({ message: 'Сотрудник удалён' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка удаления записи' });
  }
});

app.get('/api/requests', authenticateToken, async (req, res) => {
  const { search, status, priority, employee_id } = req.query;
  try {
    let rows = await db.all('repair_requests');
    rows = await Promise.all(rows.map(async (r) => {
      const equip = await db.get('equipment', r.equipment_id);
      const emp = r.employee_id ? await db.get('employees', r.employee_id) : null;
      return {
        ...r,
        equipment_name: equip ? equip.name : '—',
        inventory_number: equip ? equip.inventory_number : '',
        employee_name: emp ? emp.full_name : null
      };
    }));

    if (search) {
      const s = search.toLowerCase();
      rows = rows.filter((r) => (r.equipment_name && r.equipment_name.toLowerCase().includes(s)) || r.description.toLowerCase().includes(s));
    }
    if (status) rows = rows.filter((r) => r.status === status);
    if (priority) rows = rows.filter((r) => r.priority === priority);
    if (employee_id) rows = rows.filter((r) => String(r.employee_id) === String(employee_id));

    rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    res.json(rows);
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка получения данных' });
  }
});

app.get('/api/requests/:id', authenticateToken, async (req, res) => {
  try {
    const row = await db.get('repair_requests', parseInt(req.params.id, 10));
    if (!row) return res.status(404).json({ error: 'Заявка не найдена' });

    const equip = await db.get('equipment', row.equipment_id);
    const emp = row.employee_id ? await db.get('employees', row.employee_id) : null;
    row.equipment_name = equip ? equip.name : '—';
    row.employee_name = emp ? emp.full_name : null;

    res.json(row);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/requests', authenticateToken, async (req, res) => {
  const { equipment_id, description, employee_id, priority } = req.body;
  if (!equipment_id || !description) {
    return res.status(400).json({ error: 'Заполните обязательные поля' });
  }

  try {
    const result = await db.insert('repair_requests', {
      equipment_id: parseInt(equipment_id, 10),
      description,
      request_date: new Date().toISOString(),
      status: 'pending',
      employee_id: employee_id ? parseInt(employee_id, 10) : null,
      priority: priority || 'medium'
    });
    res.status(201).json({ id: result.id, message: 'Заявка создана' });
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка создания заявки' });
  }
});

app.put('/api/requests/:id', authorize('admin'), async (req, res) => {
  const { description, status, employee_id, priority } = req.body;
  try {
    const id = parseInt(req.params.id, 10);
    const current = await db.get('repair_requests', id);
    if (!current) return res.status(404).json({ error: 'Заявка не найдена' });

    const updateData = {};
    if (description !== undefined) updateData.description = description;
    if (status !== undefined) updateData.status = status;
    if (employee_id !== undefined) updateData.employee_id = employee_id ? parseInt(employee_id, 10) : null;
    if (priority !== undefined) updateData.priority = priority;

    await db.update('repair_requests', id, updateData);

    if (status === 'completed' && current.status !== 'completed') {
      await db.insert('repair_history', {
        request_id: current.id,
        completion_date: new Date().toISOString(),
        work_done: 'Работы по заявке выполнены',
        employee_id: current.employee_id,
        notes: 'Автоматически создано при завершении заявки'
      });
    }

    res.json({ message: 'Заявка обновлена' });
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка обновления заявки' });
  }
});

app.delete('/api/requests/:id', authorize('admin'), async (req, res) => {
  try {
    const success = await db.delete('repair_requests', parseInt(req.params.id, 10));
    if (!success) return res.status(404).json({ error: 'Заявка не найдена' });
    res.json({ message: 'Заявка удалена' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка удаления заявки' });
  }
});

app.get('/api/history', authenticateToken, async (req, res) => {
  const { search, employee_id, equipment_id } = req.query;
  try {
    let rows = await db.all('repair_history');
    rows = await Promise.all(rows.map(async (h) => {
      const reqRow = await db.get('repair_requests', h.request_id);
      const equip = reqRow ? await db.get('equipment', reqRow.equipment_id) : null;
      const emp = h.employee_id ? await db.get('employees', h.employee_id) : null;
      return {
        ...h,
        equipment_name: equip ? equip.name : '—',
        inventory_number: equip ? equip.inventory_number : '',
        employee_name: emp ? emp.full_name : null,
        equipment_id: reqRow ? reqRow.equipment_id : null
      };
    }));

    if (search) {
      const s = search.toLowerCase();
      rows = rows.filter((r) => (r.equipment_name && r.equipment_name.toLowerCase().includes(s)) || r.work_done.toLowerCase().includes(s));
    }
    if (employee_id) rows = rows.filter((r) => String(r.employee_id) === String(employee_id));
    if (equipment_id) rows = rows.filter((r) => String(r.equipment_id) === String(equipment_id));

    rows.sort((a, b) => new Date(b.completion_date || b.created_at) - new Date(a.completion_date || a.created_at));
    res.json(rows);
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка получения данных' });
  }
});

app.get('/api/history/:id', authenticateToken, async (req, res) => {
  try {
    const row = await db.get('repair_history', parseInt(req.params.id, 10));
    if (!row) return res.status(404).json({ error: 'Запись не найдена' });

    const reqRow = await db.get('repair_requests', row.request_id);
    const equip = reqRow ? await db.get('equipment', reqRow.equipment_id) : null;
    const emp = row.employee_id ? await db.get('employees', row.employee_id) : null;
    row.equipment_name = equip ? equip.name : '—';
    row.employee_name = emp ? emp.full_name : null;
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/history', authenticateToken, async (req, res) => {
  const { request_id, work_done, employee_id, notes } = req.body;
  if (!request_id || !work_done) {
    return res.status(400).json({ error: 'Заполните обязательные поля' });
  }

  try {
    const result = await db.insert('repair_history', {
      request_id: parseInt(request_id, 10),
      completion_date: new Date().toISOString(),
      work_done,
      employee_id: employee_id ? parseInt(employee_id, 10) : null,
      notes: notes || ''
    });
    res.status(201).json({ id: result.id, message: 'Запись добавлена в историю' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка создания записи' });
  }
});

app.put('/api/history/:id', authorize('admin'), async (req, res) => {
  const { work_done, employee_id, notes } = req.body;
  if (!work_done) {
    return res.status(400).json({ error: 'Опишите выполненные работы' });
  }

  try {
    const result = await db.update('repair_history', parseInt(req.params.id, 10), {
      work_done,
      employee_id: employee_id ? parseInt(employee_id, 10) : null,
      notes
    });
    if (!result) return res.status(404).json({ error: 'Запись не найдена' });
    res.json({ message: 'Запись обновлена' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка обновления записи' });
  }
});

app.delete('/api/history/:id', authorize('admin'), async (req, res) => {
  try {
    const success = await db.delete('repair_history', parseInt(req.params.id, 10));
    if (!success) return res.status(404).json({ error: 'Запись не найдена' });
    res.json({ message: 'Запись удалена' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка удаления записи' });
  }
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Маршрут не найден' });
});

async function start() {
  try {
    await db.initDatabase();
    app.listen(PORT, () => {
      console.log('=================================================');
      console.log('  Система учёта ремонта техники');
      console.log('  ТОО «ГорноРудные Технологии»');
      console.log('=================================================');
      console.log(`  Сервер запущен: http://localhost:${PORT}`);
      console.log(`  PostgreSQL: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'}/${process.env.DB_NAME || 'repair_system'}`);
      console.log('=================================================');
      console.log('  Логин: admin');
      console.log('  Пароль: admin123');
      console.log('=================================================');
    });
  } catch (err) {
    console.error('Ошибка запуска приложения:', err.message);
    process.exit(1);
  }
}

start();

module.exports = app;
