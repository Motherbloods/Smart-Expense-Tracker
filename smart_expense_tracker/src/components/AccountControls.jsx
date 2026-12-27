import { useState } from "react";
import axiosInstance from "../api/axiosInstance";
import { notify } from "../utils/notify";

export default function AccountControls() {
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);

  if (!localStorage.getItem("telegramId")) return null;

  const exportData = async () => {
    setBusy(true);
    try {
      const { data } = await axiosInstance.get("/account/export", { responseType: "blob" });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "smart-expense-data.json";
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      notify("Gagal mengunduh data. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const removeAccount = async () => {
    setBusy(true);
    try {
      await axiosInstance.delete("/account", { data: { confirm: confirmText } });
      localStorage.removeItem("telegramId");
      localStorage.removeItem("userData");
      window.location.href = "/";
    } catch (error) {
      notify(error.response?.data?.message || "Gagal menghapus akun.");
      setBusy(false);
    }
  };

  return (
    <section className="mt-10 rounded-md border border-[var(--line)] p-5">
      <h2 className="text-xl font-extrabold">Kelola data Anda</h2>
      <button type="button" onClick={exportData} disabled={busy} className="mt-4 rounded-md bg-[var(--brand)] px-5 py-3 font-bold text-white disabled:opacity-60">
        Unduh semua data
      </button>
      <label htmlFor="confirmDelete" className="mt-6 block text-sm font-bold">
        Ketik HAPUS untuk menghapus akun dan seluruh data secara permanen
      </label>
      <input id="confirmDelete" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} className="mt-2 w-full rounded-md border border-[var(--line)] px-4 py-3" />
      <button type="button" onClick={removeAccount} disabled={busy || confirmText !== "HAPUS"} className="mt-3 rounded-md border border-[var(--danger)] px-5 py-3 font-bold text-[var(--danger)] disabled:opacity-50">
        Hapus akun
      </button>
    </section>
  );
}
