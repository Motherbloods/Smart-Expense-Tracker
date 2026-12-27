const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

document.addEventListener("keydown", (event) => {
  const dialog = document.querySelector('[role="dialog"][aria-modal="true"]');
  if (!dialog) return;

  if (event.key === "Escape") {
    dialog.previousElementSibling?.click();
    return;
  }

  if (event.key !== "Tab") return;
  const items = dialog.querySelectorAll(FOCUSABLE);
  if (items.length === 0) return;
  const first = items[0];
  const last = items[items.length - 1];
  const outside = !dialog.contains(document.activeElement);

  if (event.shiftKey && (outside || document.activeElement === first)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (outside || document.activeElement === last)) {
    event.preventDefault();
    first.focus();
  }
});
