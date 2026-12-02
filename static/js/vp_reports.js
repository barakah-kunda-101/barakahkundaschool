let VP_REPORT_CLASSES = [];

function studentPhotoInitials(name) {
  const names = String(name || '').trim().split(/\s+/).filter(Boolean);
  return names.slice(0, 2).map((part) => Array.from(part)[0]).join('').toUpperCase() || 'ST';
}

function renderVPReport(report) {
  const seniorGpa = report.is_senior
    ? (report.cgpa_label === 'Cumulative GPA (CGPA)' ? report.cgpa : report.term_gpa) : null;
  const seniorGpaLabel = report.is_senior
    ? (report.cgpa_label === 'Cumulative GPA (CGPA)'
      ? (report.cgpa_complete ? 'Third-term CGPA' : 'Awaiting complete marks for CGPA')
      : (report.term_gpa_complete ? `${report.term} GPA` : `Provisional ${report.term} GPA`)) : '';
  const summaryLabel = report.is_junior ? 'Aggregate' : report.is_senior ? 'GPA (4.0 scale)' : 'Total marks';
  const summaryValue = report.is_junior
    ? (report.aggregate_complete ? report.aggregate : 'Awaiting marks')
    : report.is_senior
      ? (seniorGpa === null ? 'Awaiting marks' : Number(seniorGpa).toFixed(2))
      : (report.total === null ? '—' : report.total);
  $('vp-report-output').innerHTML = `<article id="vp-student-report" class="vp-student-report">
    <header class="vp-report-paper-header">
      <img src="${esc(VP_REPORT_LOGO)}" alt="Barakah Kunda School logo">
      <div><h2>BARAKAH KUNDA SCHOOL</h2><h3>STUDENT ACADEMIC REPORT</h3></div>
    </header>
    <section class="vp-report-student-details" aria-label="Student report information">
      <div class="vp-report-meta-stack">
      <div class="vp-report-meta-row vp-report-meta-student">
        <div class="vp-report-meta-field"><b>ID</b><span>${esc(report.student_number || report.student_id)}</span></div>
        <div class="vp-report-meta-field"><b>Student Name</b><span>${esc(report.student_name)}</span></div>
      </div>
      <div class="vp-report-meta-row vp-report-meta-class">
        <div class="vp-report-meta-field"><b>Class</b><span>${esc(report.grade_name || '')} ${esc(report.class_name)}</span></div>
        <div class="vp-report-meta-field"><b>Number in class</b><span>${report.class_size}</span></div>
        <div class="vp-report-meta-field"><b>Term</b><span>${esc(report.term)}</span></div>
      </div>
      <div class="vp-report-meta-row vp-report-meta-summary">
        <div class="vp-report-meta-field"><b>Class position</b><span>${esc(report.position_label || 'Not ranked')}</span></div>
        <div class="vp-report-meta-field"><b>Overall grade</b><span>${esc(report.overall_grade || '—')}</span></div>
        <div class="vp-report-meta-field"><b>Average</b><span>${report.average === null ? '—' : `${esc(report.average)}%`}</span></div>
      </div>
      </div>
      <div class="vp-report-photo-placeholder" aria-label="Student photo">
        ${report.photo_url ? `<img id="vp-report-student-photo" src="${esc(report.photo_url)}" alt="Photo of ${esc(report.student_name)}">` : ''}
        <span id="vp-report-student-photo-fallback" ${report.photo_url ? 'hidden' : ''}>${esc(studentPhotoInitials(report.student_name))}</span>
        <small>Student Photo</small>
      </div>
    </section>
    <div class="table-wrap vp-report-table-wrap"><table class="data-table vp-report-table" aria-label="Exam results for ${esc(report.student_name)}">
      <thead><tr><th scope="col">Subject</th><th scope="col">Exam score</th><th scope="col">Grade</th><th scope="col">Remark</th></tr></thead>
      <tbody>${report.subjects.length ? report.subjects.map((subject) => `<tr>
        <th scope="row" class="vp-report-subject">${esc(subject.subject_name)}</th>
        <td><span class="vp-report-score">${subject.exam_scores.length ? subject.exam_scores[0].score : '—'}</span></td>
        <td><span class="vp-report-grade">${esc(subject.grade)}</span></td>
        <td><span class="vp-report-grade-remark">${esc(subject.grade_remark || '—')}</span></td>
      </tr>`).join('') : '<tr><td colspan="4">No subjects are allocated to this class.</td></tr>'}</tbody>
      <tfoot>
        <tr><th scope="row">TOTAL MARKS</th><td>${report.total === null ? '—' : esc(report.total)}</td><td colspan="2"></td></tr>
        <tr><th scope="row">${summaryLabel.toUpperCase()}</th><td colspan="3">${esc(summaryValue)}</td></tr>
      </tfoot>
    </table></div>
    <section class="vp-report-exam-remark"><strong>Exam Remark</strong><div>${esc(report.performance_remark || '')}</div></section>
    <footer class="vp-report-signatures">
      <label>Class Teacher: <input class="vp-report-editable" id="vp-class-signature-${report.student_id}" maxlength="120" value="${esc(report.class_teacher_signature || '')}"><span class="vp-report-print-note" data-print-for="vp-class-signature-${report.student_id}">${esc(report.class_teacher_signature || '______________________________')}</span></label>
      <label>Vice Principal: <input class="vp-report-editable" id="vp-vp-signature-${report.student_id}" maxlength="120" value="${esc(report.vice_principal_signature || '')}"><span class="vp-report-print-note" data-print-for="vp-vp-signature-${report.student_id}">${esc(report.vice_principal_signature || '______________________________')}</span></label>
    </footer>
  </article>`;
  const photo = $('vp-report-student-photo');
  if (photo) photo.addEventListener('error', () => {
    photo.hidden = true;
    $('vp-report-student-photo-fallback').hidden = false;
  }, {once:true});
}

async function loadVPReportStudents() {
  const classId = $('vp-report-class').value;
  const select = $('vp-report-student');
  select.disabled = true;
  select.innerHTML = '<option value="">Loading students…</option>';
  $('vp-report-print').disabled = true;
  $('vp-report-output').innerHTML = '';
  if (!classId) { select.innerHTML = '<option value="">Choose a class first</option>'; return; }
  const {ok, data} = await api(`/api/students?class_id=${encodeURIComponent(classId)}`);
  if (!ok) { select.innerHTML = '<option value="">Could not load students</option>'; return say('vp-report-status', data.message || 'Could not load students.', false); }
  const students = data.filter((student) => student.status === 'active')
    .sort((a, b) => a.full_name.localeCompare(b.full_name));
  select.innerHTML = students.length ? '<option value="">Choose student ID</option>' + students.map((student) =>
    `<option value="${student.id}">${esc(student.student_code || `ID-${String(student.id).padStart(5, '0')}`)} · ${esc(student.full_name)}</option>`).join('')
    : '<option value="">No active students in this class</option>';
  select.disabled = !students.length;
}

function loadVPReportClasses() {
  const gradeId = $('vp-report-grade').value;
  const select = $('vp-report-class');
  const classes = VP_REPORT_CLASSES.filter((item) => String(item.grade_id) === String(gradeId));
  select.innerHTML = '<option value="">Choose a class</option>' + classes.map((item) =>
    `<option value="${item.id}">${esc(item.class_name)}</option>`).join('');
  select.disabled = !classes.length;
  $('vp-report-student').innerHTML = '<option value="">Choose a class first</option>';
  $('vp-report-student').disabled = true;
  $('vp-report-output').innerHTML = '';
  $('vp-report-print').disabled = true;
}

async function collectVPStudentReport() {
  const studentId = $('vp-report-student').value;
  const term = $('vp-report-term').value;
  const gradeId = $('vp-report-grade').value;
  const classId = $('vp-report-class').value;
  if (!gradeId || !classId || !studentId || !term) return say('vp-report-status', 'Choose a grade, class, student ID and term first.', false);
  say('vp-report-status', 'Collecting marks saved by subject teachers…', true);
  const query = new URLSearchParams({grade_id:gradeId, class_id:classId, term});
  const {ok, data} = await api(`/api/vice-principal/report/${encodeURIComponent(studentId)}?${query}`);
  if (!ok) { $('vp-report-output').innerHTML = ''; $('vp-report-print').disabled = true; return say('vp-report-status', data.message || 'Could not collect this report.', false); }
  renderVPReport(data);
  $('vp-report-print').disabled = false;
  say('vp-report-status', `${data.mark_count} mark(s) collected using student ID ${data.student_number}.`, true);
}

function printVPStudentReport() {
  if (!$('vp-student-report')) return;
  $('vp-student-report').querySelectorAll('[data-print-for]').forEach((span) => {
    const input = document.getElementById(span.dataset.printFor);
    span.textContent = input?.value || '—';
  });
  document.body.classList.add('print-vp-student-report');
  const cleanup = () => document.body.classList.remove('print-vp-student-report');
  window.addEventListener('afterprint', cleanup, {once:true});
  window.print();
  setTimeout(cleanup, 2500);
}

document.addEventListener('DOMContentLoaded', async () => {
  const gradeResult = await api('/api/grade-levels');
  if (gradeResult.ok) setOptions('vp-report-grade', gradeResult.data,
    (item) => item.id, (item) => `${item.grade_level} · ${item.grade_name}`);
  const classResult = await api('/api/classes');
  if (classResult.ok) VP_REPORT_CLASSES = classResult.data;
  else say('vp-report-status', classResult.data.message || 'Could not load classes.', false);
  await fillTermSelect('vp-report-term');
  $('vp-report-grade').addEventListener('change', loadVPReportClasses);
  $('vp-report-class').addEventListener('change', loadVPReportStudents);
  $('vp-report-load').addEventListener('click', collectVPStudentReport);
  $('vp-report-print').addEventListener('click', printVPStudentReport);
});
