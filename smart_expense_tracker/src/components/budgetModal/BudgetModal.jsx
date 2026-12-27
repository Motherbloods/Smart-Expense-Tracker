import { toast } from "react-toastify";
import { updateMonthlyBudget } from "../../api/loginService";
import CurrencyInput from "../inputs/CurrencyInput";

function BudgetModal({ telegramId, setShowBudgetModal, setMonthlyBudget, monthlyBudget, originalMonthlyBudget }) {
    const handleCancel = () => {
        setMonthlyBudget(originalMonthlyBudget);
        setShowBudgetModal(false);
    };

    const handleSaveBudget = async () => {
        try {
            await updateMonthlyBudget(monthlyBudget, telegramId);
            setShowBudgetModal(false);
            toast.success("Budget bulanan berhasil diperbarui");
        } catch (e) {
            console.error("Error saving budget", e);
            toast.error("Gagal menyimpan budget. Silakan coba lagi");
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-slate-900/40" onClick={handleCancel} aria-hidden="true" />
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="budget-title"
                className="relative w-full max-w-md overflow-hidden rounded-xl bg-white shadow-xl"
            >
                <div className="form-card__head">
                    <div>
                        <h2 id="budget-title" className="form-title">Set Budget Bulanan</h2>
                        <p className="form-sub">Batas pengeluaran yang ingin Anda jaga setiap bulan</p>
                    </div>
                </div>
                <div className="form-body">
                    <div>
                        <label htmlFor="budget-amount" className="field-label" style={{ marginBottom: "0.375rem" }}>
                            Jumlah Budget
                        </label>
                        <CurrencyInput
                            id="budget-amount"
                            value={monthlyBudget || ""}
                            onValueChange={(digits) => setMonthlyBudget(Number(digits))}
                            placeholder="0"
                            autoFocus
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <button onClick={handleCancel} className="dash-btn-secondary">
                            Batal
                        </button>
                        <button onClick={handleSaveBudget} className="dash-btn-primary">
                            Simpan
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default BudgetModal;
