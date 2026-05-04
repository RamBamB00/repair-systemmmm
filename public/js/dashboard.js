/**
 * =====================================================
 * Панель управления (Dashboard)
 * Загрузка статистики, последних заявок, состояния техники
 * ===================================================== */

let statsData = {};

// Загрузка статистики
async function loadStats() {
  try {
    const response = await apiRequest('/api/stats');
    if (!response) return;
    
    statsData = await response.json();
    
    document.getElementById('totalEquipment').textContent = statsData.totalEquipment || 0;
    document.getElementById('repairEquipment').textContent = statsData.repairEquipment || 0;
    document.getElementById('pendingRequests').textContent = (statsData.pendingRequests || 0) + (statsData.inProgressRequests || 0);
    document.getElementById('completedRequests').textContent = statsData.completedRequests || 0;
    document.getElementById('totalEmployees').textContent = statsData.totalEmployees || 0;
  } catch (error) {
    console.error('Ошибка загрузки статистики:', error);
  }
}

// Загрузка последних заявок
async function loadRecentRequests() {
  try {
    const response = await apiRequest('/api/requests?limit=5');
    if (!response) return;
    
    const requests = await response.json();
    const container = document.getElementById('recentRequests');
    
    if (requests.length === 0) {
      container.innerHTML = `
        <li class="activity-item">
          <div class="empty-state" style="padding: 20px;">
            <p>Нет заявок</p>
          </div>
        </li>
      `;
      return;
    }
    
    container.innerHTML = requests.slice(0, 5).map(req => {
      const statusClass = getStatusBadgeClass(req.status);
      const statusText = translateStatus(req.status);
      
      let iconBg = '#e87a2a';
      if (req.status === 'completed') iconBg = '#27ae60';
      else if (req.status === 'pending') iconBg = '#f39c12';
      else if (req.status === 'in_progress') iconBg = '#3498db';
      
      return `
        <li class="activity-item">
          <div class="activity-icon" style="background: ${iconBg};">
            <svg viewBox="0 0 16 16" style="width:20px;height:20px;fill:white;">
              <path d="M14.5 3a.5.5 0 0 1 .5.5v9a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h13zm-13-1A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h13a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 14.5 2h-13z"/>
            </svg>
          </div>
          <div class="activity-content">
            <div class="activity-title">${req.equipment_name || 'Техника'} — ${req.description.substring(0, 50)}${req.description.length > 50 ? '...' : ''}</div>
            <div class="activity-meta">
              <span class="badge ${statusClass}">${statusText}</span>
              ${req.employee_name ? `• ${req.employee_name}` : ''}
              • ${formatDate(req.request_date)}
            </div>
          </div>
        </li>
      `;
    }).join('');
  } catch (error) {
    console.error('Ошибка загрузки заявок:', error);
  }
}

// Загрузка состояния техники
async function loadEquipmentStatus() {
  try {
    const response = await apiRequest('/api/equipment');
    if (!response) return;
    
    const equipment = await response.json();
    const tbody = document.getElementById('equipmentTableBody');
    
    if (equipment.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Нет данных</td></tr>';
      return;
    }
    
    tbody.innerHTML = equipment.slice(0, 8).map(item => {
      const statusClass = getStatusBadgeClass(item.status);
      const conditionClass = getStatusBadgeClass(item.condition);
      
      return `
        <tr>
          <td><strong>${item.name}</strong></td>
          <td>${item.inventory_number}</td>
          <td>${item.type}</td>
          <td><span class="badge ${conditionClass}">${translateStatus(item.condition)}</span></td>
          <td><span class="badge ${statusClass}">${translateStatus(item.status)}</span></td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    console.error('Ошибка загрузки техники:', error);
  }
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
  loadStats();
  loadRecentRequests();
  loadEquipmentStatus();
});
