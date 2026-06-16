// ============================================================
//  admin.js — Admin Portal Logic for College ERP
//  Handles: students, internships, FYPs, notifications
// ============================================================

let currentAdmin    = null;
let allStudents     = [];
let allInternships  = [];
let allFyp          = [];
let internshipFilter = 'all';
let fypFilter        = 'all';

// ── Bootstrap ─────────────────────────────────────────────────
auth.onAuthStateChanged(async user => {
  if (!user) { window.location.href = 'login.html'; return; }

  try {
    const userDoc = await db.collection('users').doc(user.uid).get();
    if (!userDoc.exists || userDoc.data().role !== 'admin') {
      await auth.signOut();
      window.location.href = 'login.html';
      return;
    }

    currentAdmin = { uid: user.uid, ...userDoc.data() };

    const name = currentAdmin.name || 'Administrator';
    const el   = document.getElementById('admin-name');
    const av   = document.getElementById('admin-avatar');
    if (el) el.textContent = name;
    if (av) av.textContent = name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();

    loadDashboardStats();
    loadRecentActivity();
    loadStudents();
    loadInternships();
    loadFinalProjects();
    loadNotifications();

  } catch (err) {
    showToast('Failed to init admin: ' + err.message, 'error');
  }
});

// ── Navigation ────────────────────────────────────────────────
const adminSections = {
  dashboard:    { title: 'Dashboard',             sub: 'Overview & key metrics' },
  students:     { title: 'Student Management',    sub: 'Add, edit and manage students' },
  internships:  { title: 'Internship Projects',   sub: 'Review and approve internships' },
  finalprojects:{ title: 'Final Year Projects',   sub: 'Review and approve FYPs' },
  notifications:{ title: 'Notifications',         sub: 'Send messages to students' },
};

function navigateTo(section) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const sec = document.getElementById(`section-${section}`);
  const nav = document.querySelector(`.nav-item[data-section="${section}"]`);
  if (sec) sec.classList.add('active');
  if (nav) nav.classList.add('active');

  const info = adminSections[section] || { title: section, sub: '' };
  const ttl  = document.getElementById('topbar-title');
  const sub  = document.getElementById('topbar-sub');
  if (ttl) ttl.textContent = info.title;
  if (sub) sub.textContent = info.sub;

  document.querySelector('.sidebar')?.classList.remove('open');
  document.getElementById('sidebar-backdrop')?.classList.remove('active');
}

// ── Stats ─────────────────────────────────────────────────────
async function loadDashboardStats() {
  try {
    const [stuSnap, intSnap, fypSnap, notifSnap] = await Promise.all([
      db.collection('students').get(),
      db.collection('internships').get(),
      db.collection('finalProjects').get(),
      db.collection('notifications').get(),
    ]);
    setText('stat-students',      stuSnap.size);
    setText('stat-internships',   intSnap.size);
    setText('stat-finalprojects', fypSnap.size);
    setText('stat-notifications', notifSnap.size);
  } catch (err) { console.error('Stats error:', err); }
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ── Recent Activity ───────────────────────────────────────────
async function loadRecentActivity() {
  const container = document.getElementById('activity-list');
  if (!container) return;
  container.innerHTML = loadingHTML();

  try {
    const [intSnap, fypSnap] = await Promise.all([
      db.collection('internships').orderBy('createdAt','desc').limit(5).get(),
      db.collection('finalProjects').orderBy('createdAt','desc').limit(5).get(),
    ]);

    const items = [
      ...intSnap.docs.map(d => ({ ...d.data(), type: 'Internship' })),
      ...fypSnap.docs.map(d => ({ ...d.data(), type: 'FYP' })),
    ].sort((a,b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)).slice(0,8);

    if (!items.length) { container.innerHTML = emptyHTML('No recent activity.'); return; }

    container.innerHTML = `<div style="display:flex;flex-direction:column;gap:2px;padding-bottom:16px;">
      ${items.map(d => `
        <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--slate-50);">
          <div style="width:8px;height:8px;background:var(--blue-500);border-radius:50%;flex-shrink:0;"></div>
          <div style="flex:1;">
            <span style="font-size:13px;font-weight:600;color:var(--slate-800);">${escapeHtml(d.studentName)}</span>
            <span style="font-size:13px;color:var(--slate-500);"> submitted a </span>
            <span style="font-size:13px;color:var(--blue-600);">${escapeHtml(d.type)}</span>
          </div>
          <span style="font-size:11px;color:var(--slate-400);">${timeAgo(d.createdAt)}</span>
        </div>`).join('')}
    </div>`;
  } catch (err) {
    container.innerHTML = `<p style="color:var(--red-500);padding:16px 0;">Error: ${escapeHtml(err.message)}</p>`;
  }
}

// ══════════════════════════════════════════════════════════════
// STUDENTS
// ══════════════════════════════════════════════════════════════
async function loadStudents() {
  const tbody = document.getElementById('students-tbody');
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="7">${loadingHTML()}</td></tr>`;

  try {
    const snap = await db.collection('students').orderBy('createdAt','desc').get();
    allStudents = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderStudents('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="color:var(--red-500);">Error: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function renderStudents(query = '') {
  const tbody = document.getElementById('students-tbody');
  if (!tbody) return;
  const q = (query || document.getElementById('student-search')?.value || '').toLowerCase();

  const filtered = allStudents.filter(s =>
    !q || s.name?.toLowerCase().includes(q) ||
    s.email?.toLowerCase().includes(q) ||
    s.rollNo?.toLowerCase().includes(q) ||
    s.department?.toLowerCase().includes(q)
  );

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div style="padding:32px;text-align:center;color:var(--slate-400);">No students found.</div></td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(s => `
    <tr>
      <td><div style="display:flex;align-items:center;gap:10px;">
        <div style="width:32px;height:32px;background:var(--blue-100);color:var(--blue-600);border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;flex-shrink:0;">
          ${escapeHtml((s.name||'ST').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase())}
        </div>
        <strong style="font-size:13px;">${escapeHtml(s.name||'—')}</strong>
      </div></td>
      <td>${escapeHtml(s.rollNo||'—')}</td>
      <td>${escapeHtml(s.email||'—')}</td>
      <td>${escapeHtml(s.department||'—')}</td>
      <td>${escapeHtml(s.year||'—')}</td>
      <td>${statusBadge(s.status||'active')}</td>
      <td>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-secondary btn-sm" onclick="viewStudentProfile('${s.id}')">View</button>
          <button class="btn btn-outline btn-sm" onclick="openEditStudentModal('${s.id}')">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteStudent('${s.id}','${escapeHtml(s.name||'')}')">Delete</button>
        </div>
      </td>
    </tr>`).join('');
}

// ── Add/Edit Student Modal ────────────────────────────────────
let editingStudentId = null;

function openAddStudentModal() {
  editingStudentId = null;
  document.getElementById('student-modal-title').textContent = 'Add New Student';
  document.getElementById('student-form').reset();
  document.getElementById('student-uid').value = '';
  document.getElementById('student-pass-group').style.display = '';
  document.getElementById('s-password').required = true;
  openModal('student-modal');
}

function openEditStudentModal(id) {
  const s = allStudents.find(x => x.id === id);
  if (!s) return;
  editingStudentId = id;

  document.getElementById('student-modal-title').textContent = 'Edit Student';
  document.getElementById('student-uid').value   = id;
  document.getElementById('s-name').value        = s.name    || '';
  document.getElementById('s-email').value       = s.email   || '';
  document.getElementById('s-rollno').value      = s.rollNo  || '';
  document.getElementById('s-dept').value        = s.department || '';
  document.getElementById('s-year').value        = s.year    || '1st Year';
  document.getElementById('s-phone').value       = s.phone   || '';
  document.getElementById('s-status').value      = s.status  || 'active';
  document.getElementById('s-address').value     = s.address || '';
  document.getElementById('student-pass-group').style.display = 'none';
  document.getElementById('s-password').required = false;
  openModal('student-modal');
}

async function saveStudent(e) {
  e.preventDefault();
  const btn = document.getElementById('save-student-btn');
  btn.disabled = true; btn.textContent = 'Saving…';

  const name    = document.getElementById('s-name').value.trim();
  const email   = document.getElementById('s-email').value.trim();
  const password= document.getElementById('s-password').value;
  const rollNo  = document.getElementById('s-rollno').value.trim();
  const dept    = document.getElementById('s-dept').value.trim();
  const year    = document.getElementById('s-year').value;
  const phone   = document.getElementById('s-phone').value.trim();
  const status  = document.getElementById('s-status').value;
  const address = document.getElementById('s-address').value.trim();

  try {
    if (editingStudentId) {
      // Update Firestore only (can't update Auth email from client without re-auth)
      const data = { name, rollNo, department: dept, year, phone, status, address };
      await db.collection('students').doc(editingStudentId).update(data);
      await db.collection('users').doc(editingStudentId).update({ name });
      showToast('Student updated successfully.', 'success');
    } else {
      // Create new Auth user and Firestore docs
      const cred = await auth.createUserWithEmailAndPassword(email, password);
      const uid  = cred.user.uid;

      await db.collection('users').doc(uid).set({
        uid, email, role: 'student', name,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      await db.collection('students').doc(uid).set({
        uid, email, name, rollNo, department: dept, year, phone, status, address,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });

      // Sign back in as admin (creating a user logs us in as them)
      // We can't re-auth easily client-side, so just reload
      showToast('Student added! Page will reload to restore your session.', 'success');
      setTimeout(() => window.location.reload(), 2000);
    }

    closeModal('student-modal');
    loadStudents();
    loadDashboardStats();
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Save Student';
  }
}

async function deleteStudent(id, name) {
  if (!confirm(`Delete student "${name}"? This cannot be undone.`)) return;
  try {
    await db.collection('students').doc(id).delete();
    await db.collection('users').doc(id).delete();
    showToast('Student deleted.', 'success');
    loadStudents();
    loadDashboardStats();
  } catch (err) {
    showToast('Delete failed: ' + err.message, 'error');
  }
}

function viewStudentProfile(id) {
  const s = allStudents.find(x => x.id === id);
  if (!s) return;
  const body = document.getElementById('student-profile-body');
  body.innerHTML = `
    <div style="padding:24px;">
      <div style="display:flex;align-items:center;gap:16px;margin-bottom:24px;padding-bottom:20px;border-bottom:1px solid var(--slate-100);">
        <div style="width:56px;height:56px;background:var(--blue-100);color:var(--blue-600);border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px;">
          ${escapeHtml((s.name||'ST').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase())}
        </div>
        <div>
          <h3 style="margin:0;font-size:18px;">${escapeHtml(s.name||'—')}</h3>
          <p style="margin:4px 0 0;color:var(--slate-400);font-size:13px;">${escapeHtml(s.rollNo||'')} · ${escapeHtml(s.department||'')}</p>
        </div>
      </div>
      <div class="form-grid">
        ${[['Email', s.email],['Roll No', s.rollNo],['Department', s.department],
           ['Year', s.year],['Phone', s.phone],['Address', s.address]]
          .map(([label, val]) => `
          <div class="form-group">
            <label class="form-label">${label}</label>
            <div style="padding:10px 14px;background:var(--slate-50);border-radius:var(--radius-sm);border:1px solid var(--slate-100);font-size:13px;color:var(--slate-800);">
              ${escapeHtml(val||'—')}
            </div>
          </div>`).join('')}
      </div>
    </div>`;
  openModal('student-profile-modal');
}

// ══════════════════════════════════════════════════════════════
// INTERNSHIPS
// ══════════════════════════════════════════════════════════════
async function loadInternships() {
  const tbody = document.getElementById('internships-tbody');
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="7">${loadingHTML()}</td></tr>`;

  try {
    const snap = await db.collection('internships').orderBy('createdAt','desc').get();
    allInternships = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderInternships();
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="color:var(--red-500);">Error: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function setInternshipFilter(f) {
  internshipFilter = f;
  document.querySelectorAll('#internship-tabs .filter-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.filter === f));
  renderInternships();
}

function renderInternships() {
  const tbody = document.getElementById('internships-tbody');
  if (!tbody) return;
  const q = (document.getElementById('internship-search')?.value || '').toLowerCase();

  const filtered = allInternships.filter(d =>
    (internshipFilter === 'all' || d.status === internshipFilter) &&
    (!q || d.title?.toLowerCase().includes(q) || d.studentName?.toLowerCase().includes(q) ||
     d.company?.toLowerCase().includes(q) || d.rollNo?.toLowerCase().includes(q))
  );

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div style="padding:32px;text-align:center;color:var(--slate-400);">No projects found.</div></td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(d => `
    <tr>
      <td><strong style="font-size:13px;">${escapeHtml(d.title)}</strong></td>
      <td>${escapeHtml(d.studentName)}</td>
      <td>${escapeHtml(d.rollNo||'—')}</td>
      <td>${escapeHtml(d.company)}</td>
      <td>${statusBadge(d.status)}</td>
      <td>${formatDate(d.createdAt)}</td>
      <td>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" onclick="viewProject('internship','${d.id}')">View</button>
          ${d.status !== 'approved' ? `<button class="btn btn-success btn-sm" onclick="updateProjectStatus('internship','${d.id}','approved')">Approve</button>` : ''}
          ${d.status !== 'rejected' ? `<button class="btn btn-danger btn-sm" onclick="updateProjectStatus('internship','${d.id}','rejected')">Reject</button>` : ''}
        </div>
      </td>
    </tr>`).join('');
}

// ══════════════════════════════════════════════════════════════
// FINAL YEAR PROJECTS
// ══════════════════════════════════════════════════════════════
async function loadFinalProjects() {
  const tbody = document.getElementById('fyp-tbody');
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="7">${loadingHTML()}</td></tr>`;

  try {
    const snap = await db.collection('finalProjects').orderBy('createdAt','desc').get();
    allFyp = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderFinalProjects();
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="color:var(--red-500);">Error: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function setFypFilter(f) {
  fypFilter = f;
  document.querySelectorAll('#fyp-tabs .filter-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.filter === f));
  renderFinalProjects();
}

function renderFinalProjects() {
  const tbody = document.getElementById('fyp-tbody');
  if (!tbody) return;
  const q = (document.getElementById('fyp-search')?.value || '').toLowerCase();

  const filtered = allFyp.filter(d =>
    (fypFilter === 'all' || d.status === fypFilter) &&
    (!q || d.title?.toLowerCase().includes(q) || d.studentName?.toLowerCase().includes(q) ||
     d.guide?.toLowerCase().includes(q) || d.rollNo?.toLowerCase().includes(q))
  );

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div style="padding:32px;text-align:center;color:var(--slate-400);">No projects found.</div></td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(d => `
    <tr>
      <td><strong style="font-size:13px;">${escapeHtml(d.title)}</strong></td>
      <td>${escapeHtml(d.studentName)}</td>
      <td>${escapeHtml(d.rollNo||'—')}</td>
      <td>${escapeHtml(d.guide)}</td>
      <td>${statusBadge(d.status)}</td>
      <td>${formatDate(d.createdAt)}</td>
      <td>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" onclick="viewProject('fyp','${d.id}')">View</button>
          ${d.status !== 'approved' ? `<button class="btn btn-success btn-sm" onclick="updateProjectStatus('fyp','${d.id}','approved')">Approve</button>` : ''}
          ${d.status !== 'rejected' ? `<button class="btn btn-danger btn-sm" onclick="updateProjectStatus('fyp','${d.id}','rejected')">Reject</button>` : ''}
        </div>
      </td>
    </tr>`).join('');
}

// ── Approve / Reject Project ──────────────────────────────────
async function updateProjectStatus(type, id, status) {
  const collection = type === 'internship' ? 'internships' : 'finalProjects';
  const label      = status === 'approved' ? 'Approve' : 'Reject';
  if (!confirm(`${label} this project?`)) return;

  try {
    await db.collection(collection).doc(id).update({ status });
    showToast(`Project ${status}.`, status === 'approved' ? 'success' : 'warning');

    if (type === 'internship') {
      const idx = allInternships.findIndex(x => x.id === id);
      if (idx >= 0) allInternships[idx].status = status;
      renderInternships();
    } else {
      const idx = allFyp.findIndex(x => x.id === id);
      if (idx >= 0) allFyp[idx].status = status;
      renderFinalProjects();
    }
  } catch (err) {
    showToast('Update failed: ' + err.message, 'error');
  }
}

// ── View Project Details ──────────────────────────────────────
function viewProject(type, id) {
  const data = type === 'internship'
    ? allInternships.find(x => x.id === id)
    : allFyp.find(x => x.id === id);
  if (!data) return;

  const fields = type === 'internship'
    ? [['Title', data.title], ['Company', data.company], ['Domain', data.domain],
       ['Duration', data.duration], ['Student', data.studentName], ['Roll No', data.rollNo],
       ['Status', null, statusBadge(data.status)], ['Submitted', null, formatDate(data.createdAt)],
       ['Description', data.description]]
    : [['Title', data.title], ['Guide', data.guide], ['Domain', data.domain],
       ['Team Size', data.teamSize], ['Student', data.studentName], ['Roll No', data.rollNo],
       ['Status', null, statusBadge(data.status)], ['Submitted', null, formatDate(data.createdAt)],
       ['Description', data.description]];

  const fileURL  = type === 'internship' ? data.reportURL : data.docURL;
  const fileLabel= type === 'internship' ? 'Download Report' : 'Download Documentation';

  document.getElementById('project-detail-body').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:16px;">
      ${fields.map(([label, val, html]) => `
        <div style="display:flex;gap:12px;border-bottom:1px solid var(--slate-50);padding-bottom:14px;">
          <span style="width:130px;flex-shrink:0;font-size:12px;font-weight:700;color:var(--slate-400);text-transform:uppercase;letter-spacing:.04em;padding-top:2px;">${escapeHtml(label)}</span>
          <span style="font-size:13px;color:var(--slate-800);flex:1;">${html || escapeHtml(val||'—')}</span>
        </div>`).join('')}
      ${fileURL ? `
        <div style="padding-top:10px;display:flex;flex-direction:column;gap:12px;">
          <span style="font-size:12px;font-weight:700;color:var(--slate-400);text-transform:uppercase;letter-spacing:.04em;">Uploaded File Preview</span>
          ${isImageURL(fileURL) 
            ? `<div style="max-height:300px;overflow:hidden;border-radius:var(--radius-md);border:1px solid var(--slate-200);display:flex;align-items:center;justify-content:center;background:var(--slate-50);">
                 <img src="${escapeHtml(fileURL)}" alt="Project attachment" style="max-height:300px;max-width:100%;object-fit:contain;">
               </div>`
            : isPdfURL(fileURL)
            ? `<div style="height:350px;border-radius:var(--radius-md);overflow:hidden;border:1px solid var(--slate-200);">
                 <iframe src="${escapeHtml(fileURL)}" style="width:100%;height:100%;border:none;"></iframe>
               </div>`
            : ''
          }
          <div style="display:flex;gap:10px;">
            <a href="${escapeHtml(fileURL)}" target="_blank" class="btn btn-primary" style="align-self:flex-start;display:inline-flex;align-items:center;gap:6px;">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" style="width:16px;height:16px;">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
              </svg>
              ${fileLabel}
            </a>
          </div>
        </div>` : ''}
    </div>`;

  openModal('project-detail-modal');
}

// ══════════════════════════════════════════════════════════════
// NOTIFICATIONS
// ══════════════════════════════════════════════════════════════
async function sendNotification(e) {
  e.preventDefault();
  const btn = document.getElementById('send-notif-btn');
  const origHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<div class="btn-spinner"></div> Sending…';

  const title   = document.getElementById('notif-title').value.trim();
  const target  = document.getElementById('notif-target').value;
  const message = document.getElementById('notif-message').value.trim();
  const fileInp = document.getElementById('notif-attachment');
  const file    = fileInp?.files[0] || null;

  try {
    let attachmentURL = '';
    if (file) {
      if (file.size > 10 * 1024 * 1024) { showToast('File exceeds 10 MB limit.', 'error'); return; }
      showToast('Uploading attachment…', 'info');
      attachmentURL = await uploadFile(file, `notifications/${Date.now()}_${file.name}`);
    }

    await db.collection('notifications').add({
      title, message,
      targetRole: target,
      sentBy:    currentAdmin?.name || 'Admin',
      attachmentURL,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    showToast('Notification sent successfully!', 'success');
    document.getElementById('notif-form').reset();
    const preview = document.getElementById('notif-file-preview');
    if (preview) preview.innerHTML = '';
    loadNotifications();
    loadDashboardStats();
  } catch (err) {
    showToast('Failed to send: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = origHTML;
  }
}

async function loadNotifications() {
  const container = document.getElementById('notif-list');
  if (!container) return;
  container.innerHTML = loadingHTML();

  try {
    const snap = await db.collection('notifications').orderBy('createdAt','desc').limit(50).get();
    if (snap.empty) { container.innerHTML = emptyHTML('No notifications sent yet.'); return; }

    container.innerHTML = `<div style="padding:0 24px 24px;display:flex;flex-direction:column;gap:12px;">
      ${snap.docs.map(doc => {
        const d = doc.data();
        return `
          <div style="border:1px solid var(--slate-100);border-radius:var(--radius-md);padding:16px 18px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:6px;">
              <div>
                <strong style="font-size:14px;color:var(--slate-900);">${escapeHtml(d.title)}</strong>
                <span style="margin-left:8px;" class="badge badge-info">${escapeHtml(d.targetRole)}</span>
              </div>
              <span style="font-size:11px;color:var(--slate-400);white-space:nowrap;">${timeAgo(d.createdAt)}</span>
            </div>
            <p style="font-size:13px;color:var(--slate-600);margin:0;line-height:1.6;">${escapeHtml(d.message)}</p>
            ${d.attachmentURL ? `
              <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px;">
                ${isImageURL(d.attachmentURL)
                  ? `<div style="max-width:200px;max-height:150px;overflow:hidden;border-radius:var(--radius-sm);border:1px solid var(--slate-200);">
                       <img src="${escapeHtml(d.attachmentURL)}" alt="Attachment" style="max-width:100%;height:auto;display:block;">
                     </div>`
                  : ''
                }
                <a href="${escapeHtml(d.attachmentURL)}" target="_blank" class="btn btn-secondary btn-sm" style="align-self:flex-start;display:inline-flex;align-items:center;gap:6px;">
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" style="width:14px;height:14px;">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
                  </svg>
                  View Attachment
                </a>
              </div>` : ''
            }
            <p style="font-size:11px;color:var(--slate-400);margin:8px 0 0;">By ${escapeHtml(d.sentBy||'Admin')} · ${formatDate(d.createdAt)}</p>
          </div>`;
      }).join('')}
    </div>`;
  } catch (err) {
    container.innerHTML = `<p style="padding:24px;color:var(--red-500);">Error: ${escapeHtml(err.message)}</p>`;
  }
}
