const DRAG_THRESHOLD = 12;
const SETTLE_THRESHOLD = 28;
function bindChoiceDrag(track, { onDrag, onSettle }) {
  const controller = new AbortController();
  const listeners = { signal: controller.signal };
  let pointer = null;
  let suppressClick = false;
  track.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || pointer) return;
    suppressClick = false;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
  }, listeners);
  window.addEventListener("pointermove", (event) => {
    if ((pointer == null ? void 0 : pointer.id) !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.dragging) {
      if (Math.abs(dy) >= DRAG_THRESHOLD && Math.abs(dy) > Math.abs(dx)) {
        pointer = null;
        return;
      }
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      pointer.dragging = true;
      track.setPointerCapture(event.pointerId);
    }
    onDrag(dx);
  }, listeners);
  function finish(event, canceled) {
    if ((pointer == null ? void 0 : pointer.id) !== event.pointerId) return;
    const start = pointer;
    pointer = null;
    if (!start.dragging) return;
    const dx = event.clientX - start.x;
    suppressClick = !canceled;
    onSettle(!canceled && Math.abs(dx) >= SETTLE_THRESHOLD ? -Math.sign(dx) : 0, dx);
  }
  window.addEventListener("pointerup", (event) => finish(event, false), listeners);
  window.addEventListener("pointercancel", (event) => finish(event, true), listeners);
  track.addEventListener("lostpointercapture", (event) => finish(event, true), listeners);
  track.addEventListener("click", (event) => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, { ...listeners, capture: true });
  return () => controller.abort();
}
export {
  bindChoiceDrag
};
