(function (BA) {
/* Small DOM lookup and option-list helpers shared by the editor overlays. */

function el(id) {
  return document.getElementById(id);
}

function kindOptionsHtml(kinds, { autoLabel = null, allLabel = null } = {}) {
  const { CARD_KINDS, KIND_LABELS, escapeHtml } = BA;
  const list = kinds || CARD_KINDS;
  let html = "";
  if (allLabel != null) html += `<option value="">${escapeHtml(allLabel)}</option>`;
  if (autoLabel != null) html += `<option value="auto">${escapeHtml(autoLabel)}</option>`;
  for (const k of list) {
    html += `<option value="${k}">${escapeHtml(KIND_LABELS[k] || k)}</option>`;
  }
  return html;
}

/* Arrows or hjkl move focus between the visible, enabled buttons of a menu
   or swatch row, Home/End jump to the ends. The keys stop here, so canvas
   commands bound to hjkl do not fire while the row has focus. */
const ARROW_STEPS = { ArrowDown: 1, j: 1, ArrowRight: 1, l: 1, ArrowUp: -1, k: -1, ArrowLeft: -1, h: -1 };
const ARROW_EDGES = { Home: 0, End: -1 };
function arrowNav(container) {
  container.addEventListener("keydown", (event) => {
    const step = ARROW_STEPS[event.key];
    const edge = ARROW_EDGES[event.key];
    if (!step && edge === undefined) return;
    const items = [...container.querySelectorAll("button:not([disabled])")].filter(b => b.checkVisibility());
    if (!items.length) return;
    event.preventDefault();
    event.stopPropagation();
    const at = items.indexOf(document.activeElement);
    const index = !step ? edge : at < 0 ? (step > 0 ? 0 : -1) : (at + step) % items.length;
    items.at(index).focus();
  });
}

Object.assign(BA, { el, kindOptionsHtml, arrowNav });
})(window.BA = window.BA || {});
