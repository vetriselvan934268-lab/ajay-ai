const siteView = document.querySelector('#siteView');
const portalView = document.querySelector('#portalView');
const portalContent = document.querySelector('#portalContent');
const loginDialog = document.querySelector('#loginDialog');
const loginForm = document.querySelector('#loginForm');
const loginError = document.querySelector('#loginError');
const toast = document.querySelector('#toast');
let csrfToken = '';
let activeAccount = null;
let toastTimer;

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

async function getCsrfToken() {
  const response = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
  if (!response.ok) throw new Error('Could not establish a secure session. Refresh and try again.');
  const result = await response.json();
  csrfToken = result.token;
  return csrfToken;
}

async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (options.method && !['GET', 'HEAD', 'OPTIONS'].includes(options.method.toUpperCase())) {
    headers.set('X-XSRF-TOKEN', csrfToken || await getCsrfToken());
  }
  const response = await fetch(path, { ...options, headers, credentials: 'same-origin' });
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || data?.detail || data?.error || 'Request failed. Please try again.');
  return data;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3300);
}

function openLogin() {
  loginError.hidden = true;
  loginForm.reset();
  if (!loginDialog.open) loginDialog.showModal();
  setTimeout(() => document.querySelector('#loginEmail').focus(), 30);
}

document.querySelectorAll('[data-open-login]').forEach(button => button.addEventListener('click', openLogin));
document.querySelector('#closeLogin').addEventListener('click', () => loginDialog.close());
loginDialog.addEventListener('click', event => {
  if (event.target === loginDialog) loginDialog.close();
});

document.querySelector('#menuToggle').addEventListener('click', event => {
  const nav = document.querySelector('#mainNav');
  const open = nav.classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded', String(open));
  event.currentTarget.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
});
document.querySelectorAll('#mainNav a').forEach(link => link.addEventListener('click', () => {
  document.querySelector('#mainNav').classList.remove('open');
  document.querySelector('#menuToggle').setAttribute('aria-expanded', 'false');
}));
document.querySelector('#yearNow').textContent = new Date().getFullYear();

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = document.querySelector('#loginSubmit');
  loginError.hidden = true;
  submit.disabled = true;
  submit.textContent = 'Signing in…';
  try {
    const data = Object.fromEntries(new FormData(loginForm));
    activeAccount = await api('/api/auth/login', { method: 'POST', body: JSON.stringify(data) });
    loginDialog.close();
    await showPortal(activeAccount);
  } catch (error) {
    loginError.textContent = error.message;
    loginError.hidden = false;
  } finally {
    submit.disabled = false;
    submit.innerHTML = 'Sign in to your portal <span aria-hidden="true">↗</span>';
  }
});

async function showPortal(account) {
  activeAccount = account;
  siteView.hidden = true;
  portalView.hidden = false;
  window.scrollTo(0, 0);
  document.querySelector('#sidebarName').textContent = account.fullName;
  document.querySelector('#sidebarRole').textContent = account.role;
  document.querySelector('#sidebarAvatar').textContent = (account.fullName || 'N').slice(0, 1).toUpperCase();
  document.querySelector('#workspaceLabel').textContent = account.role === 'ADMIN' ? 'Administrator' : 'Student portal';
  if (account.role === 'ADMIN') await renderAdmin();
  else renderStudent(account);
}

function formatDate(value) {
  return value ? new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(value)) : 'Not provided';
}

async function renderAdmin(search = '') {
  portalContent.innerHTML = `
    <div class="workspace-kicker"><span class="status-dot"></span> ADMINISTRATOR WORKSPACE</div>
    <div class="workspace-title-row"><div><h1>Student directory</h1><p>Register new students and keep campus records in one place.</p></div><span class="date-label">${escapeHtml(new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(new Date()))}</span></div>
    <div class="metric-strip" id="adminMetrics"><div class="metric"><span>REGISTERED STUDENTS</span><strong>—</strong><small>Active portal accounts</small></div><div class="metric"><span>ACCESS MODEL</span><strong>Private</strong><small>Students see their own profile</small></div><div class="metric"><span>DATA STORE</span><strong>MySQL</strong><small>Campus records persist securely</small></div></div>
    <div class="admin-columns">
      <section class="panel"><div class="panel-heading"><div><h2>Register a student</h2><p>Create a login and student record.</p></div><span class="panel-index">01 / NEW</span></div>
        <form class="student-form" id="studentForm"><div class="form-grid">
          <div class="form-field full"><label for="studentName">Full name</label><input id="studentName" name="fullName" maxlength="120" required placeholder="Student full name"></div>
          <div class="form-field full"><label for="studentEmail">Student email</label><input id="studentEmail" name="email" type="email" maxlength="190" required placeholder="student@campus.edu"></div>
          <div class="form-field"><label for="studentId">Student ID</label><input id="studentId" name="studentId" maxlength="40" required placeholder="e.g. NX2026001"></div>
          <div class="form-field"><label for="studentYear">Study year</label><select id="studentYear" name="studyYear" required><option value="">Select</option><option value="1">Year 1</option><option value="2">Year 2</option><option value="3">Year 3</option><option value="4">Year 4</option><option value="5">Year 5</option><option value="6">Year 6</option><option value="7">Year 7</option><option value="8">Year 8</option></select></div>
          <div class="form-field full"><label for="studentDepartment">Department / program</label><input id="studentDepartment" name="department" maxlength="100" required placeholder="e.g. Computer Science"></div>
          <div class="form-field full"><label for="studentPhone">Phone <span style="font-weight:400;color:#8b9690">(optional)</span></label><input id="studentPhone" name="phone" type="tel" maxlength="30" placeholder="Contact number"></div>
          <div class="form-field full"><label for="studentPassword">Temporary password</label><input id="studentPassword" name="password" type="password" minlength="10" maxlength="72" autocomplete="new-password" required placeholder="At least 10 characters"></div>
        </div><button class="button button-accent" type="submit">Create student account <span aria-hidden="true">↗</span></button></form>
      </section>
      <section class="panel directory-panel"><div class="panel-heading"><div><h2>Registered students</h2><p>Search by student, email, or ID.</p></div><span class="panel-index">02 / DIRECTORY</span></div>
        <div class="directory-tools"><label class="search-field"><span class="search-icon" aria-hidden="true">⌕</span><input id="studentSearch" type="search" value="${escapeHtml(search)}" placeholder="Search directory" aria-label="Search student directory"></label></div>
        <div class="student-table-wrap"><table class="student-table"><thead><tr><th>STUDENT</th><th>PROGRAM</th><th>YEAR</th></tr></thead><tbody id="studentRows"><tr><td colspan="3" class="empty-state">Loading student records…</td></tr></tbody></table></div>
      </section>
    </div>`;
  document.querySelector('#studentForm').addEventListener('submit', createStudent);
  const searchInput = document.querySelector('#studentSearch');
  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => loadStudents(searchInput.value), 180);
  });
  await loadStudents(search);
}

async function loadStudents(query = '') {
  const rows = document.querySelector('#studentRows');
  if (!rows) return;
  try {
    const students = await api(`/api/admin/students?q=${encodeURIComponent(query)}`);
    const count = document.querySelector('#adminMetrics .metric strong');
    if (count) count.textContent = String(students.length);
    rows.innerHTML = students.length ? students.map(student => `<tr><td><div class="student-name-cell"><span class="mini-avatar">${escapeHtml((student.fullName || 'S').slice(0, 1).toUpperCase())}</span><span><b>${escapeHtml(student.fullName)}</b><small>${escapeHtml(student.email)}</small></span></div></td><td>${escapeHtml(student.department || '—')}</td><td><span class="year-chip">Year ${escapeHtml(student.studyYear ?? '—')}</span></td></tr>`).join('') : '<tr><td colspan="3" class="empty-state">No student records found.</td></tr>';
  } catch (error) {
    rows.innerHTML = `<tr><td colspan="3" class="empty-state">${escapeHtml(error.message)}</td></tr>`;
  }
}

async function createStudent(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector('button[type="submit"]');
  const fields = Object.fromEntries(new FormData(form));
  fields.studyYear = Number(fields.studyYear);
  submit.disabled = true;
  try {
    const created = await api('/api/admin/students', { method: 'POST', body: JSON.stringify(fields) });
    form.reset();
    showToast(`Student account created for ${created.fullName}.`);
    await loadStudents(document.querySelector('#studentSearch')?.value || '');
  } catch (error) {
    showToast(error.message);
  } finally {
    submit.disabled = false;
  }
}

function renderStudent(account) {
  portalContent.innerHTML = `
    <div class="workspace-kicker"><span class="status-dot"></span> YOUR PRIVATE STUDENT SPACE</div>
    <div class="workspace-title-row"><div><h1>Your student profile</h1><p>Your registered information, available only to your signed-in account.</p></div><span class="date-label">MEMBER SINCE ${escapeHtml(formatDate(account.createdAt).toUpperCase())}</span></div>
    <section class="student-welcome"><div><h1>Welcome, <span>${escapeHtml(account.fullName.split(' ')[0])}.</span></h1><p>Your campus details are together, current, and ready when you need them.</p></div><div class="student-id-badge"><span>STUDENT ID</span><b>${escapeHtml(account.studentId || 'Not assigned')}</b></div></section>
    <div class="profile-grid">
      <article class="profile-card"><span>FULL NAME</span><strong>${escapeHtml(account.fullName)}</strong></article>
      <article class="profile-card"><span>EMAIL ADDRESS</span><strong>${escapeHtml(account.email)}</strong></article>
      <article class="profile-card"><span>DEPARTMENT / PROGRAM</span><strong>${escapeHtml(account.department || 'Not provided')}</strong></article>
      <article class="profile-card"><span>STUDY YEAR</span><strong>${account.studyYear ? `Year ${escapeHtml(account.studyYear)}` : 'Not provided'}</strong></article>
      <article class="profile-card"><span>CONTACT NUMBER</span><strong>${escapeHtml(account.phone || 'Not provided')}</strong></article>
      <article class="profile-card"><span>ACCOUNT TYPE</span><strong>Student</strong></article>
    </div>
    <div class="student-lower">
      <section class="journey-card"><h2>Your portal</h2><p>Everything here is attached to your own account.</p><div class="journey-step"><span class="journey-step-mark">✓</span><span><b>Account registered</b><small>Your administrator created this private student profile.</small></span></div><div class="journey-step"><span class="journey-step-mark">⌑</span><span><b>Protected access</b><small>Only your signed-in account can retrieve this record.</small></span></div></section>
      <section class="ai-panel"><div class="ai-panel-head"><div><h2><span class="ai-spark" aria-hidden="true">✳</span> Nexora assistant</h2><p>Ask about your student profile or portal.</p></div><span class="ai-status">READY</span></div><div class="chat-log" id="chatLog"><div class="chat-message">Hello ${escapeHtml(account.fullName.split(' ')[0])}. Ask me about your profile or portal access.</div></div><form class="chat-input" id="chatForm"><input id="chatMessage" maxlength="1200" autocomplete="off" placeholder="Ask a question…" aria-label="Ask Nexora assistant" required><button type="submit" aria-label="Send message">↗</button></form></section>
    </div>`;
  document.querySelector('#chatForm').addEventListener('submit', sendChat);
}

async function sendChat(event) {
  event.preventDefault();
  const input = document.querySelector('#chatMessage');
  const message = input.value.trim();
  if (!message) return;
  const log = document.querySelector('#chatLog');
  const userMessage = document.createElement('div');
  userMessage.className = 'chat-message user';
  userMessage.textContent = message;
  log.append(userMessage);
  input.value = '';
  const pending = document.createElement('div');
  pending.className = 'chat-message loading-indicator';
  pending.textContent = 'Thinking…';
  log.append(pending);
  log.scrollTop = log.scrollHeight;
  try {
    const result = await api('/api/ai/chat', { method: 'POST', body: JSON.stringify({ message }) });
    pending.classList.remove('loading-indicator');
    pending.textContent = result.message;
  } catch (error) {
    pending.classList.remove('loading-indicator');
    pending.textContent = error.message;
  }
  log.scrollTop = log.scrollHeight;
}

document.querySelector('#signOutButton').addEventListener('click', async () => {
  try {
    await api('/api/auth/logout', { method: 'POST' });
  } catch (error) {
    console.warn('Sign-out request did not complete:', error.message);
  }
  activeAccount = null;
  portalView.hidden = true;
  siteView.hidden = false;
  window.scrollTo(0, 0);
  showToast('You have signed out.');
});

async function restoreSession() {
  try {
    await getCsrfToken();
    const account = await api('/api/auth/me');
    if (account?.role) await showPortal(account);
  } catch {
    siteView.hidden = false;
    portalView.hidden = true;
  }
}

const topbar = document.querySelector('#topbar');
const updateTopbar = () => topbar?.classList.toggle('scrolled', window.scrollY > 24);
window.addEventListener('scroll', updateTopbar, { passive: true });
updateTopbar();

function initParticles() {
  const canvas = document.querySelector('#particleField');
  const context = canvas?.getContext('2d');
  if (!canvas || !context || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let width = 0;
  let height = 0;
  let particles = [];
  let frame = 0;
  const resize = () => {
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(65, Math.round(width / 18));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      vx: (Math.random() - .5) * .17, vy: (Math.random() - .5) * .16,
      radius: Math.random() * 1.25 + .35
    }));
  };
  const draw = () => {
    context.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i++) {
      const point = particles[i];
      point.x += point.vx;
      point.y += point.vy;
      if (point.x < 0 || point.x > width) point.vx *= -1;
      if (point.y < 0 || point.y > height) point.vy *= -1;
      context.beginPath();
      context.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
      context.fillStyle = 'rgba(217,246,177,.58)';
      context.fill();
      for (let j = i + 1; j < particles.length; j++) {
        const other = particles[j];
        const dx = point.x - other.x;
        const dy = point.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 95) {
          context.beginPath();
          context.moveTo(point.x, point.y);
          context.lineTo(other.x, other.y);
          context.strokeStyle = `rgba(204,236,182,${(1 - distance / 95) * .16})`;
          context.lineWidth = .55;
          context.stroke();
        }
      }
    }
    frame = requestAnimationFrame(draw);
  };
  const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && !frame) frame = requestAnimationFrame(draw);
    else if (!entries[0].isIntersecting && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  resize();
  observer.observe(canvas);
  window.addEventListener('resize', resize, { passive: true });
}

initParticles();
restoreSession();
