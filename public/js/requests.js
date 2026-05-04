/**
 * =====================================================
 * Заявки на ремонт (Repair Requests)
 * CRUD, фильтрация, назначение сотрудников
 * ===================================================== */

let allRequests = [];
let allEquipment = [];
let allEmployees = [];

// Загрузка данных
async function loadRequests() {
  try {
    const [requestsRes, equipmentRes, employeesRes] = await Promise.all([
      apiRequest('/api/requests'),
      apiRequest('/api/equipment'),
      apiRequest('/api/employees')
    ]);
    
    if (!requestsRes || !equipmentRes || !employeesRes) return;
    
    allRequests = await requestsRes.json();
    allEquipment = await equipmentRes.json();
    allEmployees = await employeesRes.json();
    
    renderRequests(allRequests);
    populateEquipmentSelect();
    populateEmployeeSelects();
  } catch (error) {
    console.error('Ошибка загрузки заявок:', error);
    showAlert(document.getElementById('alertContainer'), 'Ошибка загрузки данных');
  }
}

// Заполнение селекта техники
function populateEquipmentSelect() {
  const select = document.getElementById('reqEquipment');
  if (!select) return;
  
  const active = allEquipment.filter(e => e.status === 'active');
  select.innerHTML = '<option value="">Выберите технику</option>' +
    active.map(e => `<option value="${e.id}">${e.name} (${e.inventory_number})</option>`).join('');
}

// Заполнение селектов сотрудников
function populateEmployeeSelects() {
  const reqSelect = document.getElementById('reqEmployee');
  const filterSelect = document.getElementById('employeeFilter');
  
  const options = allEmployees.map(e => `<option value="${e.id}">${e.full_name}</option>`).join('');
  
  if (reqSelect) {
    reqSelect.innerHTML = '<option value="">Не назначен</option>' + options;
  }
  if (filterSelect) {
    filterSelect.innerHTML = '<option value="">Все сотрудники</option>' + options;
  }
}

// Отображение заявок
function renderRequests(requests) {
  const tbody = document.getElementById('requestsTableBody');
  const emptyState = document.getElementById('emptyState');
  
  if (requests.length === 0) {
    tbody.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  tbody.innerHTML = requests.map(req => {
    const statusClass = getStatusBadgeClass(req.status);
    const priorityClass = getPriorityBadgeClass(req.priority);
    const admin = isAdmin();
    
    return `
      <tr>
        <td>${req.id}</td>
        <td><strong>${req.equipment_name || '—'}</strong><br><small>${req.inventory_number || ''}</small></td>
        <td>${req.description}</td>
        <td>${formatDate(req.request_date)}</td>
        <td><span class="badge ${priorityClass}">${translateStatus(req.priority)}</span></td>
        <td><span class="badge ${statusClass}">${translateStatus(req.status)}</span></td>
        <td>${req.employee_name || '<span style="color:#adb5bd;">Не назначен</span>'}</td>
        <td>
          <div class="actions-cell">
            ${admin ? `
            <button class="btn btn-sm btn-info" onclick="editRequest(${req.id})" title="Редактировать">
              <svg viewBox="0 0 16 16" style="width:14px;height:14px;fill:currentColor;"><path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168l10-10zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207 11.207 2.5zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293l6.5-6.5zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325z"/></svg>
            </button>
            <button class="btn btn-sm btn-success" onclick="completeRequest(${req.id})" title="Завершить" ${req.status === 'completed' || req.status === 'cancelled' ? 'disabled style="opacity:0.5;"' : ''}>
              <svg viewBox="0 0 16 16" style="width:14px;height:14px;fill:currentColor;"><path d="M10.97 4.97a.75.75 0 0 1 1.07 1.05l-3.99 4.99a.75.75 0 0 1-1.08.02L4.324 8.384a.75.75 0 1 1 1.06-1.06l2.094 2.093 3.473-4.425a.267.267 0 0 1 .02-.022z"/></svg>
            </button>
            <button class="btn btn-sm btn-danger" onclick="deleteRequest(${req.id})" title="Удалить">
              <svg viewBox="0 0 16 16" style="width:14px;height:14px;fill:currentColor;"><path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/><path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/></svg>
            </button>
            ` : '—'}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Фильтрация заявок
function filterRequests() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const status = document.getElementById('statusFilter').value;
  const priority = document.getElementById('priorityFilter').value;
  const employeeId = document.getElementById('employeeFilter').value;
  
  const filtered = allRequests.filter(req => {
    const matchesSearch = !search || 
      (req.equipment_name && req.equipment_name.toLowerCase().includes(search)) || 
      req.description.toLowerCase().includes(search);
    const matchesStatus = !status || req.status === status;
    const matchesPriority = !priority || req.priority === priority;
    const matchesEmployee = !employeeId || req.employee_id == employeeId;
    
    return matchesSearch && matchesStatus && matchesPriority && matchesEmployee;
  });
  
  renderRequests(filtered);
}

// Открытие модалки для создания
function openRequestModal() {
  document.getElementById('modalTitle').textContent = 'Создать заявку';
  document.getElementById('requestId').value = '';
  document.getElementById('requestForm').reset();
  document.getElementById('statusGroup').style.display = 'none';
  document.getElementById('reqPriority').value = 'medium';
  populateEquipmentSelect();
  openModal('requestModal');
}

// Редактирование заявки
async function editRequest(id) {
  try {
    const response = await apiRequest(`/api/requests/${id}`);
    if (!response) return;
    
    const req = await response.json();
    
    document.getElementById('modalTitle').textContent = 'Редактировать заявку';
    document.getElementById('requestId').value = req.id;
    document.getElementById('reqEquipment').value = req.equipment_id;
    document.getElementById('reqDescription').value = req.description;
    document.getElementById('reqEmployee').value = req.employee_id || '';
    document.getElementById('reqPriority').value = req.priority;
    document.getElementById('reqStatus').value = req.status;
    document.getElementById('statusGroup').style.display = 'block';
    
    openModal('requestModal');
  } catch (error) {
    console.error('Ошибка загрузки заявки:', error);
  }
}

// Быстрое завершение заявки
async function completeRequest(id) {
  if (!confirm('Отметить заявку как завершённую?')) return;
  
  try {
    const response = await apiRequest(`/api/requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'completed' })
    });
    
    if (response && response.ok) {
      loadRequests();
      const container = document.getElementById('alertContainer');
      container.innerHTML = '<div class="alert alert-success active">Заявка завершена</div>';
      setTimeout(() => container.innerHTML = '', 3000);
    }
  } catch (error) {
    console.error('Ошибка:', error);
  }
}

// Сохранение заявки
async function saveRequest(event) {
  event.preventDefault();
  
  const id = document.getElementById('requestId').value;
  const data = {
    equipment_id: parseInt(document.getElementById('reqEquipment').value),
    description: document.getElementById('reqDescription').value.trim(),
    employee_id: document.getElementById('reqEmployee').value || null,
    priority: document.getElementById('reqPriority').value
  };
  
  if (id) {
    data.status = document.getElementById('reqStatus').value;
  }
  
  try {
    const url = id ? `/api/requests/${id}` : '/api/requests';
    const method = id ? 'PUT' : 'POST';
    
    const response = await apiRequest(url, {
      method,
      body: JSON.stringify(data)
    });
    
    if (!response) return;
    
    if (response.ok) {
      closeModal('requestModal');
      loadRequests();
      const container = document.getElementById('alertContainer');
      container.innerHTML = `<div class="alert alert-success active">${id ? 'Заявка обновлена' : 'Заявка создана'}</div>`;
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

// Удаление заявки
async function deleteRequest(id) {
  if (!confirmDelete('Вы уверены, что хотите удалить эту заявку?')) {
    return;
  }
  
  try {
    const response = await apiRequest(`/api/requests/${id}`, { method: 'DELETE' });
    if (!response) return;
    
    if (response.ok) {
      loadRequests();
      const container = document.getElementById('alertContainer');
      container.innerHTML = '<div class="alert alert-success active">Заявка удалена</div>';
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
  loadRequests();
});
