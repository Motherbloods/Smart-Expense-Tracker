import TransactionList from "../../components/transactions/TransactionList";
import { formatNumber } from "../../utils/formInput";

const getDetails = (income) => [
  ["Jumlah", `Rp ${formatNumber(income.amount)}`],
  ["Sisa saldo", `Rp ${formatNumber(income.remainingAmount ?? 0)}`],
  ["Tanggal", new Date(income.date).toLocaleDateString("id-ID", { dateStyle: "long" })],
  ["Sumber", income.source],
  ["Catatan", income.notes || "Tidak ada catatan"],
];

function IncomeList({ incomes = [], onDeleteIncome, handleEditIncome }) {
  return (
    <TransactionList
      title="Daftar pemasukan"
      items={incomes}
      tone="var(--income)"
      sign="+"
      describe={(income) => `${income.source}, sisa Rp ${formatNumber(income.remainingAmount ?? 0)}`}
      searchText={(income) => `${income.name} ${income.source} ${income.notes || ""}`}
      details={getDetails}
      onEdit={handleEditIncome}
      onDelete={onDeleteIncome}
    />
  );
}

export default IncomeList;
