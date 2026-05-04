/**
 * =====================================================
 * Сотрудники (Employees)
 * CRUD, поиск
 * ===================================================== */

let allEmployees = [];

// Загрузка сотрудников
async function loadEmployees() {
  try {
    const response = await apiRequest('/api/employees');
    if (!response) return;
    
    allEmployees = await response.json();
    renderEmployees(allEmployees);
  } catch (error) {
    console.error('Ошибка загрузки сотрудников:', error);
    showAlert(document.getElementById('alertContainer'), 'Ошибка загрузки данных');
  }
}

// Отображение сотрудников
function renderEmployees(employees) {
  const tbody = document.getElementById('employeesTableBody');
  const emptyState = document.getElementById('emptyState');
  
  if (employees.length === 0) {
    tbody.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  tbody.innerHTML = employees.map(emp => {
    const admin = isAdmin();
    return `
    <tr>
      <td>${emp.id}</td>
      <td><strong>${emp.full_name}</strong></td>
      <td>${emp.position}</td>
      <td>${emp.phone || '<span style="color:#adb5bd;">Не указан</span>'}</td>
      <td>${formatDate(emp.created_at)}</td>
      <td>
        <div class="actions-cell">
          ${admin ? `
          <button class="btn btn-sm btn-info" onclick="editEmployee(${emp.id})" title="Редактировать">
            <svg viewBox="0 0 16 16" style="width:14px;height:14px;fill:currentColor;"><path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168l10-10zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207 11.207 2.5zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293l6.5-6.5zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325z"/></svg>
          </button>
          <button class="btn btn-sm btn-danger" onclick="deleteEmployee(${emp.id})" title="Удалить">
            <svg viewBox="0 0 16 16" style="width:14px;height:14px;fill:currentColor;"><path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/><path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/></svg>
          </button>
          ` : '—'}
        </div>
      </td>
    </tr>
  `}).join('');
}

// Поиск сотрудников
function filterEmployees() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  
  const filtered = allEmployees.filter(emp => {
    return !search || 
      emp.full_name.toLowerCase().includes(search) || 
      emp.position.toLowerCase().includes(search);
  });
  
  renderEmployees(filtered);
}

// Открытие модалки
function openEmployeeModal() {
  document.getElementById('modalTitle').textContent = 'Добавить сотрудника';
  document.getElementById('employeeId').value = '';
  document.getElementById('employeeForm').reset();
  openModal('employeeModal');
}

// Редактирование
async function editEmployee(id) {
  try {
    const response = await apiRequest(`/api/employees/${id}`);
    if (!response) return;
    
    const emp = await response.json();
    
    document.getElementById('modalTitle').textContent = 'Редактировать сотрудника';
    document.getElementById('employeeId').value = emp.id;
    document.getElementById('empName').value = emp.full_name;
    document.getElementById('empPosition').value = emp.position;
    document.getElementById('empPhone').value = emp.phone || '';
    
    openModal('employeeModal');
  } catch (error) {
    console.error('Ошибка:', error);
  }
}

// Сохранение
async function saveEmployee(event) {
  event.preventDefault();
  
  const id = document.getElementById('employeeId').value;
  const data = {
    full_name: document.getElementById('empName').value.trim(),
    position: document.getElementById('empPosition').value.trim(),
    phone: document.getElementById('empPhone').value.trim()
  };
  
  try {
    const url = id ? `/api/employees/${id}` : '/api/employees';
    const method = id ? 'PUT' : 'POST';
    
    const response = await apiRequest(url, {
      method,
      body: JSON.stringify(data)
    });
    
    if (!response) return;
    
    if (response.ok) {
      closeModal('employeeModal');
      loadEmployees();
      const container = document.getElementById('alertContainer');
      container.innerHTML = `<div class="alert alert-success active">${id ? 'Сотрудник обновлён' : 'Сотрудник добавлен'}</div>`;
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
async function deleteEmployee(id) {
  if (!confirmDelete('Вы уверены, что хотите удалить этого сотрудника?')) {
    return;
  }
  
  try {
    const response = await apiRequest(`/api/employees/${id}`, { method: 'DELETE' });
    if (!response) return;
    
    if (response.ok) {
      loadEmployees();
      const container = document.getElementById('alertContainer');
      container.innerHTML = '<div class="alert alert-success active">Сотрудник удалён</div>';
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
  loadEmployees();
});
