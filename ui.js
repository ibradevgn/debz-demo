const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const button = (action, label, style = "wide") =>
  `<button type="button" class="${style}" data-action="${esc(action)}">${label}</button>`;
const submit = (label) => `<button class="wide">${label}</button>`;
const field = (name, title, attrs = "") =>
  `<label>${title}<input required name="${name}" ${attrs}></label>`;
const consent = (t) => `<label class="check"><input required type="checkbox"><span>${t}</span></label>`;
const icons = {
  sound: "M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14",
  vibrate: "M7 4h10v16H7z M4 8v8 M1 10v4 M20 8v8 M23 10v4",
  document: "M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h6",
  shield: "M12 2 3 6v5q0 7 9 11 9-4 9-11V6z M8 12l3 3 5-6",
  history: "M3 11a9 9 0 1 1 2 7 M3 5v6h6 M12 7v5l4 2",
  refresh:
    "M4 9a8 8 0 0 1 14-3l2 3m0-6v6h-6 M20 15a8 8 0 0 1-14 3l-2-3m0 6v-6h6",
  check: "M4 12l5 5L20 6",
  liste: "M10 6h10 M10 12h10 M10 18h10 M3 6l1.5 1.5L7 5 M3 12l1.5 1.5L7 11 M3 18l1.5 1.5L7 17",
  close: "M6 6l12 12 M18 6 6 18",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 7v5l3 2",
  calendar: "M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4 M8 14h2M14 14h2M8 17h2",
  camera: "M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  gift: "M4 11h16v10H4z M3 7h18v4H3z M12 7v14 M12 7q-1-4-4-4-2 0-2 2t6 2q6 0 6-2t-2-2q-3 0-4 4",
  micro: "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 11a7 7 0 0 0 14 0 M12 18v3",
  chevron: "M9 5l7 7-7 7",

  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20 M12 2C6 7 6 17 12 22C18 17 18 7 12 2Z",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 2.8Q12 12 12 14 M12 17h.01",
  people:
    "M2 20a7 7 0 0 1 14 0M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4a4 4 0 0 1 0 7 M18 14q4 1 4 6",
  alerts: "M5 10a7 7 0 1 1 14 0q0 5 2 7H3q2-2 2-7 M10 20q2 3 4 0",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  phone: "M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4q-1 2-5 1C8 19 2 13 3 5Z",
  tune: "M3 7h3m5 0h10M3 17h10m5 0h3 M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",

  products: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6",
  pin: "M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  heart: "M12 21 4 13C-3 5 8 0 12 7c4-7 15-2 8 6Z",

  shop: "M3 10 12 3l9 7v9q0 2-2 2h-4v-7H9v7H5q-2 0-2-2z",
  cart: "M2 4h3l3 12h11l3-9H6 M10 20h.2 M18 20h.2",
  orders: "M3 7 12 2l9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5",
  account: "M4 21a8 8 0 0 1 16 0 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  route: "M2 5h13v12H2z M15 10h4l3 4v3h-7 M6 19h1 M17 19h1",
  card: "M2 6h20v12H2z M2 10h20 M6 15h4",
  edit: "M4 20h4L20 8l-4-4L4 16z M14 6l4 4",
  trash: "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v6 M14 11v6",
  moto: "M2 17a3 3 0 1 1 6 0 3 3 0 1 1-6 0 M16 17a3 3 0 1 1 6 0 3 3 0 1 1-6 0 M8 17h8l-3-7H9 M13 10l2-4h3 M15 6l4 11",
  play: "M7 4l13 8-13 8z",
};
const icon = (name) =>
  `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="${icons[name]}"/></svg>`;
const normalize = (t) =>
  t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
export { esc, button, submit, field, consent, icon, normalize };
