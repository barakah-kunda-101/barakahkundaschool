const KUNDA_NAMES = ['Fort Bullen', 'Kachikally', 'Sannementereng', 'Folonko'];
const kundaClass = (name) => ({'Fort Bullen':'fort-bullen','Kachikally':'kachikally','Sannementereng':'sannementereng','Folonko':'folonko'}[name] || '');
const kundaEsc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

async function loadKundaGroups() {
  const {ok, data} = await api('/api/kundas');
  const host = document.querySelector('#kunda-groups');
  if (!ok) { host.textContent = data.message || 'Could not load Kunda groups.'; return; }
  const note = document.querySelector('#kunda-assignment-note');
  if (document.body.dataset.role === 'Teacher') {
    note.textContent = data.assigned_kundas.length ? `You are assigned to: ${data.assigned_kundas.join(', ')}.` : 'No Kunda has been assigned to your teacher account yet.';
  }
  host.innerHTML = data.kundas.length ? data.kundas.map(group => `
    <section class="kunda-card kunda-${kundaClass(group.name)}"><h3><span class="kunda-color-chip">${kundaEsc(group.name)}</span> <small>(${group.students.length} students)</small></h3>
      ${group.students.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Student</th><th>Code</th><th>Class</th><th>Status</th></tr></thead><tbody>${group.students.map(s => `<tr><td>${kundaEsc(s.full_name)}</td><td>${kundaEsc(s.student_code || '—')}</td><td>${kundaEsc(s.class_name || 'Not allocated')}</td><td>${kundaEsc(s.status || '—')}</td></tr>`).join('')}</tbody></table></div>` : '<p>No students assigned.</p>'}
    </section>`).join('') : '<p>No Kunda is assigned to your account. Ask an administrator to assign you.</p>';
}

async function loadKundaTeachers() {
  if (document.body.dataset.role !== 'Admin') return;
  const {ok, data} = await api('/api/kundas/teachers');
  const host = document.querySelector('#kunda-teachers');
  if (!ok) { host.textContent = data.message || 'Could not load teachers.'; return; }
  host.innerHTML = data.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Teacher</th><th>Kunda assignments</th><th>Save</th></tr></thead><tbody>${data.map(t => `<tr><td>${kundaEsc(t.name)}</td><td>${KUNDA_NAMES.map(k => `<label style="display:inline-flex;gap:.35rem;margin:.25rem .7rem .25rem 0"><input type="checkbox" value="${kundaEsc(k)}" data-teacher="${t.id}" ${t.kundas.includes(k) ? 'checked' : ''}>${kundaEsc(k)}</label>`).join('')}</td><td><button type="button" onclick="saveTeacherKundas(${t.id})">Save</button></td></tr>`).join('')}</tbody></table></div>` : '<p>No teacher accounts found.</p>';
}

async function saveTeacherKundas(id) {
  const kundas = [...document.querySelectorAll(`input[data-teacher="${id}"]:checked`)].map(input => input.value);
  const {ok, data} = await api(`/api/kundas/teachers/${id}`, {method:'PUT', json:{kundas}});
  const msg = document.querySelector('#kunda-teacher-message');
  msg.textContent = data.message || 'Could not save assignments.';
  msg.className = `msg ${ok ? 'success' : 'error'}`;
  if (ok) loadKundaGroups();
}

document.addEventListener('DOMContentLoaded', () => { loadKundaGroups(); loadKundaTeachers(); });
