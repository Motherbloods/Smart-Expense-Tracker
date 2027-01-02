const crypto = require("crypto");
const axios = require("axios");
const ExpenseTracker = require("../models/expense");
const { createExpenseBatchService } = require("../services/expense.service");
const { sendMessage, editMessage, answerCallback } = require("../services/telegram.service");
const { publishToUser } = require("../utils/pusher");
const sessionCache = require("../utils/session-cache");
const { capitalizeWords } = require("../utils/text-formatter");
const { parseChat } = require("../utils/chatParser");
const { deleteButtons } = require("./report.handler");

const MAX_ITEMS = 20;
const DEFAULT_CATEGORIES = ["Makanan", "Transportasi", "Tagihan", "Belanja", "Hiburan", "Lainnya"];
const HELP = "Tulis pengeluaran beserta nominalnya, contoh:\nmakan siang 15rb, bensin 30k kemarin";

const draftKey = (telegramId) => `draft:${telegramId}`;
const rupiah = (amount) => `Rp${amount.toLocaleString("id-ID")}`;

const readHistory = async (telegramId) => {
  const rows = await ExpenseTracker.find({ userId: telegramId })
    .sort({ date: -1 })
    .limit(500)
    .select("name category")
    .lean();
  const byName = new Map();
  const counts = new Map();
  for (const { name, category } of rows) {
    const key = name.toLowerCase();
    if (!byName.has(key)) byName.set(key, category);
    counts.set(category, (counts.get(category) || 0) + 1);
  }
  const frequent = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a));
  return { byName, options: [...new Set([...frequent, ...DEFAULT_CATEGORIES])].slice(0, 6) };
};

const classify = async (name) => {
  const url = process.env.N8N_SINGLE_WEBHOOK_URL;
  if (!url) return null;
  try {
    const { data } = await axios.post(url, { inputText: name }, { timeout: 5000 });
    if (!data?.recognized || !(data.confidence >= 0.8) || !data.category) return null;
    return capitalizeWords(String(data.category));
  } catch (error) {
    console.error("Classifier unavailable:", error.message);
    return null;
  }
};

const render = (draft) => {
  const pending = draft.items.find((item) => !item.category);
  const button = (text, action) => ({ text, callback_data: `x:${draft.id}:${action}` });

  if (pending) {
    const buttons = draft.options.map((option, index) => button(option, `c${index}`));
    const rows = [];
    for (let i = 0; i < buttons.length; i += 2) rows.push(buttons.slice(i, i + 2));
    rows.push([button("Batal", "n")]);
    return {
      text: `${pending.name} ${rupiah(pending.amount)}, masuk kategori apa?\nPilih di bawah atau ketik kategori baru.`,
      rows,
    };
  }

  const lines = draft.items.map(
    (item, index) =>
      `${index + 1}. ${item.name}  ${rupiah(item.amount)}\n    ${item.category}${item.yesterday ? ", kemarin" : ""}`
  );
  const total = draft.items.reduce((sum, item) => sum + item.amount, 0);
  const skipped = draft.skipped.length ? `\n\nTidak terbaca: ${draft.skipped.join("; ")}` : "";
  return {
    text: `${lines.join("\n")}\n\nTotal ${rupiah(total)}${skipped}`,
    rows: [[button("Simpan", "s"), button("Batal", "n")], [button("Ubah kategori", "e")]],
  };
};

const show = (telegramId, draft) => {
  const { text, rows } = render(draft);
  return sendMessage(telegramId, text, { reply_markup: { inline_keyboard: rows } });
};

const handleChatExpense = async (telegramId, inputText) => {
  const key = draftKey(telegramId);
  const draft = sessionCache.get(key);

  if (inputText === "/batal") {
    sessionCache.delete(key);
    return sendMessage(telegramId, draft ? "Dibatalkan, tidak ada yang disimpan." : HELP);
  }
  if (inputText.startsWith("/")) return sendMessage(telegramId, HELP);

  const { items, skipped } = parseChat(inputText);

  if (!items.length) {
    const pending = draft?.items.find((item) => !item.category);
    if (pending && inputText.length <= 30 && inputText.split(/\s+/).length <= 3) {
      pending.category = capitalizeWords(inputText);
      return show(telegramId, draft);
    }
    return sendMessage(telegramId, HELP);
  }
  if (items.length > MAX_ITEMS) {
    return sendMessage(telegramId, `Maksimal ${MAX_ITEMS} pengeluaran dalam satu pesan.`);
  }

  const history = await readHistory(telegramId);
  const prepared = await Promise.all(
    items.map(async (item) => ({
      ...item,
      name: capitalizeWords(item.name),
      category: history.byName.get(item.name.toLowerCase()) || (await classify(item.name)),
    }))
  );

  const next = {
    id: crypto.randomBytes(12).toString("hex"),
    createdAt: Date.now(),
    items: prepared,
    options: history.options,
    skipped,
  };
  sessionCache.set(key, next);
  return show(telegramId, next);
};

const handleDraftAction = async (callback) => {
  const telegramId = String(callback.from.id);
  const [prefix, id, action] = String(callback.data || "").split(":");
  const key = draftKey(telegramId);
  const draft = sessionCache.get(key);
  const messageId = callback.message?.message_id;

  await answerCallback(callback.id);

  if (prefix !== "x" || !draft || draft.id !== id) {
    return sendMessage(telegramId, "Tombol ini sudah tidak berlaku. Kirim ulang pengeluarannya.");
  }

  if (action === "n") {
    sessionCache.delete(key);
    return editMessage(telegramId, messageId, "Dibatalkan, tidak ada yang disimpan.");
  }

  if (action === "e" || /^i\d+$/.test(action)) {
    if (draft.saving) return null;
    const index = action === "e" ? (draft.items.length === 1 ? 0 : null) : Number(action.slice(1));
    let view;
    if (index === null) {
      view = {
        text: "Kategori mana yang mau diubah?",
        rows: draft.items.map((item, i) => [
          { text: `${item.name}: ${item.category}`, callback_data: `x:${draft.id}:i${i}` },
        ]),
      };
    } else {
      if (!draft.items[index]) return null;
      draft.items[index].category = "";
      view = render(draft);
    }
    return editMessage(telegramId, messageId, view.text, { reply_markup: { inline_keyboard: view.rows } });
  }

  if (action !== "s") {
    const pending = draft.items.find((item) => !item.category);
    const category = draft.options[Number(action.slice(1))];
    if (!pending || !category) return null;
    pending.category = category;
    const { text, rows } = render(draft);
    return editMessage(telegramId, messageId, text, { reply_markup: { inline_keyboard: rows } });
  }

  if (draft.saving || draft.items.some((item) => !item.category)) return null;
  draft.saving = true;

  try {
    const result = await createExpenseBatchService(
      {
        requestId: draft.id,
        items: draft.items.map(({ name, amount, category, yesterday }) => ({
          name,
          amount,
          category,
          date: new Date(draft.createdAt - (yesterday ? 86400000 : 0)).toISOString(),
        })),
      },
      telegramId,
      "telegram"
    );

    if (!result?.data) {
      draft.saving = false;
      return sendMessage(telegramId, "Tidak ada yang disimpan. Periksa sisa pemasukan Anda, lalu tekan Simpan lagi.");
    }

    sessionCache.delete(key);
    result.data.forEach((expense) => publishToUser(telegramId, "new-expense", { telegramId, expense }));
    publishToUser(telegramId, "data-changed", { telegramId });
    return editMessage(telegramId, messageId, `Tersimpan.\n\n${render(draft).text}`, {
      reply_markup: deleteButtons(result.data),
    });
  } catch (error) {
    draft.saving = false;
    console.error("Error saving chat expenses:", error.message);
    return sendMessage(telegramId, "Gagal menyimpan. Tekan Simpan sekali lagi.");
  }
};

module.exports = { handleChatExpense, handleDraftAction };
