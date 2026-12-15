const money = (n) => Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tbody = (id) => document.querySelector(`#${id} tbody`);
const empty = (cols, text) => `<tr><td colspan="${cols}">${text}</td></tr>`;

async function loadTiles() {
  const { ok, d } = await api('/api/analytics').then((r) => ({ ok: r.ok, d: r.data }));
  if (!ok) return;
  $('mg-tiles').innerHTML = `
    <div class="tile"><b>${d.total_enrolled}</b>Students enrolled</div>
    <div class="tile"><b>${d.total_staff}</b>Staff members</div>
    <div class="tile"><b>${d.staff_clocked_in}</b>Staff clocked in now</div>
    <div class="tile"><b>${d.total_classes}</b>Classes</div>
    <div class="tile"><b>${d.whole_attendance}%</b>Student attendance</div>
    <div class="tile"><b>${d.merit_score}</b>Merit score</div>`;
}

async function loadStudents() {
  const { ok, data } = await api('/api/students'); if (!ok) return;
  const host = $('t-students');
  const canManage = ['IT Admin', 'Admin'].includes(document.body.dataset.role);
  if (!data.length) { host.innerHTML = '<p>No students registered yet.</p>'; return; }
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const grades = new Map();
  data.forEach((student) => {
    const gradeName = student.grade_name || 'Unassigned';
    const className = student.class_name || 'Not allocated to a class';
    if (!grades.has(gradeName)) grades.set(gradeName, new Map());
    const classes = grades.get(gradeName);
    if (!classes.has(className)) classes.set(className, []);
    classes.get(className).push(student);
  });
  host.innerHTML = [...grades.entries()].sort(([a], [b]) => collator.compare(a, b))
    .map(([gradeName, classes], gradeIndex) => {
      const gradeCount = [...classes.values()].reduce((count, students) => count + students.length, 0);
      const classFolders = [...classes.entries()].sort(([a], [b]) => collator.compare(a, b))
        .map(([className, students]) => `<details class="student-class-folder">
          <summary>${esc(className)} <span>${students.length} student${students.length === 1 ? '' : 's'}</span></summary>
          <div class="table-wrap office-table-wrap"><table class="data-table"><thead><tr>
            <th>Photo</th><th>Student ID and Name</th><th>Gender</th><th>Registration Year</th><th>Class</th><th>Date of Birth</th><th>Parent Phone</th><th>Status</th>${canManage ? '<th>Actions</th>' : ''}
          </tr></thead><tbody>${students.map((student) => `
            <tr class="clickable" onclick="openDetail('student', ${student.id})"><td>${avatar(student.full_name, student.photo_url)}</td>
            <td>${esc(student.student_code || '—')} · ${esc(student.full_name)}</td><td>${esc(student.gender || '—')}</td><td>${esc(student.registration_year || '—')}</td><td>${esc(student.class_name || 'Not allocated')}</td><td>${esc(student.dob)}</td>
            <td>${esc(student.parent_link)}</td><td>${esc(student.status)}</td>${canManage ? `<td><button type="button" onclick="event.stopPropagation(); editStudentRecord(${student.id})">Edit</button> <button type="button" class="btn-secondary" onclick="event.stopPropagation(); deleteStudentRecord(${student.id}, ${esc(JSON.stringify(student.full_name))})">Delete</button></td>` : ''}</tr>`).join('')}</tbody></table></div>
        </details>`).join('');
      return `<details class="student-grade-folder" ${gradeIndex === 0 ? 'open' : ''}>
        <summary>${esc(gradeName)} <span>${gradeCount} student${gradeCount === 1 ? '' : 's'}</span></summary>
        <div class="student-class-folders">${classFolders}</div>
      </details>`;
    }).join('');
}

async function editStudentRecord(id) {
  const { ok, data } = await api(`/api/students/${id}`);
  if (!ok) return alert(data.message || 'Could not load student.');
  const full_name = prompt('Student full name:', data.full_name); if (full_name === null) return;
  const gender = prompt('Gender (Female, Male or Other):', data.gender || ''); if (gender === null) return;
  const registration_year = prompt('Year of registration:', data.registration_year || new Date().getFullYear()); if (registration_year === null) return;
  const dob = prompt('Date of birth (YYYY-MM-DD):', data.dob); if (dob === null) return;
  const address = prompt('Address:', data.address); if (address === null) return;
  const parent_link = prompt('Parent phone number:', data.parent_link); if (parent_link === null) return;
  const health_condition = prompt('Health information (leave blank for none):', data.health_condition || ''); if (health_condition === null) return;
  const result = await api(`/api/students/${id}`, { method: 'PUT', json: { full_name, gender, registration_year, dob, address, parent_link, health_condition, class_id: data.class_id, status: data.status } });
  alert(result.data.message || (result.ok ? 'Student updated.' : 'Could not update student.'));
  if (result.ok) loadStudents();
}

async function deleteStudentRecord(id, name) {
  if (!confirm(`Permanently delete ${name} and their attendance, behaviour and marks? This cannot be undone.`)) return;
  const { ok, data } = await api(`/api/students/${id}`, { method: 'DELETE' });
  if (!ok) return alert(data.message || 'Could not delete student.');
  loadStudents();
}
async function loadStaff() {
  const { ok, data } = await api('/api/staff'); if (!ok) return;
  const canReset = document.body.dataset.role === 'IT Admin';
  tbody('t-staff').innerHTML = data.map((u) => `
    <tr class="clickable" onclick="openDetail('staff', ${u.id})"><td>${esc(u.full_name)}</td><td>${esc(u.role)}</td>
    <td>${esc(u.position)}</td><td>${esc(u.email)}</td><td>${esc(u.phone)}</td>${canReset ? `<td><button type="button" onclick="event.stopPropagation(); resetStaffPassword(${u.id}, ${esc(JSON.stringify(u.full_name))})">Reset password</button></td>` : ''}</tr>`).join('');
}

async function resetStaffPassword(id, name) {
  const password = prompt(`Enter a temporary password for ${name}:`);
  if (password === null) return;
  const { ok, data } = await api(`/api/staff/${id}/reset-password`, { method: 'POST', json: { password } });
  alert(data.message || (ok ? 'Password reset.' : 'Could not reset the password.'));
}
async function loadAttendance() {
  const d = $('mg_att_date').value;
  const { ok, data } = await api('/api/attendance' + (d ? '?date=' + d : '')); if (!ok) return;
  tbody('t-attendance').innerHTML = data.length ? data.map((a) => `
    <tr><td>${esc(a.date)}</td><td>${esc(a.session)}</td><td>${esc(a.student_name)}</td><td>${esc(a.class_name)}</td><td>${statusBadge(a.status)}</td><td>${esc(a.confirmation_reason || '—')}</td></tr>`).join('')
    : empty(6, 'No attendance recorded for this selection.');
}
async function loadBehavior() {
  const { ok, data } = await api('/api/behavior'); if (!ok) return;
  tbody('t-behavior').innerHTML = data.length ? data.map((b) => `
    <tr><td>${esc(b.date)}</td><td>${esc(b.student_name)}</td><td>${esc(b.class_name)}</td>
    <td><span class="badge b-${b.kind}">${b.kind}</span>${b.discipline_level ? `<br>Level ${b.discipline_level}` : ''}</td>
    <td>${esc(b.misconduct_category || '—')}</td><td>${esc(b.sanction || '—')}</td>
    <td>${b.kind === 'positive' ? '+' : '-'}${b.points}</td><td>${esc(b.note)}</td><td>${esc(b.teacher)}</td></tr>`).join('') : empty(9, 'No behaviour recorded yet.');
}
async function loadStaffAtt() {
  const d = $('mg_sa_date').value;
  const { ok, data } = await api('/api/staff-attendance' + (d ? '?date=' + d : '')); if (!ok) return;
  tbody('t-staffatt').innerHTML = data.length ? data.map((r) => `
    <tr><td>${esc(r.username)}</td><td>${esc(r.role)}</td><td>${esc(r.clock_in)}</td>
    <td>${esc(r.in_location)}${r.in_map ? ` <a href="${esc(r.in_map)}" target="_blank" rel="noopener">map</a>` : ''}</td>
    <td>${esc(r.clock_out || 'Not clocked out')}</td><td>${r.hours_worked !== null ? r.hours_worked : '—'}</td></tr>`).join('')
    : empty(6, 'No staff attendance for this selection.');
}
async function loadPay() {
  const { ok, data } = await api('/api/payslips'); if (!ok) return;
  tbody('t-pay').innerHTML = data.length ? data.map((p) => `
    <tr><td>${esc(p.month)}</td><td>${esc(p.staff_name)}</td><td>${money(p.basic_salary)}</td><td>${money(p.allowances)}</td>
    <td>${money(p.deductions)}</td><td><strong>${money(p.net_pay)}</strong></td><td><a href="/payslip/${p.id}" target="_blank">View</a></td></tr>`).join('')
    : empty(7, 'No payslips yet.');
}
async function loadExams() {
  const { ok, data } = await api('/api/exams'); if (!ok) return;
  tbody('t-exams').innerHTML = data.length ? data.map((e) => `
    <tr><td>${esc(e.exam_date)}</td><td>${esc(e.start_time)}-${esc(e.end_time)}</td><td>${esc(e.class_name)}</td>
    <td>${esc(e.subject_name)}</td><td>${esc(e.title)}</td><td>${esc(e.venue)}</td></tr>`).join('') : empty(6, 'No exams scheduled.');
}

document.addEventListener('DOMContentLoaded', () => {
  $('mg_att_date').value = today(); $('mg_sa_date').value = today();
  loadTiles(); loadStudents(); loadStaff(); loadAttendance(); loadBehavior();
  loadStaffAtt();
  if ($('t-pay')) loadPay();
  loadExams(); loadEvents();
  if ($('principal-comment-form')) {
    api('/api/staff-directory').then(({ ok, data }) => {
      if (!ok) return say('principal-comment-status', 'Could not load the staff list.', false);
      const principals = data.filter((staff) => staff.role === 'Principal');
      setOptions('comment-principal', principals, (staff) => staff.id, (staff) => staff.username);
      if (!principals.length) say('principal-comment-status', 'No Principal account is registered yet.', false);
    });
    $('principal-comment-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const { ok, data } = await api('/api/messages', { method: 'POST', json: {
        recipient_id: $('comment-principal').value, subject: $('comment-subject').value,
        body: $('comment-body').value,
      }});
      say('principal-comment-status', data.message, ok);
      if (ok) event.target.reset();
    });
  }
  if ($('mg-class-allocations')) loadManagementAllocations();
  const hrForm = $('mg-hr-form');
  if (hrForm) hrForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await api('/api/staff', { method: 'POST', json: {
      full_name: $('mg_hr_name').value, role: 'HR', position: 'HR', email: $('mg_hr_email').value,
      phone: $('mg_hr_phone').value, username: $('mg_hr_username').value, password: $('mg_hr_password').value,
    }});
    say('mg-hr-message', data.message, ok);
    if (ok) e.target.reset();
  });
  if ($('privacy-parent-attendance')) { loadPrivacySettings(); loadSecuritySettings(); loadGpsSettings(); }
  if ($('parent-account-select')) loadParentAccounts();
});

async function loadManagementAllocations() {
  const [classes, assignments] = await Promise.all([api('/api/classes'), api('/api/teacher-assignments')]);
  if (classes.ok) tbody('mg-class-allocations').innerHTML = classes.data.length ? classes.data.map((room) =>
    `<tr><td>${esc(room.grade_name)}</td><td>${esc(room.class_name)}</td><td>${room.student_count}</td><td>${esc(room.teacher_name || 'Not assigned')}</td></tr>`).join('') : empty(4, 'No classes found.');
  if (assignments.ok) tbody('mg-subject-allocations').innerHTML = assignments.data.length ? assignments.data.map((row) =>
    `<tr><td>${esc(row.class_name)}</td><td>${esc(row.school_section)}</td><td>${esc(row.subject_name)}</td><td>${esc(row.teacher_name)}</td></tr>`).join('') : empty(4, 'No subject teacher allocations found.');
}

async function loadWeeklyReview() {
  const { ok, data } = await api('/api/analytics/weekly');
  if (!ok) return;
  const att = data.attendance;
  $('weekly-review').innerHTML = `
    <div class="tile"><b>${esc(data.start_date)} – ${esc(data.end_date)}</b>Review period</div>
    <div class="tile"><b>${data.attendance_records}</b>Attendance entries</div>
    <div class="tile"><b>${att.present}</b>Present</div><div class="tile"><b>${att.pending_absent + att.pending_late}</b>Awaiting confirmation</div>
    <div class="tile"><b>${att.authorized_absent + att.unauthorized_absent}</b>Confirmed absences</div>
    <div class="tile"><b>${data.marks_entered}</b>Marks entered</div><div class="tile"><b>${data.staff_clock_ins}</b>Staff clock-ins</div>`;
}

async function loadPrivacySettings() {
  const { ok, data } = await api('/api/system/privacy');
  if (!ok) return;
  $('privacy-parent-attendance').checked = data.parent_attendance;
  $('privacy-parent-results').checked = data.parent_results;
}

async function loadParentAccounts() {
  const select = $('parent-account-select');
  const {ok, data} = await api('/api/system/parent-accounts');
  if (!ok) { select.innerHTML = '<option value="">Could not load parent accounts</option>'; return; }
  select.innerHTML = data.length ? '<option value="">Choose a parent account</option>' + data.map((parent) =>
    `<option value="${parent.id}">${esc(parent.full_name)}${parent.email ? ` · ${esc(parent.email)}` : ''}${parent.phone ? ` · ${esc(parent.phone)}` : ''}</option>`).join('')
    : '<option value="">No parent accounts found</option>';
}

async function resetParentAccountPassword() {
  const id = $('parent-account-select').value;
  const password = $('parent-reset-password').value;
  if (!id || !password) return say('parent-password-reset-message', 'Choose a parent and enter a temporary password.', false);
  const {ok, data} = await api(`/api/staff/${id}/reset-password`, {method:'POST', json:{password}});
  say('parent-password-reset-message', data.message || (ok ? 'Parent password reset.' : 'Could not reset password.'), ok);
  if (ok) $('parent-reset-password').value = '';
}

async function savePrivacySettings() {
  const { ok, data } = await api('/api/system/privacy', { method: 'PUT', json: {
    parent_attendance: $('privacy-parent-attendance').checked,
    parent_results: $('privacy-parent-results').checked,
  }});
  if (!ok) return say('privacy-message', data.message || 'Could not save privacy settings.', false);
  const security = await api('/api/system/security', { method: 'PUT', json: {
    strong_passwords: $('security-strong-passwords').checked,
  }});
  say('privacy-message', security.data.message || 'Security and privacy settings saved.', security.ok);
}
async function loadSecuritySettings() {
  const { ok, data } = await api('/api/system/security');
  if (ok) $('security-strong-passwords').checked = data.strong_passwords;
}

async function loadGpsSettings() {
  const { ok, data } = await api('/api/system/gps');
  if (!ok) return;
  $('gps-enabled').checked = data.gps_enabled;
  $('gps-lat').value = data.gps_lat;
  $('gps-lng').value = data.gps_lng;
  $('gps-radius').value = data.gps_radius_m;
}

async function saveGpsSettings() {
  const { ok, data } = await api('/api/system/gps', { method: 'PUT', json: {
    gps_enabled: $('gps-enabled').checked, gps_lat: $('gps-lat').value,
    gps_lng: $('gps-lng').value, gps_radius_m: $('gps-radius').value,
  }});
  say('gps-message', data.message || (ok ? 'GPS settings saved.' : 'Could not save GPS settings.'), ok);
}
async function useCurrentSchoolLocation() {
  try {
    const coords = await getPosition();
    $('gps-lat').value = coords.latitude.toFixed(7);
    $('gps-lng').value = coords.longitude.toFixed(7);
    say('gps-message', `Current location captured (accuracy about ${Math.round(coords.accuracy)} m). Check the radius, then save GPS settings.`, true);
  } catch (err) {
    say('gps-message', err.message, false);
  }
}
document.addEventListener('clockchanged', () => { loadTiles(); loadStaffAtt(); });
