import test from "node:test";
import assert from "node:assert/strict";
import { fillFromHistory } from "../src/utils/expenseHistory.js";

const history = [
  { name: "Bensin", category: "Transportasi", amount: 20000, date: "2026-12-01" },
  { name: "Bensin", category: "Transportasi", amount: 30000, date: "2026-12-20" },
];

test("fills only the empty fields from the latest match", () => {
  assert.deepEqual(fillFromHistory({ name: "bensin", category: "", amount: "" }, history), {
    name: "bensin",
    category: "Transportasi",
    amount: "30000",
  });
  assert.equal(fillFromHistory({ name: "bensin", category: "", amount: "5000" }, history).amount, "5000");
});
