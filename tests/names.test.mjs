import test from "node:test";
import assert from "node:assert/strict";
import { WORDS, namesFor } from "../mods/malfoid-tabs/names.js";

test("only unnamed (numeric) tabs get a word, without duplicates", () => {
  const tabs = [{ id: "a", name: "1" }, { id: "b", name: "pt-job" }, { id: "c", name: "tb3" }, { id: "d", name: WORDS[0] }];
  const out = namesFor(tabs, () => 0);
  assert.deepEqual(out, [{ id: "a", name: WORDS[1] }, { id: "c", name: WORDS[2] }]);
});

test("still names a tab when every word is taken", () => {
  const tabs = [...WORDS.map((name, i) => ({ id: `w${i}`, name })), { id: "x", name: "9" }];
  assert.ok(WORDS.includes(namesFor(tabs)[0].name));
});
