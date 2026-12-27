import test from "node:test";
import assert from "node:assert/strict";
import { split, profit, adjust, local, program, shortage } from "./engine.js";
test("40 kg scenario and slider", () => {
  assert.equal(profit(split(40)), 8400);
  assert.equal(profit(adjust(split(40), 0, 21)), 8440);
  assert.equal(shortage(50), 18);
  assert.equal(shortage(20), 0);
});
test("every slider conserves khoya", () => {
  for (let kg = 1; kg <= 100; kg++)
    for (let i = 0; i < 3; i++)
      for (let n = 0; n <= kg; n++) {
        const a = adjust(split(kg), i, n);
        assert.equal(a[i], n);
        assert.ok(a.every((x) => x >= 0));
        assert.equal(
          a.reduce((x, y) => x + y),
          kg,
        );
      }
});
test("Hindi plan, follow-up, bounded UI", () => {
  const a = local("४० किलो खोया से प्लान बनाओ", {});
  assert.equal(program(a.views), "root = Workspace([Mix(), Margin()])");
  assert.equal(local("What if 50 kg?", a).kg, 50);
  assert.throws(() => program(["Delete"]));
  assert.throws(() => local("plan 0 kg", a));
});
