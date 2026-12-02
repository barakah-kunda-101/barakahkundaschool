const GRADING_LABELS = ['A1', 'B2', 'B3', 'C4', 'C5', 'C6', 'D7', 'E8', 'F9'];

async function loadGradingBands() {
  const {ok, data} = await api('/api/grade-scale');
  if (!ok) return say('grading-scale-status', data.message || 'Could not load the grading system.', false);
  const byLetter = new Map(data.map((band) => [band.letter, band.min_score]));
  $('grading-scale-editor').innerHTML = GRADING_LABELS.map((letter, index) => `
    <label class="grading-band-row" for="grade-min-${letter}">
      <span class="grading-band-letter grade-${letter.toLowerCase()}">${letter}</span>
      <span class="grading-band-explainer">${index === 0 ? 'Highest grade' : index === 8 ? 'Lowest grade' : `Grade ${index + 1}`}</span>
      <span class="grading-band-range" data-grade-range="${letter}"></span>
      <span class="grading-band-input-wrap">Minimum mark<input id="grade-min-${letter}" data-grade-letter="${letter}" type="number" min="0" max="100" step="1" value="${byLetter.get(letter) ?? 0}" required></span>
    </label>`).join('');
  $('grading-scale-editor').querySelectorAll('[data-grade-letter]').forEach((input) => input.addEventListener('input', updateGradeRangePreview));
  updateGradeRangePreview();
}

function updateGradeRangePreview() {
  GRADING_LABELS.forEach((letter, index) => {
    const minimum = Number($(`grade-min-${letter}`)?.value);
    const upper = index === 0 ? 100 : Number($(`grade-min-${GRADING_LABELS[index - 1]}`)?.value) - 1;
    const target = document.querySelector(`[data-grade-range="${letter}"]`);
    if (target) target.textContent = Number.isFinite(minimum) && Number.isFinite(upper) && minimum <= upper
      ? `Range: ${minimum}–${upper}` : 'Check threshold order';
  });
}

async function saveGradingBands() {
  const bands = GRADING_LABELS.map((letter) => ({letter, min_score:$(`grade-min-${letter}`).value}));
  const values = bands.map((band) => Number(band.min_score));
  if (values.some((value) => !Number.isInteger(value) || value < 0 || value > 100)
      || values[8] !== 0 || values.some((value, index) => index < 8 && value <= values[index + 1])) {
    return say('grading-scale-status', 'Enter whole-number thresholds from 0 to 100, descending from A1 to F9. F9 must be 0.', false);
  }
  const {ok, data} = await api('/api/grade-scale', {method:'PUT', json:{bands}});
  say('grading-scale-status', data.message || (ok ? 'Grading system saved.' : 'Could not save grading system.'), ok);
  if (ok) await loadGradingBands();
}

document.addEventListener('DOMContentLoaded', () => {
  $('grading-scale-save').addEventListener('click', saveGradingBands);
  loadGradingBands();
});
