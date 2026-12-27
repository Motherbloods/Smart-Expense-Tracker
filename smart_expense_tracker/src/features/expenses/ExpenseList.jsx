import TransactionList from "../../components/transactions/TransactionList";
import { formatNumber } from "../../utils/formInput";

const getSource = (expense) =>
  expense.sourceIncomeName || expense.incomeId?.name || "Tidak ada sumber";

const getDetails = (expense) => [
  ["Jumlah", `Rp ${formatNumber(expense.amount)}`],
  ["Tanggal", new Date(expense.date).toLocaleDateString("id-ID", { dateStyle: "long" })],
  ["Kategori", expense.category],
  ["Sumber", getSource(expense)],
  ["Confidence", `${((expense.confidence ?? 1) * 100).toFixed(1)}%`],
];

function ExpenseList({ expenses = [], onDeleteExpense, handleEditExpense }) {
  return (
    <TransactionList
      title="Daftar pengeluaran"
      items={expenses}
      tone="var(--expense)"
      sign="−"
      describe={(expense) => `${expense.category}, dari ${getSource(expense)}`}
      searchText={(expense) => `${expense.name} ${expense.category} ${getSource(expense)}`}
      details={getDetails}
      onEdit={handleEditExpense}
      onDelete={onDeleteExpense}
    />
  );
}

export default ExpenseList;
