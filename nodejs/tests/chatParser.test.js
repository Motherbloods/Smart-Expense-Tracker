const test = require("node:test");
const assert = require("node:assert/strict");
const { parseChat } = require("../utils/chatParser");

const short = (text) => parseChat(text).items.map((i) => [i.name, i.amount, i.yesterday]);

test("free text is read without a fixed format", () => {
  assert.deepEqual(short("makan siang 15rb, bensin 30k kemarin"), [["makan siang", 15000, false], ["bensin", 30000, true]]);
  assert.deepEqual(short("tadi beli 2 kopi 20.000 sama parkir 3000"), [["beli 2 kopi", 20000, false], ["parkir", 3000, false]]);
  assert.deepEqual(short("nasi dan ayam Rp 18.000"), [["nasi dan ayam", 18000, false]]);
  assert.deepEqual(short("bayar kos 1,5jt"), [["bayar kos", 1500000, false]]);
  assert.deepEqual(parseChat("halo apa kabar").items, []);
});
