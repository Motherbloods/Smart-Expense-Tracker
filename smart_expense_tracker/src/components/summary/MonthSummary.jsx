import { formatNumber } from "../../utils/formInput";

const money = (value) => `${value < 0 ? "−" : ""}Rp ${formatNumber(Math.abs(value))}`;

function MonthSummary({ income, expense, budget, onEditBudget }) {
  const balance = income - expense;
  const percentage = budget > 0 ? Math.round((expense / budget) * 100) : 0;
  const left = budget - expense;
  const barColor = percentage >= 100 ? "var(--expense)" : percentage >= 70 ? "#d97706" : "var(--brand)";

  return (
    <section className="summary" aria-label="Ringkasan bulan">
      <div className="summary__figures">
        <div>
          <p className="summary__label">Sisa uang bulan ini</p>
          <p className="summary__balance mono" style={{ color: balance < 0 ? "var(--expense)" : "var(--text-1)" }}>
            {money(balance)}
          </p>
        </div>
        <div>
          <p className="summary__label">Pemasukan</p>
          <p className="summary__value mono" style={{ color: "var(--income)" }}>{money(income)}</p>
        </div>
        <div>
          <p className="summary__label">Pengeluaran</p>
          <p className="summary__value mono" style={{ color: "var(--expense)" }}>{money(expense)}</p>
        </div>
      </div>
      <div className="summary__budget">
        <div className="summary__budget-text">
          <p>
            {budget > 0
              ? `${left < 0 ? "Lewat budget" : "Sisa budget"} ${money(Math.abs(left))} dari ${money(budget)} (${percentage}% terpakai)`
              : "Budget bulanan belum diatur."}
          </p>
          <button type="button" className="dash-btn-secondary" onClick={onEditBudget}>
            {budget > 0 ? "Ubah budget" : "Atur budget"}
          </button>
        </div>
        {budget > 0 && (
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${Math.min(percentage, 100)}%`, background: barColor }} />
          </div>
        )}
      </div>
    </section>
  );
}

export default MonthSummary;
