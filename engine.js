import { z } from "zod";
export const names = ["Modak", "Peda", "Barfi"];
export const rates = [240, 200, 150];
export const blocks = ["Sales", "Stock", "Mix", "Margin", "Order"];
export const layout = z
  .array(z.enum(blocks))
  .min(1)
  .max(5)
  .refine((a) => new Set(a).size === a.length);
export const schema = z.object({
  kg: z.number().int().min(1).max(100),
  views: layout,
});
export function program(views) {
  return (
    "root = Workspace([" +
    layout
      .parse(views)
      .map((v) => v + "()")
      .join(", ") +
    "])"
  );
}
export function local(text, state) {
  let t = text.toLowerCase().replace(/[०-९]/g, (x) => "०१२३४५६७८९".indexOf(x));
  let n = t.match(/-?\d+(?:\.\d+)?\s*(?:kg|kilo|किलो)/)?.[0];
  let views = [];
  if (/sale|बिक्री|bikri/.test(t)) views.push("Sales");
  if (/stock|inventory|स्टॉक/.test(t)) views.push("Stock");
  if (/mix|plan|बना|बाट|बांट|बाँट|प्लान/.test(t)) views.push("Mix");
  if (views.includes("Mix") || /profit|margin|मुनाफ|लाभ/.test(t))
    views.push("Margin");
  if (/order|buy|purchase|खरीद|ऑर्डर/.test(t)) views.push("Order");
  if (!views.length && !n)
    throw Error(
      "Try a production plan, sales, stock, margin or purchase order.",
    );
  return schema.parse({
    kg: n ? parseFloat(n) : state.kg,
    views: views.length
      ? views
      : n && state.views.includes("Mix")
        ? state.views
        : ["Mix", "Margin"],
  });
}
export function split(kg) {
  return [
    Math.floor(kg * 0.5),
    Math.floor(kg * 0.3),
    kg - Math.floor(kg * 0.5) - Math.floor(kg * 0.3),
  ];
}
export function adjust(m, i, value) {
  const total = m.reduce((a, b) => a + b, 0),
    j = (i + 1) % 3,
    k = (i + 2) % 3;
  const rest = total - value,
    other = m[j] + m[k],
    next = [...m];
  next[i] = value;
  next[j] = other ? Math.round((rest * m[j]) / other) : rest;
  next[k] = rest - next[j];
  return next;
}
export const profit = (m) => m.reduce((s, x, i) => s + x * rates[i], 0);
export const shortage = (kg) => Math.max(0, kg - 32);
