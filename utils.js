// ============================================================
//  utils.js — Shared utilities for College ERP
//  Toast notifications, modals, file upload, auth guard
// ============================================================

// ── Toast Notifications ──────────────────────────────────────
function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const icons = {
    success: '<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>',
    error:   '<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>',
    warning: '<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>',
    info:    '<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>',
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.info}</span>
    <span class="toast-msg">${escapeHtml(message)}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
    </button>`;

  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── Modal Helpers ─────────────────────────────────────────────
function openModal(id) {
  const el = document.getElementById(id);
  if (el) { el.classList.add('active'); document.body.style.overflow = 'hidden'; }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) { el.classList.remove('active'); document.body.style.overflow = ''; }
}

// Close modal on backdrop click
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('active');
    document.body.style.overflow = '';
  }
});

// ── HTML Escape ───────────────────────────────────────────────
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ── Format Timestamp ──────────────────────────────────────────
function formatDate(ts) {
  if (!ts) return '—';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function timeAgo(ts) {
  if (!ts) return '';
  const d   = ts.toDate ? ts.toDate() : new Date(ts);
  const sec = Math.floor((Date.now() - d) / 1000);
  if (sec < 60)   return 'just now';
  if (sec < 3600) return `${Math.floor(sec/60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec/3600)}h ago`;
  return `${Math.floor(sec/86400)}d ago`;
}

// ── Status Badge ──────────────────────────────────────────────
function statusBadge(status) {
  const map = {
    pending:   'badge-warning',
    submitted: 'badge-info',
    approved:  'badge-success',
    rejected:  'badge-danger',
    active:    'badge-success',
    inactive:  'badge-secondary',
  };
  const cls = map[status] || 'badge-secondary';
  return `<span class="badge ${cls}">${escapeHtml(status)}</span>`;
}

// ── File Upload Setup ─────────────────────────────────────────
function setupFileUpload(inputId, previewId, areaId) {
  const input   = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  const area    = document.getElementById(areaId);
  if (!input || !preview || !area) return;

  // Click to open file picker
  area.addEventListener('click', () => input.click());

  // Drag & drop
  area.addEventListener('dragover', e => { e.preventDefault(); area.classList.add('drag-over'); });
  area.addEventListener('dragleave', ()  => area.classList.remove('drag-over'));
  area.addEventListener('drop', e => {
    e.preventDefault();
    area.classList.remove('drag-over');
    if (e.dataTransfer.files.length) {
      input.files = e.dataTransfer.files;
      showFilePreview(input.files[0], preview);
    }
  });

  input.addEventListener('change', () => {
    if (input.files.length) showFilePreview(input.files[0], preview);
  });
}

// ── File Type Helpers ─────────────────────────────────────────
function isImageURL(url) {
  if (!url) return false;
  const path = url.split('?')[0].toLowerCase();
  return path.endsWith('.png') || path.endsWith('.jpg') || path.endsWith('.jpeg') || path.endsWith('.gif') || path.endsWith('.webp') || path.endsWith('.bmp');
}

function isPdfURL(url) {
  if (!url) return false;
  const path = url.split('?')[0].toLowerCase();
  return path.endsWith('.pdf');
}

function showFilePreview(file, previewEl) {
  if (!file || !previewEl) return;

  // Validate size (10 MB max)
  const sizeMB = (file.size / 1024 / 1024).toFixed(2);
  if (file.size > 10 * 1024 * 1024) {
    showToast(`File too large (${sizeMB} MB). Maximum allowed is 10 MB.`, 'error');
    // Clear the input
    const section = previewEl.closest('.form-group') || previewEl.closest('.card-body');
    if (section) { const inp = section.querySelector('input[type="file"]'); if (inp) inp.value = ''; }
    return;
  }

  const isImage = file.type.startsWith('image/');
  let previewIcon = `
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
    </svg>`;

  if (isImage) {
    previewIcon = `<img class="file-preview-img" style="width:40px;height:40px;object-fit:cover;border-radius:var(--radius-sm);" src="" alt="preview">`;
    const reader = new FileReader();
    reader.onload = function(e) {
      const imgEl = previewEl.querySelector('.file-preview-img');
      if (imgEl) imgEl.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  previewEl.innerHTML = `
    <div class="file-preview">
      <div style="width:40px;height:40px;display:flex;align-items:center;justify-content:center;background:var(--slate-100);border-radius:var(--radius-sm);overflow:hidden;flex-shrink:0;">
        ${previewIcon}
      </div>
      <div class="file-info" style="margin-left:10px;">
        <strong>${escapeHtml(file.name)}</strong>
        <span>${sizeMB} MB · ${escapeHtml(file.type || 'unknown type')}</span>
      </div>
      <button type="button" class="file-remove" onclick="removeFile(this)" title="Remove">✕</button>
    </div>`;
}

function removeFile(btn) {
  const preview = btn.closest('.file-preview').parentElement;
  preview.innerHTML = '';
  // Clear the associated input by finding the nearest file input in the section
  const section = btn.closest('.form-group') || btn.closest('.card-body');
  if (section) {
    const inp = section.querySelector('input[type="file"]');
    if (inp) inp.value = '';
  }
}

// ── Upload File to Firebase Storage ──────────────────────────
async function uploadFile(file, path) {
  if (!file) return null;
  const ref  = storage.ref(path);
  const snap = await ref.put(file);
  return await snap.ref.getDownloadURL();
}

// ── Sidebar Mobile Toggle ─────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const toggle   = document.getElementById('menu-toggle');
  const sidebar  = document.querySelector('.sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');

  if (toggle && sidebar) {
    toggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      if (backdrop) backdrop.classList.toggle('active');
    });
  }
  if (backdrop) {
    backdrop.addEventListener('click', () => {
      if (sidebar) sidebar.classList.remove('open');
      backdrop.classList.remove('active');
    });
  }
});

// ── Auth Guard ────────────────────────────────────────────────
// Call this on each dashboard page to enforce correct role
function authGuard(requiredRole, redirectTo = 'login.html') {
  auth.onAuthStateChanged(async user => {
    if (!user) { window.location.href = redirectTo; return; }
    try {
      const doc = await db.collection('users').doc(user.uid).get();
      if (!doc.exists || doc.data().role !== requiredRole) {
        await auth.signOut();
        window.location.href = redirectTo;
      }
    } catch {
      await auth.signOut();
      window.location.href = redirectTo;
    }
  });
}

// ── Logout ────────────────────────────────────────────────────
async function logout() {
  try {
    await auth.signOut();
    window.location.href = 'login.html';
  } catch (err) {
    showToast('Logout failed: ' + err.message, 'error');
  }
}

// ── Loading Spinner HTML ──────────────────────────────────────
function loadingHTML() {
  return `<div class="loading-center"><div class="spinner"></div></div>`;
}

function emptyHTML(message = 'No records found.') {
  return `
    <div class="empty-state">
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
          d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"/>
      </svg>
      <p>${escapeHtml(message)}</p>
    </div>`;
}
