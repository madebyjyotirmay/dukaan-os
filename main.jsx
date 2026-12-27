import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import { createRoot } from "react-dom/client";
import {
  createLibrary,
  defineComponent,
  Renderer,
  useRenderNode,
} from "@openuidev/react-lang";
import { z } from "zod";
import {
  program,
  names,
  rates,
  adjust,
  split,
  profit,
  shortage,
} from "./engine";
import "./style.css";
const Shop = createContext(null);
const money = (n) => "₹" + n.toLocaleString("en-IN");
function block(name, component) {
  return defineComponent({
    name,
    description: name,
    props: z.object({}),
    component,
  });
}
const Mix = block("Mix", function Mix() {
  const { mix, setMix, state } = useContext(Shop);
  return (
    <section>
      <small>PRODUCTION • {state.kg} KG KHOYA</small>
      <h2>Set tomorrow’s mix</h2>
      {names.map((n, i) => (
        <label key={n}>
          {n} <b>{mix[i]} kg</b>
          <input
            type="range"
            min="0"
            max={state.kg}
            aria-label={n}
            value={mix[i]}
            onChange={(e) => setMix(adjust(mix, i, +e.target.value))}
          />
        </label>
      ))}
      Adjust one sweet and the rest rebalance.
    </section>
  );
});
const Margin = block("Margin", function Margin() {
  const { mix } = useContext(Shop);
  return (
    <section className="dark">
      <small>PROJECTED CONTRIBUTION</small>
      <h2>{money(profit(mix))}</h2>
      {names.map((n, i) => (
        <p key={n}>
          {n} · {mix[i]} × ₹{rates[i]}
          <b>{money(mix[i] * rates[i])}</b>
        </p>
      ))}
      Per kg of khoya used, assuming full sell-through. Excludes fixed costs.
    </section>
  );
});
const Stock = block("Stock", function Stock() {
  const { state } = useContext(Shop);
  return (
    <section>
      <small>KHOYA ON HAND</small>
      <h2>32 kg</h2>
      {state.kg} kg planned · {shortage(state.kg)} kg to buy
    </section>
  );
});
const Sales = block("Sales", () => (
  <section>
    <small>YESTERDAY’S SALES</small>
    <h2>₹18,450</h2>₹12,000 UPI + ₹6,450 cash
  </section>
));
const Order = block("Order", function Order() {
  const { state, saved, save } = useContext(Shop),
    n = shortage(state.kg);
  return (
    <section>
      <small>PURCHASE DRAFT</small>
      <h2>{n ? money(n * 320) : "Stock covers the plan"}</h2>
      {n > 0 && (
        <>
          <p>{n} kg khoya × ₹320/kg</p>
          <button onClick={() => save(n)} disabled={saved === n}>
            {saved === n ? "Saved on this device" : "Save draft locally"}
          </button>{" "}
          No order sent.
        </>
      )}
    </section>
  );
});
const Workspace = defineComponent({
  name: "Workspace",
  description: "Task",
  props: z.object({ items: z.array(z.any()) }),
  component: ({ props }) => {
    const render = useRenderNode();
    return (
      <div>
        {props.items.map((x, i) => (
          <React.Fragment key={i}>{render(x)}</React.Fragment>
        ))}
      </div>
    );
  },
});
const library = createLibrary({
  root: "Workspace",
  components: [Workspace, Sales, Mix, Margin, Stock, Order],
});
async function post(path, body) {
  const r = await fetch("/api/" + path, {
    method: "POST",
    headers: { "X-Dukaan": "1" },
    body,
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error);
  return data;
}
function App() {
  const [state, set] = useState({ kg: 40, views: ["Mix", "Margin"] }),
    [mix, setMix] = useState(split(40)),
    [query, type] = useState(""),
    [status, msg] = useState(""),
    [show, open] = useState(false),
    [live, mode] = useState(false),
    [busy, wait] = useState(false),
    [saved, update] = useState(+localStorage.dukaanDraft),
    [recording, record] = useState(false),
    rec = useRef();
  useEffect(() => {
    fetch("/api/mode")
      .then((r) => r.json())
      .then((x) => mode(x.live))
      .catch(() => msg("Start with npm run dev"));
  }, []);
  async function ask(text) {
    if (!text.trim() || busy || recording) return;
    wait(true);
    msg("");
    try {
      const next = await post("plan", JSON.stringify({ text, state }));
      if (next.kg !== state.kg) setMix(split(next.kg));
      set(next);
      open(true);
      type("");
      msg(text);
    } catch (e) {
      msg(e.message);
    } finally {
      wait(false);
    }
  }
  async function voice() {
    if (recording) {
      rec.current.stop();
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = (rec.current = new MediaRecorder(stream)),
        chunks = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        record(false);
        wait(true);
        try {
          const { text } = await post(
            "voice",
            new Blob(chunks, { type: r.mimeType }),
          );
          type(text || "");
          msg("Review the transcript and press →");
        } catch (e) {
          msg(e.message);
        } finally {
          wait(false);
        }
      };
      r.start();
      record(true);
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 20000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      msg("Microphone unavailable. Type your request instead.");
    }
  }
  return (
    <main>
      <header>
        <strong>✳ Dukaan OS</strong>
        <small>{live ? "SARVAM" : "LOCAL DEMO"}</small>
      </header>
      <article className={show ? "" : "intro"}>
        <small>01 / MITHAI SHOP · SAMPLE DATA</small>
        <h1>{show ? "Your workspace" : "क्या बनाएं आज?"}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(query);
          }}
        >
          <input
            placeholder="Ask in Hindi or English…"
            aria-label="Ask"
            maxLength="500"
            value={query}
            onChange={(e) => type(e.target.value)}
          />
          {live && (
            <button type="button" disabled={busy} onClick={voice}>
              {recording ? "Stop" : "Mic"}
            </button>
          )}
          <button disabled={busy || recording} aria-label="Submit">
            {busy ? "…" : "→"}
          </button>
        </form>
        <nav>
          {[
            "40 किलो खोया से प्लान बनाओ",
            "What if 50 kg?",
            "Stock + purchase order",
            "Yesterday’s sales",
          ].map((t) => (
            <button key={t} disabled={busy || recording} onClick={() => ask(t)}>
              {t}
            </button>
          ))}
        </nav>
        <p role="status">{status}</p>
        {show && (
          <Shop.Provider
            value={{
              state,
              mix,
              setMix,
              saved,
              save: (n) => {
                localStorage.dukaanDraft = n;
                update(n);
              },
            }}
          >
            <Renderer
              library={library}
              response={program(state.views)}
              isStreaming={false}
            />
            <details>
              <summary>OpenUI source</summary>
              {program(state.views)}
            </details>
          </Shop.Provider>
        )}
        {saved > 0 && (
          <footer>
            Saved draft · {saved} kg khoya · {money(saved * 320)}{" "}
            <button
              onClick={() => {
                delete localStorage.dukaanDraft;
                update(0);
              }}
            >
              Discard
            </button>
          </footer>
        )}
      </article>
    </main>
  );
}
createRoot(document.querySelector("#app")).render(<App />);
