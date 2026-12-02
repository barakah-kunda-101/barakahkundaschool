let ROSTER = [];

const MISCONDUCT_RULES = {
  1: {categories:['Lateness','Talking in class','Missing homework','Minor uniform issue','Other Level 1'], sanctions:['Sent home after 8:15','Verbal warning','Behaviour log note','Counselling','Confiscate item for one week','Permanent seizure after repeated use'], guidance:'Minor misconduct. Students arriving after 8:15 are sent home. Other responses include a verbal warning, behaviour log note, counselling, confiscation for one week, or permanent seizure after repeated use.'},
  2: {categories:['Disrespect to staff','Vulgar language','Repeated lateness','Truancy','Minor vandalism','Other Level 2'], sanctions:['Written warning','Detention','Notify parent','Loss of privileges','Restorative justice'], guidance:'Moderate misconduct. Consider a written warning, detention, parent notification, loss of privileges, or restorative justice.'},
  3: {categories:['Bullying','Fighting','Cheating','Defiance','Misuse of technology','Other Level 3'], sanctions:['Two-day internal suspension + parent meeting before return + counselling','Two-day external suspension + parent meeting before return + counselling','Longer suspension if a student is hurt + parent meeting before return + counselling'], guidance:'Serious misconduct. Fighting in or outside school requires a two-day internal or external suspension; longer if a student is hurt, followed by a parent meeting before return and counselling.'},
  4: {categories:['Possession of drugs or weapons','Theft','Major vandalism','Endangering others','Other Level 4'], sanctions:['Temporary exclusion','Permanent exclusion','Refer to school board of trustees'], guidance:'Severe misconduct. Sanctions may include temporary or permanent exclusion and referral to the school board of trustees.'}
};

let LAST_ATTENDANCE_REPORT = null;

function updateMisconductOptions() {
  const rule = MISCONDUCT_RULES[$('bh_level').value];
  $('bh_category').innerHTML = '<option value="">Choose category…</option>' + (rule ? rule.categories.map((x) => `<option>${esc(x)}</option>`).join('') : '');
  $('bh-sanction-guidance').textContent = rule ? rule.guidance : 'Choose a level to see the school\'s sanctions.';
  updateSanctionOptions();
}

function updateSanctionOptions() {
  const rule = MISCONDUCT_RULES[$('bh_level').value];
  let sanctions = rule ? rule.sanctions : [];
  if ($('bh_level').value === '3' && $('bh_category').value !== 'Fighting') {
    sanctions = ['Parent meeting', 'Counselling', 'Disciplinary review'];
  }
  $('bh_sanction').innerHTML = '<option value="">Choose a sanction…</option>' + sanctions.map((x) => `<option>${esc(x)}</option>`).join('');
}

async function initClasses() {
  const { ok, data } = await api('/api/teacher/classes');
  if (!ok) return;
  if (!data.length && document.body.dataset.role === 'Teacher') $('no-class-note').style.display = 'block';
  const attendanceClasses = document.body.dataset.role === 'Admin' ? data : data.filter((c) => c.is_class_teacher);
  setOptions('att_class', attendanceClasses, (c) => c.id, (c) => `${c.class_name} (${c.grade_name}, ${c.student_count} students · ${c.class_teacher})`);
  setOptions('weekly_att_class', attendanceClasses, (c) => c.id, (c) => `${c.class_name} (${c.grade_name})`);
  setOptions('report_class', attendanceClasses, (c) => c.id, (c) => `${c.class_name} (${c.grade_name})`);
  ['bh_class', 'mk_class'].forEach((id) =>
    setOptions(id, data, (c) => c.id, (c) => `${c.class_name} (${c.grade_name}, ${c.student_count} students · ${c.class_teacher})`));
  // Only one class? Pre-select it everywhere.
  if (data.length === 1) {
    ['bh_class', 'mk_class'].forEach((id) => { $(id).value = data[0].id; });
    loadStudentsFor('bh_class', 'bh_student'); loadStudentsFor('mk_class', 'mk_student');
  }
  const registerClasses = attendanceClasses;
  if (registerClasses.length === 1) { $('att_class').value = registerClasses[0].id; loadRoster(); }
  if (registerClasses.length === 1) { $('weekly_att_class').value = registerClasses[0].id; loadWeeklyAttendance(); }
}

async function loadStudentsFor(classSelectId, studentSelectId) {
  const classId = $(classSelectId).value;
  const sel = $(studentSelectId);
  sel.innerHTML = '<option value="">Select student…</option>';
  if (!classId) return;
  const { ok, data } = await api('/api/students?class_id=' + classId);
  if (ok) setOptions(studentSelectId, data, (s) => s.id, (s) => s.full_name);
}

async function loadMarkSubjects() {
  const classId = $('mk_class').value;
  if (!classId) { $('mk_subject').innerHTML = '<option value="">Choose a class first</option>'; return; }
  const { ok, data } = await api(`/api/subjects?class_id=${encodeURIComponent(classId)}`);
  if (!ok) { $('mk_subject').innerHTML = '<option value="">Could not load subjects</option>'; return; }
  setOptions('mk_subject', data, (subject) => subject.id, (subject) => subject.name);
  const classOption = [...$('mk_class').options].find((option) => option.value === classId);
  if (!data.length) {
    $('mk_subject').innerHTML = '<option value="">No subjects for this school section</option>';
    say('mk-subject-message', `No subjects are available for ${classOption?.textContent || 'this class'}. The Principal or Vice Principal must assign subjects to the class first.`, false);
  } else {
    say('mk-subject-message', data[0].school_section === 'Senior'
      ? 'Senior School marks are used to calculate the student CGPA.'
      : 'Junior School marks use the Grade 7–9 grading rules.', true);
  }
}

// ---------------- attendance
async function loadRoster() {
  const classId = $('att_class').value, date = $('att_date').value, sessionName = $('att_session').value;
  const tbody = document.querySelector('#att-table tbody');
  if (!classId) { say('att-message', 'Choose a class first.', false); return; }
  const { ok, data } = await api(`/api/attendance/class/${classId}?date=${date}&session=${sessionName}`);
  if (!ok) { say('att-message', data.message, false); return; }
  ROSTER = data;
  say('att-message', '');
  tbody.innerHTML = data.length ? data.map((s) => `
    <tr><td>${esc(s.full_name)}</td>
    <td><select class="att-status" data-student="${s.student_id}">
      ${[['present','Present'],['absent','Absent']].map(([v, l]) => `<option value="${v}" ${(s.status === 'present' ? 'present' : 'absent') === v ? 'selected' : ''}>${l}</option>`).join('')}
    </select> ${s.status ? '' : '<small style="color:var(--text-muted)">(not saved yet)</small>'}</td></tr>`).join('')
    : '<tr><td colspan="2">No students are in this class yet.</td></tr>';
}

function localDateValue(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

let WEEKLY_SHEET = null;
function mondayValue(value) {
  const d = new Date(`${value}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return localDateValue(d);
}

async function loadWeeklyAttendance() {
  const classId = $('weekly_att_class').value;
  if (!classId || !$('weekly_att_date').value) return say('weekly-attendance-message', 'Choose a class and week.', false);
  $('weekly_att_date').value = mondayValue($('weekly_att_date').value);
  const {ok, data} = await api(`/api/attendance/week/class/${classId}?week_start=${$('weekly_att_date').value}`);
  if (!ok) return say('weekly-attendance-message', data.message, false);
  WEEKLY_SHEET = data;
  $('weekly-attendance-heading').innerHTML = `<h3>${esc(data.class_name)} · ${esc(data.week_start)} to ${esc(data.week_end)}</h3>`;
  const body = data.students.map(s => `<tr data-week-student="${s.student_id}">
    <td>${esc(s.student_code || s.student_id)}</td><td>${esc(s.student)}</td>
    ${data.days.map((day, i) => ['morning','afternoon'].map(sessionName => {
      const status = s.marks[sessionName][i];
      const disabled = !day.available || ['pending_late','late','authorized_absent','unauthorized_absent'].includes(status);
      const current = status === 'pending_absent' ? 'pending_absent' : (status || '');
      const option = (value, label) => `<option value="${value}" ${current === value ? 'selected' : ''}>${label}</option>`;
      return `<td><select class="weekly-attendance-mark" data-student="${s.student_id}" data-date="${day.date}" data-session="${sessionName}" aria-label="${esc(s.student)} ${esc(day.label)} ${sessionName}" ${disabled ? 'disabled' : ''}>${option('', '—')}${option('present','P')}${option('pending_absent','A')}${status === 'pending_late' ? option(status,'L?') : ''}${status === 'late' ? option('late','L') : ''}${status === 'authorized_absent' ? option(status,'Auth.') : ''}${status === 'unauthorized_absent' ? option(status,'Unauth.') : ''}</select></td>`;
    }).join('')).join('')}
    <td class="weekly-p-count">${s.present}</td><td class="weekly-a-count">${s.absent}</td><td class="weekly-l-count">${s.late}</td><td class="weekly-percent">${s.attendance_percent === null ? '—' : `${s.attendance_percent}%`}</td>
  </tr>`).join('');
  const table = $('weekly-attendance-table');
  table.querySelector('thead').innerHTML = `<tr><th rowspan="2">ID</th><th rowspan="2">Student name</th>${data.days.map(day => `<th colspan="2">${esc(day.label)}</th>`).join('')}<th rowspan="2">P</th><th rowspan="2">A</th><th rowspan="2">L</th><th rowspan="2">%</th></tr><tr>${data.days.map(() => '<th>AM</th><th>PM</th>').join('')}</tr>`;
  table.querySelector('tbody').innerHTML = body || '<tr><td colspan="16">No students are assigned to this class.</td></tr>';
  table.querySelectorAll('.weekly-attendance-mark').forEach(el => el.addEventListener('change', updateWeeklyTotals));
  say('weekly-attendance-message', `${data.students.length} students loaded. Mark each available weekday, then save.`, true);
}

function updateWeeklyTotals() {
  document.querySelectorAll('#weekly-attendance-table tbody tr[data-week-student]').forEach(row => {
    const values = [...row.querySelectorAll('.weekly-attendance-mark')].map(el => el.value);
    const p = values.filter(v => v === 'present').length;
    const l = values.filter(v => v === 'late').length;
    const a = values.filter(v => ['pending_absent','authorized_absent','unauthorized_absent'].includes(v)).length;
    const marked = p + a + l;
    row.querySelector('.weekly-p-count').textContent = p;
    row.querySelector('.weekly-a-count').textContent = a;
    row.querySelector('.weekly-l-count').textContent = l;
    row.querySelector('.weekly-percent').textContent = marked ? `${Math.round((p + l) * 100 / marked)}%` : '—';
  });
}

async function saveWeeklyAttendance() {
  if (!WEEKLY_SHEET) return say('weekly-attendance-message', 'Load the weekly sheet first.', false);
  const records = [...document.querySelectorAll('#weekly-attendance-table .weekly-attendance-mark')]
    .filter(el => WEEKLY_SHEET.days.find(day => day.date === el.dataset.date)?.available)
    .map(el => ({student_id: Number(el.dataset.student), date: el.dataset.date, session: el.dataset.session, status: el.value}));
  if (records.some(record => !record.status)) return say('weekly-attendance-message', 'Mark every student for each available weekday before saving.', false);
  const {ok, data} = await api('/api/attendance/week', {method:'POST', json:{class_id:$('weekly_att_class').value, week_start:WEEKLY_SHEET.week_start, records}});
  say('weekly-attendance-message', data.message, ok);
  if (ok) { loadWeeklyAttendance(); loadAttendanceReminders(); }
}

async function loadAttendanceReminders() {
  const host = $('attendance-reminder-content');
  if (!host) return;
  const {ok, data} = await api('/api/attendance/reminders');
  if (!ok) { host.textContent = data.message || 'Could not check today\'s attendance.'; return; }
  if (!data.school_day) { host.textContent = 'No weekday registers are due today.'; return; }
  if (!data.classes.length) { host.textContent = 'No class teacher allocation was found for your account.'; return; }
  const incomplete = data.classes.filter(item => item.missing_sessions.length);
  const complete = data.classes.length - incomplete.length;
  const doneText = complete ? `${complete} class register${complete === 1 ? '' : 's'} complete.` : '';
  const banner = $('attendance-reminder');
  if (!incomplete.length) {
    host.innerHTML = `All morning and afternoon registers are saved for today. ${doneText}`;
    banner.classList.add('attendance-reminder-complete');
    return;
  }
  banner.classList.remove('attendance-reminder-complete');
  host.innerHTML = `<p>Attendance is still missing for today. Please complete the registers below. ${doneText}</p><ul>${incomplete.map(item => `<li><strong>${esc(item.grade_name)} ${esc(item.class_name)}:</strong> ${item.missing_sessions.map(name => `<button type="button" class="btn-secondary reminder-action" onclick="openMissingRegister(${item.class_id}, '${name}')">Enter ${name}</button>`).join(' ')}</li>`).join('')}</ul>`;
}

function openMissingRegister(classId, sessionName) {
  $('att_class').value = String(classId);
  $('att_date').value = today();
  $('att_session').value = sessionName;
  document.querySelector('[data-tab="tab-attendance"]').click();
  loadRoster();
}

function printWeeklyAttendance() {
  if (!WEEKLY_SHEET) return say('weekly-attendance-message', 'Load a weekly sheet before printing.', false);
  document.body.classList.add('print-weekly-attendance');
  window.print();
  setTimeout(() => document.body.classList.remove('print-weekly-attendance'), 800);
}

function setReportPeriod(period) {
  const today = new Date(), start = new Date(today), end = new Date(today);
  if (period === 'week') {
    start.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    end.setDate(start.getDate() + 6);
  } else if (period === 'month') {
    start.setDate(1); end.setMonth(today.getMonth() + 1, 0);
  } else if (period === 'term') {
    const termStartMonth = Math.floor(today.getMonth() / 4) * 4;
    start.setMonth(termStartMonth, 1); end.setMonth(termStartMonth + 4, 0);
  } else {
    start.setMonth(0, 1); end.setMonth(11, 31);
  }
  $('report_start').value = localDateValue(start);
  $('report_end').value = localDateValue(end);
}

async function loadAttendanceReport() {
  const classId = $('report_class').value;
  const start = $('report_start').value, end = $('report_end').value;
  if (!classId || !start || !end) { say('attendance-report-message', 'Choose a class and date range.', false); return; }
  const { ok, data } = await api(`/api/attendance/report?class_id=${classId}&start=${start}&end=${end}`);
  if (!ok) { say('attendance-report-message', data.message, false); return; }
  LAST_ATTENDANCE_REPORT = data;
  $('attendance-report-heading').innerHTML = `<h3>${esc(data.class_name)} · ${esc(data.start)} to ${esc(data.end)}</h3>`;
  $('attendance-report-table').querySelector('tbody').innerHTML = data.students.length ? data.students.map((s) =>
    `<tr><td>${esc(s.student)}</td><td>${s.present}</td><td>${s.late}</td><td>${s.authorized_absent}</td><td>${s.unauthorized_absent}</td><td>${s.pending}</td><td>${s.attendance_percent}%</td></tr>`).join('')
    : '<tr><td colspan="7">No attendance records in this period.</td></tr>';
  say('attendance-report-message', `${data.students.length} student records included.`, true);
}

function csvCell(value) {
  let text = String(value ?? '');
  if (/^[\s\u0000-\u001f]*[=+@-]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

function downloadAttendanceCsv() {
  if (!LAST_ATTENDANCE_REPORT) return say('attendance-report-message', 'Create an attendance report before downloading it.', false);
  const rows = [
    ['Class', LAST_ATTENDANCE_REPORT.class_name],
    ['Period', `${LAST_ATTENDANCE_REPORT.start} to ${LAST_ATTENDANCE_REPORT.end}`],
    [],
    ['Student', 'Present', 'Late', 'Authorized absent', 'Unauthorized absent', 'Pending', 'Attendance %'],
    ...LAST_ATTENDANCE_REPORT.students.map(student => [student.student, student.present, student.late,
      student.authorized_absent, student.unauthorized_absent, student.pending, student.attendance_percent]),
  ];
  const csv = '\ufeff' + rows.map(row => row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = `attendance-${LAST_ATTENDANCE_REPORT.start}-to-${LAST_ATTENDANCE_REPORT.end}.csv`;
  document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  say('attendance-report-message', 'CSV attendance report downloaded.', true);
}

function readStudentNames() {
  if (!('speechSynthesis' in window)) {
    say('att-message', 'Voice calling is not available in this browser.', false);
    return;
  }
  if (!ROSTER.length) { say('att-message', 'Load a class register first.', false); return; }
  window.speechSynthesis.cancel();
  const names = ROSTER.map((s) => s.full_name).join('. ');
  const call = new SpeechSynthesisUtterance(`Register. ${names}`);
  call.lang = document.documentElement.lang || 'en';
  window.speechSynthesis.speak(call);
}

function markAllPresent() {
  document.querySelectorAll('.att-status').forEach((s) => { s.value = 'present'; });
}

async function saveAttendance() {
  const records = [...document.querySelectorAll('.att-status')].map((s) => ({
    student_id: Number(s.dataset.student), status: s.value }));
  const { ok, data } = await api('/api/attendance', { method: 'POST', json: {
    class_id: $('att_class').value, date: $('att_date').value, session: $('att_session').value, records } });
  say('att-message', data.message, ok);
  if (ok) { loadRoster(); loadAttendanceReminders(); }
}

// ---------------- behaviour
async function loadBehaviorList() {
  const { ok, data } = await api('/api/behavior');
  if (!ok) return;
  document.querySelector('#bh-table tbody').innerHTML = data.length ? data.map((b) => `
    <tr><td>${esc(b.date)}</td><td>${esc(b.student_name)}</td><td>${esc(b.class_name)}</td>
    <td><span class="badge b-${b.kind}">${b.kind}</span>${b.discipline_level ? `<br>Level ${b.discipline_level}` : ''}</td>
    <td>${esc(b.misconduct_category || '—')}</td><td>${esc(b.sanction || '—')}</td>
    <td>${b.kind === 'positive' ? '+' : '-'}${b.points}</td><td>${esc(b.note)}</td><td>${esc(b.teacher)}</td></tr>`).join('')
    : '<tr><td colspan="9">No behaviour recorded yet.</td></tr>';
}

// ---------------- marks
async function loadMyDuties() {
  const { ok, data } = await api('/api/duties');
  if (!ok) return;
  $('my-duty-list').innerHTML = data.length ? data.map((d) => `<p><strong>${esc(d.week_start)} · ${esc(d.duty_type)}</strong>${d.notes ? ' — ' + esc(d.notes) : ''}</p>`).join('') : '<p>No weekly duty assigned.</p>';
}

document.addEventListener('DOMContentLoaded', async () => {
  $('att_date').value = today(); $('att_date').max = today();
  $('weekly_att_date').value = mondayValue(today()); $('weekly_att_date').max = today();
  $('bh_date').value = today(); $('bh_date').max = today();

  fillTermSelect('mk_term');
  await initClasses();
  await loadMarkSubjects();
  loadBehaviorList();
  if (document.body.dataset.role === 'Teacher') loadMyDuties();
  if (document.body.dataset.role === 'Teacher') {
    loadAttendanceReminders();
    window.setInterval(loadAttendanceReminders, 5 * 60 * 1000);
  }

  $('att_class').addEventListener('change', loadRoster);
  $('att_date').addEventListener('change', loadRoster);
  $('att_session').addEventListener('change', loadRoster);
  $('weekly_att_class').addEventListener('change', loadWeeklyAttendance);
  $('weekly_att_date').addEventListener('change', loadWeeklyAttendance);
  $('bh_class').addEventListener('change', () => loadStudentsFor('bh_class', 'bh_student'));
  $('mk_class').addEventListener('change', () => {
    loadStudentsFor('mk_class', 'mk_student');
    loadMarkSubjects();
  });
  $('bh_kind').addEventListener('change', () => { $('misconduct-fields').style.display = $('bh_kind').value === 'negative' ? 'block' : 'none'; });
  $('bh_level').addEventListener('change', updateMisconductOptions);
  $('bh_category').addEventListener('change', updateSanctionOptions);

  $('behavior-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await api('/api/behavior', { method: 'POST', json: {
      student_id: $('bh_student').value, kind: $('bh_kind').value, points: $('bh_points').value,
      date: $('bh_date').value, note: $('bh_note').value, discipline_level: $('bh_level').value,
      misconduct_category: $('bh_category').value, sanction: $('bh_sanction').value } });
    say('bh-message', data.message, ok);
    if (ok) { $('bh_note').value = ''; $('bh_points').value = 1; loadBehaviorList(); }
  });

  $('mark-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await api('/api/results', { method: 'POST', json: {
      student_id: $('mk_student').value, subject_id: $('mk_subject').value, assessment_type: $('mk_type').value,
      title: $('mk_title').value, term: $('mk_term').value, score: $('mk_score').value, remarks: $('mk_remarks').value } });
    say('mk-message', data.message, ok);
    if (ok) { $('mk_score').value = ''; $('mk_title').value = ''; $('mk_remarks').value = ''; document.dispatchEvent(new Event('marksSaved')); }
  });
});
