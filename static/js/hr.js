let STAFF = [];

const money = (n) => Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function siteBadge(label) {
  const cls = label === 'On site' ? 'b-on' : label === 'Off site' ? 'b-off' : 'b-na';
  return `<span class="badge ${cls}">${esc(label)}</span>`;
}

async function loadStaff() {
  const { ok, data } = await api('/api/staff');
  if (!ok) return;
  STAFF = data;
  setOptions('sa_staff', data, (u) => u.id, (u) => `${u.full_name} (${u.role})`);
  setOptions('ps_staff', data, (u) => u.id, (u) => `${u.full_name} (${u.role})`);
  setOptions('doc_staff', data, (u) => u.id, (u) => `${u.full_name} (${u.role})`);
  document.querySelector('#staff-table tbody').innerHTML = data.map((u) => `
    <tr class="clickable" onclick="openDetail('staff', ${u.id})">
      <td>${esc(u.full_name)}</td><td>${esc(u.role)}</td><td>${esc(u.position)}</td><td>${esc(u.email)}</td>
      <td>${esc(u.phone)}</td><td>${u.base_salary != null ? money(u.base_salary) : '—'}</td>
      <td><button type="button" onclick="event.stopPropagation(); editStaffAccount(${u.id})">Edit</button>
      <button type="button" class="btn-danger" onclick="event.stopPropagation(); deleteStaffAccount(${u.id}, ${esc(JSON.stringify(u.full_name))})">Delete</button></td></tr>`).join('');
}

async function editStaffAccount(id) {
  const { ok, data } = await api(`/api/staff/${id}`);
  if (!ok) return alert(data.message || 'Could not load the staff account.');
  const full_name = prompt('Full name:', data.full_name); if (full_name === null) return;
  const username = prompt('Username:', data.username); if (username === null) return;
  const role = prompt('Role (Teacher, Admin, Vice Principal, Principal, Management, IT Admin, HR):', data.role); if (role === null) return;
  const position = prompt('Position:', data.position || ''); if (position === null) return;
  const email = prompt('Email (HR may leave blank):', data.email || ''); if (email === null) return;
  const phone = prompt('Phone:', data.phone || ''); if (phone === null) return;
  const salary = prompt('Monthly base salary:', data.base_salary ?? ''); if (salary === null) return;
  const password = prompt('New password (leave blank to keep the current password):', ''); if (password === null) return;
  const result = await api(`/api/staff/${id}`, { method: 'PUT', json: {
    full_name, username, role, position, email, phone, base_salary: salary, password,
  }});
  alert(result.data.message || (result.ok ? 'Staff account updated.' : 'Could not update staff account.'));
  if (result.ok) loadStaff();
}

async function deleteStaffAccount(id, name) {
  if (!confirm(`Permanently delete ${name}'s account and associated payslips, documents, attendance, messages and duties? Teaching allocations will be cleared.`)) return;
  const { ok, data } = await api(`/api/staff/${id}`, { method: 'DELETE' });
  if (!ok) return alert(data.message || 'Could not delete staff account.');
  loadStaff();
}

async function loadStaffAttendance() {
  const params = new URLSearchParams();
  if ($('sa_date').value) params.set('date', $('sa_date').value);
  if ($('sa_staff').value) params.set('staff_id', $('sa_staff').value);
  const { ok, data } = await api('/api/staff-attendance?' + params);
  if (!ok) return;
  const map = (url, label) => url ? ` <a href="${esc(url)}" target="_blank" rel="noopener">map</a>` : '';
  document.querySelector('#staff-attendance-table tbody').innerHTML = data.length ? data.map((r) => `
    <tr><td>${esc(r.username)}</td><td>${esc(r.role)}</td>
    <td>${esc(r.clock_in)}</td><td>${siteBadge(r.in_location)}${map(r.in_map)}</td>
    <td>${esc(r.clock_out || 'Not clocked out')}</td>
    <td>${r.clock_out ? siteBadge(r.out_location) + map(r.out_map) : '—'}</td>
    <td>${r.hours_worked !== null ? r.hours_worked : '—'}</td></tr>`).join('')
    : '<tr><td colspan="7">No attendance records for this selection.</td></tr>';
}

async function loadPayslips() {
  const { ok, data } = await api('/api/payslips');
  if (!ok) return;
  document.querySelector('#payslips-table tbody').innerHTML = data.length ? data.map((p) => `
    <tr><td>${esc(p.month)}</td><td>${esc(p.staff_name)}</td><td>${money(p.basic_salary)}</td>
    <td>${money(p.allowances)}</td><td>${money(p.deductions)}</td><td><strong>${money(p.net_pay)}</strong></td>
    <td><a href="/payslip/${p.id}" target="_blank">View / Print</a>
      <button class="btn-danger" onclick="deletePayslip(${p.id})">Delete</button></td></tr>`).join('')
    : '<tr><td colspan="7">No payslips issued yet.</td></tr>';
}

async function deletePayslip(id) {
  if (!confirm('Delete this payslip?')) return;
  const { ok, data } = await api('/api/payslips/' + id, { method: 'DELETE' });
  say('payslip-message', data.message, ok);
  loadPayslips();
}

function updateNet() {
  const net = Number($('ps_basic').value || 0) + Number($('ps_allow').value || 0) - Number($('ps_deduct').value || 0);
  $('ps_net').value = money(net);
}

async function loadDocuments() {
  const { ok, data } = await api('/api/staff-documents');
  if (!ok || !$('documents-table')) return;
  document.querySelector('#documents-table tbody').innerHTML = data.length ? data.map((d) => `<tr><td>${esc(d.uploaded_at)}</td><td>${esc(d.staff_name)}</td><td>${esc(d.document_type)}</td><td><a href="/api/staff-documents/${d.id}">Download</a></td></tr>`).join('') : '<tr><td colspan="4">No staff documents stored.</td></tr>';
}

document.addEventListener('DOMContentLoaded', () => {
  $('sa_date').value = today();
  $('ps_month').value = today().slice(0, 7);
  loadStaff().then(loadStaffAttendance);
  loadPayslips();
  loadDocuments();

  $('ps_staff').addEventListener('change', () => {
    const u = STAFF.find((s) => String(s.id) === $('ps_staff').value);
    $('ps_basic').value = u && u.base_salary != null ? u.base_salary : '';
    updateNet();
  });
  ['ps_basic', 'ps_allow', 'ps_deduct'].forEach((id) => $(id).addEventListener('input', updateNet));

  $('payslip-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await api('/api/payslips', { method: 'POST', json: {
      staff_id: $('ps_staff').value, month: $('ps_month').value, basic_salary: $('ps_basic').value,
      allowances: $('ps_allow').value, deductions: $('ps_deduct').value, notes: $('ps_notes').value } });
    say('payslip-message', data.message, ok);
    if (ok) { $('ps_notes').value = ''; loadPayslips(); }
  });

  $('staff-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await api('/api/staff', { method: 'POST', json: {
      full_name: $('st_full_name').value, role: $('st_role').value, position: $('st_position').value,
      email: $('st_email').value, phone: $('st_phone').value, username: $('st_username').value,
      password: $('st_password').value, base_salary: $('st_salary').value,
    }});
    say('staff-message', data.message, ok);
    if (ok) { e.target.reset(); loadStaff(); }
  });
  $('document-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = new FormData();
    form.append('staff_id', $('doc_staff').value); form.append('document_type', $('doc_type').value);
    form.append('document', $('doc_file').files[0]);
    const { ok, data } = await api('/api/staff-documents', { method: 'POST', form });
    say('document-message', data.message, ok);
    if (ok) { e.target.reset(); loadDocuments(); }
  });
});
document.addEventListener('clockchanged', loadStaffAttendance);
