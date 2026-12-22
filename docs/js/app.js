import { initAll } from "./govuk-frontend.min.js";
initAll();

const $ = (id) => document.getElementById(id);

// The same keyword search (BM25) is used for both sets of descriptions.
const STOP = new Set("a an and are at be by did do does for from had has have how i if in is it its last many more much my of on or per that the their them there they this to was were what when which who will with year years ireland irish people number each".split(" "));
const ENDINGS = ["ations", "ation", "ings", "ing", "ies", "ers", "es", "ed", "er", "s"];
const stem = (w) => {
  const e = ENDINGS.find((s) => w.endsWith(s) && w.length - s.length >= 3);
  return e ? w.slice(0, -e.length) : w;
};
const words = (s) => (s.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => !STOP.has(w)).map(stem);

function index(tables, key) {
  const counts = tables.map((t) => {
    const m = new Map();
    const title = words(t.title);
    for (const w of [...title, ...title, ...words(t[key])]) m.set(w, (m.get(w) || 0) + 1);
    return m;
  });
  const lengths = counts.map((m) => [...m.values()].reduce((a, b) => a + b, 0));
  const average = lengths.reduce((a, b) => a + b, 0) / tables.length;
  const seen = new Map();
  for (const m of counts) for (const w of m.keys()) seen.set(w, (seen.get(w) || 0) + 1);
  return (query) => {
    const terms = [...new Set(words(query))];
    return counts
      .map((m, i) => {
        let score = 0;
        for (const w of terms) {
          const n = m.get(w);
          if (!n) continue;
          const rarity = Math.log(1 + (tables.length - seen.get(w) + 0.5) / (seen.get(w) + 0.5));
          score += (rarity * n * 2.2) / (n + 1.2 * (0.25 + (0.75 * lengths[i]) / average));
        }
        return [score, i];
      })
      .filter(([score]) => score > 0)
      .sort((a, b) => b[0] - a[0] || a[1] - b[1])
      .map(([, i]) => tables[i]);
  };
}

function show(list, status, found, key, right) {
  list.replaceChildren(...found.slice(0, 4).map((t) => {
    const li = document.createElement("li");
    li.className = "pd-result";
    if (right?.includes(t.code)) {
      const tag = document.createElement("strong");
      tag.className = "govuk-tag";
      tag.textContent = "Answers the question";
      li.append(tag);
    }
    const h = document.createElement("p");
    h.className = "pd-result__title";
    const a = document.createElement("a");
    a.className = "govuk-link";
    a.href = "https://data.gov.ie/dataset/" + encodeURIComponent(t.name);
    a.textContent = t.title;
    h.append(a);
    const p = document.createElement("p");
    p.className = "pd-result__notes";
    p.textContent = t[key];
    li.append(h, p);
    return li;
  }));
  const place = right ? found.findIndex((t) => right.includes(t.code)) + 1 : 0;
  status.textContent = !found.length ? "Nothing found"
    : !right ? `${found.length.toLocaleString("en-IE")} found`
    : place ? `Right dataset is number ${place} in the list` : "Right dataset not found";
}

let search, questions = [];
function run(text) {
  if (!search || !text.trim()) return;
  const known = questions.find((x) => x.q === text.trim());
  show($("ro"), $("so"), search.old(text), "old", known?.ok);
  show($("rn"), $("sn"), search.new(text), "new", known?.ok);
  $("all").value = known ? known.q : "";
}
$("f").addEventListener("submit", (e) => { e.preventDefault(); run($("q").value); });
$("all").addEventListener("change", (e) => { if (e.target.value) { $("q").value = e.target.value; run(e.target.value); } });

try {
  const [tables, qs] = await Promise.all(["tables.json", "questions.json"].map(async (u) => {
    const r = await fetch(u);
    if (!r.ok) throw new Error(u);
    return r.json();
  }));
  questions = qs;
  search = { old: index(tables, "old"), new: index(tables, "new") };
  $("all").append(...qs.map((x) => new Option(x.q, x.q)));
  if (!$("q").value) $("q").value = qs.find((x) => x.q.includes("Malin Head")).q;
  run($("q").value);
} catch {
  $("so").textContent = $("sn").textContent = "The data did not load. Refresh the page to try again.";
}
