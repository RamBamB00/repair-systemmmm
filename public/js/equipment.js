/**
 * =====================================================
 * Управление техникой (Equipment)
 * CRUD, поиск, фильтрация
 * ===================================================== */

let allEquipment = [];
let equipmentTypes = [];

// Загрузка списка техники
async function loadEquipment() {
  try {
    const response = await apiRequest('/api/equipment');
    if (!response) return;
    
    allEquipment = await response.json();
    renderEquipment(allEquipment);
    loadEquipmentTypes();
  } catch (error) {
    console.error('Ошибка загрузки техники:', error);
    showAlert(document.getElementById('alertContainer'), 'Ошибка загрузки данных');
  }
}

// Загрузка типов техники для фильтра
async function loadEquipmentTypes() {
  try {
    const response = await apiRequest('/api/equipment/types');
    if (!response) return;
    
    equipmentTypes = await response.json();
    const select = document.getElementById('typeFilter');
    select.innerHTML = '<option value="">Все типы</option>' +
      equipmentTypes.map(type => `<option value="${type}">${type}</option>`).join('');
  } catch (error) {
    console.error('Ошибка загрузки типов:', error);
  }
}

// Отображение техники в таблице
function renderEquipment(equipment) {
  const tbody = document.getElementById('equipmentTableBody');
  const emptyState = document.getElementById('emptyState');
  
  if (equipment.length === 0) {
    tbody.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  tbody.innerHTML = equipment.map(item => {
    const statusClass = getStatusBadgeClass(item.status);
    const conditionClass = getStatusBadgeClass(item.condition);
    const admin = isAdmin();
    
    return `
      <tr>
        <td>${item.id}</td>
        <td><strong>${item.name}</strong></td>
        <td>${item.inventory_number}</td>
        <td>${item.type}</td>
        <td><span class="badge ${conditionClass}">${translateStatus(item.condition)}</span></td>
        <td><span class="badge ${statusClass}">${translateStatus(item.status)}</span></td>
        <td>${formatDate(item.created_at)}</td>
        <td>
          <div class="actions-cell">
            ${admin ? `
            <button class="btn btn-sm btn-info" onclick="editEquipment(${item.id})" title="Редактировать">
              <svg viewBox="0 0 16 16" style="width:14px;height:14px;fill:currentColor;"><path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168l10-10zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207 11.207 2.5zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293l6.5-6.5zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325z"/></svg>
            </button>
            <button class="btn btn-sm btn-danger" onclick="deleteEquipment(${item.id})" title="Удалить">
              <svg viewBox="0 0 16 16" style="width:14px;height:14px;fill:currentColor;"><path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/><path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/></svg>
            </button>
            ` : '—'}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Фильтрация техники
function filterEquipment() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const type = document.getElementById('typeFilter').value;
  const status = document.getElementById('statusFilter').value;
  const condition = document.getElementById('conditionFilter').value;
  
  const filtered = allEquipment.filter(item => {
    const matchesSearch = !search || 
      item.name.toLowerCase().includes(search) || 
      item.inventory_number.toLowerCase().includes(search);
    const matchesType = !type || item.type === type;
    const matchesStatus = !status || item.status === status;
    const matchesCondition = !condition || item.condition === condition;
    
    return matchesSearch && matchesType && matchesStatus && matchesCondition;
  });
  
  renderEquipment(filtered);
}

// Открытие модалки для добавления
function openEquipmentModal() {
  document.getElementById('modalTitle').textContent = 'Добавить технику';
  document.getElementById('equipmentId').value = '';
  document.getElementById('equipmentForm').reset();
  document.getElementById('eqStatus').value = 'active';
  document.getElementById('eqCondition').value = 'good';
  openModal('equipmentModal');
}

// Редактирование техники
async function editEquipment(id) {
  try {
    const response = await apiRequest(`/api/equipment/${id}`);
    if (!response) return;
    
    const item = await response.json();
    
    document.getElementById('modalTitle').textContent = 'Редактировать технику';
    document.getElementById('equipmentId').value = item.id;
    document.getElementById('eqName').value = item.name;
    document.getElementById('eqInventory').value = item.inventory_number;
    document.getElementById('eqType').value = item.type;
    document.getElementById('eqStatus').value = item.status;
    document.getElementById('eqCondition').value = item.condition;
    
    openModal('equipmentModal');
  } catch (error) {
    console.error('Ошибка загрузки техники:', error);
  }
}

// Сохранение техники (создание/обновление)
async function saveEquipment(event) {
  event.preventDefault();
  
  const id = document.getElementById('equipmentId').value;
  const data = {
    name: document.getElementById('eqName').value.trim(),
    inventory_number: document.getElementById('eqInventory').value.trim(),
    type: document.getElementById('eqType').value.trim(),
    status: document.getElementById('eqStatus').value,
    condition: document.getElementById('eqCondition').value
  };
  
  try {
    const url = id ? `/api/equipment/${id}` : '/api/equipment';
    const method = id ? 'PUT' : 'POST';
    
    const response = await apiRequest(url, {
      method,
      body: JSON.stringify(data)
    });
    
    if (!response) return;
    
    if (response.ok) {
      closeModal('equipmentModal');
      loadEquipment();
      const container = document.getElementById('alertContainer');
      container.innerHTML = `<div class="alert alert-success active">${id ? 'Техника обновлена' : 'Техника добавлена'}</div>`;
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

// Удаление техники
async function deleteEquipment(id) {
  if (!confirmDelete('Вы уверены, что хотите удалить эту технику? Все связанные заявки также будут удалены.')) {
    return;
  }
  
  try {
    const response = await apiRequest(`/api/equipment/${id}`, { method: 'DELETE' });
    if (!response) return;
    
    if (response.ok) {
      loadEquipment();
      const container = document.getElementById('alertContainer');
      container.innerHTML = '<div class="alert alert-success active">Техника удалена</div>';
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
  loadEquipment();
});
