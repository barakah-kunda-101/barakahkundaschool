// Marks Records: Assessment and Exam marks in separate tables, organised by term.
const MR_IS_VICE = document.body.dataset.role === 'Vice Principal';
let KIND = location.pathname.endsWith('/marks') && new URLSearchParams(location.search).get('type') === 'exam' ? 'Exam' : 'Assignment';
let TERM_NO = null;
let OTHER_TERMS = [];

function currentTerm() {
  const other = $('mr_other_term').value;
  if (other) return other;
  return TERM_NO ? `Term ${TERM_NO} ${$('mr_year').value}` : '';
}

function paintControls() {
  $('mr_kind_assessment').classList.toggle('active', KIND === 'Assignment');
  $('mr_kind_exam').classList.toggle('active', KIND === 'Exam');
  document.querySelectorAll('.term-pill').forEach((b) =>
    b.classList.toggle('active', !$('mr_other_term').value && Number(b.dataset.term) === TERM_NO));
}

function mrSetKind(kind) {
  KIND = kind;
  if (location.pathname.endsWith('/marks')) history.replaceState(null, '', kind === 'Exam' ? '?type=exam' : '?type=assessment');
  paintControls();
  mrLoad();
}

function markCell(cell) {
  if (!cell || !cell.entries.length) return '<span class="muted">—</span>';
  const lines = cell.entries.map((e) => {
    if (MR_IS_VICE) {
      return `<div class="mark-record-edit-row">
        <input class="mark-score-input" id="mr-mark-score-${e.id}" type="number" min="0" max="100" step="1" value="${e.score}" aria-label="${KIND} mark">
        <small>${esc(e.title || KIND)} · ${esc(e.grade_letter)}</small>
        <span class="exam-mark-actions"><button type="button" onclick="mrSaveMark(${e.id})">Save</button><button type="button" class="btn-danger" onclick="mrDeleteMark(${e.id})">Delete</button></span>
      </div>`;
    }
    const edit = MR_IS_VICE
      ? ` <a href="#" class="no-print" title="Correct this mark" onclick="mrCorrectMark(${e.id}, ${e.score}); return false;">✎</a>` : '';
    return `<div>${cell.entries.length > 1 || KIND === 'Assignment' ? `<small>${esc(e.title)}:</small> ` : ''}<strong>${e.score}</strong>${edit}</div>`;
  }).join('');
  const avg = cell.entries.length > 1 ? `<div class="cell-avg">Avg ${cell.average} (${esc(cell.grade_letter)})</div>` : '';
  return lines + avg;
}

async function mrLoad() {
  const classId = $('mr_class').value, term = currentTerm();
  const out = $('mr_output');
  paintControls();
  if (!classId || !term) { out.innerHTML = ''; return say('mr_message', 'Choose a term and a class to see the marks.', true); }
  const q = new URLSearchParams({ class_id: classId, term, assessment_type: KIND });
  const { ok, data } = await api('/api/marks-sheet?' + q);
  if (!ok) { out.innerHTML = ''; return say('mr_message', data.message || 'Could not load marks.', false); }
  const title = `${KIND === 'Exam' ? 'Exam Marks' : 'Assessment Marks'} · ${data.grade_name} ${data.class_name} · ${termLabel(data.term)}`;
  say('mr_message', data.mark_count ? `${data.mark_count} marks recorded.` : 'No marks have been entered for this class, term and category yet.', !!data.mark_count);
  if (!data.subjects.length) { out.innerHTML = `<h3>${esc(title)}</h3><p>No subjects are allocated to this class yet.</p>`; return; }
  const yearMatch = data.term.match(/\b(?:19|20)\d{2}(?:\s*[-/]\s*\d{2,4})?\b/);
  const academicYear = yearMatch ? yearMatch[0] : String(new Date().getFullYear());
  const category = KIND === 'Exam' ? 'Exam' : 'Assessment';
  const totalPossible = data.subjects.length * 100;
  out.innerHTML = `<header class="marks-sheet-header"><h3>STUDENT RESULT SHEET</h3>
      <p><strong>Academic Year:</strong> ${esc(academicYear)}</p>
      <p><strong>Class:</strong> ${esc(data.grade_name)} ${esc(data.class_name)} <strong>${category}:</strong> ${esc(termLabel(data.term))}</p>
    </header>
    <div class="table-wrap"><table class="data-table marks-table result-sheet-table"><thead><tr><th>S.No.</th><th>Roll No.</th><th>Student Name</th>
      ${data.subjects.map((s) => `<th>${esc(s.name)}<small>(100)</small></th>`).join('')}<th>Total (${totalPossible})</th><th>Percentage (%)</th></tr></thead><tbody>
      ${data.students.map((st, index) => {
        const scores = data.subjects.map((subject) => st.cells[String(subject.id)]?.average).filter((score) => score !== null && score !== undefined);
        const total = scores.reduce((sum, score) => sum + Number(score), 0);
        const percentage = scores.length === data.subjects.length && data.subjects.length
          ? (total / totalPossible * 100).toFixed(2) : null;
        return `<tr><td>${index + 1}</td><td>${esc(st.student_number || '—')}</td><td>${esc(st.student_name)}</td>
          ${data.subjects.map((s) => `<td>${markCell(st.cells[String(s.id)])}</td>`).join('')}
          <td class="result-total">${scores.length ? Number(total.toFixed(1)) : '—'}</td><td class="result-percent">${percentage === null ? '—' : `${percentage}%`}</td></tr>`;
      }).join('')}
      </tbody></table></div>`;
}

async function mrCorrectMark(id, oldScore) {
  const value = prompt(`Correct the mark (0–100). Current mark: ${oldScore}`, oldScore);
  if (value === null) return;
  const { ok, data } = await api(`/api/results/${id}`, { method: 'PUT', json: { score: value } });
  say('mr_message', data.message, ok);
  if (ok) mrLoad();
}

async function mrSaveMark(id) {
  const score = $(`mr-mark-score-${id}`)?.value;
  if (score === undefined || score === '') return say('mr_message', 'Enter a score from 0 to 100.', false);
  const {ok, data} = await api(`/api/results/${id}`, {method:'PUT', json:{score}});
  say('mr_message', data.message || (ok ? `${KIND} mark saved.` : `Could not save ${KIND.toLowerCase()} mark.`), ok);
  if (ok) await mrLoad();
}

async function mrDeleteMark(id) {
  if (!confirm(`Delete this ${KIND.toLowerCase()} mark? This cannot be undone.`)) return;
  const {ok, data} = await api(`/api/results/${id}`, {method:'DELETE'});
  say('mr_message', data.message || (ok ? `${KIND} mark deleted.` : `Could not delete ${KIND.toLowerCase()} mark.`), ok);
  if (ok) await mrLoad();
}

function mrPrint() {
  if (!$('mr_output').innerHTML) return say('mr_message', 'Show a table first, then print.', false);
  document.body.classList.add('print-marks');
  window.print();
  setTimeout(() => document.body.classList.remove('print-marks'), 500);
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!document.getElementById('marks-records')) return;
  const year = new Date().getFullYear();
  $('mr_year').innerHTML = [year + 1, year, year - 1, year - 2, year - 3].map((y) => `<option ${y === year ? 'selected' : ''}>${y}</option>`).join('');

  const classes = await api('/api/teacher/classes');
  const list = classes.ok && classes.data.length ? classes.data : (await api('/api/classes')).data || [];
  setOptions('mr_class', list, (c) => c.id, (c) => `${c.grade_name} — ${c.class_name}`);
  if (list.length === 1) $('mr_class').value = list[0].id;

  // older terms saved under other names stay reachable
  const terms = await api('/api/terms');
  OTHER_TERMS = (terms.ok ? terms.data : []).filter((t) => !/^term\s*[123]\s*\d{4}$/i.test(t));
  if (OTHER_TERMS.length) {
    $('mr_other_box').style.display = 'block';
    $('mr_other_term').innerHTML = '<option value="">—</option>' + OTHER_TERMS.map((t) => `<option>${esc(t)}</option>`).join('');
  }

  document.querySelectorAll('.term-pill').forEach((b) => b.addEventListener('click', () => {
    TERM_NO = Number(b.dataset.term); $('mr_other_term').value = ''; mrLoad();
  }));
  ['mr_year', 'mr_class', 'mr_other_term'].forEach((id) => $(id).addEventListener('change', () => {
    if (id === 'mr_year') $('mr_other_term').value = '';
    mrLoad();
  }));
  paintControls();
  mrLoad();
});

document.addEventListener('marksSaved', () => { if (document.getElementById('marks-records')) mrLoad(); });
