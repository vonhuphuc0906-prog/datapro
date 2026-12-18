const API_BASE = '/api';
const TOKEN_KEY = 'shop_jwt_token';
const USER_KEY = 'shop_user_info';

const RESOURCES = {
  customers: {
    label: 'Customers',
    endpoint: '/customers',
    fields: [
      { name: 'fullName', altNames: ['full_name'], label: 'Họ tên', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'email', required: false },
      { name: 'phone', label: 'Số điện thoại', type: 'text', required: false },
      { name: 'address', label: 'Địa chỉ', type: 'text', required: false },
    ],
  },
  users: {
    label: 'Users',
    endpoint: '/users',
    adminOnly: true,
    fields: [
      { name: 'fullName', altNames: ['full_name'], label: 'Họ tên', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'password', label: 'Mật khẩu', type: 'password', requiredOnCreate: true },
      {
        name: 'role',
        label: 'Vai trò (Role)',
        type: 'select',
        options: ['ADMIN'],
        required: true,
      },
    ],
  },
  categories: {
    label: 'Categories',
    endpoint: '/categories',
    fields: [
      { name: 'name', label: 'Tên danh mục', type: 'text', required: true },
      { name: 'description', label: 'Mô tả', type: 'text', required: false },
    ],
  },
  products: {
    label: 'Products',
    endpoint: '/products',
    fields: [
      { name: 'categoryId', altNames: ['category_id'], label: 'Category ID', type: 'number', required: true },
      { name: 'sku', label: 'Mã SKU', type: 'text', required: true },
      { name: 'name', label: 'Tên sản phẩm', type: 'text', required: true },
      { name: 'price', label: 'Giá bán', type: 'number', required: true },
      { name: 'stock', label: 'Tồn kho', type: 'number', required: true },
      { name: 'description', label: 'Mô tả', type: 'textarea', required: false },
      { name: 'imageUrl', altNames: ['image_url'], label: 'URL ảnh (vd /uploads/sp-0001.jpg)', type: 'text', required: false },
    ],
  },
  orders: {
    label: 'Orders',
    endpoint: '/orders',
    fields: [
      { name: 'customerId', altNames: ['customer_id'], label: 'Customer ID', type: 'number', required: true },
      { name: 'orderCode', altNames: ['order_code'], label: 'Mã đơn hàng', type: 'text', required: true },
      {
        name: 'status',
        label: 'Trạng thái',
        type: 'select',
        options: ['PENDING', 'CONFIRMED', 'SHIPPED', 'COMPLETED', 'CANCELLED'],
        required: true,
      },
      { name: 'totalAmount', altNames: ['total_amount'], label: 'Tổng tiền', type: 'number', required: true },
      { name: 'note', label: 'Ghi chú', type: 'text', required: false },
    ],
  },
};

let currentResource = 'customers';
let currentRows = [];
let editingItem = null;

// DOM refs
const loginView = document.getElementById('loginView');
const dashboardView = document.getElementById('dashboardView');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const loginBtn = document.getElementById('loginBtn');

const sidebarNav = document.getElementById('sidebarNav');
const currentPathLabel = document.getElementById('currentPathLabel');
const userEmailLabel = document.getElementById('userEmailLabel');
const userRoleLabel = document.getElementById('userRoleLabel');
const logoutBtn = document.getElementById('logoutBtn');

const resourceTitle = document.getElementById('resourceTitle');
const searchInput = document.getElementById('searchInput');
const refreshBtn = document.getElementById('refreshBtn');
const createBtn = document.getElementById('createBtn');
const feedbackBox = document.getElementById('feedbackBox');
const tableContainer = document.getElementById('tableContainer');

const formModal = document.getElementById('formModal');
const modalTitle = document.getElementById('modalTitle');
const modalError = document.getElementById('modalError');
const resourceForm = document.getElementById('resourceForm');
const modalFields = document.getElementById('modalFields');
const cancelModalBtn = document.getElementById('cancelModalBtn');

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || '{}');
  } catch {
    return {};
  }
}

function setSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user || {}));
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function showFeedback(type, message) {
  feedbackBox.className = `alert alert-${type}`;
  feedbackBox.textContent = message;
  feedbackBox.classList.remove('hidden');
}

function hideFeedback() {
  feedbackBox.classList.add('hidden');
  feedbackBox.textContent = '';
}

function applyRoleVisibility(role) {
  const isAdmin = String(role || '').toUpperCase() === 'ADMIN';
  sidebarNav.querySelectorAll('.nav-item').forEach((btn) => {
    const key = btn.dataset.resource;
    const cfg = RESOURCES[key];
    if (cfg?.adminOnly) {
      btn.classList.toggle('hidden', !isAdmin);
    }
  });

  if (!isAdmin && RESOURCES[currentResource]?.adminOnly) {
    currentResource = 'customers';
  }
}

function switchView() {
  const token = getToken();
  if (!token) {
    loginView.classList.remove('hidden');
    dashboardView.classList.add('hidden');
    return;
  }

  const user = getUser();
  loginView.classList.add('hidden');
  dashboardView.classList.remove('hidden');
  userEmailLabel.textContent = user.email || 'Authenticated User';
  userRoleLabel.textContent = user.role || 'USER';

  applyRoleVisibility(user.role);

  const hashResource = window.location.hash.replace('#/', '');
  if (RESOURCES[hashResource] && (!RESOURCES[hashResource].adminOnly || String(user.role).toUpperCase() === 'ADMIN')) {
    currentResource = hashResource;
  }
  selectResource(currentResource, true);
}

async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => ({}));

  if (res.status === 401) {
    clearSession();
    switchView();
    throw new Error('Phiên đăng nhập hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.');
  }

  if (!res.ok) {
    throw new Error(payload.message || `Lỗi HTTP ${res.status}`);
  }

  return payload;
}

function extractList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.data?.items)) return payload.data.items;
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.rows)) return payload.rows;
  return [];
}

function formatCellValue(val) {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function filterRowsLocally(rows, keyword) {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return rows;
  return rows.filter((row) =>
    Object.values(row).some((val) => formatCellValue(val).toLowerCase().includes(kw))
  );
}

function renderTable(rows) {
  if (!rows.length) {
    tableContainer.innerHTML = '<div class="empty-state">Không có dữ liệu phù hợp.</div>';
    return;
  }

  const columns = Object.keys(rows[0]);
  const thead = `
    <thead>
      <tr>
        ${columns.map((col) => `<th>${col}</th>`).join('')}
        <th>Thao tác</th>
      </tr>
    </thead>
  `;

  const tbody = `
    <tbody>
      ${rows
        .map((row, idx) => {
          const id = row.id ?? row._id ?? idx;
          return `
            <tr>
              ${columns.map((col) => `<td title="${formatCellValue(row[col]).replace(/"/g, '&quot;')}">${formatCellValue(row[col])}</td>`).join('')}
              <td class="actions-cell">
                <button type="button" class="btn btn-secondary btn-sm" data-action="edit" data-id="${id}">Sửa</button>
                <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${id}">Xóa</button>
              </td>
            </tr>
          `;
        })
        .join('')}
    </tbody>
  `;

  tableContainer.innerHTML = `<table>${thead}${tbody}</table>`;
}

async function loadResourceData() {
  hideFeedback();
  const cfg = RESOURCES[currentResource];
  resourceTitle.textContent = cfg.label;
  currentPathLabel.textContent = `/${currentResource}`;
  window.location.hash = `#/${currentResource}`;

  tableContainer.innerHTML = '<div class="empty-state">Đang tải dữ liệu...</div>';

  try {
    const q = searchInput.value.trim();
    const query = q ? `?search=${encodeURIComponent(q)}` : '';
    const payload = await apiFetch(`${cfg.endpoint}${query}`);
    const rawRows = extractList(payload);
    currentRows = filterRowsLocally(rawRows, q);
    renderTable(currentRows);
  } catch (err) {
    tableContainer.innerHTML = `<div class="empty-state">${err.message}</div>`;
    if (
      err.message.includes('403') ||
      err.message.toLowerCase().includes('forbidden') ||
      err.message.toLowerCase().includes('quyền')
    ) {
      showFeedback('warn', `Không có quyền truy cập /${currentResource}: ${err.message}`);
    } else {
      showFeedback('error', err.message);
    }
  }
}

function selectResource(resourceKey, shouldLoad = true) {
  if (!RESOURCES[resourceKey]) return;
  currentResource = resourceKey;
  searchInput.value = '';

  sidebarNav.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.resource === resourceKey);
  });

  if (shouldLoad) {
    loadResourceData();
  }
}

function getFieldValueFromItem(item, field) {
  if (!item) return '';
  if (item[field.name] !== undefined && item[field.name] !== null) return item[field.name];
  if (Array.isArray(field.altNames)) {
    for (const alt of field.altNames) {
      if (item[alt] !== undefined && item[alt] !== null) return item[alt];
    }
  }
  return '';
}

function openModal(item = null) {
  editingItem = item;
  const cfg = RESOURCES[currentResource];
  modalError.classList.add('hidden');
  modalTitle.textContent = item
    ? `Cập nhật ${cfg.label} #${item.id ?? ''}`
    : `Thêm mới ${cfg.label}`;

  modalFields.innerHTML = cfg.fields
    .map((field) => {
      const isRequired = field.required || (!item && field.requiredOnCreate);
      const val = item ? getFieldValueFromItem(item, field) : '';

      if (field.type === 'select') {
        const opts = (field.options || [])
          .map((opt) => `<option value="${opt}" ${String(val) === opt ? 'selected' : ''}>${opt}</option>`)
          .join('');
        return `
          <div class="form-group">
            <label for="f_${field.name}">${field.label}${isRequired ? ' *' : ''}</label>
            <select id="f_${field.name}" name="${field.name}" ${isRequired ? 'required' : ''}>
              ${opts}
            </select>
          </div>
        `;
      }

      return `
        <div class="form-group">
          <label for="f_${field.name}">${field.label}${isRequired ? ' *' : ''}</label>
          <input
            id="f_${field.name}"
            name="${field.name}"
            type="${field.type || 'text'}"
            value="${String(val).replace(/"/g, '&quot;')}"
            ${isRequired ? 'required' : ''}
          />
        </div>
      `;
    })
    .join('');

  formModal.classList.remove('hidden');
}

function closeModal() {
  formModal.classList.add('hidden');
  editingItem = null;
  resourceForm.reset();
}

async function handleFormSubmit(e) {
  e.preventDefault();
  modalError.classList.add('hidden');

  const cfg = RESOURCES[currentResource];
  const body = {};

  for (const field of cfg.fields) {
    const el = document.getElementById(`f_${field.name}`);
    if (!el) continue;
    const raw = el.value.trim();

    if (field.type === 'password' && editingItem && !raw) {
      continue;
    }

    if (raw === '' && !field.required) {
      continue;
    }

    if (field.type === 'number') {
      if (raw !== '') body[field.name] = Number(raw);
    } else {
      body[field.name] = raw;
    }
  }

  try {
    if (editingItem && editingItem.id !== undefined) {
      await apiFetch(`${cfg.endpoint}/${editingItem.id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      showFeedback('success', `Đã cập nhật ${cfg.label} #${editingItem.id}.`);
    } else {
      await apiFetch(cfg.endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      showFeedback('success', `Đã tạo mới ${cfg.label}.`);
    }
    closeModal();
    loadResourceData();
  } catch (err) {
    modalError.textContent = err.message;
    modalError.classList.remove('hidden');
  }
}

async function handleDeleteItem(id) {
  const cfg = RESOURCES[currentResource];
  const ok = window.confirm(`Bạn có chắc muốn xóa bản ghi #${id} trong ${cfg.label}?`);
  if (!ok) return;

  try {
    await apiFetch(`${cfg.endpoint}/${id}`, { method: 'DELETE' });
    showFeedback('success', `Đã xóa #${id} khỏi ${cfg.label}.`);
    loadResourceData();
  } catch (err) {
    showFeedback('error', `Không thể xóa #${id}: ${err.message}`);
  }
}

// --- EVENT LISTENERS ---
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.classList.add('hidden');
  loginBtn.disabled = true;
  loginBtn.textContent = 'Đang đăng nhập...';

  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.message || 'Email hoặc mật khẩu không đúng.');
    }

    const token = data.token || data.data?.token || data.accessToken;
    const user = data.user || data.data?.user || { email };

    if (!token) {
      throw new Error('Phản hồi đăng nhập không chứa token.');
    }

    setSession(token, user);
    switchView();
  } catch (err) {
    loginError.textContent = err.message;
    loginError.classList.remove('hidden');
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Đăng nhập';
  }
});

logoutBtn.addEventListener('click', () => {
  clearSession();
  switchView();
});

sidebarNav.addEventListener('click', (e) => {
  const btn = e.target.closest('.nav-item');
  if (!btn) return;
  selectResource(btn.dataset.resource, true);
});

refreshBtn.addEventListener('click', () => loadResourceData());
createBtn.addEventListener('click', () => openModal(null));
cancelModalBtn.addEventListener('click', () => closeModal());
resourceForm.addEventListener('submit', handleFormSubmit);

let searchTimer = null;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadResourceData(), 250);
});

tableContainer.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = btn.dataset.id;
  const item = currentRows.find((r) => String(r.id ?? r._id) === String(id));

  if (btn.dataset.action === 'edit' && item) {
    openModal(item);
  } else if (btn.dataset.action === 'delete') {
    handleDeleteItem(id);
  }
});

window.addEventListener('hashchange', () => {
  if (!getToken()) return;
  const user = getUser();
  const key = window.location.hash.replace('#/', '');
  if (RESOURCES[key] && key !== currentResource) {
    if (RESOURCES[key].adminOnly && String(user.role).toUpperCase() !== 'ADMIN') {
      return;
    }
    selectResource(key, true);
  }
});

switchView();
