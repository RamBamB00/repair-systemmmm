
let allHistory = [];
let allRequests = [];
let allEmployees = [];

async function loadHistory() {
  try {
    const [historyRes, requestsRes, employeesRes] = await Promise.all([
      apiRequest('/api/history'),
      apiRequest('/api/requests'),
      apiRequest('/api/employees')
    ]);
    
    if (!historyRes || !requestsRes || !employeesRes) return;
    
    allHistory = await historyRes.json();
    allRequests = await requestsRes.json();
    allEmployees = await employeesRes.json();
    
    renderHistory(allHistory);
    populateSelects();
  } catch (error) {
    console.error('Ошибка загрузки истории:', error);
    showAlert(document.getElementById('alertContainer'), 'Ошибка загрузки данных');
  }
}

// Заполнение селектов
function populateSelects() {
  const requestSelect = document.getElementById('histRequest');
  const employeeSelect = document.getElementById('histEmployee');
  const filterSelect = document.getElementById('employeeFilter');
  
  if (requestSelect) {
    const completedReqs = allRequests.filter(r => r.status === 'completed');
    requestSelect.innerHTML = '<option value="">Выберите заявку</option>' +
      completedReqs.map(r => `<option value="${r.id}">#${r.id} — ${r.equipment_name || 'Техника'}</option>`).join('');
  }
  
  if (employeeSelect) {
    employeeSelect.innerHTML = '<option value="">Не назначен</option>' +
      allEmployees.map(e => `<option value="${e.id}">${e.full_name}</option>`).join('');
  }
  
  if (filterSelect) {
    filterSelect.innerHTML = '<option value="">Все сотрудники</option>' +
      allEmployees.map(e => `<option value="${e.id}">${e.full_name}</option>`).join('');
  }
}

// Отображение истории
function renderHistory(history) {
  const tbody = document.getElementById('historyTableBody');
  const emptyState = document.getElementById('emptyState');
  
  if (history.length === 0) {
    tbody.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  tbody.innerHTML = history.map(h => {
    const admin = isAdmin();
    return `
    <tr>
      <td>${h.id}</td>
      <td><strong>${h.equipment_name || '—'}</strong><br><small>${h.inventory_number || ''}</small></td>
      <td>${h.work_done}</td>
      <td>${formatDate(h.completion_date)}</td>
      <td>${h.employee_name || '<span style="color:#adb5bd;">Не назначен</span>'}</td>
      <td>${h.notes || '<span style="color:#adb5bd;">—</span>'}</td>
      <td>
        <div class="actions-cell">
          ${admin ? `
          <button class="btn btn-sm btn-info" onclick="editHistory(${h.id})" title="Редактировать">
            <svg viewBox="0 0 16 16" style="width:14px;height:14px;fill:currentColor;"><path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168l10-10zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207 11.207 2.5zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293l6.5-6.5zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325z"/></svg>
          </button>
          <button class="btn btn-sm btn-danger" onclick="deleteHistory(${h.id})" title="Удалить">
            <svg viewBox="0 0 16 16" style="width:14px;height:14px;fill:currentColor;"><path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/><path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/></svg>
          </button>
          ` : '—'}
        </div>
      </td>
    </tr>
  `}).join('');
}

// Фильтрация
function filterHistory() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const employeeId = document.getElementById('employeeFilter').value;
  
  const filtered = allHistory.filter(h => {
    const matchesSearch = !search || 
      (h.equipment_name && h.equipment_name.toLowerCase().includes(search)) || 
      h.work_done.toLowerCase().includes(search);
    const matchesEmployee = !employeeId || h.employee_id == employeeId;
    
    return matchesSearch && matchesEmployee;
  });
  
  renderHistory(filtered);
}

// Открытие модалки
function openHistoryModal() {
  document.getElementById('modalTitle').textContent = 'Добавить запись в историю';
  document.getElementById('historyId').value = '';
  document.getElementById('historyForm').reset();
  populateSelects();
  openModal('historyModal');
}

// Редактирование
async function editHistory(id) {
  try {
    const response = await apiRequest(`/api/history/${id}`);
    if (!response) return;
    
    const h = await response.json();
    
    document.getElementById('modalTitle').textContent = 'Редактировать запись';
    document.getElementById('historyId').value = h.id;
    document.getElementById('histRequest').value = h.request_id;
    document.getElementById('histWork').value = h.work_done;
    document.getElementById('histEmployee').value = h.employee_id || '';
    document.getElementById('histNotes').value = h.notes || '';
    
    populateSelects();
    openModal('historyModal');
  } catch (error) {
    console.error('Ошибка:', error);
  }
}

// Сохранение
async function saveHistory(event) {
  event.preventDefault();
  
  const id = document.getElementById('historyId').value;
  const data = {
    request_id: parseInt(document.getElementById('histRequest').value),
    work_done: document.getElementById('histWork').value.trim(),
    employee_id: document.getElementById('histEmployee').value || null,
    notes: document.getElementById('histNotes').value.trim()
  };
  
  try {
    const url = id ? `/api/history/${id}` : '/api/history';
    const method = id ? 'PUT' : 'POST';
    
    const response = await apiRequest(url, {
      method,
      body: JSON.stringify(data)
    });
    
    if (!response) return;
    
    if (response.ok) {
      closeModal('historyModal');
      loadHistory();
      const container = document.getElementById('alertContainer');
      container.innerHTML = `<div class="alert alert-success active">${id ? 'Запись обновлена' : 'Запись добавлена'}</div>`;
      setTimeout(() => container.innerHTML = '', 3000);
    } else {
      const error = await response.json();
      alert(error.error || 'Ошибка сохранения');
    }
  } catch (error) {
    console.error('Ошибка сохранения:', error);
    alert('Ошибка соединения');
  }
}

// Удаление
async function deleteHistory(id) {
  if (!confirmDelete('Вы уверены, что хотите удалить эту запись?')) {
    return;
  }
  
  try {
    const response = await apiRequest(`/api/history/${id}`, { method: 'DELETE' });
    if (!response) return;
    
    if (response.ok) {
      loadHistory();
      const container = document.getElementById('alertContainer');
      container.innerHTML = '<div class="alert alert-success active">Запись удалена</div>';
      setTimeout(() => container.innerHTML = '', 3000);
    } else {
      alert('Ошибка удаления');
    }
  } catch (error) {
    console.error('Ошибка удаления:', error);
    alert('Ошибка соединения');
  }
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
  loadHistory();
});
