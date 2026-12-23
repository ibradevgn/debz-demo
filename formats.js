// Only group known offers. The order, stock, amount and cart key remain per SKU.
const families = [
  [["riz-chameau-25", "25 kg"], ["riz-chameau-50", "50 kg"]],
  [["riz-ciao-25", "25 kg"], ["riz-ciao-50", "50 kg"]],
  [["riz-fougoun-25", "25 kg"], ["riz-fougoun-50", "50 kg"]],
  [["riz-rond-25", "25 kg"], ["riz-rond-50", "50 kg"]],
  [["riz-du-pays-25", "25 kg"], ["riz-du-pays-50", "50 kg"]],
  [["huile-5", "5 L"], ["huile-10", "10 L"], ["huile-20", "20 L"]],
  [["huile-rouge-5", "5 L"], ["huile-rouge-10", "10 L"], ["huile-rouge-20", "20 L"]],
  [["oignons-10", "10 kg"], ["oignons-25", "25 kg"]],
  [["sucre-25", "25 kg"], ["sucre-50", "50 kg"]],
];
const byId = new Map(families.flatMap(family => family.map(([id]) => [id, family])));
export function optionsFor(id, rows) {
  const available = new Map(rows.map(row => [row.p.id, row]));
  return (byId.get(id) || []).flatMap(([key, size, kind]) =>
    available.has(key) ? [{...available.get(key), size, kind}] : []);
}
export function groupOffers(rows, choices) {
  const seen = new Set();
  const groups = [];
  for (const row of rows) {
    if (seen.has(row.p.id)) continue;
    const options = optionsFor(row.p.id, rows);
    for (const {p} of options) seen.add(p.id);
    const selected = options.find(({p}) => choices.has(p.id)) || row;
    groups.push({...selected, options});
  }
  return groups;
}
export function chooseOffer(choices, id) {
  for (const [key] of byId.get(id) || []) choices.delete(key);
  choices.add(id);
}
