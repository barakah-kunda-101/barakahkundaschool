async function loadInbox() {
  const { ok, data } = await api('/api/messages/inbox');
  if (!ok) return;
  $('inbox-list').innerHTML = data.length ? data.map((m) => `
    <div class="card" style="margin-bottom:10px; ${m.is_read ? '' : 'border-left: 3px solid var(--accent-color);'}">
      <strong>${esc(m.subject)}</strong>
      <span style="color: var(--text-muted); font-size: 11px;">from ${esc(m.from)} — ${esc(m.sent_at)}</span>
      <p style="white-space: pre-wrap">${esc(m.body)}</p>
      ${m.is_read ? '' : `<button class="btn-accent" onclick="markMessageRead(${m.id})">Mark as read</button>`}
      <button type="button" onclick="deleteMessage(${m.id})">Delete</button>
      ${m.from_role === 'Parent' && ['Admin','Principal','Vice Principal'].includes(document.body.dataset.role) ? `<details class="parent-reply-box"><summary>Reply to parent</summary><form onsubmit="replyToParent(event, ${m.sender_id})"><label>Subject<input name="subject" maxlength="150" value="${esc(m.subject.startsWith('Re:') ? m.subject : 'Re: ' + m.subject)}" required></label><label>Reply<textarea name="body" maxlength="4000" rows="3" required></textarea></label><button type="submit">Send reply</button><div class="reply-status msg" role="status"></div></form></details>` : ''}
    </div>`).join('') : '<p>No messages received yet.</p>';
}

async function replyToParent(event, parentId) {
  event.preventDefault();
  const form = event.currentTarget;
  const {ok, data} = await api('/api/messages', {method:'POST', json:{
    recipient_id:parentId, subject:form.elements.subject.value, body:form.elements.body.value,
  }});
  const status = form.querySelector('.reply-status');
  status.textContent = data.message || 'Could not send reply.';
  status.className = `reply-status msg ${ok ? 'ok' : 'err'}`;
  if (ok) { form.elements.body.value = ''; loadInbox(); loadSent(); }
}

async function loadSent() {
  const { ok, data } = await api('/api/messages/sent');
  if (!ok) return;
  $('sent-list').innerHTML = data.length ? data.map((m) => `
    <div class="card" style="margin-bottom:10px;">
      <strong>${esc(m.subject)}</strong>
      <span style="color: var(--text-muted); font-size: 11px;">to ${esc(m.to)} — ${esc(m.sent_at)}</span>
      <p style="white-space: pre-wrap">${esc(m.body)}</p>
      <button type="button" onclick="deleteMessage(${m.id})">Delete</button>
    </div>`).join('') : '<p>No messages sent yet.</p>';
}

async function deleteMessage(id) {
  if (!window.confirm('Move this message from your folder to the recycle bin? IT can restore it.')) return;
  const {ok, data} = await api(`/api/messages/${id}`, {method:'DELETE'});
  if (!ok) { window.alert(data.message || 'Could not delete message.'); return; }
  loadInbox(); loadSent(); refreshUnread();
}

async function loadRecycleBin() {
  const box = $('recycle-bin-list');
  if (!box) return;
  const {ok, data} = await api('/api/messages/recycle-bin');
  if (!ok) { box.textContent = data.message || 'Could not load recycle bin.'; return; }
  box.innerHTML = data.length ? data.map((m) => `
    <div class="card" style="margin-bottom:10px;">
      <strong>${esc(m.subject)}</strong>
      <span style="color:var(--text-muted);font-size:11px;">from ${esc(m.from)} to ${esc(m.to)} — ${esc(m.sent_at)}</span>
      <p style="white-space:pre-wrap">${esc(m.body)}</p>
      <small>Deleted from: ${[m.sender_deleted ? 'sender Sent' : '', m.recipient_deleted ? 'recipient Inbox' : ''].filter(Boolean).join(' and ')}</small><br>
      <button type="button" class="btn-accent" onclick="restoreMessage(${m.id})">Restore message</button>
    </div>`).join('') : '<p>The recycle bin is empty.</p>';
}

async function restoreMessage(id) {
  const {ok, data} = await api(`/api/messages/${id}/restore`, {method:'POST'});
  if (!ok) { window.alert(data.message || 'Could not restore message.'); return; }
  loadRecycleBin(); loadInbox(); loadSent(); refreshUnread();
}

async function markMessageRead(id) {
  await api(`/api/messages/${id}/read`, { method: 'POST' });
  loadInbox(); refreshUnread();
}

document.addEventListener('DOMContentLoaded', async () => {
  const dir = await api('/api/staff-directory');
  if (dir.ok) setOptions('msg_recipient_id', dir.data, (u) => u.id, (u) => `${u.username} (${u.role})`);
  loadInbox(); loadSent(); loadRecycleBin();

  $('message-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await api('/api/messages', { method: 'POST', json: {
      recipient_id: $('msg_recipient_id').value, subject: $('msg_subject').value, body: $('msg_body').value } });
    say('message-status', data.message, ok);
    if (ok) { e.target.reset(); loadSent(); }
  });

  const broadcastForm = $('broadcast-form');
  if (broadcastForm) broadcastForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await api('/api/messages/broadcast', { method: 'POST', json: {
      subject: $('broadcast-subject').value, body: $('broadcast-body').value,
    }});
    say('broadcast-status', data.message, ok);
    if (ok) { e.target.reset(); loadSent(); }
  });
});
