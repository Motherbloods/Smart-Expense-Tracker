const Income = require("../models/income");
const ExpenseTracker = require("../models/expense");
const { deleteExpenseService } = require("../services/expense.service");
const { publishToUser } = require("../utils/pusher");
const { sendMessage, editMessage, answerCallback } = require("../services/telegram.service");

const OFFSET = 7 * 60 * 60 * 1000;
const rupiah = (amount) => `Rp${amount.toLocaleString("id-ID")}`;
const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);

const periodStarts = (now = new Date()) => {
  const local = new Date(now.getTime() + OFFSET);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  return {
    today: new Date(Date.UTC(year, month, local.getUTCDate()) - OFFSET),
    month: new Date(Date.UTC(year, month, 1) - OFFSET),
    nextMonth: new Date(Date.UTC(year, month + 1, 1) - OFFSET),
  };
};

const handleBalance = async (telegramId) => {
  const incomes = await Income.find({ userId: telegramId, remainingAmount: { $gt: 0 } })
    .sort({ date: -1 })
    .select("name remainingAmount")
    .lean();
  if (!incomes.length) {
    return sendMessage(telegramId, "Belum ada saldo. Catat pemasukan dengan /pemasukan.");
  }
  const lines = incomes.slice(0, 30).map((income) => `${income.name}: ${rupiah(income.remainingAmount)}`);
  return sendMessage(telegramId, `${lines.join("\n")}\n\nTotal saldo ${rupiah(sum(incomes, "remainingAmount"))}`);
};

const handleSummary = async (telegramId) => {
  const { today, month, nextMonth } = periodStarts();
  const rows = await ExpenseTracker.find({ userId: telegramId, date: { $gte: month, $lt: nextMonth } })
    .select("amount category date")
    .lean();
  if (!rows.length) return sendMessage(telegramId, "Belum ada pengeluaran bulan ini.");

  const categories = new Map();
  for (const row of rows) categories.set(row.category, (categories.get(row.category) || 0) + row.amount);
  const top = [...categories]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, amount], index) => `${index + 1}. ${name}: ${rupiah(amount)}`);

  return sendMessage(
    telegramId,
    `Hari ini ${rupiah(sum(rows.filter((row) => row.date >= today), "amount"))}\n` +
      `Bulan ini ${rupiah(sum(rows, "amount"))}\n\nKategori terbesar\n${top.join("\n")}`
  );
};

const deleteButtons = (expenses) => ({
  inline_keyboard: expenses.map((expense) => [
    { text: `Hapus ${expense.name} ${rupiah(expense.amount)}`, callback_data: `d:${expense._id}` },
  ]),
});

const handleDeleteAction = async (callback) => {
  const telegramId = String(callback.from.id);
  const [action, id] = String(callback.data || "").split(":");
  const messageId = callback.message?.message_id;

  await answerCallback(callback.id);

  if (action === "k") return editMessage(telegramId, messageId, "Tidak jadi dihapus.");
  if (!/^[a-f0-9]{24}$/i.test(id || "")) return null;

  if (action === "d") {
    const expense = await ExpenseTracker.findOne({ _id: id, userId: telegramId }).select("name amount").lean();
    if (!expense) return sendMessage(telegramId, "Pengeluaran itu sudah tidak ada.");
    return sendMessage(telegramId, `Hapus ${expense.name} ${rupiah(expense.amount)}?`, {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "Ya, hapus", callback_data: `y:${id}` },
            { text: "Tidak", callback_data: "k" },
          ],
        ],
      },
    });
  }

  if (action !== "y") return null;
  const deleted = await deleteExpenseService(id, telegramId);
  if (deleted) publishToUser(telegramId, "data-changed", { telegramId });
  return editMessage(
    telegramId,
    messageId,
    deleted ? `${deleted.name} ${rupiah(deleted.amount)} dihapus, saldo dikembalikan.` : "Pengeluaran itu sudah tidak ada."
  );
};

module.exports = { handleBalance, handleSummary, handleDeleteAction, deleteButtons, periodStarts };
