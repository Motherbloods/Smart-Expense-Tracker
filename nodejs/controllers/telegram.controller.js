const { handleStartCommand } = require("../helper/user.handler.js");
const { handleChatExpense, handleDraftAction } = require("../helper/chat-expense.handler.js");
const { handleBalance, handleSummary, handleDeleteAction } = require("../helper/report.handler.js");
const { handleIncomeCommand } = require("../helper/income.handler.js");
const { sendMessage } = require("../services/telegram.service");
const { handleHelpCommand } = require("../helper/help.handler.js");

const getTelegramIdHook = async (req, res) => {
  const callback = req.body?.callback_query;
  if (callback?.from) {
    const handle = String(callback.data).startsWith("x:") ? handleDraftAction : handleDeleteAction;
    await handle(callback).catch((error) => console.error("Callback failed:", error.message));
    return res.status(200).send("OK");
  }

  const message = req.body?.message;

  if (!message || !message.from || typeof message.text !== "string") {
    return res.status(200).send("OK");
  }

  const telegramId = String(message.from.id);
  const inputText = message.text.trim();

  if (!inputText) {
    return res.status(200).send("OK");
  }

  if (inputText === "/start login" || inputText === "/start" || inputText === "/login") {
    await handleStartCommand(telegramId, message.from.username, res);
    return;
  }

  if (inputText === "/help") {
    await handleHelpCommand(telegramId, res);
    return;
  }

  if (inputText.startsWith("/pemasukan")) {
    await handleIncomeCommand(telegramId, inputText, res);
    return;
  }

  const report = { "/saldo": handleBalance, "/ringkasan": handleSummary }[inputText];
  if (report) {
    await report(telegramId).catch(async (error) => {
      console.error("Report failed:", error.message);
      await sendMessage(telegramId, "Maaf, data belum bisa diambil. Coba lagi.");
    });
    return res.status(200).send("OK");
  }

  const expenseText = inputText.replace(/^\/pengeluaran(?:@\w+)?(?=\s|$)/, "").trim() || "/pengeluaran";

  await handleChatExpense(telegramId, expenseText).catch(async (error) => {
    console.error("Chat expense failed:", error.message);
    await sendMessage(telegramId, "Maaf, pesan belum bisa diproses. Coba kirim ulang.");
  });
  return res.status(200).send("OK");
};

module.exports = { getTelegramIdHook };
