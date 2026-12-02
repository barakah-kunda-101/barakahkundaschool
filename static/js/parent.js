function childCard(c) {
  const a = c.attendance, r = c.report;
  const counts = a ? a.counts : null;
  return `
  <div class="child-card">
    <div class="detail-head">${avatar(c.full_name, c.photo_url, 'lg')}
      <div><h3>${esc(c.full_name)}</h3>
        <div>${esc(c.class_name || 'Class not allocated yet')}${c.grade_name ? ' · ' + esc(c.grade_name) : ''}</div>
        <div style="color:var(--text-muted)">Born ${esc(c.dob)}</div></div></div>

    <div class="stat-tiles">
      ${r ? `<div class="tile"><b>${r.subjects.length ? (r.aggregate !== null ? r.aggregate : r.average + '%') : '–'}</b>${r.aggregate !== null ? 'Aggregate points' : 'Average mark'}</div>
      <div class="tile"><b>${r.subjects.length ? esc(r.overall_grade) : '–'}</b>Overall grade</div>` : ''}
      ${a ? `<div class="tile"><b>${a.attendance_pct === null ? '–' : a.attendance_pct + '%'}</b>Attendance</div>` : ''}
    </div>

    <div class="tabs">
      ${r ? `<button class="tab-btn active" data-tab="g_${c.id}">Grades</button>` : ''}
      ${a ? `<button class="tab-btn ${r ? '' : 'active'}" data-tab="a_${c.id}">Attendance</button>` : ''}
      <button class="tab-btn ${!r && !a ? 'active' : ''}" data-tab="t_${c.id}">Timetable &amp; Exams</button>
    </div>

    ${r ? `<div class="tab-panel active" id="g_${c.id}">${reportTable(r)}</div>` : ''}

    ${a ? `<div class="tab-panel ${r ? '' : 'active'}" id="a_${c.id}">
      <p>Present ${counts.present} · Late ${counts.late} · Authorised absent ${counts.authorized_absent} · Unauthorised absent ${counts.unauthorized_absent}</p>
      ${a.recent.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Status</th></tr></thead><tbody>
        ${a.recent.map((x) => `<tr><td>${esc(x.date || '')}</td><td>${statusBadge(x.status)}</td></tr>`).join('')}
      </tbody></table></div>` : '<p>No attendance recorded yet.</p>'}
    </div>` : ''}

    <div class="tab-panel ${!r && !a ? 'active' : ''}" id="t_${c.id}">
      <h4>Upcoming exams</h4>
      ${c.exams.length ? `<table class="data-table"><thead><tr><th>Date</th><th>Time</th><th>Subject</th><th>Exam</th><th>Venue</th></tr></thead><tbody>
        ${c.exams.map((e) => `<tr><td>${esc(e.exam_date)}</td><td>${esc(e.start_time)}-${esc(e.end_time)}</td><td>${esc(e.subject_name)}</td><td>${esc(e.title)}</td><td>${esc(e.venue)}</td></tr>`).join('')}
      </tbody></table>` : '<p>No upcoming exams.</p>'}
      <h4 style="margin-top:14px">Weekly timetable</h4>
      ${c.timetable.length ? `<table class="data-table"><thead><tr><th>Day</th><th>Time</th><th>Subject</th><th>Teacher</th></tr></thead><tbody>
        ${c.timetable.map((e) => `<tr><td>${esc(e.day_of_week)}</td><td>${esc(e.start_time)}-${esc(e.end_time)}</td><td>${esc(e.subject_name)}</td><td>${esc(e.teacher_name)}</td></tr>`).join('')}
      </tbody></table>` : '<p>No timetable published yet.</p>'}
    </div>
  </div>`;
}

async function loadParentMessages() {
  const {ok, data} = await api('/api/parent/messages');
  if (!ok) { $('parent-message-thread').textContent = data.message || 'Could not load messages.'; return; }
  $('parent-message-thread').innerHTML = data.length ? data.map(message => `
    <article class="parent-message-card ${message.incoming && !message.is_read ? 'unread' : ''}">
      <div class="parent-message-meta"><strong>${message.incoming ? 'School reply' : 'You sent'}</strong><span>${esc(message.from)} · ${esc(message.sent_at)}</span></div>
      <h5>${esc(message.subject)}</h5><p>${esc(message.body)}</p>
      ${message.incoming && !message.is_read ? `<button type="button" class="btn-secondary" onclick="markParentMessageRead(${message.id})">Mark reply as read</button>` : ''}
    </article>`).join('') : '<p>No school messages yet. Send a message above to contact the office.</p>';
}

async function markParentMessageRead(id) {
  await api(`/api/parent/messages/${id}/read`, {method:'POST'});
  loadParentMessages();
}

document.addEventListener('DOMContentLoaded', async () => {
  loadEvents();
  loadParentMessages();
  $('parent-contact-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const {ok, data} = await api('/api/parent/contact', {method:'POST', json:{
      subject:$('parent-contact-subject').value, body:$('parent-contact-body').value,
    }});
    say('parent-contact-status', data.message, ok);
    if (ok) { $('parent-contact-body').value = ''; loadParentMessages(); }
  });
  const { ok, data } = await api('/api/parent/overview');
  if (!ok) { $('parent-intro').textContent = 'Could not load your children.'; return; }
  $('parent-intro').innerHTML = data.children.length
    ? `Showing children linked to your registered phone number.`
    : `No child is linked to your registered phone number yet. Please tell the school office which phone number to use.`;
  if (!data.reports_released) {
    $('parent-intro').innerHTML += ' <strong>Term reports are not available yet. The IT administrator will release them when they are ready.</strong>';
  }
  $('children').innerHTML = data.children.map(childCard).join('');
  // tabs were injected after the first initTabs() run — bind them again
  document.querySelectorAll('#children .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.child-card');
      card.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      card.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      $(btn.dataset.tab).classList.add('active');
    });
  });
});
