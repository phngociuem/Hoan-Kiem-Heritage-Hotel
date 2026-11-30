// Tien ich dung chung cho Frontend (chong XSS, dinh dang tien te, goi API va render Sidebar)

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatVND(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '0 ₫';
  return new Intl.NumberFormat('vi-VN').format(num) + ' ₫';
}

function formatCode(prefix, id, width = 3) {
  const num = Number(id);
  if (!Number.isInteger(num) || num <= 0) return '-';
  return `${prefix}-${String(num).padStart(width, '0')}`;
}

function getRoomStatusMeta(status) {
  switch (status) {
    case 'Available':
      return { label: 'Sẵn sàng', badgeClass: 'bg-success-subtle text-success border border-success-subtle' };
    case 'Occupied':
      return { label: 'Đang có khách', badgeClass: 'bg-primary-subtle text-primary border border-primary-subtle' };
    case 'Cleaning':
      return { label: 'Đang dọn phòng', badgeClass: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle' };
    case 'Maintenance':
      return { label: 'Đang bảo trì', badgeClass: 'bg-danger-subtle text-danger border border-danger-subtle' };
    default:
      return { label: status || 'Không rõ', badgeClass: 'bg-secondary-subtle text-secondary' };
  }
}

function getBookingStatusMeta(status) {
  switch (status) {
    case 'Confirmed':
      return { label: 'Đã đặt', badgeClass: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle' };
    case 'CheckedIn':
      return { label: 'Đang ở', badgeClass: 'bg-primary-subtle text-primary border border-primary-subtle' };
    case 'CheckedOut':
      return { label: 'Đã trả phòng', badgeClass: 'bg-success-subtle text-success border border-success-subtle' };
    case 'Cancelled':
      return { label: 'Đã hủy', badgeClass: 'bg-secondary-subtle text-secondary border border-secondary-subtle' };
    default:
      return { label: status || 'Không rõ', badgeClass: 'bg-secondary-subtle text-secondary' };
  }
}

async function apiFetch(url, options = {}) {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  const response = await fetch(url, config);
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (response.status === 401 && !window.location.pathname.endsWith('/login.html')) {
    window.location.href = '/login.html';
    throw new Error('Phiên đăng nhập đã hết hạn.');
  }

  if (!response.ok) {
    const message = (data && data.error) || `Yêu cầu thất bại (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

function showToast(message, type = 'success') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    container.style.zIndex = '1080';
    document.body.appendChild(container);
  }

  const colorClass = type === 'danger' ? 'text-bg-danger' : type === 'warning' ? 'text-bg-warning' : 'text-bg-success';
  const toastEl = document.createElement('div');
  toastEl.className = `toast align-items-center ${colorClass} border-0`;
  toastEl.setAttribute('role', 'alert');
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>
  `;
  container.appendChild(toastEl);

  if (window.bootstrap && window.bootstrap.Toast) {
    const toast = new window.bootstrap.Toast(toastEl, { delay: 3200 });
    toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
    toast.show();
  } else {
    setTimeout(() => toastEl.remove(), 3500);
  }
}

function renderSidebar(activePage, user) {
  const sidebarEl = document.getElementById('appSidebar');
  if (!sidebarEl) return;

  const navItems = [
    { id: 'dashboard', label: 'Tổng quan (Dashboard)', href: '/dashboard.html', ready: true },
    { id: 'rooms', label: 'Phòng & Hạng phòng', href: '/rooms.html', ready: true },
    { id: 'customers', label: 'Khách hàng', href: '/customers.html', ready: true },
    { id: 'services', label: 'Dịch vụ', href: '/services.html', ready: true },
    { id: 'bookings', label: 'Đặt phòng & Check-in', href: '/bookings.html', ready: true },
    { id: 'reports', label: 'Báo cáo doanh thu', href: '/reports.html', ready: true },
    { id: 'invoices', label: 'Hóa đơn', href: '/invoice.html', ready: true },
    { id: 'backup', label: 'Sao lưu & Phục hồi', href: '/backup.html', ready: true, adminOnly: true },
  ];

  const linksHtml = navItems
    .map((item) => {
      if (item.adminOnly && user.role !== 'Admin') {
        return '';
      }
      if (!item.ready) {
        return `
          <span class="nav-link disabled-preview">
            <span>${escapeHtml(item.label)}</span>
            <span class="badge bg-secondary-subtle text-dark">${escapeHtml(item.note)}</span>
          </span>
        `;
      }
      const activeClass = item.id === activePage ? 'active' : '';
      return `
        <a class="nav-link ${activeClass}" href="${escapeHtml(item.href)}">
          <span>${escapeHtml(item.label)}</span>
        </a>
      `;
    })
    .join('');

  sidebarEl.innerHTML = `
    <div class="sidebar-brand">
      <div class="brand-title">Hoàn Kiếm Heritage</div>
      <div class="brand-sub">Quầy lễ tân, Hà Nội</div>
    </div>
    <nav class="nav flex-column p-3 flex-grow-1">
      ${linksHtml}
    </nav>
    <div class="p-3 border-top border-light border-opacity-10">
      <div class="small text-light fw-semibold">${escapeHtml(user.fullName)}</div>
      <div class="d-flex align-items-center justify-content-between mt-1 mb-3">
        <span class="small text-secondary">@${escapeHtml(user.username)}</span>
        <span class="badge ${user.role === 'Admin' ? 'bg-warning text-dark' : 'bg-info text-dark'}">
          ${escapeHtml(user.role)}
        </span>
      </div>
      <button id="btnLogout" type="button" class="btn btn-outline-light btn-sm w-100">
        Đăng xuất
      </button>
    </div>
  `;

  const btnLogout = document.getElementById('btnLogout');
  if (btnLogout) {
    btnLogout.addEventListener('click', async () => {
      try {
        await apiFetch('/api/auth/logout', { method: 'POST' });
      } catch {
        // Van chuyen ve trang dang nhap
      }
      window.location.href = '/login.html';
    });
  }
}

async function initLayout(activePage) {
  const data = await apiFetch('/api/auth/me');
  const user = data.user;
  renderSidebar(activePage, user);

  if (user.role !== 'Admin') {
    document.querySelectorAll('.admin-only').forEach((el) => {
      el.classList.add('d-none');
    });
  }

  return user;
}
