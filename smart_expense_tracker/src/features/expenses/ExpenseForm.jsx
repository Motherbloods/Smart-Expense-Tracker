import { useEffect, useMemo, useState } from "react";
import CurrencyInput from "../../components/inputs/CurrencyInput";
import {
  capitalizeWords,
  formatNumber,
  toDateInput,
  withTime,
} from "../../utils/formInput";
import { fillFromHistory } from "../../utils/expenseHistory";
import { toast } from "react-toastify";
import {
  PlusCircle,
  Edit3,
  X,
  AlertCircle,
} from "lucide-react";

const emptyForm = () => ({
  name: "",
  amount: "",
  category: "",
  sourceIncomeId: "",
  date: toDateInput(),
});

const getIncomeId = (expense) =>
  (typeof expense.incomeId === "object" ? expense.incomeId?._id : expense.incomeId) || "";

function ExpenseForm({
  onAddExpense,
  expensesData,
  incomesData,
  onUpdateExpense,
  expenseEdit,
  setExpenseEdit,
  isLoading,
}) {
  const [formData, setFormData] = useState(emptyForm);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [focused, setFocused] = useState(null);

  const allIncomes = useMemo(
    () => (Array.isArray(incomesData) ? incomesData : []),
    [incomesData],
  );

  const uniqueCategories = [
    ...new Set(
      [...expensesData.map((expense) => expense.category), expenseEdit?.category].filter(Boolean),
    ),
  ];

  useEffect(() => {
    setIsCustomCategory(false);
    if (!expenseEdit) {
      setFormData(emptyForm());
      return;
    }
    setFormData({
      name: expenseEdit.name,
      amount: String(Math.round(expenseEdit.amount)),
      category: expenseEdit.category,
      sourceIncomeId: getIncomeId(expenseEdit),
      date: toDateInput(expenseEdit.date),
    });
  }, [expenseEdit]);

  const getAvailable = (income) =>
    income.remainingAmount +
    (expenseEdit && getIncomeId(expenseEdit) === income._id ? Number(expenseEdit.amount) : 0);

  const availableIncomes = allIncomes.filter((income) => getAvailable(income) > 0);
  const selectedIncome =
    allIncomes.find((income) => income._id === formData.sourceIncomeId) || null;
  const availableAmount = selectedIncome ? getAvailable(selectedIncome) : null;
  const validationMsg =
    availableAmount !== null && Number(formData.amount) > availableAmount
      ? `Melebihi saldo sebesar Rp ${formatNumber(Number(formData.amount) - availableAmount)}`
      : null;
  const hasNoAvailableIncomes = availableIncomes.length === 0 && !expenseEdit;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setFocused(null);
    setFormData((prev) => {
      const next = { ...prev, [name]: capitalizeWords(value.trim()) };
      return name === "name" && !expenseEdit ? fillFromHistory(next, expensesData) : next;
    });
  };

  const getError = () => {
    if (!formData.name.trim()) return "Isi nama pengeluaran.";
    if (!formData.sourceIncomeId) return "Pilih sumber pendapatan.";
    if (!formData.category.trim()) return "Pilih atau isi kategori.";
    if (!Number(formData.amount)) return "Isi jumlah pengeluaran.";
    if (!formData.date) return "Isi tanggal.";
    return validationMsg;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isLoading) return;
    const error = getError();
    if (error) {
      toast.error(error, { toastId: "form-error" });
      return;
    }

    const expenseData = {
      ...formData,
      name: capitalizeWords(formData.name.trim()),
      category: capitalizeWords(formData.category.trim()),
      amount: Number(formData.amount),
      date: withTime(formData.date, expenseEdit?.date),
      sourceIncomeName: selectedIncome?.name || "",
    };

    try {
      if (expenseEdit) {
        await onUpdateExpense({ ...expenseData, id: expenseEdit._id });
        toast.success("Pengeluaran berhasil diperbarui");
        setExpenseEdit(null);
      } else {
        await onAddExpense(expenseData);
        toast.success("Pengeluaran berhasil ditambahkan");
        setFormData(emptyForm());
        setIsCustomCategory(false);
      }
    } catch (submitError) {
      console.error("Error saat menyimpan pengeluaran:", submitError);
    }
  };

  const handleCancel = () => setExpenseEdit(null);

  const getInputClass = (fieldName, hasError = false) => {
    if (hasNoAvailableIncomes) return "field-input is-disabled";
    if (hasError) return "field-input is-error";
    return `field-input ${focused === fieldName ? "is-focused" : ""}`;
  };

  return (
    <div className="form-card">
      <div className="form-card__head">
        <div className="flex items-center gap-3">
          <div
            className={`form-icon form-icon--expense${expenseEdit ? " form-icon--edit" : ""}`}
          >
            {expenseEdit ? (
              <Edit3 size={16} />
            ) : (
              <PlusCircle size={16} />
            )}
          </div>
          <div>
            <h2 className="form-title">
              {expenseEdit ? "Edit Pengeluaran" : "Tambah Pengeluaran"}
            </h2>
            <p className="form-sub">
              {expenseEdit
                ? "Perbarui data pengeluaran"
                : "Catat pengeluaran baru"}
            </p>
          </div>
        </div>
        {expenseEdit && (
          <button
            type="button"
            aria-label="Batalkan edit"
            onClick={handleCancel}
            className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
          >
            <X size={14} className="text-gray-500" />
          </button>
        )}
      </div>

      <form className="form-body" onSubmit={handleSubmit} noValidate>
        <datalist id="expense-names">
          {[...new Set(expensesData.map((expense) => expense.name))].slice(0, 100).map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        {hasNoAvailableIncomes && (
          <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <AlertCircle size={16} className="text-amber-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-amber-800">
                Belum Ada Pemasukan Tersedia
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                Tambahkan pemasukan terlebih dahulu sebelum mencatat
                pengeluaran.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="expense-name" className="field-label">
              Nama Pengeluaran
            </label>
            <input
              disabled={isLoading || hasNoAvailableIncomes}
              type="text"
              
              id="expense-name"
              name="name"
              maxLength={100}
              autoComplete="off"
              list="expense-names"
              value={formData.name}
              onChange={handleChange}
              onFocus={() => setFocused("name")}
              onBlur={handleBlur}
              placeholder="mis. Belanja Bulanan"
              className={getInputClass("name")}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="expense-sourceIncomeId" className="field-label">
              Sumber Pendapatan
              <span className="text-red-400">*</span>
            </label>
            <select
              
              id="expense-sourceIncomeId"
              name="sourceIncomeId"
              value={formData.sourceIncomeId}
              onChange={handleChange}
              onFocus={() => setFocused("sourceIncomeId")}
              onBlur={() => setFocused(null)}
              className={getInputClass("sourceIncomeId")}
              disabled={isLoading || hasNoAvailableIncomes}
            >
              <option value="" disabled>
                {availableIncomes.length === 0
                  ? "Tidak ada pendapatan tersedia"
                  : "Pilih sumber pendapatan"}
              </option>
              {availableIncomes.map((income) => (
                <option key={income._id} value={income._id}>
                  {income.name} — Rp {formatNumber(getAvailable(income))}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="expense-category" className="field-label">
              Kategori
            </label>
            {!isCustomCategory ? (
              <select
                
                id="expense-category"
                name="category"
                value={formData.category}
                onChange={(e) => {
                  if (e.target.value === "__other__") {
                    setIsCustomCategory(true);
                    setFormData((prev) => ({ ...prev, category: "" }));
                  } else {
                    handleChange(e);
                  }
                }}
                onFocus={() => setFocused("category")}
                onBlur={() => setFocused(null)}
                className={getInputClass("category")}
                disabled={isLoading || hasNoAvailableIncomes}
              >
                <option value="" disabled>
                  Pilih kategori
                </option>
                {uniqueCategories.map((category, index) => (
                  <option key={`${category}-${index}`} value={category}>
                    {category}
                  </option>
                ))}
                <option value="__other__">+ Tambah kategori...</option>
              </select>
            ) : (
              <div className="relative">
                <input
                  type="text"
                  
                  id="expense-category"
                name="category"
                  placeholder="Kategori baru"
                  maxLength={50}
                  autoComplete="off"
                  value={formData.category}
                  onChange={handleChange}
                  onFocus={() => setFocused("category")}
                  onBlur={handleBlur}
                  className={getInputClass("category")}
                  disabled={isLoading || hasNoAvailableIncomes}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomCategory(false);
                    setFormData((p) => ({ ...p, category: "" }));
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-gray-600"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="expense-amount" className="field-label field-label--split">
              <span>Jumlah</span>
              {availableAmount !== null && (
                <span
                  className={`text-xs font-normal normal-case ${validationMsg ? "text-red-500" : "text-slate-500"}`}
                >
                  Saldo: Rp {formatNumber(availableAmount)}
                </span>
              )}
            </label>
            <CurrencyInput
              id="expense-amount"
              value={formData.amount}
              onValueChange={(amount) => setFormData((prev) => ({ ...prev, amount }))}
              placeholder="0"
              className={getInputClass("amount", !!validationMsg)}
              onFocus={() => setFocused("amount")}
              onBlur={() => setFocused(null)}
              disabled={isLoading || hasNoAvailableIncomes}
            />
            {validationMsg && (
              <p className="text-xs text-red-500 flex items-center gap-1">
                <AlertCircle size={11} /> {validationMsg}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="expense-date" className="field-label">
              Tanggal
            </label>
            <input
              type="date"
              
              id="expense-date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              onFocus={() => setFocused("date")}
              onBlur={() => setFocused(null)}
              className={getInputClass("date")}
              disabled={isLoading || hasNoAvailableIncomes}
            />
          </div>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={isLoading || hasNoAvailableIncomes}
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
            ) : expenseEdit ? (
              <>
                <Edit3 size={14} /> Simpan Perubahan
              </>
            ) : (
              <>
                <PlusCircle size={14} /> Tambah Pengeluaran
              </>
            )}
          </button>
          {expenseEdit && (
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

export default ExpenseForm;
