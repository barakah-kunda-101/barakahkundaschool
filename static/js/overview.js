async function loadAnalytics() {
  const { ok, data } = await api('/api/analytics');
  if (!ok) return;
  $('total-enrolled').innerText = data.total_enrolled;
  $('att-whole').innerText = data.whole_attendance + '%';
  $('att-auth').innerText = data.auth_absent + '%';
  $('att-unauth').innerText = data.unauth_absent + '%';
  $('att-late').innerText = data.late_arrivals + '%';
  $('bar-whole').style.width = data.whole_attendance + '%';
  $('bar-auth').style.width = data.auth_absent + '%';
  $('bar-unauth').style.width = data.unauth_absent + '%';
  $('bar-late').style.width = data.late_arrivals + '%';
  $('pos-points').innerText = '+' + data.pos_points;
  $('neg-points').innerText = '-' + data.neg_points;
  $('merit-score').innerText = 'Merit Score: ' + data.merit_score;
  $('glance-staff').innerText = data.total_staff;
  $('glance-onsite').innerText = data.staff_clocked_in;
  $('glance-classes').innerText = data.total_classes;
}

document.addEventListener('DOMContentLoaded', () => { loadAnalytics(); loadEvents(); });
document.addEventListener('clockchanged', loadAnalytics);

let analysisSearchTimer;
document.addEventListener('DOMContentLoaded', () => {
  const search = $('student-analysis-search');
  if (!search) return;
  search.addEventListener('input', () => {
    clearTimeout(analysisSearchTimer);
    analysisSearchTimer = setTimeout(searchStudentsForAnalysis, 220);
  });
  $('student-analysis-results').addEventListener('click', (event) => {
    const button = event.target.closest('[data-analysis-student]');
    if (button) loadStudentAnalysis(button.dataset.analysisStudent);
  });
});

async function searchStudentsForAnalysis() {
  const query = $('student-analysis-search').value.trim();
  const results = $('student-analysis-results');
  if (query.length < 2) { results.classList.remove('open'); results.innerHTML = ''; return; }
  const { ok, data } = await api('/api/student-analysis/search?q=' + encodeURIComponent(query));
  if (!ok) return;
  results.innerHTML = data.length ? data.map((student) => `
    <button type="button" class="hit" data-analysis-student="${student.id}">
      <span><strong>${esc(student.full_name)}</strong><br><small>${esc(student.class_name)}</small></span>
    </button>`).join('') : '<div class="none">No matching students in your access scope.</div>';
  results.classList.add('open');
}

async function loadStudentAnalysis(studentId) {
  const results = $('student-analysis-results');
  results.classList.remove('open');
  const output = $('student-analysis-output');
  output.innerHTML = '<p>Loading student analysis…</p>';
  const { ok, data } = await api(`/api/student-analysis/${studentId}`);
  if (!ok) { output.innerHTML = `<p class="msg err">${esc(data.message || 'Could not load analysis.')}</p>`; return; }
  $('student-analysis-search').value = `${data.student.full_name} (${data.student.grade_name} ${data.student.class_name})`;
  const attendance = data.weekly_attendance.length ? `<div class="table-wrap"><table class="data-table">
    <thead><tr><th>Date</th><th>Session</th><th>Status</th><th>Confirmation reason</th></tr></thead><tbody>
    ${data.weekly_attendance.map((a) => `<tr><td>${esc(a.date)}</td><td>${esc(a.session)}</td><td>${statusBadge(a.status)}</td><td>${esc(a.confirmation_reason || '—')}</td></tr>`).join('')}
    </tbody></table></div>` : '<p>No attendance entries this week.</p>';
  const behavior = data.weekly_behavior.length ? `<div class="table-wrap"><table class="data-table">
    <thead><tr><th>Date</th><th>Type</th><th>Level</th><th>Category</th><th>Sanction</th><th>Details</th></tr></thead><tbody>
    ${data.weekly_behavior.map((b) => `<tr><td>${esc(b.date)}</td><td>${esc(b.kind)}</td><td>${b.discipline_level ? `Level ${b.discipline_level}` : '—'}</td><td>${esc(b.category || '—')}</td><td>${esc(b.sanction || '—')}</td><td>${esc(b.note)}</td></tr>`).join('')}
    </tbody></table></div>` : '<p>No behaviour records this week.</p>';
  const months = data.monthly_attendance.map((m) => `<tr><td>${esc(m.month)}</td><td>${m.entries}</td><td>${m.present_or_late}</td><td>${m.late}</td>
    <td>${m.authorized_absent}</td><td>${m.unauthorized_absent}</td><td>${m.pending_confirmation}</td><td>${m.attendance_rate === null ? '—' : m.attendance_rate + '%'}</td></tr>`).join('');
  output.innerHTML = `<h4>${esc(data.student.full_name)} · ${esc(data.student.grade_name)} ${esc(data.student.class_name)}</h4>
    <p>Week: ${esc(data.week_start)} to ${esc(data.week_end)}</p>
    <h4>Weekly attendance</h4>${attendance}<h4>Weekly behaviour</h4>${behavior}
    <h4>Monthly attendance (last six months)</h4><div class="table-wrap"><table class="data-table"><thead><tr><th>Month</th><th>Entries</th><th>Present / late</th><th>Late</th><th>Authorized absent</th><th>Unauthorized absent</th><th>Awaiting confirmation</th><th>Attendance rate</th></tr></thead><tbody>${months}</tbody></table></div>`;
}
