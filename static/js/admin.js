async function loadClassOptions() {
  const { ok, data } = await api('/api/classes');
  if (ok) setOptions('s_class_id', data, (c) => c.id, (c) => `${c.class_name} (${c.grade_name})`);
}

async function loadStudentTable() {
  const { ok, data } = await api('/api/students');
  const host = document.querySelector('#students-table');
  if (!ok) return;
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const groups = new Map();
  data.forEach((student) => {
    const grade = student.grade_name || 'Unassigned';
    const className = student.class_name || 'Not allocated to a class';
    if (!groups.has(grade)) groups.set(grade, new Map());
    const classes = groups.get(grade);
    if (!classes.has(className)) classes.set(className, []);
    classes.get(className).push(student);
  });
  const studentRows = (students) => students.map((s) => `
    <tr>
      <td>${avatar(s.full_name, s.photo_url)}</td>
      <td>${esc(s.student_code || '—')}</td>
      <td><a href="#" onclick="openDetail('student', ${s.id}); return false;">${esc(s.full_name)}</a></td>
      <td>${esc(s.gender || '—')}</td>
      <td>${esc(s.class_name || 'Not allocated')}</td><td>${s.kunda ? `<span class="kunda-color-chip kunda-chip-${({'Fort Bullen':'fort-bullen','Kachikally':'kachikally','Sannementereng':'sannementereng','Folonko':'folonko'})[s.kunda] || ''}">${esc(s.kunda)}</span>` : '—'}</td>
      <td>${esc(s.parent_link)}</td>
      <td><input type="file" accept="image/png,image/jpeg,image/webp" onchange="changePhoto(${s.id}, this)"></td>
      <td><button type="button" onclick="editStudent(${s.id})">Edit</button> <button type="button" class="btn-danger" onclick="deleteStudent(${s.id}, ${esc(JSON.stringify(s.full_name))})">Delete</button></td>
    </tr>`).join('');
  host.innerHTML = data.length ? [...groups.entries()]
    .sort(([a], [b]) => collator.compare(a, b))
    .map(([grade, classes], gradeIndex) => {
      const gradeCount = [...classes.values()].reduce((sum, students) => sum + students.length, 0);
      const classFolders = [...classes.entries()].sort(([a], [b]) => collator.compare(a, b)).map(([className, students]) => `
        <details class="student-class-folder">
          <summary>${esc(className)} <span>${students.length} student${students.length === 1 ? '' : 's'}</span></summary>
          <div class="table-wrap office-table-wrap"><table class="data-table"><thead><tr>
            <th>Photo</th><th>Student ID</th><th>Name</th><th>Gender</th><th>Class</th><th>Kunda</th><th>Parent phone</th><th>Change photo</th><th>Actions</th>
          </tr></thead><tbody>${studentRows(students)}</tbody></table></div>
        </details>`).join('');
      return `<details class="student-grade-folder" ${gradeIndex === 0 ? 'open' : ''}>
        <summary>${esc(grade)} <span>${gradeCount} student${gradeCount === 1 ? '' : 's'}</span></summary>
        <div class="student-class-folders">${classFolders}</div>
      </details>`;
    }).join('') : '<p>No students registered yet.</p>';
}

async function editStudent(id) {
  const { ok, data } = await api(`/api/students/${id}`);
  if (!ok) { say('student-message', data.message, false); return; }
  const full_name = prompt('Student name:', data.full_name); if (full_name === null) return;
  const gender = prompt('Gender (Female, Male or Other):', data.gender || ''); if (gender === null) return;
  const registration_year = prompt('Year of registration:', data.registration_year || new Date().getFullYear()); if (registration_year === null) return;
  const dob = prompt('Date of birth (YYYY-MM-DD):', data.dob); if (dob === null) return;
  const address = prompt('Home address:', data.address); if (address === null) return;
  const parent_link = prompt('Parent / guardian phone or email:', data.parent_link); if (parent_link === null) return;
  const kunda = prompt('Kunda (Fort Bullen, Kachikally, Sannementereng, or Folonko):', data.kunda || ''); if (kunda === null) return;
  const { ok: saved, data: result } = await api(`/api/students/${id}`, { method: 'PUT', json: {
    full_name, gender, registration_year, dob, address, parent_link, health_condition: data.health_condition || '',
    class_id: data.class_id, status: data.status, kunda,
  }});
  say('student-message', result.message, saved);
  if (saved) loadStudentTable();
}

async function deleteStudent(id, name) {
  if (!confirm(`Delete ${name} and their attendance, behaviour records and marks?`)) return;
  const { ok, data } = await api(`/api/students/${id}`, { method: 'DELETE' });
  say('student-message', data.message, ok);
  if (ok) loadStudentTable();
}

async function changePhoto(id, input) {
  if (!input.files.length) return;
  const form = new FormData();
  form.append('photo', input.files[0]);
  const { ok, data } = await api(`/api/students/${id}/photo`, { method: 'POST', form });
  say('student-message', data.message, ok);
  if (ok) loadStudentTable();
}

async function loadStaffTable() {
  const { ok, data } = await api('/api/staff');
  const tbody = document.querySelector('#staff-table tbody');
  if (!ok) return;
  tbody.innerHTML = data.length ? data.map((u) => `
    <tr class="clickable" onclick="openDetail('staff', ${u.id})">
      <td>${esc(u.full_name)}</td><td>${esc(u.role)}</td><td>${esc(u.position)}</td>
      <td>${esc(u.email)}</td><td>${esc(u.phone)}</td></tr>`).join('') : '<tr><td colspan="5">No staff yet.</td></tr>';
}

document.addEventListener('DOMContentLoaded', () => {
  $('s_registration_year').value = new Date().getFullYear();
  loadClassOptions(); loadStudentTable(); loadPendingAbsences();

  $('s_photo').addEventListener('change', (e) => {
    const img = $('s_photo_preview'), file = e.target.files[0];
    if (!file) { img.style.display = 'none'; return; }
    img.src = URL.createObjectURL(file);
    img.style.display = 'block';
  });

  $('student-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = new FormData();
    form.append('full_name', $('s_full_name').value);
    form.append('gender', $('s_gender').value);
    form.append('registration_year', $('s_registration_year').value);
    form.append('dob', $('s_dob').value);
    form.append('address', $('s_address').value);
    form.append('health_condition', $('s_health').value);
    form.append('parent_link', $('s_parent').value);
    form.append('class_id', $('s_class_id').value);
    form.append('kunda', $('s_kunda').value);
    if ($('s_photo').files.length) form.append('photo', $('s_photo').files[0]);
    const { ok, data } = await api('/api/students', { method: 'POST', form });
    say('student-message', data.message, ok);
    if (ok) { e.target.reset(); $('s_registration_year').value = new Date().getFullYear(); $('s_photo_preview').style.display = 'none'; loadStudentTable(); }
  });

});

async function confirmAbsence(id, authorized, reason) {
  const { ok, data } = await api(`/api/attendance/${id}/confirm`, { method: 'POST', json: { authorized, reason } });
  say('attendance-message', data.message, ok);
  if (ok) loadPendingAbsences();
}

async function confirmLate(id) {
  const reason = document.querySelector(`#late-reason-${id}`).value;
  const { ok, data } = await api(`/api/attendance/${id}/confirm`, { method: 'POST', json: { reason, outcome: 'late' } });
  say('attendance-message', data.message, ok);
  if (ok) loadPendingAbsences();
}

async function loadPendingAbsences() {
  const { ok, data } = await api('/api/attendance/pending');
  if (!ok) return;
  document.querySelector('#pending-attendance-table tbody').innerHTML = data.length ? data.map((a) => `
    <tr><td>${esc(a.date)}</td><td>${esc(a.session)}</td><td>${esc(a.student_name)}</td><td>${esc(a.class_name)}</td>
    <td>${esc(a.class_teacher)}</td><td><strong>${a.status === 'pending_late' ? 'Late awaiting confirmation' : 'Absent awaiting confirmation'}</strong>
      <div class="attendance-confirm-options">
        <section class="attendance-confirm-option"><b>Confirm as late</b>
          <select id="late-reason-${a.id}"><option value="">Select lateness reason…</option><option>Transport delay</option><option>Medical appointment</option><option>Other</option></select>
          <button class="btn-accent" type="button" onclick="confirmLate(${a.id})">Confirm late</button>
        </section>
        ${a.status === 'pending_absent' ? `<section class="attendance-confirm-option"><b>Confirm as absent</b>
          <select id="absence-reason-${a.id}"><option value="">Select absence reason…</option><option>Sick</option><option>Funeral</option><option>Left school before time</option><option>Stayed home without informing school</option><option>Other</option></select>
          <span><button class="btn-accent" type="button" onclick="confirmAbsence(${a.id}, true, document.querySelector('#absence-reason-${a.id}').value)">Authorized absent</button>
          <button class="btn-danger" type="button" onclick="confirmAbsence(${a.id}, false, document.querySelector('#absence-reason-${a.id}').value)">Unauthorized absent</button></span>
        </section>` : ''}
      </div></td></tr>`).join('')
    : '<tr><td colspan="6">No attendance items are waiting for confirmation.</td></tr>';
}
