import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import CurrencyInput from "../../components/inputs/CurrencyInput";
import {
  capitalizeWords,
  formatNumber,
  toDateInput,
  withTime,
} from "../../utils/formInput";
import {
  PlusCircle,
  Edit3,
  X,
} from "lucide-react";

const emptyForm = () => ({
  name: "",
  amount: "",
  source: "",
  notes: "",
  date: toDateInput(),
});

function IncomeForm({
  onAddIncome,
  incomesData,
  onUpdateIncome,
  incomeEdit,
  setIncomeEdit,
  isLoading,
}) {
  const [formData, setFormData] = useState(emptyForm);
  const [isCustomSource, setIsCustomSource] = useState(false);
  const [focused, setFocused] = useState(null);

  const uniqueSources = [
    ...new Set(
      [...incomesData.map((income) => income.source), incomeEdit?.source].filter(Boolean),
    ),
  ];

  useEffect(() => {
    setIsCustomSource(false);
    if (!incomeEdit) {
      setFormData(emptyForm());
      return;
    }
    setFormData({
      name: incomeEdit.name,
      amount: String(Math.round(incomeEdit.amount)),
      source: incomeEdit.source,
      notes: incomeEdit.notes || "",
      date: toDateInput(incomeEdit.date),
    });
  }, [incomeEdit]);

  const usedAmount = incomeEdit
    ? Math.max(0, incomeEdit.amount - (incomeEdit.remainingAmount ?? incomeEdit.amount))
    : 0;
  const amountError =
    formData.amount && Number(formData.amount) < usedAmount
      ? `Minimal Rp ${formatNumber(usedAmount)} karena sudah terpakai`
      : null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setFocused(null);
    setFormData((prev) => ({ ...prev, [name]: capitalizeWords(value.trim()) }));
  };

  const getError = () => {
    if (!formData.name.trim()) return "Isi nama pemasukan.";
    if (!Number(formData.amount)) return "Isi jumlah pemasukan.";
    if (!formData.source.trim()) return "Pilih atau isi sumber pemasukan.";
    if (!formData.date) return "Isi tanggal.";
    return amountError;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isLoading) return;
    const error = getError();
    if (error) {
      toast.error(error, { toastId: "form-error" });
      return;
    }

    const incomeData = {
      name: capitalizeWords(formData.name.trim()),
      amount: Number(formData.amount),
      source: capitalizeWords(formData.source.trim()),
      notes: formData.notes.trim(),
      date: withTime(formData.date, incomeEdit?.date),
    };

    try {
      if (incomeEdit) {
        await onUpdateIncome({ id: incomeEdit._id, ...incomeData });
        setIncomeEdit(null);
      } else {
        await onAddIncome(incomeData);
        toast.success("Pemasukan berhasil ditambahkan");
        setFormData(emptyForm());
        setIsCustomSource(false);
      }
    } catch (submitError) {
      console.error("Error saat menyimpan pemasukan:", submitError);
    }
  };

  const handleCancel = () => setIncomeEdit(null);

  const getInputClass = (fieldName, hasError = false) => {
    if (hasError) return "field-input is-error";
    return `field-input ${focused === fieldName ? "is-focused" : ""}`;
  };

  return (
    <div className="form-card">
      <div className="form-card__head">
        <div className="flex items-center gap-3">
          <div
            className={`form-icon form-icon--income${incomeEdit ? " form-icon--edit" : ""}`}
          >
            {incomeEdit ? (
              <Edit3 size={16} />
            ) : (
              <PlusCircle size={16} />
            )}
          </div>
          <div>
            <h2 className="form-title">
              {incomeEdit ? "Edit Pemasukan" : "Tambah Pemasukan"}
            </h2>
            <p className="form-sub">
              {incomeEdit
                ? "Perbarui data pemasukan yang ada"
                : "Catat sumber pemasukan baru"}
            </p>
          </div>
        </div>
        {incomeEdit && (
          <button
            type="button"
            aria-label="Batalkan edit"
            onClick={handleCancel}
            className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
            title="Batalkan edit"
          >
            <X size={14} className="text-gray-500" />
          </button>
        )}
      </div>

      <form className="form-body" onSubmit={handleSubmit} noValidate>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="income-name" className="field-label">
              Nama Pemasukan
            </label>
            <input
              disabled={isLoading}
              type="text"
              
              id="income-name"
              name="name"
              maxLength={100}
              autoComplete="off"
              value={formData.name}
              onChange={handleChange}
              onFocus={() => setFocused("name")}
              onBlur={handleBlur}
              placeholder="mis. Gaji Bulanan"
              className={getInputClass("name")}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="income-amount" className="field-label">
              Jumlah Pemasukan
            </label>
            <CurrencyInput
              id="income-amount"
              value={formData.amount}
              onValueChange={(amount) => setFormData((prev) => ({ ...prev, amount }))}
              placeholder="0"
              className={getInputClass("amount", !!amountError)}
              onFocus={() => setFocused("amount")}
              onBlur={() => setFocused(null)}
              disabled={isLoading}
            />
            {amountError && <p className="text-xs text-red-500">{amountError}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="income-source" className="field-label">
              Sumber Pemasukan
            </label>
            {!isCustomSource ? (
              <select
                
                id="income-source"
                name="source"
                value={formData.source}
                onChange={(e) => {
                  if (e.target.value === "__other__") {
                    setIsCustomSource(true);
                    setFormData((prev) => ({ ...prev, source: "" }));
                  } else {
                    handleChange(e);
                  }
                }}
                onFocus={() => setFocused("source")}
                onBlur={() => setFocused(null)}
                className={getInputClass("source")}
                disabled={isLoading}
              >
                <option value="" disabled>
                  Pilih sumber pemasukan
                </option>
                {uniqueSources.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
                <option value="__other__">+ Tambah sumber lain...</option>
              </select>
            ) : (
              <div className="relative">
                <input
                  type="text"
                  
                  id="income-source"
                name="source"
                  placeholder="Masukkan sumber baru"
                  maxLength={100}
                  autoComplete="off"
                  value={formData.source}
                  onChange={handleChange}
                  onFocus={() => setFocused("source")}
                  onBlur={handleBlur}
                  className={getInputClass("source")}
                  disabled={isLoading}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomSource(false);
                    setFormData((p) => ({ ...p, source: "" }));
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-gray-600"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="income-date" className="field-label">
              Tanggal
            </label>
            <input
              type="date"
              
              id="income-date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              onFocus={() => setFocused("date")}
              onBlur={() => setFocused(null)}
              className={getInputClass("date")}
              disabled={isLoading}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="income-notes" className="field-label">
            Catatan{" "}
            <span className="text-slate-500 font-normal normal-case">
              (Opsional)
            </span>
          </label>
          <textarea
            
            id="income-notes"
            name="notes"
            maxLength={200}
            value={formData.notes}
            onChange={handleChange}
            onFocus={() => setFocused("notes")}
            onBlur={() => setFocused(null)}
            placeholder="Tambahkan catatan tambahan..."
            rows={3}
            className={getInputClass("notes")}
            disabled={isLoading}
          />
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={isLoading}
            className="dash-btn-primary"
          >
            {isLoading ? (
              <>
                <svg
                  className="w-4 h-4 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Memproses...
              </>
            ) : incomeEdit ? (
              <>
                <Edit3 size={14} />
                Simpan Perubahan
              </>
            ) : (
              <>
                <PlusCircle size={14} />
                Tambah Pemasukan
              </>
            )}
          </button>
          {incomeEdit && (
            <button
              type="button"
              onClick={handleCancel}
              disabled={isLoading}
              className="dash-btn-secondary"
            >
              Batal
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export default IncomeForm;
