// ============================================================
//  student.js — Student Portal Logic for College ERP
//  Handles: navigation, profile, internship, FYP, notifications
// ============================================================

let currentStudent = null;   // Firestore student doc data
let currentUser    = null;   // Firebase Auth user

// ── Bootstrap ─────────────────────────────────────────────────
auth.onAuthStateChanged(async user => {
  if (!user) { window.location.href = 'login.html'; return; }

  try {
    const userDoc = await db.collection('users').doc(user.uid).get();
    if (!userDoc.exists || userDoc.data().role !== 'student') {
      await auth.signOut();
      window.location.href = 'login.html';
      return;
    }

    currentUser = user;

    // Load student profile doc
    const stuDoc = await db.collection('students').doc(user.uid).get();
    if (stuDoc.exists) {
      currentStudent = { id: stuDoc.id, ...stuDoc.data() };
    } else {
      // Fallback: build from users doc
      currentStudent = { id: user.uid, ...userDoc.data() };
    }

    // Update sidebar UI
    const name = currentStudent.name || userDoc.data().name || 'Student';
    const el   = document.getElementById('student-name');
    const av   = document.getElementById('student-avatar');
    if (el) el.textContent = name;
    if (av) av.textContent = name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();

    // Load initial data
    loadDashboardStats();
    loadStudentInternships();
    loadStudentFyp();
    loadStudentNotifications();
    loadProfile();

  } catch (err) {
    showToast('Failed to load profile: ' + err.message, 'error');
  }
});

// ── Navigation ────────────────────────────────────────────────
const sectionTitles = {
  dashboard:    { title: 'My Dashboard',          sub: 'Your academic overview' },
  profile:      { title: 'My Profile',            sub: 'Your academic information' },
  internship:   { title: 'Internship Projects',   sub: 'Submit and track your internships' },
  finalproject: { title: 'Final Year Project',    sub: 'Submit and track your FYP' },
  notifications:{ title: 'Notifications',         sub: 'Messages from college administration' },
};

function navigateStudent(section) {
  // Hide all sections
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // Show target
  const sec = document.getElementById(`section-${section}`);
  const nav = document.querySelector(`.nav-item[data-section="${section}"]`);
  if (sec) sec.classList.add('active');
  if (nav) nav.classList.add('active');

  // Update topbar
  const info = sectionTitles[section] || { title: section, sub: '' };
  const ttl  = document.getElementById('topbar-title');
  const sub  = document.getElementById('topbar-sub');
  if (ttl) ttl.textContent = info.title;
  if (sub) sub.textContent = info.sub;

  // Close mobile sidebar
  document.querySelector('.sidebar')?.classList.remove('open');
  document.getElementById('sidebar-backdrop')?.classList.remove('active');
}

// ── Dashboard Stats ───────────────────────────────────────────
async function loadDashboardStats() {
  if (!currentUser) return;
  try {
    const uid = currentUser.uid;

    const [intSnap, fypSnap, notifSnap] = await Promise.all([
      db.collection('internships').where('studentId', '==', uid).get(),
      db.collection('finalProjects').where('studentId', '==', uid).get(),
      db.collection('notifications')
        .where('targetRole', 'in', ['all', 'student'])
        .get(),
    ]);

    const allProjects  = [...intSnap.docs, ...fypSnap.docs];
    const approvedCount = allProjects.filter(d => d.data().status === 'approved').length;

    setText('s-stat-internships',  intSnap.size);
    setText('s-stat-fyp',          fypSnap.size);
    setText('s-stat-approved',     approvedCount);
    setText('s-stat-notifications', notifSnap.size);
  } catch (err) {
    console.error('Stats error:', err);
  }
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ── Profile ───────────────────────────────────────────────────
function loadProfile() {
  const container = document.getElementById('profile-content');
  if (!container || !currentStudent) return;

  const s = currentStudent;
  container.innerHTML = `
    <div class="card">
      <div class="card-header" style="background:linear-gradient(135deg,#2563eb,#1d4ed8);border-radius:var(--radius-lg) var(--radius-lg) 0 0;padding:28px 28px 24px;">
        <div style="display:flex;align-items:center;gap:20px;">
          <div style="width:64px;height:64px;background:rgba(255,255,255,.2);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800;color:white;flex-shrink:0;">
            ${escapeHtml((s.name||'ST').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase())}
          </div>
          <div>
            <h2 style="color:white;font-size:20px;font-weight:800;margin:0;">${escapeHtml(s.name||'—')}</h2>
            <p style="color:rgba(255,255,255,.75);font-size:13px;margin:4px 0 0;">${escapeHtml(s.rollNo||'')} · ${escapeHtml(s.department||'')}</p>
          </div>
        </div>
      </div>
      <div class="card-body">
        <div class="form-grid" style="gap:20px;">
          ${profileField('Roll Number',  s.rollNo)}
          ${profileField('Department',   s.department)}
          ${profileField('Year',         s.year)}
          ${profileField('Email',        s.email)}
          ${profileField('Phone',        s.phone)}
          ${profileField('Status',       s.status, true)}
          ${s.address ? `<div class="form-group full">${profileField('Address', s.address)}</div>` : ''}
        </div>
      </div>
    </div>`;
}

function profileField(label, value, isBadge = false) {
  const val = isBadge ? statusBadge(value) : `<span style="font-weight:600;color:var(--slate-800);">${escapeHtml(value||'—')}</span>`;
  return `
    <div class="form-group">
      <label class="form-label">${escapeHtml(label)}</label>
      <div style="padding:10px 14px;background:var(--slate-50);border-radius:var(--radius-sm);border:1px solid var(--slate-100);">
        ${val}
      </div>
    </div>`;
}

// ── Internship — Submit ───────────────────────────────────────
async function submitInternship(e) {
  e.preventDefault();
  if (!currentUser || !currentStudent) { showToast('Not logged in.', 'error'); return; }

  const btn = document.getElementById('submit-int-btn');
  const origHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<div class="btn-spinner"></div> Submitting…';

  try {
    const title    = document.getElementById('int-title').value.trim();
    const company  = document.getElementById('int-company').value.trim();
    const domain   = document.getElementById('int-domain').value.trim();
    const duration = document.getElementById('int-duration').value.trim();
    const desc     = document.getElementById('int-desc').value.trim();
    const fileInp  = document.getElementById('int-report');
    const file     = fileInp?.files[0] || null;

    // Upload file if selected
    let reportURL = '';
    if (file) {
      if (file.size > 10 * 1024 * 1024) { showToast('File exceeds 10 MB limit.', 'error'); return; }
      showToast('Uploading file…', 'info');
      reportURL = await uploadFile(file, `internships/${currentUser.uid}/${Date.now()}_${file.name}`);
    }

    await db.collection('internships').add({
      title,
      company,
      domain,
      duration,
      description: desc,
      reportURL,
      studentId:   currentUser.uid,
      studentName: currentStudent.name  || '',
      rollNo:      currentStudent.rollNo || '',
      status:      'submitted',
      createdAt:   firebase.firestore.FieldValue.serverTimestamp(),
    });

    showToast('Internship project submitted successfully!', 'success');
    document.getElementById('int-form').reset();
    document.getElementById('int-file-preview').innerHTML = '';
    loadStudentInternships();
    loadDashboardStats();

  } catch (err) {
    showToast('Submission failed: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = origHTML;
  }
}

// ── Internship — Load List ────────────────────────────────────
async function loadStudentInternships() {
  const container = document.getElementById('my-internships');
  if (!container || !currentUser) return;
  container.innerHTML = loadingHTML();

  try {
    const snap = await db.collection('internships')
      .where('studentId', '==', currentUser.uid)
      .orderBy('createdAt', 'desc')
      .get();

    if (snap.empty) { container.innerHTML = emptyHTML('No internship submissions yet.'); return; }

    container.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr>
            <th>Title</th><th>Company</th><th>Domain</th><th>Duration</th>
            <th>Status</th><th>Submitted</th><th>Report</th>
          </tr></thead>
          <tbody>
            ${snap.docs.map(doc => {
              const d = doc.data();
              return `<tr>
                <td><strong>${escapeHtml(d.title)}</strong></td>
                <td>${escapeHtml(d.company)}</td>
                <td>${escapeHtml(d.domain)}</td>
                <td>${escapeHtml(d.duration||'—')}</td>
                <td>${statusBadge(d.status)}</td>
                <td>${formatDate(d.createdAt)}</td>
                <td>${d.reportURL
                  ? `<a href="${escapeHtml(d.reportURL)}" target="_blank" class="btn btn-secondary btn-sm">Download</a>`
                  : '<span style="color:var(--slate-400);font-size:13px;">No file</span>'}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  } catch (err) {
    container.innerHTML = `<div style="padding:24px;color:var(--red-500);">Error: ${escapeHtml(err.message)}</div>`;
  }
}

// ── FYP — Submit ──────────────────────────────────────────────
async function submitFyp(e) {
  e.preventDefault();
  if (!currentUser || !currentStudent) { showToast('Not logged in.', 'error'); return; }

  const btn = document.getElementById('submit-fyp-btn');
  const origHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<div class="btn-spinner"></div> Submitting…';

  try {
    const title    = document.getElementById('fyp-title').value.trim();
    const guide    = document.getElementById('fyp-guide').value.trim();
    const domain   = document.getElementById('fyp-domain').value.trim();
    const teamSize = document.getElementById('fyp-teamsize').value;
    const desc     = document.getElementById('fyp-desc').value.trim();
    const fileInp  = document.getElementById('fyp-doc');
    const file     = fileInp?.files[0] || null;

    let docURL = '';
    if (file) {
      if (file.size > 10 * 1024 * 1024) { showToast('File exceeds 10 MB limit.', 'error'); return; }
      showToast('Uploading file…', 'info');
      docURL = await uploadFile(file, `finalProjects/${currentUser.uid}/${Date.now()}_${file.name}`);
    }

    await db.collection('finalProjects').add({
      title,
      guide,
      domain,
      teamSize,
      description: desc,
      docURL,
      studentId:   currentUser.uid,
      studentName: currentStudent.name  || '',
      rollNo:      currentStudent.rollNo || '',
      status:      'pending',
      createdAt:   firebase.firestore.FieldValue.serverTimestamp(),
    });

    showToast('Final Year Project submitted successfully!', 'success');
    document.getElementById('fyp-form').reset();
    document.getElementById('fyp-file-preview').innerHTML = '';
    loadStudentFyp();
    loadDashboardStats();

  } catch (err) {
    showToast('Submission failed: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = origHTML;
  }
}

// ── FYP — Load List ───────────────────────────────────────────
async function loadStudentFyp() {
  const container = document.getElementById('my-fyp');
  if (!container || !currentUser) return;
  container.innerHTML = loadingHTML();

  try {
    const snap = await db.collection('finalProjects')
      .where('studentId', '==', currentUser.uid)
      .orderBy('createdAt', 'desc')
      .get();

    if (snap.empty) { container.innerHTML = emptyHTML('No FYP submissions yet.'); return; }

    container.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr>
            <th>Title</th><th>Guide</th><th>Domain</th><th>Team</th>
            <th>Status</th><th>Submitted</th><th>Document</th>
          </tr></thead>
          <tbody>
            ${snap.docs.map(doc => {
              const d = doc.data();
              return `<tr>
                <td><strong>${escapeHtml(d.title)}</strong></td>
                <td>${escapeHtml(d.guide)}</td>
                <td>${escapeHtml(d.domain)}</td>
                <td>${escapeHtml(d.teamSize||'—')}</td>
                <td>${statusBadge(d.status)}</td>
                <td>${formatDate(d.createdAt)}</td>
                <td>${d.docURL
                  ? `<a href="${escapeHtml(d.docURL)}" target="_blank" class="btn btn-secondary btn-sm">Download</a>`
                  : '<span style="color:var(--slate-400);font-size:13px;">No file</span>'}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  } catch (err) {
    container.innerHTML = `<div style="padding:24px;color:var(--red-500);">Error: ${escapeHtml(err.message)}</div>`;
  }
}

// ── Notifications ─────────────────────────────────────────────
async function loadStudentNotifications() {
  const container = document.getElementById('student-notif-list');
  if (!container) return;
  container.innerHTML = loadingHTML();

  try {
    // Fetch both "student" and "all" targeted notifications in one single query without orderBy to prevent index errors
    const snap = await db.collection('notifications')
      .where('targetRole', 'in', ['all', 'student'])
      .get();

    const docs = snap.docs
      .sort((a, b) => {
        const ta = a.data().createdAt?.toMillis?.() || 0;
        const tb = b.data().createdAt?.toMillis?.() || 0;
        return tb - ta;
      });

    if (!docs.length) { container.innerHTML = emptyHTML('No notifications yet.'); return; }

    container.innerHTML = `<div style="padding:0 24px 24px;display:flex;flex-direction:column;gap:14px;">
      ${docs.map(doc => {
        const d = doc.data();
        return `
          <div style="border:1px solid var(--slate-100);border-radius:var(--radius-md);padding:18px 20px;">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:8px;">
              <h4 style="font-size:14px;font-weight:700;color:var(--slate-900);margin:0;">${escapeHtml(d.title)}</h4>
              <span style="font-size:11px;color:var(--slate-400);white-space:nowrap;flex-shrink:0;">${timeAgo(d.createdAt)}</span>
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
            <div style="margin-top:10px;font-size:11px;color:var(--slate-400);">
              Sent by <strong>${escapeHtml(d.sentBy||'Admin')}</strong> · ${formatDate(d.createdAt)}
            </div>
          </div>`;
      }).join('')}
    </div>`;
  } catch (err) {
    container.innerHTML = `<div style="padding:24px;color:var(--red-500);">Error: ${escapeHtml(err.message)}</div>`;
  }
}
