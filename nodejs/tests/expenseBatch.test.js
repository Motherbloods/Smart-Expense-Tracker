const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const stub = (file, exports) => {
  const full = path.join(__dirname, "..", file);
  require.cache[full] = { id: full, filename: full, loaded: true, exports };
};

let rows = [];
let balance = 0;
const query = (value) => ({ populate: () => ({ lean: async () => value }) });

stub("models/expense.js", {
  find: ({ batchKey }) => query(rows.filter((row) => batchKey.$in.includes(row.batchKey))),
  create: async (data) => {
    const row = { ...data, _id: String(rows.length + 1).padStart(24, "0") };
    rows.push(row);
    return { ...row, populate: async () => row };
  },
  findOneAndDelete: async ({ _id }) => {
    const row = rows.find((item) => item._id === _id);
    rows = rows.filter((item) => item !== row);
    return row;
  },
});
stub("models/income.js", {
  findOneAndUpdate: async (filter, update) => {
    if (balance < filter.remainingAmount.$gte) return null;
    balance += update.$inc.remainingAmount;
    return { _id: "a".repeat(24), name: "Gaji" };
  },
  updateOne: async (_, update) => {
    balance += update.$inc.remainingAmount;
  },
});
stub("services/activity.service.js", { createActivityLog: async () => {} });

const { createExpenseBatchService } = require("../services/expense.service");

const item = (amount) => ({ name: "Makan", category: "Makanan", amount, date: "2026-12-31" });
const payload = (...amounts) => ({ requestId: "1234567890abcdef", items: amounts.map(item) });

test("batch is all or nothing and safe to resend", async () => {
  balance = 100;
  assert.deepEqual(await createExpenseBatchService(payload(60, 60), "1"), { failedIndex: 1 });
  assert.equal(rows.length, 0);
  assert.equal(balance, 100);
  await createExpenseBatchService(payload(40, 50), "1");
  await createExpenseBatchService(payload(40, 50), "1");
  assert.equal(rows.length, 2);
  assert.equal(balance, 10);
});
