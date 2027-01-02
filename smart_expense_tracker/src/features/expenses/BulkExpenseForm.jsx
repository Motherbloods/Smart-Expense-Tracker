import { useRef, useState } from "react";
import { toast } from "react-toastify";
import { X } from "lucide-react";
import CurrencyInput from "../../components/inputs/CurrencyInput";
import { capitalizeWords, formatNumber, toDateInput, withTime } from "../../utils/formInput";

import { fillFromHistory } from "../../utils/expenseHistory";

const MAX_ROWS = 20;

const emptyRow = () => ({ key: crypto.randomUUID(), name: "", category: "", amount: "" });

function BulkExpenseForm({ onAddExpenses, expensesData, incomesData, isLoading }) {
  const [rows, setRows] = useState(() => [emptyRow(), emptyRow(), emptyRow()]);
  const [date, setDate] = useState(() => toDateInput());
  const [incomeId, setIncomeId] = useState("");
  const attempt = useRef({ signature: "", requestId: "" });

  const incomes = (Array.isArray(incomesData) ? incomesData : []).filter((income) => income.remainingAmount > 0);
  const income = incomes.find((item) => item._id === incomeId);
  const categories = [...new Set(expensesData.map((expense) => expense.category).filter(Boolean))];
  const filled = rows.filter((row) => row.name.trim() || row.category.trim() || row.amount);
  const total = filled.reduce((sum, row) => sum + Number(row.amount), 0);
  const over = income ? total - income.remainingAmount : 0;

  const setRow = (key, field, value) =>
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)));

  const addRow = () => setRows((prev) => (prev.length < MAX_ROWS ? [...prev, emptyRow()] : prev));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isLoading) return;
    const incomplete = rows.findIndex(
      (row) => filled.includes(row) && (!row.name.trim() || !row.category.trim() || !Number(row.amount)),
    );
    const error =
      (!income && "Pilih sumber pendapatan.") ||
      (!date && "Isi tanggal.") ||
      (!filled.length && "Isi minimal satu baris.") ||
      (incomplete !== -1 && `Lengkapi baris ${incomplete + 1}.`) ||
      (over > 0 && `Total melebihi saldo sebesar Rp ${formatNumber(over)}.`);
    if (error) {
      toast.error(error, { toastId: "form-error" });
      return;
    }

    const values = filled.map((row) => ({
      name: capitalizeWords(row.name.trim()),
      category: capitalizeWords(row.category.trim()),
      amount: Number(row.amount),
    }));
    const signature = JSON.stringify([incomeId, date, values]);
    if (attempt.current.signature !== signature) {
      attempt.current = { signature, requestId: crypto.randomUUID() };
    }
    const time = withTime(date);

    try {
      await onAddExpenses({
        requestId: attempt.current.requestId,
        items: values.map((value) => ({ ...value, date: time, sourceIncomeId: incomeId })),
      });
      toast.success(`${values.length} pengeluaran disimpan`);
      attempt.current = { signature: "", requestId: "" };
      setRows([emptyRow(), emptyRow(), emptyRow()]);
    } catch (submitError) {
      console.error("Error saat menyimpan pengeluaran:", submitError);
    }
  };

  return (
    <div className="form-card">
      <form className="form-body" onSubmit={handleSubmit} noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="field-label flex-col !items-stretch">
            Sumber pendapatan
            <select className="field-input" value={incomeId} onChange={(e) => setIncomeId(e.target.value)} disabled={isLoading}>
              <option value="" disabled>
                {incomes.length ? "Pilih sumber pendapatan" : "Tambahkan pemasukan dulu"}
              </option>
              {incomes.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name} (Rp {formatNumber(item.remainingAmount)})
                </option>
              ))}
            </select>
          </label>
          <label className="field-label flex-col !items-stretch">
            Tanggal
            <input type="date" className="field-input" value={date} onChange={(e) => setDate(e.target.value)} disabled={isLoading} />
          </label>
        </div>

        <datalist id="bulk-categories">
          {categories.map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>

        <ol className="divide-y divide-slate-200 border-y border-slate-200">
          {rows.map((row, index) => (
            <li key={row.key} className="grid grid-cols-[1fr_1fr_2.75rem] sm:grid-cols-[1.4fr_1fr_1fr_2.75rem] gap-2 py-3">
              <input
                className="field-input col-span-2 sm:col-span-1"
                aria-label={`Nama baris ${index + 1}`}
                placeholder="Nama"
                maxLength={100}
                value={row.name}
                onChange={(e) => setRow(row.key, "name", e.target.value)}
                onBlur={() =>
                  setRows((prev) => prev.map((item) => (item.key === row.key ? fillFromHistory(item, expensesData) : item)))
                }
                disabled={isLoading}
              />
              <button
                type="button"
                className="row-start-1 col-start-3 sm:col-start-4 flex items-center justify-center text-slate-500 hover:text-slate-900 disabled:opacity-30"
                aria-label={`Hapus baris ${index + 1}`}
                onClick={() => setRows((prev) => prev.filter((item) => item.key !== row.key))}
                disabled={isLoading || rows.length === 1}
              >
                <X size={16} />
              </button>
              <input
                className="field-input sm:row-start-1 sm:col-start-2"
                aria-label={`Kategori baris ${index + 1}`}
                placeholder="Kategori"
                list="bulk-categories"
                maxLength={50}
                value={row.category}
                onChange={(e) => setRow(row.key, "category", e.target.value)}
                disabled={isLoading}
              />
              <div className="col-span-2 sm:col-span-1 sm:row-start-1 sm:col-start-3">
                <CurrencyInput
                  aria-label={`Jumlah baris ${index + 1}`}
                  placeholder="0"
                  value={row.amount}
                  onValueChange={(amount) => setRow(row.key, "amount", amount)}
                  disabled={isLoading}
                />
              </div>
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="dash-btn-secondary" onClick={addRow} disabled={isLoading || rows.length >= MAX_ROWS}>
            Tambah baris
          </button>
          <p className={`text-sm font-semibold ${over > 0 ? "text-red-600" : "text-slate-700"}`}>
            Total Rp {formatNumber(total)}
          </p>
        </div>

        <button type="submit" className="dash-btn-primary justify-center" disabled={isLoading || !incomes.length}>
          {isLoading ? "Menyimpan..." : "Simpan semua"}
        </button>
      </form>
    </div>
  );
}

export default BulkExpenseForm;
