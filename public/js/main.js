/**
 * =====================================================
 * Основные функции интерфейса
 * Sidebar, навигация, модальные окна
 * ===================================================== */

// Генерация HTML боковой панели
function renderSidebar() {
  const currentPage = window.location.pathname;
  
  const navItems = [
    { href: '/dashboard.html', icon: 'dashboard', label: 'Панель управления' },
    { href: '/equipment.html', icon: 'equipment', label: 'Техника' },
    { href: '/requests.html', icon: 'requests', label: 'Заявки на ремонт' },
    { href: '/employees.html', icon: 'employees', label: 'Сотрудники' },
    { href: '/history.html', icon: 'history', label: 'История ремонта' },
  ];
  
  const navHTML = navItems.map(item => {
    const isActive = currentPage === item.href;
    return `
      <a href="${item.href}" class="nav-item ${isActive ? 'active' : ''}">
        ${getIcon(item.icon)}
        <span>${item.label}</span>
      </a>
    `;
  }).join('');
  
  return `
    <aside class="sidebar">
      <div class="sidebar-header">
        <div class="sidebar-logo">
          ${getIcon('wrench')}
          <div>
            <div>РемТех</div>
            <div class="sidebar-subtitle">Учёт ремонта</div>
          </div>
        </div>
      </div>
      <nav class="sidebar-nav">
        ${navHTML}
      </nav>
      <div class="sidebar-footer">
        <a href="#" class="nav-item" onclick="logout(); return false;" style="margin-bottom: 0;">
          ${getIcon('logout')}
          <span>Выйти</span>
        </a>
        <div style="margin-top: 12px; padding-left: 16px;">
          © 2024 ГорноРудТех
        </div>
      </div>
    </aside>
  `;
}

// Генерация верхней панели
function renderTopBar(title, subtitle) {
  return `
    <div class="top-bar">
      <div class="top-bar-title">
        <h1>${title}</h1>
        ${subtitle ? `<p>${subtitle}</p>` : ''}
      </div>
      <div class="top-bar-user">
        <div class="user-info">
          <div class="user-name" id="userName">Загрузка...</div>
          <div class="user-role" id="userRole">Пользователь</div>
        </div>
      </div>
    </div>
  `;
}

// Рендеринг страницы с layout
function renderPage(content) {
  document.body.innerHTML = `
    <div class="app-container">
      ${renderSidebar()}
      <main class="main-content">
        ${content}
      </main>
    </div>
  `;
}

// Модальное окно
function openModal(modalId) {
  document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.remove('active');
}

// Закрытие модалки при клике на overlay
window.onclick = function(event) {
  if (event.target.classList.contains('modal-overlay')) {
    event.target.classList.remove('active');
  }
}

// Подтверждение удаления
function confirmDelete(message) {
  return confirm(message || 'Вы уверены, что хотите удалить эту запись?');
}
