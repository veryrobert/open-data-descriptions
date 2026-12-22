import { initAll } from "./govuk-frontend.min.js";
initAll();

const $ = (id) => document.getElementById(id);

// The password only stops casual viewing, because these files are public.
// To change it, run scripts/password.mjs and replace this line.
const LOCK = { salt: "ffe25af5cc070d457fecc72a65422a7e", hash: "524a99fad449a22187f32719e58c00af131c30ce6791f9997825fa5b1dfa7fd6" };
async function matches(word) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", bytes.encode(word), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes.encode(LOCK.salt), iterations: 300000 }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("") === LOCK.hash;
}
const saved = {
  get: () => { try { return localStorage.getItem("unlocked"); } catch { return null; } },
  set: () => { try { localStorage.setItem("unlocked", LOCK.hash); } catch { /* storage is off, so ask again next time */ } },
};
function refuse(message) {
  const error = $("password-error");
  const prefix = document.createElement("span");
  prefix.className = "govuk-visually-hidden";
  prefix.textContent = "Error: ";
  error.replaceChildren(prefix, message);
  error.hidden = false;
  $("unlock-group").classList.add("govuk-form-group--error");
  $("password").classList.add("govuk-input--error");
  $("password").setAttribute("aria-describedby", "password-error");
  $("password").focus();
}
if (saved.get() !== LOCK.hash) {
  await new Promise((open) => {
    $("unlock").addEventListener("submit", async (e) => {
      e.preventDefault();
      const word = $("password").value.trim();
      if (!word) return refuse("Enter the password");
      if (!(await matches(word))) return refuse("The password is not correct");
      saved.set();
      open();
    });
  });
}
$("gate").remove();
$("content").hidden = $("skip").hidden = false;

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

// Splits a new description into labelled parts, for display only.
const PARTS = [["Measures", "Measures: "], ["Broken down by", "Broken down by "], ["Covers", "Covers "], ["Years", "Period: "], ["Years", "Years covered: "], ["Unit", "Unit: "], ["Units", "Units: "], ["Source", "Source: "], ["CSO note", "CSO note: "], ["Last updated", "Last updated: "]];
function parts(text) {
  const found = [];
  let from = 0;
  for (const [label, start] of PARTS) {
    const at = text.indexOf(". " + start, from);
    if (at < 0) continue;
    found.push({ label, at, begin: at + 2 + start.length });
    from = at + 1;
  }
  return found
    .map((f, i) => [f.label, text.slice(f.begin, found[i + 1]?.at ?? text.length).replace(/\.$/, "").trim()])
    .filter(([, value]) => value);
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const M = MONTHS.join("|");
const dates = (s) => s
  .replace(new RegExp(`(\\d{4}) (${M}) (\\d{1,2})(?!\\d)`, "g"), (_, y, m, d) => `${+d} ${m} ${y}`)
  .replace(new RegExp(`(\\d{4}) ((?:${M})(?:-(?:${M}))?)(?! \\d)`, "g"), "$2 $1")
  .replace(/(\d{4})-(\d\d)-(\d\d)/g, (_, y, m, d) => `${+d} ${MONTHS[m - 1]} ${y}`)
  .replace(/(\d{4})M(\d\d)/g, (_, y, m) => `${MONTHS[m - 1]} ${y}`)
  .replace(/(\d{4})H([12])/g, (_, y, h) => `${h === "1" ? "first" : "second"} half of ${y}`)
  .replace(/(\d{4})Q(\d)/g, "Q$2 $1")
  .replace(/(\d{4})W(\d\d)/g, (_, y, w) => `week ${+w} of ${y}`)
  .replace(/ \((\w[\w-]*)\)$/, ", $1");
const CATCH_ALL = /^(all|both|total|state|ireland)\b/i;
const examples = (s) => s.replace(/\((\d+) categories, including ([^;]+(?:; [^;]+?)*?)\)(?=, [A-Z]| and [A-Z]|$)/g, (_, n, list) => {
  const items = list.split("; ");
  const named = items.filter((x) => !CATCH_ALL.test(x));
  return `(${n}, such as ${(named.length ? named : items).slice(0, 2).join(" and ")})`;
});
const BULLETS = {
  "Measures": (v) => "Measures: " + v,
  "Broken down by": (v) => "Broken down by: " + examples(v),
  "Covers": (v) => "Covers " + v,
  "Years": (v) => "Years: " + dates(v),
  "Unit": (v) => "Unit: " + v,
  "Units": (v) => "Units: " + v,
  "Source": (v) => "Source: " + v,
  "Last updated": (v) => "Last updated: " + dates(v),
};
function bullets(text, skip = []) {
  const ul = document.createElement("ul");
  ul.className = "govuk-list govuk-list--bullet pd-bullets";
  for (const [label, value] of parts(text)) {
    if (!BULLETS[label] || skip.includes(label)) continue;
    const li = document.createElement("li");
    const line = document.createElement("span");
    line.textContent = BULLETS[label](value);
    li.append(line);
    ul.append(li);
  }
  return ul;
}

// Lists the first 4 results and returns the right dataset's place (0 if missing), or how many were found.
function show(list, found, key, right) {
  list.replaceChildren(...found.slice(0, 4).map((t) => {
    const li = document.createElement("li");
    li.className = "pd-result";
    const h = document.createElement("p");
    h.className = "pd-result__title";
    const a = document.createElement("a");
    a.className = "govuk-link";
    a.href = "https://data.gov.ie/dataset/" + encodeURIComponent(t.name);
    a.textContent = t.title;
    h.append(a);
    li.append(h);
    if (right?.includes(t.code)) {
      const tag = document.createElement("strong");
      tag.className = "govuk-tag";
      tag.textContent = "Answers the question";
      li.append(tag);
    }
    if (key === "new") {
      li.append(bullets(t.new, ["Last updated"]));
    } else {
      const p = document.createElement("p");
      p.className = "pd-result__notes";
      p.textContent = t.old;
      li.append(p);
    }
    return li;
  }));
  const place = right ? found.findIndex((t) => right.includes(t.code)) + 1 : 0;
  return right ? place : found.length;
}

const NTH = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth"];
const ending = (n) => (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");
const came = (n) => (n ? "came " + (NTH[n] ?? n + ending(n)) : "was not found");
const count = (n) => (n ? `${n.toLocaleString("en-IE")} dataset${n === 1 ? "" : "s"}` : "no datasets");
function summary(current, rewritten, known) {
  const say = known ? came : count;
  const start = known ? "The right dataset " : "This search finds ";
  return current === rewritten ? `${start}${say(current)} with both sets of descriptions.`
    : `${start}${say(current)} with the current descriptions and ${say(rewritten)} with the new ones.`;
}

const example = $("ex").textContent;
$("ex").replaceChildren(example.slice(0, example.indexOf(". ")), bullets(example));

let search, questions = [];
function run(text) {
  if (!search || !text.trim()) return;
  const known = questions.find((x) => x.q === text.trim());
  const current = show($("ro"), search.old(text), "old", known?.ok);
  const rewritten = show($("rn"), search.new(text), "new", known?.ok);
  $("summary").textContent = summary(current, rewritten, known);
}
$("f").addEventListener("submit", (e) => { e.preventDefault(); run($("q").value); });
$("examples").addEventListener("click", (e) => {
  const link = e.target.closest("a");
  if (!link) return;
  $("q").value = link.textContent;
  run(link.textContent);
});

try {
  const [tables, qs] = await Promise.all(["tables.json", "questions.json"].map(async (u) => {
    const r = await fetch(u);
    if (!r.ok) throw new Error(u);
    return r.json();
  }));
  questions = qs;
  search = { old: index(tables, "old"), new: index(tables, "new") };
  if (!$("q").value) $("q").value = qs.find((x) => x.q.includes("Malin Head")).q;
  run($("q").value);
} catch {
  $("summary").textContent = "The data did not load, so refresh the page to try again.";
}
