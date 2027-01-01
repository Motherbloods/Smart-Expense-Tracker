import test from "node:test";
import assert from "node:assert/strict";
import { toTelegramAppUrl, toTelegramWebUrl } from "../src/utils/botLink.js";

test("bot link becomes an app deep link with a start payload", () => {
  const expected = "tg://resolve?domain=contoh_bot&start=login";
  assert.equal(toTelegramAppUrl("https://t.me/contoh_bot"), expected);
  assert.equal(toTelegramAppUrl("https://t.me/contoh_bot/"), expected);
  assert.equal(toTelegramAppUrl("https://t.me/contoh_bot?start=lain"), expected);
});

test("unsupported links are left alone", () => {
  assert.equal(toTelegramAppUrl(""), null);
  assert.equal(toTelegramAppUrl("https://example.com/contoh_bot"), null);
  assert.equal(toTelegramWebUrl("https://example.com/x"), "https://example.com/x");
  assert.equal(toTelegramWebUrl("https://t.me/contoh_bot"), "https://t.me/contoh_bot?start=login");
});
