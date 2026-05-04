# Система учёта ремонта техники

**ТОО «ГорноРудные Технологии»**

Веб-приложение для учёта ремонта горнодобывающего оборудования. Проект разработан в рамках 8-недельной производственной практики.

---

## Описание проекта

Система позволяет:
- Вести учёт горнодобывающей техники (экскаваторы, бульдозеры, самосвалы и др.)
- Создавать и отслеживать заявки на ремонт
- Назначать ответственных сотрудников
- Вести историю выполненных ремонтных работ
- Формировать статистику по состоянию парка техники
- Производить поиск и фильтрацию данных

---

## Технологии

| Компонент | Технология |
|-----------|------------|
| Frontend | HTML5, CSS3, JavaScript (vanilla) |
| Backend | Node.js, Express.js |
| Database | JSON-файлы (fs-based хранилище) |
| Auth | JWT (jsonwebtoken), bcryptjs |

---

## Структура проекта

```
repair-system/
├── server.js              # Express сервер, API endpoints
├── jsondb.js              # Модуль JSON-базы данных
├── package.json           # Зависимости проекта
├── .env                   # Переменные окружения
├── README.md              # Документация
├── PRACTICE_REPORT.md     # Отчёт по неделям практики
├── database/              # Директория с JSON-файлами БД
│   ├── users.json
│   ├── equipment.json
│   ├── employees.json
│   ├── repair_requests.json
│   └── repair_history.json
├── sql/
│   └── init.sql           # SQL-скрипт (для справки)
└── public/                # Frontend файлы
    ├── index.html         # Главная страница
    ├── login.html         # Страница авторизации
    ├── dashboard.html     # Панель управления
    ├── equipment.html     # Управление техникой
    ├── requests.html      # Заявки на ремонт
    ├── employees.html     # Сотрудники
    ├── history.html       # История ремонта
    ├── css/
    │   └── style.css      # Основные стили
    └── js/
        ├── auth.js        # Авторизация и аутентификация
        ├── main.js        # Общие функции интерфейса
        ├── dashboard.js   # Логика панели управления
        ├── equipment.js   # CRUD техники
        ├── requests.js    # CRUD заявок
        ├── employees.js   # CRUD сотрудников
        └── history.js     # CRUD истории ремонта
```

---

## Требования

- **Node.js** версии 16 или выше
- **npm** (устанавливается вместе с Node.js)

---

## Установка и запуск

### 1. Установка зависимостей

```bash
npm install
```

### 2. Запуск приложения

```bash
npm start
```

Приложение будет доступно по адресу: **http://localhost:3000**

### 3. Данные для входа

| Поле | Значение |
|------|----------|
| Логин | `admin` |
| Пароль | `admin123` |

---

## API Endpoints

### Авторизация
| Метод | Путь | Описание |
|-------|------|----------|
| POST | `/api/auth/login` | Вход в систему |
| GET | `/api/auth/me` | Информация о текущем пользователе |

### Статистика
| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/api/stats` | Получение статистики |

### Техника
| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/api/equipment` | Список техники (с фильтрами) |
| GET | `/api/equipment/types` | Список типов техники |
| GET | `/api/equipment/:id` | Одна единица техники |
| POST | `/api/equipment` | Добавить технику |
| PUT | `/api/equipment/:id` | Обновить технику |
| DELETE | `/api/equipment/:id` | Удалить технику |

### Сотрудники
| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/api/employees` | Список сотрудников |
| GET | `/api/employees/:id` | Один сотрудник |
| POST | `/api/employees` | Добавить сотрудника |
| PUT | `/api/employees/:id` | Обновить сотрудника |
| DELETE | `/api/employees/:id` | Удалить сотрудника |

### Заявки на ремонт
| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/api/requests` | Список заявок (с фильтрами) |
| GET | `/api/requests/:id` | Одна заявка |
| POST | `/api/requests` | Создать заявку |
| PUT | `/api/requests/:id` | Обновить заявку |
| DELETE | `/api/requests/:id` | Удалить заявку |

### История ремонта
| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/api/history` | История ремонтов (с фильтрами) |
| GET | `/api/history/:id` | Одна запись |
| POST | `/api/history` | Добавить запись |
| PUT | `/api/history/:id` | Обновить запись |
| DELETE | `/api/history/:id` | Удалить запись |

---

## База данных

Данные хранятся в JSON-файлах в директории `database/`. Каждая таблица — отдельный JSON-файл с массивом объектов.

### Таблицы

**users** — пользователи системы (администраторы)
- `id`, `username`, `password_hash`, `full_name`, `created_at`

**equipment** — техника
- `id`, `name`, `inventory_number`, `type`, `status`, `condition`, `created_at`

**employees** — сотрудники
- `id`, `full_name`, `position`, `phone`, `created_at`

**repair_requests** — заявки на ремонт
- `id`, `equipment_id`, `description`, `request_date`, `status`, `employee_id`, `priority`, `created_at`

**repair_history** — история ремонта
- `id`, `request_id`, `completion_date`, `work_done`, `employee_id`, `notes`, `created_at`

---

## Разработчик

Проект разработан в рамках производственной практики (8 недель).
