import { useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Edit, Trash2 } from "lucide-react";
import { formatNumber, toDateInput } from "../../utils/formInput";

const PAGE_SIZE = 10;

const dayLabel = (day) => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (day === toDateInput()) return "Hari ini";
  if (day === toDateInput(yesterday)) return "Kemarin";
  return new Date(`${day}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
};

function TransactionList({ title, items, tone, sign, describe, searchText, details, onEdit, onDelete }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState(null);
  const [removing, setRemoving] = useState(null);

  const keyword = query.trim().toLowerCase();
  const matches = items
    .filter((item) => searchText(item).toLowerCase().includes(keyword))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const totalPages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const groups = matches
    .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
    .reduce((result, item) => {
      const day = toDateInput(item.date);
      const last = result[result.length - 1];
      if (last?.day === day) last.rows.push(item);
      else result.push({ day, rows: [item] });
      return result;
    }, []);

  const confirmDelete = () => {
    onDelete(removing._id);
    setRemoving(null);
  };

  const closeModal = () => {
    setOpened(null);
    setRemoving(null);
  };

  const modalItem = removing || opened;

  return (
    <section className="form-card ledger">
      <div className="ledger__head">
        <div>
          <h2 className="form-title">{title}</h2>
          <p className="form-sub">{matches.length} transaksi</p>
        </div>
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Cari transaksi"
          aria-label="Cari transaksi"
          className="field-input ledger__search"
        />
      </div>

      <div key={currentPage} className="ledger__body">
      {groups.length === 0 && (
        <p className="ledger__empty">
          {keyword ? "Tidak ada yang cocok dengan pencarian." : "Belum ada transaksi di bulan ini."}
        </p>
      )}

      {groups.map((group) => (
        <div key={group.day}>
          <h3 className="ledger__day">{dayLabel(group.day)}</h3>
          <ul>
            {group.rows.map((item) => (
              <li key={item._id} className="ledger__row">
                <button type="button" className="ledger__main" onClick={() => setOpened(item)}>
                  <span className="ledger__name">{item.name}</span>
                  <span className="ledger__meta">{describe(item)}</span>
                </button>
                <span className="ledger__amount mono" style={{ color: tone }}>
                  {sign} Rp {formatNumber(item.amount)}
                </span>
                <span className="ledger__actions">
                  <button type="button" className="row-action" aria-label={`Edit ${item.name}`} title="Edit" onClick={() => onEdit(item)}>
                    <Edit size={16} />
                  </button>
                  <button type="button" className="row-action row-action--danger" aria-label={`Hapus ${item.name}`} title="Hapus" onClick={() => setRemoving(item)}>
                    <Trash2 size={16} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}

      </div>

      {totalPages > 1 && (
        <div className="form-card__foot">
          <button type="button" className="dash-btn-secondary" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
            <ChevronLeft size={14} /> Sebelumnya
          </button>
          <span className="text-xs text-slate-500">
            {currentPage} dari {totalPages}
          </span>
          <button type="button" className="dash-btn-secondary" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>
            Berikutnya <ChevronRight size={14} />
          </button>
        </div>
      )}

      {modalItem &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-slate-900/40" onClick={closeModal} aria-hidden="true" />
            <div role="dialog" aria-modal="true" aria-label={modalItem.name} className="relative w-full max-w-sm space-y-4 rounded-xl bg-white p-6 shadow-xl">
              <h3 className="form-title">{removing ? `Hapus "${modalItem.name}"?` : modalItem.name}</h3>
              {removing ? (
                <p className="text-sm text-slate-600">
                  Transaksi Rp {formatNumber(modalItem.amount)} ini tidak bisa dikembalikan.
                </p>
              ) : (
                <dl className="ledger__details">
                  {details(modalItem).map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" className="dash-btn-secondary" onClick={closeModal} autoFocus>
                  {removing ? "Batal" : "Tutup"}
                </button>
                {removing && (
                  <button type="button" className="dash-btn-primary" style={{ background: "var(--expense)" }} onClick={confirmDelete}>
                    Hapus
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}

export default TransactionList;
