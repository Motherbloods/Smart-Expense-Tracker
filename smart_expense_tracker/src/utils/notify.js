export const notify = (message) => {
  const toast = document.createElement("div");
  toast.setAttribute("role", "alert");
  toast.textContent = message;
  toast.style.cssText =
    "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:100;max-width:90vw;padding:12px 16px;border-radius:8px;background:#0f172a;color:#fff;font-weight:600";
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
};
