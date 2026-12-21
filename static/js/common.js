// Shared helpers used by every page: API calls, escaping, clock widget, search, profile popup.

const $ = (id) => document.getElementById(id);

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

async function api(url, { method = 'GET', json, form } = {}) {
  const init = { method, headers: {} };
  if (json !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(json);
  }
  if (form) init.body = form;
  let res;
  try {
    res = await fetch(url, init);
  } catch (e) {
    return { ok: false, status: 0, data: { message: 'Cannot reach the server.' } };
  }
  if (res.status === 401 && !url.includes('/api/login')) {
    window.location.href = '/login';
  }
  let data = {};
  try { data = await res.json(); } catch (e) { /* not JSON */ }
  return { ok: res.ok, status: res.status, data };
}

function say(id, message, ok = true) {
  const el = $(id);
  if (!el) return;
  el.textContent = message || '';
  el.className = 'msg ' + (ok ? 'ok' : 'err');
}

function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function setOptions(selectId, items, valueFn, labelFn) {
  const select = $(selectId);
  if (!select) return;
  const first = select.options.length ? select.options[0].outerHTML : '';
  select.innerHTML = first + items.map((i) => `<option value="${esc(valueFn(i))}">${esc(labelFn(i))}</option>`).join('');
}

function initials(name) {
  return String(name || '?').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

function avatar(name, photoUrl, cls = '') {
  return photoUrl
    ? `<img class="avatar ${cls}" src="${esc(photoUrl)}" alt="">`
    : `<span class="avatar ${cls}">${esc(initials(name))}</span>`;
}

const STATUS_LABELS = {
  present: 'Present', late: 'Late', pending_late: 'Late (awaiting admin confirmation)',
  pending_absent: 'Absent (awaiting admin confirmation)',
  authorized_absent: 'Authorised absent', unauthorized_absent: 'Unauthorised absent',
};
function statusBadge(s) {
  return s ? `<span class="badge b-${esc(s)}">${esc(STATUS_LABELS[s] || s)}</span>` : '<span class="badge b-na">Not marked</span>';
}

async function logout() {
  await api('/api/logout', { method: 'POST' });
  window.location.href = '/login';
}

function initTabs() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      $(btn.dataset.tab).classList.add('active');
      document.dispatchEvent(new CustomEvent('tabshown', { detail: btn.dataset.tab }));
    });
  });
  const openLinkedTab = () => {
    const tabId = location.hash.slice(1);
    if (!tabId) return;
    const button = Array.from(document.querySelectorAll('.tab-btn'))
      .find((item) => item.dataset.tab === tabId);
    if (button) button.click();
  };
  openLinkedTab();
  window.addEventListener('hashchange', openLinkedTab);
}

// ------------------------------------------------------------ GPS clock
function getPositionAttempt(options) {
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(
    (p) => resolve(p.coords), (e) => reject(e), options));
}

async function getPosition() {
  if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    throw new Error('Your browser blocks GPS on this insecure connection. Open the school system using HTTPS, then allow location access.');
  }
  if (!navigator.geolocation) throw new Error('This browser does not support location. Try an up-to-date browser on a phone or laptop.');
  try {
    return await getPositionAttempt({enableHighAccuracy:false, timeout:20000, maximumAge:30000});
  } catch (e) {
    if (e.code === 1) throw new Error('Location permission was denied. Allow location for this site in your browser settings and try again.');
    try {
      return await getPositionAttempt({enableHighAccuracy:true, timeout:25000, maximumAge:0});
    } catch (retry) {
      const reasons = {
        1: 'Location permission was denied. Allow location for this site in your browser settings and try again.',
        2: 'Your position is unavailable. Turn on device location services and try outdoors or near a window.',
        3: 'Getting your location took too long. Keep location services on and try again.',
      };
      throw new Error(reasons[retry.code] || 'Could not get your location. Check your browser and device location settings.');
    }
  }
}

function flashClock(message, ok) {
  const el = $('clock-msg');
  el.textContent = message;
  el.className = ok ? 'ok' : 'err';
  clearTimeout(flashClock.t);
  flashClock.t = setTimeout(() => { el.className = ''; }, 6000);
}

async function refreshClockState() {
  if (!$('clock-widget')) return;
  const { ok, data } = await api('/api/staff/clock/status');
  if (!ok) {
    $('btn-clock-in').disabled = false;
    $('btn-clock-out').disabled = false;
    $('clock-state').textContent = 'Status unavailable';
    return;
  }
  $('btn-clock-in').disabled = data.clocked_in;
  $('btn-clock-out').disabled = !data.clocked_in;
  $('clock-state').textContent = data.clocked_in ? `In since ${data.since}` : 'Not clocked in';
}

async function clockAction(direction) {
  const btn = $(direction === 'in' ? 'btn-clock-in' : 'btn-clock-out');
  btn.disabled = true;
  $('clock-state').textContent = 'Getting GPS…';
  try {
    const pos = await getPosition();
    const { ok, data } = await api(`/api/staff/clock-${direction}`, {
      method: 'POST', json: { lat: pos.latitude, lng: pos.longitude, accuracy: pos.accuracy },
    });
    flashClock(data.message || (ok ? 'Location recorded.' : 'Clock action could not be saved.'), ok);
  } catch (err) {
    flashClock(err.message, false);
  }
  await refreshClockState();
  document.dispatchEvent(new CustomEvent('clockchanged'));
}

// ----------------------------------------------------- unread messages
async function refreshUnread() {
  const badge = $('unread-badge');
  if (!badge) return;
  const { ok, data } = await api('/api/messages/unread-count');
  badge.innerHTML = ok && data.unread ? `<span class="unread-dot">${data.unread}</span>` : '';
}

// -------------------------------------------------------------- search
function attachSearch(inputId, resultsId) {
  const input = $(inputId), box = $(resultsId);
  if (!input || !box) return;
  let timer;

  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) { box.classList.remove('open'); return; }
    timer = setTimeout(async () => {
      const { ok, data } = await api('/api/search?q=' + encodeURIComponent(q));
      if (!ok) return;
      let html = '';
      if (data.students.length) {
        html += '<div class="grp">Students</div>' + data.students.map((s) => `
          <div class="hit" onclick="openDetail('student', ${s.id}); closeSearch()">
            ${avatar(s.full_name, s.photo_url)}
            <div>${esc(s.full_name)}<small>${esc(s.class_name)} · parent: ${esc(s.parent_link)}</small></div>
          </div>`).join('');
      }
      if (data.staff.length) {
        html += '<div class="grp">Staff</div>' + data.staff.map((s) => `
          <div class="hit" onclick="openDetail('staff', ${s.id}); closeSearch()">
            ${avatar(s.full_name)}
            <div>${esc(s.full_name)}<small>${esc(s.role)}${s.position ? ' · ' + esc(s.position) : ''}</small></div>
          </div>`).join('');
      }
      box.innerHTML = html || '<div class="none">No matches found.</div>';
      box.classList.add('open');
    }, 250);
  });

  document.addEventListener('click', (e) => {
    if (!box.contains(e.target) && e.target !== input) box.classList.remove('open');
  });
}
function closeSearch() {
  document.querySelectorAll('.search-results').forEach((b) => b.classList.remove('open'));
}

// ------------------------------------------------------ profile popup
function closeDetail() { $('detail-modal').classList.remove('open'); }

function reportTable(report) {
  if (report.is_senior) {
    const subjects = report.cgpa_subjects || [];
    const rows = subjects.length ? subjects.map((subject) => `<tr><td>${esc(subject.subject_name)}</td>
      <td>${subject.average_score === null ? 'Awaiting marks' : subject.average_score + '%'}</td>
      <td>${esc(subject.grade_letter)}</td><td>${subject.grade_points === null ? '—' : Number(subject.grade_points).toFixed(1)}</td></tr>`).join('')
      : '<tr><td colspan="4">No subjects are allocated to this student’s class yet.</td></tr>';
    const pending = report.cgpa_assigned_subject_count - report.cgpa_marked_subject_count;
    const label = report.cgpa_label === 'Term GPA'
      ? (report.term_gpa_complete ? 'Term GPA' : 'Provisional Term GPA')
      : report.cgpa_label === 'Cumulative GPA (CGPA)'
        ? (report.cgpa_complete ? 'Cumulative GPA (CGPA)' : 'Provisional Cumulative GPA')
        : (report.cgpa_complete ? 'CGPA' : 'Provisional CGPA');
    return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Senior School subject</th><th>Average mark</th><th>Grade</th><th>Grade points</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p style="margin-top:6px"><strong>${label}: ${report.cgpa === null ? 'Not available' : Number(report.cgpa).toFixed(2) + ' / 4.00'}</strong>
      · ${report.cgpa_marked_subject_count} of ${report.cgpa_assigned_subject_count} allocated subjects have marks${pending ? ` · ${pending} subject(s) awaiting marks` : ''}</p>
      <p><small>Senior GPA = total quality points ÷ total course credits, using the saved A1–F9 grade points. Subjects count as one equal credit until course credits are set; CGPA includes all three terms and requires marks for every allocated subject.</small></p>`;
  }
  if (!report.subjects.length) return '<p>No marks recorded yet.</p>';
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Subject</th><th>Type</th><th>Title</th><th>Term</th><th>Score</th><th>Grade</th></tr></thead><tbody>
    ${report.subjects.map((r) => `<tr><td>${esc(r.subject_name)}</td><td>${esc(r.assessment_type)}</td><td>${esc(r.title)}</td><td>${esc(r.term)}</td><td>${r.score}</td><td>${esc(r.grade_letter)}</td></tr>`).join('')}
  </tbody></table></div>
  <p style="margin-top:6px"><strong>${report.aggregate_label === 'Overall average' ? 'Average' : esc(report.aggregate_label)}: ${report.aggregate !== null ? report.aggregate : report.average + '%'} ${report.aggregate !== null ? 'points' : '(' + esc(report.overall_grade) + ')'}</strong>
  ${report.aggregate_label !== 'Overall average' && !report.aggregate_complete ? ' · Mark all four core subjects and two other subjects to calculate aggregate' : ''}
  ${report.assignment_average !== null ? ` · Assignments ${report.assignment_average}%` : ''}
  ${report.exam_average !== null ? ` · Exams ${report.exam_average}%` : ''}</p>`;
}

async function openDetail(type, id) {
  const body = $('detail-body');
  body.innerHTML = '<p>Loading…</p>';
  $('detail-modal').classList.add('open');
  const { ok, data } = await api(`/api/${type === 'student' ? 'students' : 'staff'}/${id}`);
  if (!ok) { body.innerHTML = `<p class="msg err">${esc(data.message || 'Could not load details.')}</p>`; return; }

  if (type === 'student') {
    const a = data.attendance, b = data.behavior;
    body.innerHTML = `
      <div class="detail-head">${avatar(data.full_name, data.photo_url, 'lg')}
        <div><h3>${esc(data.full_name)}</h3><div>${esc(data.class_name || 'No class allocated')}${data.grade_name ? ' · ' + esc(data.grade_name) : ''}</div>
        <div style="color:var(--text-muted)">Status: ${esc(data.status)}</div></div></div>
      <dl class="detail-grid">
        <dt>Date of birth</dt><dd>${esc(data.dob)}</dd>
        <dt>Address</dt><dd>${esc(data.address)}</dd>
        <dt>Health</dt><dd>${esc(data.health_condition || 'None recorded')}</dd>
        <dt>Parent contact</dt><dd>${esc(data.parent_link)}</dd>
        <dt>Class teacher</dt><dd>${esc(data.class_teacher || '—')}</dd>
        <dt>Attendance</dt><dd>${a.attendance_pct === null ? 'No records yet' : a.attendance_pct + '% of ' + a.total_days + ' days'}</dd>
        <dt>Behaviour</dt><dd><span class="badge b-positive">+${b.positive}</span> <span class="badge b-negative">-${b.negative}</span></dd>
      </dl>
      <h4>Marks</h4>${reportTable(data.report)}`;
  } else {
    body.innerHTML = `
      <div class="detail-head">${avatar(data.full_name, null, 'lg')}
        <div><h3>${esc(data.full_name)}</h3><div>${esc(data.role)}${data.position ? ' · ' + esc(data.position) : ''}</div></div></div>
      <dl class="detail-grid">
        <dt>Username</dt><dd>${esc(data.username)}</dd>
        <dt>Email</dt><dd>${esc(data.email)}</dd>
        <dt>Phone</dt><dd>${esc(data.phone || '—')}</dd>
        <dt>Base salary</dt><dd>${data.base_salary != null ? Number(data.base_salary).toLocaleString() : '—'}</dd>
        <dt>Joined</dt><dd>${esc(data.joined || '—')}</dd>
        <dt>Payslips issued</dt><dd>${data.payslip_count}</dd>
      </dl>
      <h4>Recent attendance</h4>
      ${data.recent_attendance.length ? `<table class="data-table"><thead><tr><th>Clock in</th><th>Clock out</th></tr></thead><tbody>
        ${data.recent_attendance.map((r) => `<tr><td>${esc(r.clock_in)}</td><td>${esc(r.clock_out || 'Not clocked out')}</td></tr>`).join('')}
      </tbody></table>` : '<p>No attendance recorded.</p>'}`;
  }
}

// -------------------------------------------------------------- events
async function loadEvents(targetId = 'calendar-list') {
  const { ok, data } = await api('/api/events');
  const el = $(targetId);
  if (!ok || !el) return;
  const canManage = ['Admin', 'Principal', 'IT Admin'].includes(document.body.dataset.role);
  el.innerHTML = data.length
    ? data.map((e) => `<article class="card"><strong>${esc(e.title)}</strong> (${esc(e.event_date)}): ${esc(e.description)}${e.image_url ? `<p><img src="${esc(e.image_url)}" alt="${esc(e.title)} notice image" style="max-width:100%;max-height:260px"></p>` : ''}${canManage ? `<p><button type="button" onclick="editCalendarEvent(${e.id}, ${esc(JSON.stringify(e.title))}, ${esc(JSON.stringify(e.event_date))}, ${esc(JSON.stringify(e.description || ''))})">Edit</button> <button type="button" class="btn-secondary" onclick="deleteCalendarEvent(${e.id})">Delete</button></p>` : ''}</article>`).join('')
    : '<p>No events scheduled.</p>';
}

async function editCalendarEvent(id, oldTitle, oldDate, oldDescription) {
  const title = prompt('Event title:', oldTitle); if (title === null) return;
  const event_date = prompt('Event date (YYYY-MM-DD):', oldDate); if (event_date === null) return;
  const description = prompt('Event information:', oldDescription); if (description === null) return;
  const { ok, data } = await api(`/api/events/${id}`, { method: 'PUT', json: { title, event_date, description } });
  if (!ok) alert(data.message || 'Could not update event.');
  if (ok) loadEvents();
}

async function deleteCalendarEvent(id) {
  if (!confirm('Delete this event notice?')) return;
  const { ok, data } = await api(`/api/events/${id}`, { method: 'DELETE' });
  if (!ok) alert(data.message || 'Could not delete event.');
  if (ok) loadEvents();
}

// ----------------------------------------------------------------
// Responsive sidebar navigation
// ----------------------------------------------------------------
function initResponsiveNavigation() {
  const sidebar = document.getElementById('main-sidebar');
  const toggle = document.getElementById('sidebar-toggle');
  const backdrop = document.getElementById('sidebar-backdrop');

  if (!sidebar || !toggle || !backdrop) return;

  function openSidebar() {
    sidebar.classList.add('is-open');
    backdrop.classList.add('is-visible');
    document.body.classList.add('sidebar-open');

    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close navigation menu');
    toggle.setAttribute('title', 'Close navigation');
  }

  function closeSidebar() {
    sidebar.classList.remove('is-open');
    backdrop.classList.remove('is-visible');
    document.body.classList.remove('sidebar-open');

    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation menu');
    toggle.setAttribute('title', 'Open navigation');
  }

  toggle.addEventListener('click', () => {
    if (sidebar.classList.contains('is-open')) {
      closeSidebar();
    } else {
      openSidebar();
    }
  });

  backdrop.addEventListener('click', closeSidebar);

  sidebar.querySelectorAll('a.nav-btn').forEach((link) => {
    link.addEventListener('click', closeSidebar);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeSidebar();
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) closeSidebar();
  });
}
// ---------------------------------------------------------------- boot
document.addEventListener('DOMContentLoaded', () => {
  initResponsiveNavigation();
  attachSearch('global-search', 'global-search-results');
  attachSearch('overview-search', 'overview-search-results');
  initTabs();
  refreshClockState();
  refreshUnread();
});


// ---------------------------------------------------------------- terms
// Terms are saved as "Term 1 2026", "Term 2 2026", "Term 3 2026" (the report-card GPA code reads that form)
// but people see "First Term 2026", "Second Term 2026", "Third Term 2026".
const TERM_NAMES = { 1: 'First Term', 2: 'Second Term', 3: 'Third Term' };

function termLabel(value) {
  const m = /^term\s*([123])\s*(\d{4})?$/i.exec(String(value || '').trim());
  return m ? `${TERM_NAMES[m[1]]}${m[2] ? ' ' + m[2] : ''}` : String(value || '');
}

// Turns a <select id="..."> into a term chooser: First/Second/Third Term for this year and last year,
// plus any older term names that already have marks. blank = text of an empty first option (or null for none).
async function fillTermSelect(selectId, blank = null) {
  const select = $(selectId);
  if (!select) return;
  const year = new Date().getFullYear();
  const values = [];
  [year, year - 1].forEach((y) => [1, 2, 3].forEach((n) => values.push(`Term ${n} ${y}`)));
  const { ok, data } = await api('/api/terms');
  if (ok) data.forEach((t) => { if (!values.includes(t)) values.push(t); });
  const keep = select.value;
  select.innerHTML = (blank !== null ? `<option value="">${esc(blank)}</option>` : '<option value="">Choose term…</option>')
    + values.map((v) => `<option value="${esc(v)}">${esc(termLabel(v))}</option>`).join('');
  select.value = keep;
}
