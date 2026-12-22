// Raycasting & Accessible Part Inspection Controller
export function bindPartListSelection(listEl, onSelect) {
  if (!listEl) return;
  listEl.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-part-id]');
    if (btn) {
      onSelect(btn.getAttribute('data-part-id'));
    }
  });
}
