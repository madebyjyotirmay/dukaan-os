import { Window } from "happy-dom";
import { readdirSync } from "node:fs";
import assert from "node:assert/strict";
const window = new Window({ url: "http://127.0.0.1:5173" });
for (const k of [
  "window",
  "document",
  "localStorage",
  "HTMLElement",
  "MutationObserver",
  "Node",
  "Element",
  "requestAnimationFrame",
  "cancelAnimationFrame",
])
  globalThis[k] = window[k];
const fetcher = globalThis.fetch;
globalThis.fetch = (path, opts) =>
  fetcher(new URL(path, window.location.href), opts);
document.body.innerHTML = '<div id="app"></div>';
await import(
  "./dist/assets/" + readdirSync("dist/assets").find((x) => x.endsWith(".js"))
);
async function until(fn) {
  for (let i = 0; i < 80; i++) {
    if (fn()) return;
    await new Promise((r) => setTimeout(r, 40));
  }
  throw Error(document.body.textContent);
}
await until(() => document.querySelector("nav"));
const click = (i) => document.querySelectorAll("nav button")[i].click();
click(0);
await until(
  () =>
    document.querySelectorAll("input[type=range]").length === 3 &&
    document.body.textContent.includes("₹8,400"),
);
click(1);
await until(() => document.body.textContent.includes("25 kg"));
click(2);
await until(() => document.querySelector("section button"));
document.querySelector("section button").click();
await until(() => localStorage.dukaanDraft === "18");
assert.ok(document.body.textContent.includes("₹5,760"));
console.log("OpenUI smoke passed");
await window.happyDOM.close();
