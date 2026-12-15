let ALLOCATION_CLASSES = [];
let ALLOCATION_SUBJECTS = [];
let ALLOCATION_TEACHERS = [];
let SUBJECT_TEACHER_CANDIDATES = [];

const optionRows = (items, selected, label) => items.map((item) =>
  `<option value="${item.id}" ${item.id === selected ? 'selected' : ''}>${esc(label(item))}</option>`).join('');

const sectionForClass = (room) => room && room.grade_level >= 10 && room.grade_level <= 12 ? 'Senior' : 'Junior';

function subjectsForClass(classId) {
  const room = ALLOCATION_CLASSES.find((item) => String(item.id) === String(classId));
  return ALLOCATION_SUBJECTS.filter((subject) => subject.school_section === sectionForClass(room));
}

async function updateAllocationSubjectList() {
  const select = $('allocation-subject');
  if (!$('allocation-class').value) {
    select.innerHTML = '<option value="">Choose a class first</option>';
    return;
  }
  const matching = subjectsForClass($('allocation-class').value);
  const room = ALLOCATION_CLASSES.find((item) => String(item.id) === String($('allocation-class').value));
  const section = sectionForClass(room);
  select.innerHTML = matching.length
    ? '<option value="">Choose subject…</option>' + optionRows(matching, null, (subject) => subject.name)
    : '<option value="">No subjects for this school section</option>';
  if (!matching.length) say('allocation-load-message', `No ${section} subjects are registered yet. Add them from the Principal’s Classes & Timetable page.`, false);
  else say('allocation-load-message', `Showing ${section} subjects for the selected class.`, true);
}

async function loadAllocationSetup() {
  const [classes, subjects, teachers, subjectTeachers] = await Promise.all([
    api('/api/classes'), api('/api/subjects'), api('/api/teachers'), api('/api/teachers?for_subject=1'),
  ]);
  if (!classes.ok || !subjects.ok || !teachers.ok || !subjectTeachers.ok) {
    const error = [classes, subjects, teachers, subjectTeachers].find((response) => !response.ok);
    say('allocation-load-message', error?.data?.message || 'Could not load the class, subject or teacher list. Refresh the page or ask IT to check the server.', false);
    return false;
  }
  ALLOCATION_CLASSES = classes.data;
  ALLOCATION_SUBJECTS = subjects.data;
  ALLOCATION_TEACHERS = teachers.data;
  SUBJECT_TEACHER_CANDIDATES = subjectTeachers.data;
  setOptions('allocation-class', ALLOCATION_CLASSES, (row) => row.id, (row) => `${row.class_name} (${row.grade_name})`);
  setOptions('allocation-teacher', SUBJECT_TEACHER_CANDIDATES, (row) => row.id, (row) => `${row.name} (${row.role})`);

  if (!ALLOCATION_CLASSES.length) $('allocation-class').innerHTML = '<option value="">No classes registered</option>';
  await updateAllocationSubjectList();
  if (!SUBJECT_TEACHER_CANDIDATES.length) $('allocation-teacher').innerHTML = '<option value="">No eligible subject-teacher accounts found</option>';

  const missing = [];
  if (!ALLOCATION_CLASSES.length) missing.push('add a class');
  if (!ALLOCATION_SUBJECTS.length) missing.push('add a subject');
  if (!SUBJECT_TEACHER_CANDIDATES.length) missing.push('ask HR to register a Teacher, Admin, Vice Principal, Principal or IT Admin account');
  if (missing.length) say('allocation-load-message', `Before assigning: ${missing.join('; ')}.`, false);
  else say('allocation-load-message', `${ALLOCATION_CLASSES.length} classes, ${ALLOCATION_SUBJECTS.length} subjects and ${SUBJECT_TEACHER_CANDIDATES.length} eligible subject teachers loaded.`, true);
  return true;
}

async function loadClassTeacherRows() {
  const { ok, data } = await api('/api/classes');
  if (!ok) return;
  ALLOCATION_CLASSES = data;
  $('class-teacher-list').innerHTML = data.length
    ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Grade</th><th>Class</th><th>Students</th><th>Class teacher</th><th>Save</th></tr></thead><tbody>${data.map((room) => `<tr><td>${esc(room.grade_name)}</td><td>${esc(room.class_name)}</td><td>${room.student_count}</td><td><select id="class-teacher-${room.id}"><option value="">No class teacher</option>${optionRows(ALLOCATION_TEACHERS, room.teacher_id, (teacher) => teacher.name)}</select></td><td><button type="button" onclick="saveClassTeacherAllocation(${room.id})">Save</button></td></tr>`).join('')}</tbody></table></div>`
    : '<p>No classes are registered yet.</p>';
}

async function saveClassTeacherAllocation(classId) {
  const { ok, data } = await api(`/api/classes/${classId}/teacher`, {
    method: 'PUT', json: { teacher_id: $(`class-teacher-${classId}`).value || null },
  });
  say('class-teacher-message', data.message, ok);
  if (ok) loadClassTeacherRows();
}

async function loadSubjectTeacherRows() {
  const { ok, data } = await api('/api/teacher-assignments');
  if (!ok) { say('subject-teacher-message', data.message || 'Could not load subject allocations.', false); return; }
  $('subject-teacher-list').innerHTML = data.length
    ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Class</th><th>Subject</th><th>Teacher</th><th>Actions</th></tr></thead><tbody>${data.map((assignment) => {
      const matchingSubjects = subjectsForClass(assignment.class_id);
      return `<tr><td><select id="subject-class-${assignment.id}" onchange="updateAssignedSubjectList(${assignment.id})">${optionRows(ALLOCATION_CLASSES, assignment.class_id, (room) => `${room.class_name} (${room.grade_name})`)}</select></td><td><select id="subject-name-${assignment.id}">${optionRows(matchingSubjects, assignment.subject_id, (subject) => subject.name)}</select></td><td><select id="subject-teacher-${assignment.id}">${optionRows(SUBJECT_TEACHER_CANDIDATES, assignment.teacher_id, (teacher) => `${teacher.name} (${teacher.role})`)}</select></td><td><button type="button" onclick="saveSubjectTeacherAllocation(${assignment.id})">Save</button> <button type="button" class="btn-danger" onclick="removeSubjectTeacherAllocation(${assignment.id})">Remove</button></td></tr>`;
    }).join('')}</tbody></table></div>`
    : '<p>No subject teacher allocations yet.</p>';
}

function updateAssignedSubjectList(id) {
  const classId = $(`subject-class-${id}`).value;
  const select = $(`subject-name-${id}`);
  const matching = subjectsForClass(classId);
  select.innerHTML = optionRows(matching, null, (subject) => subject.name);
  if (!matching.length) select.innerHTML = '<option value="">No subjects for this school section</option>';
}

async function saveSubjectTeacherAllocation(id) {
  const { ok, data } = await api(`/api/teacher-assignments/${id}`, { method: 'PUT', json: {
    class_id: $(`subject-class-${id}`).value,
    subject_id: $(`subject-name-${id}`).value,
    teacher_id: $(`subject-teacher-${id}`).value,
  }});
  say('subject-teacher-message', data.message, ok);
  if (ok) loadSubjectTeacherRows();
}

async function removeSubjectTeacherAllocation(id) {
  if (!confirm('Remove this teacher’s subject allocation?')) return;
  const { ok, data } = await api(`/api/teacher-assignments/${id}`, { method: 'DELETE' });
  say('subject-teacher-message', data.message, ok);
  if (ok) loadSubjectTeacherRows();
}

document.addEventListener('DOMContentLoaded', async () => {
  const loaded = await loadAllocationSetup();
  if (loaded) {
    await Promise.all([loadClassTeacherRows(), loadSubjectTeacherRows()]);
  }
  $('allocation-class').addEventListener('change', updateAllocationSubjectList);
  $('allocation-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const { ok, data } = await api('/api/teacher-assignments', { method: 'POST', json: {
      class_id: $('allocation-class').value,
      subject_id: $('allocation-subject').value,
      teacher_id: $('allocation-teacher').value,
    }});
    say('allocation-message', data.message, ok);
    if (ok) loadSubjectTeacherRows();
  });
});
