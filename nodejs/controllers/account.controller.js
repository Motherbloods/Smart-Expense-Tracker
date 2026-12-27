const User = require("../models/user");
const Expense = require("../models/expense");
const Income = require("../models/income");
const Activity = require("../models/activity");
const LoginCode = require("../models/loginCode");
const withTransaction = require("../utils/transaction");
const { handleErrorResponse } = require("../helper/errorHelper.handler");

const exportAccount = async (req, res) => {
  const userId = req.user.telegramId;
  try {
    const [profile, expenses, incomes, activities] = await Promise.all([
      User.findOne({ telegramId: userId }).select("telegramId username budgetMontly createdAt").lean(),
      Expense.find({ userId }).lean(),
      Income.find({ userId }).lean(),
      Activity.find({ userId }).lean(),
    ]);
    res.setHeader("Content-Disposition", 'attachment; filename="smart-expense-data.json"');
    return res.json({ exportedAt: new Date(), profile, expenses, incomes, activities });
  } catch (e) {
    return handleErrorResponse(res, "Error exporting data", e);
  }
};

const deleteAccount = async (req, res) => {
  const userId = req.user.telegramId;
  if (req.user.role === "admin") {
    return res.status(403).json({ success: false, message: "Akun admin tidak dapat dihapus dari sini" });
  }
  if (req.body?.confirm !== "HAPUS") {
    return res.status(400).json({ success: false, message: "Konfirmasi tidak valid" });
  }
  try {
    await withTransaction(async () => {
      await Expense.deleteMany({ userId });
      await Income.deleteMany({ userId });
      await Activity.deleteMany({ userId });
      await LoginCode.deleteMany({ telegramId: userId });
      await User.deleteOne({ telegramId: userId });
    });
    res.clearCookie("accessToken", { path: "/" });
    res.clearCookie("refreshToken", { path: "/" });
    return res.json({ success: true });
  } catch (e) {
    return handleErrorResponse(res, "Error deleting account", e);
  }
};

module.exports = { exportAccount, deleteAccount };
