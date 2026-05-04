const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'repair_system',
  user: process.env.DB_USER || 'gorno',
  password: process.env.DB_PASSWORD || '123'
});

const ALLOWED_TABLES = new Set([
  'users',
  'equipment',
  'employees',
  'repair_requests',
  'repair_history'
]);

function assertTable(table) {
  if (!ALLOWED_TABLES.has(table)) {
    throw new Error(`Недопустимое имя таблицы: ${table}`);
  }
}

async function query(text, params = []) {
  return pool.query(text, params);
}

async function initDatabase() {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Миграция: Добавление колонки role, если её нет
  await query(`
    DO $$ 
    BEGIN 
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='role') THEN
        ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user'));
        UPDATE users SET role = 'admin' WHERE username = 'admin';
      END IF;
    END $$;
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS equipment (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name TEXT NOT NULL,
      inventory_number TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL,
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'repair', 'inactive')),
      condition TEXT DEFAULT 'good' CHECK (condition IN ('excellent', 'good', 'fair', 'poor')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      full_name TEXT NOT NULL,
      position TEXT NOT NULL,
      phone TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS repair_requests (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      equipment_id INTEGER NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
      description TEXT NOT NULL,
      request_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
      employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
      priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS repair_history (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      request_id INTEGER NOT NULL REFERENCES repair_requests(id) ON DELETE CASCADE,
      completion_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      work_done TEXT NOT NULL,
      employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Заполнение таблицы пользователей
  const usersCount = await query('SELECT COUNT(*)::int AS cnt FROM users');
  if (usersCount.rows[0].cnt === 0) {
    await query(`
      INSERT INTO users (username, password_hash, full_name, role)
      VALUES ('admin', '$2a$10$C0w5aPgbRUvLxql8n9zg/.ABzRN/h/jRq04NualSwENek8fgXSSka', 'Администратор системы', 'admin')
      ON CONFLICT (username) DO NOTHING;
    `);
  }

  // Заполнение таблицы техники
  const equipCount = await query('SELECT COUNT(*)::int AS cnt FROM equipment');
  if (equipCount.rows[0].cnt === 0) {
    await query(`
      INSERT INTO equipment (name, inventory_number, type, status, condition)
      VALUES
        ('Экскаватор CAT 320D', 'INV-2024-001', 'Экскаватор', 'active', 'good'),
        ('Бульдозер Komatsu D85', 'INV-2024-002', 'Бульдозер', 'repair', 'fair'),
        ('Самосвал BelAZ 7555', 'INV-2024-003', 'Самосвал', 'active', 'excellent'),
        ('Погрузчик Volvo L120', 'INV-2024-004', 'Погрузчик', 'active', 'good'),
        ('Дробилка Sandvik QJ341', 'INV-2024-005', 'Дробильное оборудование', 'repair', 'poor'),
        ('Гидромолот Stanley MB50', 'INV-2024-006', 'Навесное оборудование', 'inactive', 'fair'),
        ('Автокран Liebherr LTM 1090', 'INV-2024-007', 'Кран', 'active', 'good'),
        ('Буровая установка Sandvik DP1500', 'INV-2024-008', 'Буровое оборудование', 'active', 'excellent')
      ON CONFLICT (inventory_number) DO NOTHING;
    `);
  }

  // Заполнение таблицы сотрудников
  const empCount = await query('SELECT COUNT(*)::int AS cnt FROM employees');
  if (empCount.rows[0].cnt === 0) {
    await query(`
      INSERT INTO employees (full_name, position, phone)
      VALUES
        ('Иванов Петр Сергеевич', 'Главный механик', '+7 (701) 123-45-67'),
        ('Смирнов Алексей Владимирович', 'Механик', '+7 (702) 234-56-78'),
        ('Кузнецов Дмитрий Андреевич', 'Электрик', '+7 (705) 345-67-89'),
        ('Попов Сергей Николаевич', 'Слесарь', '+7 (707) 456-78-90'),
        ('Васильев Андрей Игоревич', 'Инженер по ремонту', '+7 (747) 567-89-01');
    `);
  }

  // Заполнение таблицы заявок
  const reqCount = await query('SELECT COUNT(*)::int AS cnt FROM repair_requests');
  if (reqCount.rows[0].cnt === 0) {
    await query(`
      INSERT INTO repair_requests (equipment_id, description, request_date, status, employee_id, priority)
      VALUES
        (2, 'Течь гидравлической системы, падение давления в цилиндрах подъёма отвала', '2024-01-15 08:30:00', 'in_progress', 1, 'high'),
        (5, 'Износ футеровки дробящих плит, снижение производительности на 40%', '2024-01-18 10:15:00', 'pending', 2, 'urgent'),
        (6, 'Неисправность гидравлического шланга, требуется замена', '2024-01-20 14:45:00', 'completed', 3, 'medium'),
        (1, 'Плановое техническое обслуживание 1000 мото/часов', '2024-01-22 09:00:00', 'pending', 5, 'low'),
        (7, 'Неисправность системы безопасности, ошибка датчика грузоподъёмности', '2024-01-25 11:30:00', 'in_progress', 4, 'high');
    `);
  }

  // Заполнение истории
  const histCount = await query('SELECT COUNT(*)::int AS cnt FROM repair_history');
  if (histCount.rows[0].cnt === 0) {
    await query(`
      INSERT INTO repair_history (request_id, completion_date, work_done, employee_id, notes)
      VALUES
        (3, '2024-01-21 16:30:00', 'Замена гидравлического шланга, проверка системы на герметичность, долив масла', 3, 'Работы выполнены в срок'),
        (4, '2024-01-10 12:00:00', 'Замена воздушного фильтра, замена масла в двигателе и гидросистеме, регулировка ремней', 2, 'Плановое ТО выполнено');
    `);
  }
}

async function all(table) {
  assertTable(table);
  const result = await query(`SELECT * FROM ${table}`);
  return result.rows;
}

async function get(table, id) {
  assertTable(table);
  const result = await query(`SELECT * FROM ${table} WHERE id = $1 LIMIT 1`, [id]);
  return result.rows[0] || null;
}

async function insert(table, data) {
  assertTable(table);
  const keys = Object.keys(data);
  const values = Object.values(data);
  const placeholders = keys.map((_, i) => `$${i + 1}`).join(', ');
  const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders}) RETURNING *`;
  const result = await query(sql, values);
  return result.rows[0];
}

async function update(table, id, data) {
  assertTable(table);
  const keys = Object.keys(data);
  if (keys.length === 0) {
    return get(table, id);
  }

  const values = Object.values(data);
  const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');
  const sql = `UPDATE ${table} SET ${setClause} WHERE id = $${keys.length + 1} RETURNING *`;
  const result = await query(sql, [...values, id]);
  return result.rows[0] || null;
}

async function remove(table, id) {
  assertTable(table);
  const result = await query(`DELETE FROM ${table} WHERE id = $1`, [id]);
  return result.rowCount > 0;
}

async function count(table, whereSql = '', params = []) {
  assertTable(table);
  const clause = whereSql ? `WHERE ${whereSql}` : '';
  const result = await query(`SELECT COUNT(*)::int AS cnt FROM ${table} ${clause}`, params);
  return result.rows[0].cnt;
}

async function distinct(table, field) {
  assertTable(table);
  const result = await query(`SELECT DISTINCT ${field} FROM ${table} ORDER BY ${field}`);
  return result.rows.map((r) => r[field]).filter((v) => v !== null);
}

module.exports = {
  pool,
  query,
  initDatabase,
  all,
  get,
  insert,
  update,
  delete: remove,
  count,
  distinct
};
