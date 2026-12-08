// Tien ich dung chung cho Frontend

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

function formatDateTimeShort(value) {
  if (!value) return '-';
  const d = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getBookingSourceMeta(source) {
  switch (source) {
    case 'WalkIn':
      return { label: 'Tại quầy (Walk-in)', badgeClass: 'bg-light text-dark border' };
    case 'Phone':
      return { label: 'Điện thoại', badgeClass: 'bg-info-subtle text-info-emphasis border border-info-subtle' };
    case 'Website':
      return { label: 'Website', badgeClass: 'bg-primary-subtle text-primary border border-primary-subtle' };
    case 'OTA':
      return { label: 'OTA (Booking/Agoda)', badgeClass: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle' };
    default:
      return { label: source || 'Tại quầy', badgeClass: 'bg-light text-dark border' };
  }
}

function getPaymentMethodLabel(method) {
  switch (method) {
    case 'Cash':
      return 'Tiền mặt';
    case 'Transfer':
      return 'Chuyển khoản VietQR';
    case 'Card':
      return 'Thẻ ngân hàng / POS';
    default:
      return method || '-';
  }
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
  const method = (options.method || 'GET').toUpperCase();
  const config = {
    ...options,
    method,
    cache: method === 'GET' ? 'no-store' : options.cache,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  };

  let response;
  const maxAttempts = method === 'GET' ? 3 : 1;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      response = await fetch(url, config);
      break;
    } catch (err) {
      if (attempt < maxAttempts && err instanceof TypeError) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        continue;
      }
      throw err;
    }
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (response.status === 401 && !window.location.pathname.endsWith('/login.html')) {
    window.location.replace('/login.html');
    return new Promise(() => {});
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
    container.className = 'toast-container position-fixed bottom-0 end-0 p-3 no-print';
    container.style.zIndex = '1080';
    document.body.appendChild(container);
  }

  const colorClass = type === 'danger' ? 'text-bg-danger' : type === 'warning' ? 'text-bg-warning' : 'text-bg-success';
  const closeBtnClass = type === 'warning' ? 'btn-close me-2 m-auto' : 'btn-close btn-close-white me-2 m-auto';
  const toastEl = document.createElement('div');
  toastEl.className = `toast align-items-center ${colorClass} border-0`;
  toastEl.setAttribute('role', 'alert');
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${escapeHtml(message)}</div>
      <button type="button" class="${closeBtnClass}" data-bs-dismiss="toast" aria-label="Đóng"></button>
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

function getNavIconSvg(id) {
  const icons = {
    dashboard: '<path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>',
    rooms: '<path d="M7 13c1.66 0 3-1.34 3-3S8.66 7 7 7s-3 1.34-3 3 1.34 3 3 3zm12-6h-8v7H3V5H1v15h2v-3h18v3h2v-9c0-2.21-1.79-4-4-4z"/>',
    customers: '<path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>',
    services: '<path d="M2 17h20v2H2v-2zm1.15-4.05L4 11.47l.85 1.48 1.3-.75-.85-1.48H7v-1.5H5.3l.85-1.47L4.85 7 4 8.47 3.15 7l-1.3.75.85 1.47H1v1.5h1.7l-.85 1.48 1.3.75zm16-6.95h-7v2h7V6zm0 4h-7v2h7v-2zm0 4h-7v2h7v-2z"/>',
    bookings: '<path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/>',
    reports: '<path d="M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z"/>',
    invoices: '<path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>',
    users: '<path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>',
    backup: '<path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"/>',
  };
  const path = icons[id] || '';
  return `<svg class="sidebar-nav-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${path}</svg>`;
}

function ensureChangePasswordModal() {
  if (document.getElementById('changePasswordModal')) return;
  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <div class="modal fade" id="changePasswordModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <form id="changePasswordForm" novalidate>
            <div class="modal-header">
              <h5 class="modal-title fw-bold">Đổi mật khẩu cá nhân</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Đóng"></button>
            </div>
            <div class="modal-body">
              <div id="cpErrorBox" class="alert alert-danger py-2 small d-none" role="alert"></div>
              <div class="mb-3">
                <label for="cpCurrent" class="form-label small fw-medium">Mật khẩu hiện tại *</label>
                <input type="password" id="cpCurrent" class="form-control form-control-sm" required autocomplete="current-password">
              </div>
              <div class="mb-3">
                <label for="cpNew" class="form-label small fw-medium">Mật khẩu mới (tối thiểu 6 ký tự) *</label>
                <input type="password" id="cpNew" class="form-control form-control-sm" minlength="6" maxlength="100" required autocomplete="new-password">
              </div>
              <div class="mb-1">
                <label for="cpConfirm" class="form-label small fw-medium">Nhập lại mật khẩu mới *</label>
                <input type="password" id="cpConfirm" class="form-control form-control-sm" minlength="6" maxlength="100" required autocomplete="new-password">
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-secondary btn-sm" data-bs-dismiss="modal">Đóng</button>
              <button type="submit" id="btnSubmitChangePwd" class="btn btn-hk-gold btn-sm px-3">Lưu mật khẩu mới</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(wrapper.firstElementChild);

  const form = document.getElementById('changePasswordForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('cpErrorBox');
    errBox.classList.add('d-none');

    const currentPassword = document.getElementById('cpCurrent').value;
    const newPassword = document.getElementById('cpNew').value;
    const confirmPassword = document.getElementById('cpConfirm').value;

    if (!currentPassword || !newPassword) {
      errBox.textContent = 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.';
      errBox.classList.remove('d-none');
      return;
    }
    if (newPassword.length < 6) {
      errBox.textContent = 'Mật khẩu mới phải có ít nhất 6 ký tự.';
      errBox.classList.remove('d-none');
      return;
    }
    if (newPassword !== confirmPassword) {
      errBox.textContent = 'Mật khẩu nhập lại không khớp.';
      errBox.classList.remove('d-none');
      return;
    }

    const btn = document.getElementById('btnSubmitChangePwd');
    btn.disabled = true;
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      form.reset();
      if (window.bootstrap && window.bootstrap.Modal) {
        window.bootstrap.Modal.getOrCreateInstance(document.getElementById('changePasswordModal')).hide();
      }
      showToast('Đã đổi mật khẩu thành công.');
    } catch (err) {
      errBox.textContent = err.message || 'Không thể đổi mật khẩu.';
      errBox.classList.remove('d-none');
    } finally {
      btn.disabled = false;
    }
  });
}

function getInitialsShort(name) {
  const cleaned = String(name || 'HK').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function setupMobileDrawer(sidebarEl) {
  let backdrop = document.getElementById('sidebarBackdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'sidebarBackdrop';
    backdrop.className = 'sidebar-backdrop no-print';
    document.body.appendChild(backdrop);
  }
  const closeDrawer = () => {
    sidebarEl.classList.remove('is-open');
    backdrop.classList.remove('is-open');
  };
  backdrop.onclick = closeDrawer;

  const topbar = document.querySelector('.topbar');
  if (topbar && !document.getElementById('btnMobileSidebar')) {
    const firstBlock = topbar.firstElementChild || topbar;
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.id = 'btnMobileSidebar';
    toggleBtn.className = 'btn btn-outline-secondary btn-sm mobile-nav-btn mb-2';
    toggleBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z"/></svg><span>Menu</span>';
    toggleBtn.addEventListener('click', () => {
      sidebarEl.classList.toggle('is-open');
      backdrop.classList.toggle('is-open');
    });
    firstBlock.prepend(toggleBtn);
  }
}

function renderSidebar(activePage, user) {
  const sidebarEl = document.getElementById('appSidebar');
  if (!sidebarEl) return;

  const navSections = [
    {
      heading: 'Vận hành lễ tân',
      items: [
        { id: 'dashboard', label: 'Tổng quan (Dashboard)', href: '/dashboard.html' },
        { id: 'rooms', label: 'Phòng & Hạng phòng', href: '/rooms.html' },
        { id: 'bookings', label: 'Đặt phòng & Check-in', href: '/bookings.html' },
        { id: 'invoices', label: 'Hóa đơn khách', href: '/invoice.html' },
        { id: 'customers', label: 'Khách hàng', href: '/customers.html' },
        { id: 'services', label: 'Dịch vụ', href: '/services.html' },
      ],
    },
    {
      heading: 'Quản trị & Tài chính',
      items: [
        { id: 'reports', label: 'Báo cáo doanh thu', href: '/reports.html', adminOnly: true },
        { id: 'users', label: 'Nhân viên & Tài khoản', href: '/users.html', adminOnly: true },
        { id: 'backup', label: 'Sao lưu & Khôi phục', href: '/backup.html', adminOnly: true },
      ],
    },
  ];

  const linksHtml = navSections
    .map((section) => {
      const visibleItems = section.items.filter((item) => !item.adminOnly || user.role === 'Admin');
      if (visibleItems.length === 0) return '';
      const groupLinks = visibleItems
        .map((item) => {
          const activeClass = item.id === activePage ? 'active' : '';
          return `
            <a class="nav-link ${activeClass}" href="${escapeHtml(item.href)}">
              <span class="d-flex align-items-center gap-2">
                ${getNavIconSvg(item.id)}
                <span>${escapeHtml(item.label)}</span>
              </span>
            </a>
          `;
        })
        .join('');
      return `<div class="sidebar-section-label">${escapeHtml(section.heading)}</div>${groupLinks}`;
    })
    .join('');

  const roleBadgeHtml = user.role === 'Admin'
    ? '<span class="badge flex-shrink-0" style="background: rgba(231, 203, 139, 0.22); color: #e7cb8b; border: 1px solid rgba(231, 203, 139, 0.45);">Admin</span>'
    : '<span class="badge flex-shrink-0" style="background: rgba(148, 163, 184, 0.22); color: #e2e8f0; border: 1px solid rgba(148, 163, 184, 0.35);">Staff</span>';

  const todayLabel = new Date().toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  sidebarEl.innerHTML = `
    <div class="sidebar-brand">
      <div class="d-flex align-items-center gap-3">
        <div class="sidebar-crest" aria-hidden="true">HKH</div>
        <div>
          <div class="sidebar-stars" aria-label="Khách sạn 4 sao">&#9733; &#9733; &#9733; &#9733;</div>
          <div class="brand-title">Hoàn Kiếm Heritage</div>
          <div class="brand-sub">28 Hàng Trống · Hà Nội</div>
        </div>
      </div>
      <div class="mt-2 pt-2 border-top border-light border-opacity-10 small" style="color: rgba(231, 203, 139, 0.82); font-size: 0.74rem;">
        Ca trực: ${escapeHtml(todayLabel)}
      </div>
    </div>
    <nav class="nav flex-column px-3 py-2 flex-grow-1" aria-label="Menu điều hướng chính">
      ${linksHtml}
    </nav>
    <div class="sidebar-user-card">
      <div class="d-flex align-items-center gap-2 mb-2">
        <span class="sidebar-user-avatar" aria-hidden="true">${escapeHtml(getInitialsShort(user.fullName))}</span>
        <div class="sidebar-user-meta flex-grow-1">
          <div class="small text-light fw-semibold text-truncate" title="${escapeHtml(user.fullName)}">${escapeHtml(user.fullName)}</div>
          <div class="d-flex align-items-center justify-content-between gap-1 mt-1">
            <span class="small text-truncate" style="color: #b9c5d6;">@${escapeHtml(user.username)}</span>
            ${roleBadgeHtml}
          </div>
        </div>
      </div>
      <div class="d-grid gap-2 mt-2">
        <button id="btnChangePassword" type="button" class="btn btn-outline-warning btn-sm w-100">
          Đổi mật khẩu
        </button>
        <button id="btnLogout" type="button" class="btn btn-outline-light btn-sm w-100">
          Đăng xuất
        </button>
      </div>
    </div>
  `;

  setupMobileDrawer(sidebarEl);
  ensureChangePasswordModal();

  const btnChangePwd = document.getElementById('btnChangePassword');
  if (btnChangePwd) {
    btnChangePwd.addEventListener('click', () => {
      sidebarEl.classList.remove('is-open');
      const backdropEl = document.getElementById('sidebarBackdrop');
      if (backdropEl) backdropEl.classList.remove('is-open');

      const form = document.getElementById('changePasswordForm');
      const errBox = document.getElementById('cpErrorBox');
      if (form) resetFormValidation(form);
      if (errBox) errBox.classList.add('d-none');
      if (window.bootstrap && window.bootstrap.Modal) {
        window.bootstrap.Modal.getOrCreateInstance(document.getElementById('changePasswordModal')).show();
      }
    });
  }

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

function resetFormValidation(formEl) {
  if (!formEl) return;
  formEl.reset();
  formEl.querySelectorAll('input, select, textarea').forEach((el) => {
    el.classList.remove('is-invalid', 'user-invalid-fallback');
    el.setAttribute('aria-invalid', 'false');
  });
}

function initFormAriaSync() {
  document.querySelectorAll('input, select, textarea').forEach((el) => {
    if (!el.hasAttribute('aria-invalid')) el.setAttribute('aria-invalid', 'false');
  });
  const syncField = (el) => {
    if (!el || !el.matches || !el.matches('input, select, textarea') || !el.checkValidity) return;
    let isInvalid = false;
    try {
      isInvalid = el.matches(':user-invalid');
    } catch {
      isInvalid = !el.checkValidity();
    }
    el.classList.toggle('user-invalid-fallback', isInvalid);
    el.setAttribute('aria-invalid', isInvalid ? 'true' : 'false');
  };
  document.addEventListener('blur', (e) => syncField(e.target), true);
  document.addEventListener('change', (e) => syncField(e.target), true);
  document.addEventListener('input', (e) => {
    if (e.target && e.target.getAttribute && e.target.getAttribute('aria-invalid') === 'true') {
      syncField(e.target);
    }
  });
}

async function initLayout(activePage) {
  const data = await apiFetch('/api/auth/me');
  const user = data.user;
  renderSidebar(activePage, user);
  initFormAriaSync();

  if (user.role !== 'Admin') {
    document.querySelectorAll('.admin-only').forEach((el) => {
      el.classList.add('d-none');
    });
  }

  return user;
}
