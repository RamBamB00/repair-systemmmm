require('dotenv').config();
const db = require('./db');

async function migrate() {
  try {
    console.log('Запуск миграции базы данных...');
    await db.initDatabase();
    console.log('Миграция успешно завершена!');
    process.exit(0);
  } catch (err) {
    console.error('Ошибка при миграции:', err);
    process.exit(1);
  }
}

migrate();
