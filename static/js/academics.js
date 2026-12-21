let CLASSES = [], TEACHERS = [], SUBJECT_TEACHERS = [], SUBJECTS = [], GRADES = [], REPORT_CARD_STUDENTS = [], MY_SUBJECT_ASSIGNMENTS = [];

async function loadGrades() {
  const { ok, data } = await api('/api/grade-levels');
  if (!ok) return;
  GRADES = data;
  setOptions('class_grade_id', data, (g) => g.id, (g) => g.grade_name);
  if ($('grade-level-list')) $('grade-level-list').innerHTML = data.length
    ? `<h4>Grades in the system</h4><div class="table-wrap"><table class="data-table"><thead><tr><th>Level</th><th>Grade</th><th>Actions</th></tr></thead><tbody>${data.map((g) => `<tr><td>${g.grade_level}</td><td>${esc(g.grade_name)}</td><td><button type="button" onclick="editGrade(${g.id})">Edit</button> <button type="button" class="btn-danger" onclick="deleteGrade(${g.id}, ${esc(JSON.stringify(g.grade_name))})">Delete</button></td></tr>`).join('')}</tbody></table></div>`
    : '<p>No grades have been added yet.</p>';
}

async function loadSubjects() {
  const { ok, data } = await api('/api/subjects');
  if (!ok) {
    say('assignment-load-message', data.message || 'Could not load subjects. Refresh the page or ask the IT administrator to check the server.', false);
    if ($('as_subject')) $('as_subject').innerHTML = '<option value="">Subjects could not be loaded</option>';
    return;
  }
  SUBJECTS = data;
  if ($('as_subject')) setOptions('as_subject', data, (s) => s.id, (s) => s.name);
  if ($('subject-list')) $('subject-list').innerHTML = data.length
    ? `<h4>Subjects in the system</h4><div class="table-wrap"><table class="data-table"><thead><tr><th>Subject</th><th>Section</th><th>Code</th><th>Grade 7–9 core</th><th>Actions</th></tr></thead><tbody>${data.map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.school_section)}</td><td>${esc(s.code || '—')}</td><td>${s.is_core ? 'Yes' : 'No'}</td><td><button type="button" onclick="editSubject(${s.id})">Edit</button> <button type="button" class="btn-danger" onclick="deleteSubject(${s.id}, ${esc(JSON.stringify(s.name))})">Delete</button></td></tr>`).join('')}</tbody></table></div>`
    : '<p>No subjects have been added yet.</p>';
  if (!data.length && $('as_subject')) $('as_subject').innerHTML = '<option value="">No subjects registered</option>';
  if (!data.length && $('assignment-message')) say('assignment-message', 'No subjects are registered yet. Add a subject below before assigning a teacher.', false);
  ['tt_subject_id', 'ex_subject_id'].forEach((id) => setOptions(id, data, (s) => s.id, (s) => s.name));
}

async function loadSubjectsForClass(classSelectId, subjectSelectId, messageId) {
  const classId = $(classSelectId)?.value;
  const subjectSelect = $(subjectSelectId);
  if (!subjectSelect) return;
  if (!classId) {
    subjectSelect.innerHTML = '<option value="">Choose a class first</option>';
    return;
  }
  const { ok, data } = await api(`/api/subjects?class_id=${encodeURIComponent(classId)}`);
  if (!ok) {
    subjectSelect.innerHTML = '<option value="">Could not load subjects</option>';
    if (messageId) say(messageId, data.message || 'Could not load subjects for this class.', false);
    return;
  }
  setOptions(subjectSelectId, data, (subject) => subject.id, (subject) => subject.name);
  if (!data.length) {
    subjectSelect.innerHTML = '<option value="">No subjects for this school section</option>';
    if (messageId) say(messageId, 'Add a subject for this school section, then assign it to this class.', false);
  } else if (messageId) say(messageId, 'Subjects shown match the selected class’s school section.', true);
}

async function loadTeachers() {
  const { ok, data } = await api('/api/teachers');
  if (!ok) {
    say('teacher-directory-message', data.message || 'Could not load HR teacher records.', false);
    say('teacher-directory-classes-message', data.message || 'Could not load HR teacher records.', false);
    TEACHERS = [];
    if ($('as_teacher')) $('as_teacher').innerHTML = '<option value="">Teacher list could not be loaded</option>';
    return;
  }
  TEACHERS = data;
  if ($('tt_teacher_id')) setOptions('tt_teacher_id', TEACHERS, (t) => t.id, (t) => t.name);
  if ($('as_teacher')) {
    const candidates = await api('/api/teachers?for_subject=1');
    if (candidates.ok) {
      SUBJECT_TEACHERS = candidates.data;
      setOptions('as_teacher', SUBJECT_TEACHERS, (t) => t.id, (t) => `${t.name} (${t.role})`);
    }
  }
  if (!TEACHERS.length) {
    const message = 'No HR staff with the Teacher role were found. HR must register teachers before the Principal can assign them.';
    say('teacher-directory-message', message, false);
    say('teacher-directory-classes-message', message, false);
    if ($('as_teacher')) $('as_teacher').innerHTML = '<option value="">No Teacher staff in HR register</option>';
    if ($('tt_teacher_id')) $('tt_teacher_id').innerHTML = '<option value="">No Teacher staff in HR register</option>';
  } else {
    const message = `${TEACHERS.length} teacher(s) loaded from the HR staff register.`;
    say('teacher-directory-message', message, true);
    say('teacher-directory-classes-message', message, true);
  }
}

async function loadClasses() {
  const { ok, data } = await api('/api/classes');
  if (!ok) {
    say('assignment-load-message', data.message || 'Could not load classes. Refresh the page or ask the IT administrator to check the server.', false);
    if ($('as_class')) $('as_class').innerHTML = '<option value="">Class list could not be loaded</option>';
    return;
  }
  CLASSES = data;
  if ($('as_class')) setOptions('as_class', data, (c) => c.id, (c) => `${c.class_name} (${c.grade_name})`);
  if (!data.length && $('as_class')) $('as_class').innerHTML = '<option value="">No classes registered</option>';
  if (!data.length && $('assignment-load-message')) say('assignment-load-message', 'No classes are registered yet. Add a grade and class below first.', false);
  ['tt_class_id', 'view_class_id', 'ex_class_id', 'exam_report_class', 'report_card_class', 'vp_marks_class'].forEach((id) => {
    if ($(id)) setOptions(id, data, (c) => c.id, (c) => `${c.class_name} (${c.grade_name})`);
  });

  const teacherOpts = (sel) => '<option value="">— None —</option>' +
    (TEACHERS.length ? TEACHERS.map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${esc(t.name)}</option>`).join('') : '<option value="" disabled>No Teacher staff in HR register</option>');

  const directory = document.querySelector('#classes-table tbody');
  if (directory) directory.innerHTML = data.length ? data.map((c) => `
    <tr><td>${esc(c.grade_name)}</td><td>${esc(c.class_name)}</td>
    <td>${esc(c.student_count ?? 0)}</td><td>${esc(c.teacher_name || 'Not allocated')}</td></tr>`).join('')
    : '<tr><td colspan="4">No classes yet.</td></tr>';

  const management = document.querySelector('#class-management-table tbody');
  if (management) management.innerHTML = data.length ? data.map((c) => `
    <tr><td>${esc(c.grade_name)} · ${esc(c.class_name)}</td>
    <td><select id="ct_${c.id}">${teacherOpts(c.teacher_id)}</select>
      <button type="button" class="btn-accent" onclick="saveClassTeacher(${c.id})">Save</button></td>
    <td><button type="button" onclick="editClass(${c.id})">Edit</button>
      <button type="button" class="btn-danger" onclick="deleteClass(${c.id}, ${esc(JSON.stringify(c.class_name))})">Delete</button></td></tr>`).join('')
    : '<tr><td colspan="3">No classes yet.</td></tr>';
}

async function editGrade(id) {
  const grade = GRADES.find((g) => g.id === id); if (!grade) return;
  const levelText = prompt('Grade level number:', grade.grade_level); if (levelText === null) return;
  const name = prompt('Grade name:', grade.grade_name); if (name === null) return;
  const { ok, data } = await api(`/api/grade-levels/${id}`, { method: 'PUT', json: { grade_level: levelText, grade_name: name } });
  say('grade-level-message', data.message, ok);
  if (ok) { await loadGrades(); await loadClasses(); await loadAssignments(); await loadExams(); }
}

async function editClass(id) {
  const room = CLASSES.find((c) => c.id === id); if (!room) return;
  const name = prompt('Class name:', room.class_name); if (name === null) return;
  const choices = GRADES.map((g) => `${g.grade_level}: ${g.grade_name}`).join(', ');
  const levelText = prompt(`Move class to grade level number (${choices}):`, GRADES.find((g) => g.id === room.grade_id)?.grade_level || '');
  if (levelText === null) return;
  const grade = GRADES.find((g) => String(g.grade_level) === levelText.trim());
  if (!grade) { say('class-message', 'Enter one of the listed grade level numbers.', false); return; }
  const { ok, data } = await api(`/api/classes/${id}`, { method: 'PUT', json: { class_name: name, grade_id: grade.id } });
  say('class-message', data.message, ok);
  if (ok) { await loadClasses(); await loadGrades(); await loadAllocation(); }
}

async function editSubject(id) {
  const subject = SUBJECTS.find((s) => s.id === id); if (!subject) return;
  const name = prompt('Subject name:', subject.name); if (name === null) return;
  const code = prompt('Subject code (optional):', subject.code || ''); if (code === null) return;
  const school_section = prompt('School section (Junior or Senior):', subject.school_section || 'Junior'); if (school_section === null) return;
  if (!['Junior', 'Senior'].includes(school_section.trim())) { say('subject-message', 'Choose Junior or Senior.', false); return; }
  const is_core = school_section.trim() === 'Junior' && confirm('Should this count as a core subject for the Grade 7–9 aggregate? Select OK for Yes, Cancel for No.');
  const { ok, data } = await api(`/api/subjects/${id}`, { method: 'PUT', json: { name, code, is_core, school_section: school_section.trim() } });
  say('subject-message', data.message, ok);
  if (ok) { await loadSubjects(); await loadAssignments(); }
}

async function deleteSubject(id, name) {
  if (!confirm(`Delete subject ${name}? It must not be used by marks, timetables, exams or teacher allocations.`)) return;
  const { ok, data } = await api(`/api/subjects/${id}`, { method: 'DELETE' });
  say('subject-message', data.message, ok);
  if (ok) { await loadSubjects(); await loadAssignments(); }
}

async function deleteGrade(id, name) {
  if (!confirm(`Delete ${name} and its empty classes? The classes' timetable entries, exams and teacher assignments will also be deleted. Grades containing students cannot be deleted.`)) return;
  const { ok, data } = await api(`/api/grade-levels/${id}`, { method: 'DELETE' });
  say('grade-level-message', data.message, ok);
  if (ok) { await loadGrades(); await loadClasses(); }
}

async function deleteClass(id, name) {
  if (!confirm(`Delete class ${name}? The class must have no students. Its timetable entries, exams and subject teacher assignments will also be deleted.`)) return;
  const { ok, data } = await api(`/api/classes/${id}`, { method: 'DELETE' });
  say('class-message', data.message, ok);
  if (ok) { await loadClasses(); await loadGrades(); await loadAssignments(); await loadExams(); }
}

async function loadAssignments() {
  if (!$('assignment-list')) return;
  const { ok, data } = await api('/api/teacher-assignments');
  if (!ok) return;
  const options = (items, selected, label) => items.map((item) => `<option value="${item.id}" ${item.id === selected ? 'selected' : ''}>${esc(label(item))}</option>`).join('');
  $('assignment-list').innerHTML = data.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Class</th><th>Subject</th><th>Teacher</th><th>Actions</th></tr></thead><tbody>${data.map((a) => `<tr><td><select id="aa_c_${a.id}">${options(CLASSES, a.class_id, (c) => `${c.class_name} (${c.grade_name})`)}</select></td><td><select id="aa_s_${a.id}">${options(SUBJECTS, a.subject_id, (s) => s.name)}</select></td><td><select id="aa_t_${a.id}">${options(TEACHERS, a.teacher_id, (t) => t.name)}</select></td><td><button type="button" onclick="saveAssignment(${a.id})">Save</button> <button class="btn-danger" onclick="deleteAssignment(${a.id})">Remove</button></td></tr>`).join('')}</tbody></table></div>` : '<p>No subject teachers assigned yet.</p>';
}

async function saveAssignment(id) {
  const { ok, data } = await api(`/api/teacher-assignments/${id}`, { method: 'PUT', json: {
    class_id: $(`aa_c_${id}`).value, subject_id: $(`aa_s_${id}`).value, teacher_id: $(`aa_t_${id}`).value,
  }});
  say('assignment-message', data.message, ok);
  if (ok) loadAssignments();
}

async function deleteAssignment(id) {
  if (!confirm('Remove this subject teacher assignment?')) return;
  const { ok, data } = await api(`/api/teacher-assignments/${id}`, { method: 'DELETE' });
  say('assignment-message', data.message, ok);
  if (ok) loadAssignments();
}

async function saveClassTeacher(classId) {
  const { ok, data } = await api(`/api/classes/${classId}/teacher`, {
    method: 'PUT', json: { teacher_id: $('ct_' + classId).value || null } });
  say('allocate-teacher-message', data.message, ok);
  if (ok) loadClasses();
}

async function loadAllocation() {
  const unassigned = $('alloc_filter').value === '1' ? '?unassigned=1' : '';
  const [studentsResponse, classesResponse] = await Promise.all([
    api('/api/student-directory' + unassigned), api('/api/class-directory'),
  ]);
  if (!studentsResponse.ok || !classesResponse.ok) return;
  const data = studentsResponse.data;
  const opts = (sel) => '<option value="">Choose class…</option>' + CLASSES.map((c) =>
    `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.class_name)} (${esc(c.grade_name)})</option>`).join('');
  const host = $('alloc-table');
  if (!data.length) { host.innerHTML = '<p>No students to show.</p>'; return; }
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const grades = new Map();
  if ($('alloc_filter').value !== '1') classesResponse.data.forEach((room) => {
    if (!grades.has(room.grade_name)) grades.set(room.grade_name, new Map());
    grades.get(room.grade_name).set(room.class_name, []);
  });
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
            <th>Student ID</th><th>Student name</th><th>Status</th>${CAN_ALLOCATE ? '<th>Change class</th>' : ''}
          </tr></thead><tbody>${students.length ? students.map((student) => `<tr>
            <td>${esc(student.student_code || '—')}</td><td>${esc(student.full_name)}</td><td>${esc(student.status)}</td>
            ${CAN_ALLOCATE ? `<td><select id="al_${student.id}">${opts(student.class_id)}</select> <button class="btn-accent" type="button" onclick="allocateStudent(${student.id})">Move / promote</button></td>` : ''}
          </tr>`).join('') : `<tr><td colspan="${CAN_ALLOCATE ? 4 : 3}">No students registered in this class yet.</td></tr>`}</tbody></table></div>
        </details>`).join('');
      return `<details class="student-grade-folder" ${gradeIndex === 0 ? 'open' : ''}>
        <summary>${esc(gradeName)} <span>${gradeCount} student${gradeCount === 1 ? '' : 's'}</span></summary>
        <div class="student-class-folders">${classFolders}</div>
      </details>`;
    }).join('');
}

async function allocateStudent(id) {
  const classId = $('al_' + id).value;
  const { ok, data } = await api(`/api/students/${id}/class`, { method: 'PUT', json: { class_id: classId ? Number(classId) : null } });
  say('alloc-message', ok ? 'Student class or grade updated.' : data.message, ok);
  if (ok) { await loadClasses(); loadAllocation(); }
}

async function loadTimetable() {
  const classId = $('view_class_id').value;
  const tbody = document.querySelector('#timetable-table tbody');
  if (!classId) { tbody.innerHTML = '<tr><td colspan="5">Select a class above.</td></tr>'; return; }
  const { ok, data } = await api(`/api/timetable?class_id=${classId}`);
  if (!ok) return;
  tbody.innerHTML = data.length ? data.map((e) => `
    <tr><td>${esc(e.day_of_week)}</td><td>${esc(e.start_time)} - ${esc(e.end_time)}</td><td>${esc(e.subject_name)}</td>
    <td>${esc(e.teacher_name)}</td>
    ${CAN_MANAGE_TIMETABLE ? `<td><button class="btn-danger" onclick="deleteTimetable(${e.id})">Remove</button></td>` : ''}</tr>`).join('')
    : '<tr><td colspan="5">No timetable entries for this class yet.</td></tr>';
}

async function deleteTimetable(id) {
  if (!confirm('Remove this lesson from the timetable?')) return;
  const { ok, data } = await api(`/api/timetable/${id}`, { method: 'DELETE' });
  say('timetable-message', data.message, ok);
  loadTimetable();
}

async function loadExams() {
  const { ok, data } = await api('/api/exams');
  if (!ok) return;
  document.querySelector('#exams-table tbody').innerHTML = data.length ? data.map((e) => `
    <tr><td>${esc(e.exam_date)}</td><td>${esc(e.start_time)} - ${esc(e.end_time)}</td><td>${esc(e.class_name)}</td>
    <td>${esc(e.subject_name)}</td><td>${esc(e.title)}</td><td>${esc(e.venue)}</td>
    ${IS_VICE ? `<td><button class="btn-danger" onclick="deleteExam(${e.id})">Remove</button></td>` : ''}</tr>`).join('')
    : '<tr><td colspan="7">No exams scheduled.</td></tr>';
}

async function deleteExam(id) {
  if (!confirm('Remove this exam?')) return;
  const { ok, data } = await api(`/api/exams/${id}`, { method: 'DELETE' });
  say('exam-message', data.message, ok);
  loadExams();
}

async function loadExamReport() {
  const classId = $('exam_report_class').value;
  const term = $('exam_report_term').value.trim();
  const tbody = document.querySelector('#exam-report-table tbody');
  const thead = document.querySelector('#exam-report-table thead');
  if (!classId) { thead.innerHTML = '<tr><th>Student number</th><th>Name</th></tr>'; tbody.innerHTML = '<tr><td colspan="2">Choose a class.</td></tr>'; return; }
  const params = `class_id=${encodeURIComponent(classId)}&assessment_type=Exam${term ? `&term=${encodeURIComponent(term)}` : ''}`;
  const [subjects, students, results] = await Promise.all([
    api(`/api/subjects?class_id=${encodeURIComponent(classId)}`),
    api(`/api/students?class_id=${encodeURIComponent(classId)}`),
    api(`/api/results?${params}`),
  ]);
  const failed = [subjects, students, results].find((response) => !response.ok);
  if (failed) { say('exam-report-message', failed.data.message || 'Could not load the class marks table.', false); return; }
  const subjectRows = subjects.data;
  const roster = students.data.filter((student) => student.status === 'active')
    .sort((a, b) => a.full_name.localeCompare(b.full_name));
  const latest = new Map();
  results.data.forEach((mark) => {
    const key = `${mark.student_id}:${mark.subject_id}`;
    if (!latest.has(key)) latest.set(key, mark);
  });
  const classInfo = CLASSES.find((room) => String(room.id) === String(classId));
  const schoolYear = (term.match(/\b(?:19|20)\d{2}(?:\s*[-/]\s*\d{2,4})?\b/) || [String(new Date().getFullYear())])[0];
  const maxTotal = subjectRows.length * 100;
  $('exam-report-title').innerHTML = `<header class="marks-sheet-header"><h4>STUDENT RESULT SHEET</h4><p><strong>Academic Year:</strong> ${esc(schoolYear)}</p><p><strong>Class:</strong> ${esc(classInfo ? `${classInfo.grade_name} ${classInfo.class_name}` : 'Class exam marks')} <strong>Exam:</strong> ${esc(term || 'Latest exam marks')}</p></header>`;
  thead.innerHTML = `<tr><th>S.No.</th><th>Roll No.</th><th>Name</th>${subjectRows.map((subject) => `<th>${esc(subject.name)}<small>(100)</small></th>`).join('')}<th>Total (${maxTotal})</th><th>Percentage (%)</th></tr>`;
  tbody.innerHTML = roster.length ? roster.map((student, index) => {
    const scores = subjectRows.map((subject) => latest.get(`${student.id}:${subject.id}`)?.score).filter((score) => score !== undefined);
    const total = scores.reduce((sum, score) => sum + Number(score), 0);
    const percentage = scores.length === subjectRows.length && subjectRows.length ? (total / maxTotal * 100).toFixed(2) : null;
    return `<tr><td>${index + 1}</td><td>${esc(student.student_code || '—')}</td><td>${esc(student.full_name)}</td>
      ${subjectRows.map((subject) => {
        const mark = latest.get(`${student.id}:${subject.id}`);
        if (!mark) return '<td class="exam-empty-mark">—</td>';
        return `<td class="exam-score-cell">${IS_VICE ? `<input class="mark-score-input" id="exam-mark-score-${mark.id}" type="number" min="0" max="100" step="1" value="${mark.score}" aria-label="${esc(student.full_name)} ${esc(subject.name)} mark"><small>${esc(mark.grade_letter)}${mark.title ? ` · ${esc(mark.title)}` : ''}</small><span class="exam-mark-actions"><button type="button" onclick="saveMarkFromInput(${mark.id}, 'exam-mark-score-${mark.id}', 'class-marks')">Save</button><button type="button" class="btn-danger" onclick="deleteExamMark(${mark.id})">Delete</button></span>` : `<strong>${mark.score}</strong><small>${esc(mark.grade_letter)}${mark.title ? ` · ${esc(mark.title)}` : ''}</small>`}</td>`;
      }).join('')}<td class="result-total">${scores.length ? total : '—'}</td><td class="result-percent">${percentage === null ? '—' : `${percentage}%`}</td></tr>`;
  }).join('')
    : `<tr><td colspan="${subjectRows.length + 5}">No active students are allocated to this class.</td></tr>`;
  say('exam-report-message', `${roster.length} students and ${subjectRows.length} subjects loaded.`, true);
}

async function correctMark(id, oldScore) {
  const score = prompt('Correct exam mark (0–100):', oldScore);
  if (score === null) return;
  const { ok, data } = await api(`/api/results/${id}`, { method: 'PUT', json: { score } });
  if (!ok) { alert(data.message || 'Could not correct this mark.'); return; }
  await loadExamReport();
}

async function saveMarkFromInput(id, inputId, source, remarksId = null) {
  const score = $(inputId)?.value;
  const payload = { score };
  if (remarksId) payload.remarks = $(remarksId)?.value || '';
  const { ok, data } = await api(`/api/results/${id}`, { method: 'PUT', json: payload });
  if (!ok) { alert(data.message || 'Could not save the corrected mark.'); return; }
  if (source === 'report-card') await loadClassReportCards();
  else if (source === 'vice-marks') await loadEditableMarks();
  else await loadExamReport();
}

async function deleteExamMark(id) {
  if (!confirm('Delete this exam mark? This cannot be undone.')) return;
  const { ok, data } = await api(`/api/results/${id}`, { method: 'DELETE' });
  if (!ok) { alert(data.message || 'Could not delete this exam mark.'); return; }
  await loadExamReport();
}

async function loadEditableMarks() {
  const classId = $('vp_marks_class')?.value;
  const term = $('vp_marks_term')?.value.trim();
  const table = $('vp-marks-table');
  const tbody = table.querySelector('tbody');
  const thead = table.querySelector('thead');
  if (!classId) { say('vp-marks-message', 'Choose a class first.', false); return; }
  tbody.innerHTML = '<tr><td colspan="3">Loading students and marks…</td></tr>';
  const assessmentType = $('vp_marks_type')?.value || 'Exam';
  const params = new URLSearchParams({ class_id: classId, assessment_type: assessmentType });
  if (term) params.set('term', term);
  const [subjectsResponse, studentsResponse, marksResponse] = await Promise.all([
    api(`/api/subjects?class_id=${encodeURIComponent(classId)}`),
    api(`/api/students?class_id=${encodeURIComponent(classId)}`),
    api(`/api/results?${params}`),
  ]);
  const failed = [subjectsResponse, studentsResponse, marksResponse].find((response) => !response.ok);
  if (failed) { tbody.innerHTML = '<tr><td colspan="3">Could not load the selected class.</td></tr>'; say('vp-marks-message', failed.data.message || 'Could not load class marks.', false); return; }
  const subjects = subjectsResponse.data;
  const students = studentsResponse.data.filter((student) => student.status === 'active')
    .sort((a, b) => a.full_name.localeCompare(b.full_name));
  const marksByCell = new Map();
  marksResponse.data.forEach((mark) => {
    const key = `${mark.student_id}:${mark.subject_id}`;
    if (!marksByCell.has(key)) marksByCell.set(key, []);
    marksByCell.get(key).push(mark);
  });
  const classInfo = CLASSES.find((room) => String(room.id) === String(classId));
  const chosenTerm = term || 'All terms';
  const schoolYear = (chosenTerm.match(/\b(?:19|20)\d{2}(?:\s*[-/]\s*\d{2,4})?\b/) || [String(new Date().getFullYear())])[0];
  const categoryLabel = assessmentType === 'Exam' ? 'Exam' : 'Assessment';
  const totalPossible = subjects.length * 100;
  $('vp-marks-sheet-title').innerHTML = `<h3>STUDENT RESULT SHEET · ${categoryLabel.toUpperCase()}</h3><p><strong>Academic Year:</strong> ${esc(schoolYear)}　<strong>Class:</strong> ${esc(classInfo ? `${classInfo.grade_name} ${classInfo.class_name}` : '')}　<strong>${categoryLabel}:</strong> ${esc(chosenTerm)}</p>`;
  thead.innerHTML = `<tr><th>S.No.</th><th>Roll No.</th><th>Student name</th>${subjects.map((subject) => `<th>${esc(subject.name)}<small>(100)</small></th>`).join('')}<th>Total (${totalPossible})</th><th>Percentage (%)</th></tr>`;
  tbody.innerHTML = students.length ? students.map((student, index) => {
    const subjectAverages = subjects.map((subject) => {
      const entries = marksByCell.get(`${student.id}:${subject.id}`) || [];
      return entries.length ? entries.reduce((sum, mark) => sum + Number(mark.score), 0) / entries.length : null;
    });
    const scored = subjectAverages.filter((score) => score !== null);
    const total = scored.reduce((sum, score) => sum + score, 0);
    const percentage = scored.length === subjects.length && subjects.length ? (total / totalPossible * 100).toFixed(2) : null;
    return `<tr><td>${index + 1}</td><td>${esc(student.student_code || '—')}</td><td>${esc(student.full_name)}</td>${subjects.map((subject) => {
      const entries = marksByCell.get(`${student.id}:${subject.id}`) || [];
      if (!entries.length) return '<td class="exam-empty-mark">—</td>';
      const entriesHtml = entries.map((mark) => `<div class="mark-record-edit-row"><input class="mark-score-input" type="number" min="0" max="100" step="1" id="vp-score-${mark.id}" value="${mark.score}" aria-label="${esc(student.full_name)} ${esc(subject.name)} mark"><small>${esc(mark.term)} · ${esc(mark.title || assessmentType)} · ${esc(mark.grade_letter)}</small><textarea id="vp-remark-${mark.id}" maxlength="2000" rows="2" aria-label="Remark for ${esc(student.full_name)} ${esc(subject.name)}">${esc(mark.remarks || '')}</textarea><span class="exam-mark-actions"><button type="button" onclick="saveMarkFromInput(${mark.id}, 'vp-score-${mark.id}', 'vice-marks', 'vp-remark-${mark.id}')">Save</button><button type="button" class="btn-danger" onclick="deleteVicePrincipalMark(${mark.id})">Delete</button></span></div>`).join('');
      const average = entries.length > 1 ? `<small class="result-cell-average">Subject average: ${(entries.reduce((sum, mark) => sum + Number(mark.score), 0) / entries.length).toFixed(1)}</small>` : '';
      return `<td class="exam-score-cell">${entriesHtml}${average}</td>`;
    }).join('')}<td class="result-total">${scored.length ? Number(total.toFixed(1)) : '—'}</td><td class="result-percent">${percentage === null ? '—' : `${percentage}%`}</td></tr>`;
  }).join('') : `<tr><td colspan="${subjects.length + 5}">No active students are allocated to this class.</td></tr>`;
  const categoryMessage = assessmentType === 'Exam' ? 'exam marks' : 'assessment marks';
  say('vp-marks-message', `${students.length} students × ${subjects.length} subjects loaded for ${categoryMessage}. Edit a mark or remark, then save the subject cell.`, true);
}

let markEntryRosterRequest = 0;

function showMarkEntryRoster(students, message) {
  const list = $('mark-entry-roster-list');
  const status = $('mark-entry-roster-status');
  if (!list || !status) return;
  list.replaceChildren();
  status.textContent = message;
  students.forEach((student) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.studentId = String(student.id);
    button.textContent = student.full_name + (student.student_code ? ' · ' + student.student_code : '');
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      const select = $('vp-entry-student');
      if (!select) return;
      select.value = String(student.id);
      select.dispatchEvent(new Event('change'));
      $('vp-entry-score')?.focus();
    });
    item.append(button);
    list.append(item);
  });
}

function highlightMarkEntryStudent() {
  const selected = $('vp-entry-student')?.value;
  document.querySelectorAll('#mark-entry-roster-list button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.studentId === selected));
  });
}

async function loadVicePrincipalEntryOptions() {
  const classId = $('vp_marks_class')?.value;
  const request = ++markEntryRosterRequest;
  showMarkEntryRoster([], classId ? 'Loading students…' : 'Choose a class to see students.');
  if (!classId) return;
  if ($('vp-entry-student')) $('vp-entry-student').innerHTML = '<option value="">Loading students…</option>';
  const [students, subjects] = await Promise.all([
    api(`/api/students?class_id=${encodeURIComponent(classId)}`),
    api(`/api/subjects?class_id=${encodeURIComponent(classId)}`),
  ]);
  if (request !== markEntryRosterRequest) return;
  if (students.ok) {
    const active = students.data.filter((student) => student.status === 'active')
      .sort((a, b) => a.full_name.localeCompare(b.full_name));
    setOptions('vp-entry-student', active, (student) => student.id,
      (student) => `${student.full_name}${student.student_code ? ` · ${student.student_code}` : ''}`);
    showMarkEntryRoster(active, active.length ? `${active.length} students in this class.` : 'No active students in this class.');
    highlightMarkEntryStudent();
  } else {
    $('vp-entry-student').innerHTML = '<option value="">Could not load students</option>';
    showMarkEntryRoster([], students.data.message || 'Could not load students.');
  }
  if (subjects.ok) {
    const assignedIds = new Set(MY_SUBJECT_ASSIGNMENTS
      .filter((assignment) => String(assignment.class_id) === String(classId))
      .map((assignment) => String(assignment.subject_id)));
    const assignedSubjects = subjects.data.filter((subject) => assignedIds.has(String(subject.id)));
    setOptions('vp-entry-subject', assignedSubjects, (subject) => subject.id, (subject) => subject.name);
    if (!assignedSubjects.length) $('vp-entry-subject').innerHTML = '<option value="">No subjects assigned for this class</option>';
  }
}

async function loadSubjectEntrySetup() {
  const { ok, data } = await api('/api/my-subject-assignments');
  if (!ok) {
    $('vp_marks_class').innerHTML = '<option value="">Could not load your subject assignments</option>';
    say('vp-mark-entry-message', data.message || 'Could not load your subject assignments.', false);
    return;
  }
  MY_SUBJECT_ASSIGNMENTS = data;
  if (!data.length) {
    $('vp_marks_class').innerHTML = '<option value="">No subject assignments yet</option>';
    $('vp-entry-student').innerHTML = '<option value="">No assigned class</option>';
    $('vp-entry-subject').innerHTML = '<option value="">No assigned subject</option>';
    say('vp-mark-entry-message', 'Ask the Principal or Vice Principal to assign you a class and subject before entering marks.', false);
    return;
  }
  if (!IS_VICE) {
    const allowedClassIds = new Set(data.map((assignment) => String(assignment.class_id)));
    const assignedClasses = CLASSES.filter((room) => allowedClassIds.has(String(room.id)));
    setOptions('vp_marks_class', assignedClasses, (room) => room.id,
      (room) => `${room.grade_name} · ${room.class_name}`);
  }
  loadVicePrincipalEntryOptions();
}

async function enterVicePrincipalMark(event) {
  event.preventDefault();
  const {ok, data} = await api('/api/results', {method:'POST', json:{
    student_id:$('vp-entry-student').value, subject_id:$('vp-entry-subject').value,
    assessment_type:$('vp-entry-type').value, term:$('vp-entry-term').value,
    title:$('vp-entry-title').value, score:$('vp-entry-score').value,
    remarks:$('vp-entry-remarks').value,
  }});
  say('vp-mark-entry-message', data.message || (ok ? 'Mark saved.' : 'Could not save mark.'), ok);
  if (ok) {
    $('vp-entry-score').value = ''; $('vp-entry-title').value = ''; $('vp-entry-remarks').value = '';
    if (IS_VICE) await loadEditableMarks();
  }
}

async function deleteVicePrincipalMark(id) {
  if (!confirm('Delete this student exam mark? This cannot be undone.')) return;
  const { ok, data } = await api(`/api/results/${id}`, { method: 'DELETE' });
  if (!ok) { alert(data.message || 'Could not delete this mark.'); return; }
  await loadEditableMarks();
}

async function loadReportCardStudents() {
  const classId = $('report_card_class').value;
  $('report-cards-list').innerHTML = '';
  const select = $('report_card_student');
  REPORT_CARD_STUDENTS = [];
  select.disabled = true;
  select.innerHTML = '<option value="">Loading students…</option>';
  if (!classId) { select.innerHTML = '<option value="">Choose a class first…</option>'; return; }
  const { ok, data } = await api(`/api/students?class_id=${classId}`);
  if (!ok) { select.innerHTML = `<option value="">${esc(data.message || 'Could not load students.')}</option>`; return; }
  REPORT_CARD_STUDENTS = data.filter((student) => student.status === 'active');
  if (!REPORT_CARD_STUDENTS.length) { select.innerHTML = '<option value="">No active students in this class</option>'; return; }
  select.innerHTML = '<option value="all">All students in this class</option>' + REPORT_CARD_STUDENTS.map((student) =>
    `<option value="${student.id}">${esc(student.full_name)}${student.student_code ? ` · ${esc(student.student_code)}` : ''}</option>`).join('');
  select.disabled = false;
}


async function loadGradeScale() {
  const editor = $('grade-scale-editor');
  if (!editor) return;
  const { ok, data } = await api('/api/grade-scale');
  if (!ok) { say('grade-scale-message', data.message || 'Could not load grading scale.', false); return; }
  editor.innerHTML = data.map((band, index) => `<label>${esc(band.letter)} minimum mark<input type="number" min="0" max="100" step="1" data-grade-letter="${esc(band.letter)}" value="${band.min_score}" aria-label="Minimum mark for grade ${esc(band.letter)}"></label>`).join('');
}

async function saveGradeScale() {
  const inputs = [...document.querySelectorAll('#grade-scale-editor [data-grade-letter]')];
  const bands = inputs.map((input) => ({ letter: input.dataset.gradeLetter, min_score: input.value }));
  const { ok, data } = await api('/api/grade-scale', { method: 'PUT', json: { bands } });
  say('grade-scale-message', data.message || 'Could not save grading scale.', ok);
  if (ok) { await loadGradeScale(); if ($('report-cards-list')?.children.length) await loadClassReportCards(); }
}

function printReportCards() {
  const list = $('report-cards-list');
  if (!list || !list.querySelector('.report-card')) {
    say('report-card-message', 'Prepare at least one report card before printing.', false);
    return;
  }
  document.body.classList.add('print-report-cards');
  const cleanup = () => document.body.classList.remove('print-report-cards');
  window.addEventListener('afterprint', cleanup, { once: true });
  window.print();
  setTimeout(cleanup, 1500);
}

async function loadClassReportCards() {
  const classId = $('report_card_class').value;
  const selectedStudent = $('report_card_student').value;
  const term = $('report_card_term').value.trim();
  const studentIds = selectedStudent === 'all' ? REPORT_CARD_STUDENTS.map((student) => student.id) : (selectedStudent ? [selectedStudent] : []);
  if (!classId || !term || !studentIds.length) { say('report-card-message', 'Choose a class, a student and a term.', false); return; }
  const query = new URLSearchParams({ term, student_ids: studentIds.join(',') });
  const { ok, data } = await api(`/api/report-cards/class/${classId}?${query}`);
  if (!ok) { say('report-card-message', data.message, false); return; }
  const subjectTable = (card) => {
    const rows = card.is_senior
      ? (card.cgpa_subjects || []).map((subject) => `<tr><td>${esc(subject.subject_name)}</td><td>${subject.average_score === null ? 'Awaiting marks' : `${subject.average_score}%`}</td><td>${esc(subject.grade_letter)}</td><td>${subject.grade_points === null ? '—' : Number(subject.grade_points).toFixed(1)}</td></tr>`)
      : (card.report_subjects || []).map((subject) => `<tr><td>${esc(subject.subject_name)}</td><td>${subject.average}%</td><td>${esc(subject.grade_letter)}</td><td>${subject.is_core ? 'Core' : 'Other'}</td></tr>`);
    const finalHeading = card.is_senior ? 'Grade points' : 'Category';
    const markRow = (mark) => {
      const remark = IS_VICE
        ? `<textarea class="report-mark-remark-input" id="report-mark-remark-${mark.id}" maxlength="2000" rows="2" oninput="document.getElementById('report-mark-remark-print-${mark.id}').textContent=this.value">${esc(mark.remarks || '')}</textarea><span class="report-mark-remark-print" id="report-mark-remark-print-${mark.id}">${esc(mark.remarks || '')}</span>`
        : esc(mark.remarks || '—');
      const remarkId = IS_VICE ? `'report-mark-remark-${mark.id}'` : 'null';
      return `<tr><td>${esc(mark.subject_name)}</td>
        <td><input class="mark-score-input" id="report-mark-score-${mark.id}" type="number" min="0" max="100" step="1" value="${mark.score}" aria-label="${esc(card.student_name)} ${esc(mark.subject_name)} mark">%</td>
        <td>${esc(mark.grade_letter)}</td><td>${esc(mark.title || mark.assessment_type || 'Mark')}</td>
        <td>${remark}</td><td class="report-actions">
        <button type="button" onclick="saveMarkFromInput(${mark.id}, 'report-mark-score-${mark.id}', 'report-card', ${remarkId})">Save</button>
        <button type="button" class="btn-danger" onclick="deleteReportMark(${mark.id})">Delete</button></td></tr>`;
    };
    const actions = IS_VICE ? '<th class="report-actions">Correction</th>' : '';
    const category = (kind, label, remarkKey) => {
      const list = (card.subjects || []).filter((mark) => mark.assessment_type === kind);
      const remarkId = `report-${remarkKey}-${card.student_id}`;
      return `<section class="report-category"><h4>${label}</h4>
        <table class="data-table report-exam-marks"><thead><tr><th>Subject</th><th>Mark</th><th>Grade</th><th>Title</th><th>Mark remark</th>${actions}</tr></thead><tbody>${list.length ? list.map(markRow).join('') : `<tr><td colspan="${IS_VICE ? 6 : 5}">No marks recorded for this term.</td></tr>`}</tbody></table>
        <div class="report-comment report-remark"><label for="${remarkId}">Vice Principal's remark on ${label.toLowerCase()}</label>
        <textarea maxlength="2000" id="${remarkId}" oninput="document.getElementById('${remarkId}-print').textContent=this.value" placeholder="Vice Principal: write a remark on ${label.toLowerCase()}">${esc(card[remarkKey] || '')}</textarea>
        <div class="report-comment-print" id="${remarkId}-print">${esc(card[remarkKey] || '')}</div></div></section>`;
    };
    return `<table class="data-table report-subject-table"><thead><tr><th>Subject</th><th>Average</th><th>Grade</th><th>${finalHeading}</th></tr></thead><tbody>${rows.length ? rows.join('') : '<tr><td colspan="4">No marks recorded for this term.</td></tr>'}</tbody></table>${category('Assignment', 'Assessment Marks', 'assessment_remark')}${category('Exam', 'Exam Marks', 'exam_remark')}`;
  };
  $('report-cards-list').innerHTML = data.students.length ? data.students.map((card) => {
    const summary = card.is_senior
      ? `<div><b>${card.term_gpa_complete ? 'Term GPA' : 'Provisional Term GPA'}</b>${card.term_gpa === null ? 'Not available' : `${Number(card.term_gpa).toFixed(2)} / 4.00`}</div>${card.final_year_term3 ? `<div><b>Cumulative GPA (CGPA)</b>${card.cgpa === null ? 'Awaiting all three term GPAs' : `${Number(card.cgpa).toFixed(2)} / 4.00`}</div>` : ''}`
      : `<div><b>Aggregate</b>${card.aggregate === null ? 'Awaiting marks' : `${card.aggregate} points`}</div><div><b>Average</b>${card.has_marks ? `${card.average}%` : 'Awaiting marks'}</div><div><b>Class position</b>${esc(card.position_label)}</div>`;
    const cumulative = card.final_year_term3 && card.term_gpas?.length
      ? `<p class="report-term-gpas"><strong>Term GPAs:</strong> ${card.term_gpas.map((item) => `${esc(item.term)}: ${item.gpa === null ? 'Pending' : Number(item.gpa).toFixed(2)}`).join(' · ')}</p>` : '';
    return `<article class="report-card"><header><img src="${esc(SCHOOL_LOGO_URL)}" alt="School logo"><div><h2>${esc(data.school_name)}</h2><h3>Student Report Card</h3></div></header>
      <div class="report-student-meta"><div><b>Student</b>${esc(card.student_name)}</div><div><b>Student number</b>${esc(card.student_number || '—')}</div><div><b>Grade and class</b>${esc(card.grade_name)} · ${esc(card.class_name)}</div><div><b>Term</b>${esc(data.term)}</div></div>
      <div class="report-summary">${summary}</div>${cumulative}${subjectTable(card)}<section class="report-comment"><h4>Vice Principal's Comment on Student Performance</h4><textarea maxlength="2000" id="report-comment-${card.student_id}" oninput="document.getElementById('report-comment-print-${card.student_id}').textContent=this.value" placeholder="Vice Principal: write student performance comment here">${esc(card.vice_principal_comment || '')}</textarea><div class="report-comment-print" id="report-comment-print-${card.student_id}">${esc(card.vice_principal_comment || '')}</div><button type="button" onclick="saveReportComment(${card.student_id}, this)">Save remarks, comment and signatory names</button></section><div class="report-signatures"><label>Class Teacher's Signatory Name<input class="signature-input" id="class-signature-${card.student_id}" maxlength="120" placeholder="Type signatory name" value="${esc(card.class_teacher_signature || '')}"><span class="signature-line"></span></label><label>Vice Principal's Signatory Name<input class="signature-input" id="vice-signature-${card.student_id}" maxlength="120" placeholder="Type signatory name" value="${esc(card.vice_principal_signature || '')}"><span class="signature-line"></span></label></div><footer>Barakah Kunda School · ${esc(data.term)}</footer></article>`;
  }).join('') : '<p>No active students are allocated to this class.</p>';
  say('report-card-message', `${data.students.length} report card(s) prepared for ${data.class_name}.`, true);
}

async function saveReportComment(studentId, button) {
  const comment = $(`report-comment-${studentId}`).value;
  const class_teacher_signature = $(`class-signature-${studentId}`).value;
  const vice_principal_signature = $(`vice-signature-${studentId}`).value;
  $(`report-comment-print-${studentId}`).textContent = comment;
  const { ok, data } = await api(`/api/report-cards/comment/${studentId}`, { method: 'PUT', json: {
    term: $('report_card_term').value.trim(), comment, class_teacher_signature, vice_principal_signature,
    assessment_remark: $(`report-assessment_remark-${studentId}`)?.value || '',
    exam_remark: $(`report-exam_remark-${studentId}`)?.value || '',
  } });
  if (!ok) { alert(data.message || 'Could not save comment.'); return; }
  button.textContent = 'Saved';
  setTimeout(() => { button.textContent = 'Save remarks, comment and signatory names'; }, 1500);
}

async function correctReportMark(id, oldScore) {
  const score = prompt('Enter the corrected mark (0–100):', oldScore);
  if (score === null) return;
  const { ok, data } = await api(`/api/results/${id}`, { method: 'PUT', json: { score } });
  if (!ok) { alert(data.message || 'Could not correct this mark.'); return; }
  await loadClassReportCards();
}

async function deleteReportMark(id) {
  if (!confirm('Delete this exam mark? This cannot be undone.')) return;
  const { ok, data } = await api(`/api/results/${id}`, { method: 'DELETE' });
  if (!ok) { alert(data.message || 'Could not delete this mark.'); return; }
  await loadClassReportCards();
}

async function loadDuties() {
  const { ok, data } = await api('/api/duties');
  if (!ok || !$('duty-list')) return;
  $('duty-list').innerHTML = data.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Week</th><th>Teacher</th><th>Duty</th><th>Notes</th></tr></thead><tbody>${data.map((d) => `<tr><td>${esc(d.week_start)}</td><td>${esc(d.teacher)}</td><td>${esc(d.duty_type)}</td><td>${esc(d.notes)}</td></tr>`).join('')}</tbody></table></div>` : '<p>No weekly duties assigned yet.</p>';
}

function bindForm(formId, msgId, url, buildPayload, after) {
  const form = $(formId);
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await api(url, { method: 'POST', json: buildPayload() });
    say(msgId, data.message, ok);
    if (ok) { form.reset(); after && after(); }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  if (IS_ADMIN || $('tt_teacher_id')) await loadTeachers();
  if (IS_VICE) await loadGradeScale();
  if ($('as_teacher') && SUBJECT_TEACHERS.length) setOptions('as_teacher', SUBJECT_TEACHERS, (t) => t.id, (t) => `${t.name} (${t.role})`);
  if ($('duty_teacher')) {
    const { ok, data } = await api('/api/teachers');
    if (ok) setOptions('duty_teacher', data, (t) => t.id, (t) => t.name);
  }
  await Promise.all([loadGrades(), loadSubjects(), loadClasses()]);
  if (CAN_ENTER_MARKS) {
    fillTermSelect('vp-entry-term');
    $('vp-entry-student')?.addEventListener('change', highlightMarkEntryStudent);
    $('vp-mark-entry-form')?.addEventListener('submit', enterVicePrincipalMark);
    $('vp_marks_class')?.addEventListener('change', () => {
      loadVicePrincipalEntryOptions();
      if (IS_VICE && $('vp_marks_type')?.value) loadEditableMarks();
    });
    if (IS_VICE) $('vp_marks_type')?.addEventListener('change', loadEditableMarks);
    loadSubjectEntrySetup();
  }
  $('report_card_class')?.addEventListener('change', loadReportCardStudents);
  loadAllocation(); loadExams(); loadDuties(); loadAssignments();
  if ($('calendar-list')) loadEvents();
  if ($('tt_class_id')) loadSubjectsForClass('tt_class_id', 'tt_subject_id', 'timetable-message');
  if ($('ex_class_id')) loadSubjectsForClass('ex_class_id', 'ex_subject_id', 'exam-message');
  $('tt_class_id')?.addEventListener('change', () => loadSubjectsForClass('tt_class_id', 'tt_subject_id', 'timetable-message'));
  $('ex_class_id')?.addEventListener('change', () => loadSubjectsForClass('ex_class_id', 'ex_subject_id', 'exam-message'));

  bindForm('grade-level-form', 'grade-level-message', '/api/grade-levels',
    () => ({ grade_level: $('gl_level').value, grade_name: $('gl_name').value }), loadGrades);
  bindForm('class-form', 'class-message', '/api/classes',
    () => ({ class_name: $('class_name').value, grade_id: $('class_grade_id').value }),
    async () => { await loadClasses(); loadAllocation(); });
  bindForm('subject-form', 'subject-message', '/api/subjects',
    () => ({ name: $('subject_name').value, code: $('subject_code').value, is_core: $('subject_core').checked, school_section: $('subject_section').value }), loadSubjects);
  bindForm('teacher-assignment-form', 'assignment-message', '/api/teacher-assignments', () => ({
    class_id: $('as_class').value, subject_id: $('as_subject').value, teacher_id: $('as_teacher').value,
  }), loadAssignments);
  bindForm('timetable-form', 'timetable-message', '/api/timetable', () => ({
    class_id: $('tt_class_id').value, subject_id: $('tt_subject_id').value, day_of_week: $('tt_day').value,
    start_time: $('tt_start').value, end_time: $('tt_end').value, teacher_id: $('tt_teacher_id').value || null,
  }), loadTimetable);
  bindForm('exam-form', 'exam-message', '/api/exams', () => ({
    class_id: $('ex_class_id').value, subject_id: $('ex_subject_id').value, title: $('ex_title').value,
    exam_date: $('ex_date').value, start_time: $('ex_start').value, end_time: $('ex_end').value, venue: $('ex_venue').value,
  }), loadExams);
  bindForm('duty-form', 'duty-message', '/api/duties', () => ({
    teacher_id: $('duty_teacher').value, week_start: $('duty_week').value,
    duty_type: $('duty_type').value, notes: $('duty_notes').value,
  }), loadDuties);
  const eventForm = $('event-form');
  if (eventForm) eventForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = new FormData();
    form.append('title', $('event_title').value);
    form.append('event_date', $('event_date').value);
    form.append('description', $('event_desc').value);
    if ($('event_image').files[0]) form.append('image', $('event_image').files[0]);
    const { ok, data } = await api('/api/admin/add-event', { method: 'POST', form });
    say('event-message', data.message, ok);
    if (ok) { eventForm.reset(); loadEvents(); }
  });
  $('subject_section')?.addEventListener('change', () => {
    const core = $('subject_core');
    if ($('subject_section').value === 'Senior') { core.checked = false; core.disabled = true; }
    else core.disabled = false;
  });
  $('subject-form')?.addEventListener('reset', () => setTimeout(() => {
    $('subject_core').disabled = $('subject_section').value === 'Senior';
  }, 0));
});
