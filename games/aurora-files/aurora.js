// The Aurora Files: an original SQL mystery game.
// Each case is a SQLite database built in the browser with sql.js from cases/*.sql.
import { CASES } from "./cases.js";

const MAX_ROWS = 500;
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem("aurora:" + key); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem("aurora:" + key, JSON.stringify(value)); } catch (e) { /* not saved */ }
  },
};

const $ = (id) => document.getElementById(id);
const els = {
  lobby: $("lobby"), caseView: $("case"), caseList: $("case-list"), progress: $("progress"),
  meta: $("case-meta"), title: $("case-title"), brief: $("case-brief"), objectives: $("case-objectives"),
  hints: $("case-hints"), hintButton: $("hint-button"), notes: $("notes"),
  sql: $("sql"), run: $("run"), resetDb: $("reset-db"), status: $("status"), results: $("results"), schema: $("schema"),
  answerLabel: $("answer-label"), answerForm: $("answer-form"), answer: $("answer"), feedback: $("answer-feedback"), solution: $("solution"),
};

let SQL = null;          // the sql.js module
let db = null;           // database of the open case
let current = null;      // the open case
const sqlCache = {};     // case id -> SQL script text
let sealed = null;       // encrypted endings

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function setStatus(text, isError = false) {
  els.status.textContent = text;
  els.status.classList.toggle("is-error", isError);
}
function setReady(ready) {
  els.run.disabled = !ready;
  els.resetDb.disabled = !ready;
}

// ---------- Lobby ----------
function renderProgress() {
  const solved = CASES.filter((c) => store.get("solved:" + c.id, false)).length;
  els.progress.textContent = solved + " / " + CASES.length + " cases closed";
}

function renderLobby() {
  els.caseList.replaceChildren();
  for (const c of CASES) {
    const solved = store.get("solved:" + c.id, false);
    const card = el("article", "card case-card");
    const top = el("div", "case-card-top");
    top.append(el("span", "level level-" + c.id, c.level));
    top.append(el("span", "case-state" + (solved ? " is-solved" : ""), solved ? "Closed ✓" : "Open"));
    card.append(top);
    card.append(el("p", "card-label", c.number));
    card.append(el("h3", "", c.title));
    card.append(el("p", "", c.teaser));
    const tags = el("ul", "tags");
    tags.setAttribute("aria-label", "SQL skills");
    for (const s of c.skills) tags.append(el("li", "", s));
    card.append(tags);
    const row = el("div", "button-row");
    const link = el("a", "button primary", solved ? "Review case" : "Open case file");
    link.href = "#" + c.id;
    row.append(link);
    card.append(row);
    els.caseList.append(card);
  }
  renderProgress();
}

// ---------- Case view ----------
function renderHints() {
  const shown = store.get("hints:" + current.id, 0);
  els.hints.replaceChildren(...current.hints.slice(0, shown).map((h) => el("li", "", h)));
  const left = current.hints.length - shown;
  els.hintButton.hidden = left === 0;
  els.hintButton.textContent = shown === 0 ? "Show a hint" : "Show another hint (" + left + " left)";
}

async function loadCaseDatabase(c) {
  if (!sqlCache[c.id]) {
    const res = await fetch(c.db);
    if (!res.ok) throw new Error("Could not download the case database (" + res.status + ")");
    sqlCache[c.id] = await res.text();
  }
  if (db) db.close();
  db = new SQL.Database();
  db.exec(sqlCache[c.id]);
}

function renderSchema() {
  els.schema.replaceChildren();
  const tables = db.exec("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name");
  for (const [name] of tables.length ? tables[0].values : []) {
    const count = db.exec(`SELECT COUNT(*) FROM "${name}"`)[0].values[0][0];
    const columns = db.exec(`PRAGMA table_info("${name}")`)[0].values.map((c) => [c[1], c[2]]);
    const box = el("div", "schema-table");
    const button = el("button", "schema-name", name);
    button.type = "button";
    button.title = "Preview the first rows of " + name;
    button.addEventListener("click", () => {
      els.sql.value = `SELECT * FROM ${name} LIMIT 10;`;
      runQuery();
    });
    box.append(button, el("span", "schema-count", count + " rows"));
    const list = el("ul");
    for (const [col, type] of columns) {
      const li = el("li", "", col + " ");
      li.append(el("span", "col-type", type.toLowerCase()));
      list.append(li);
    }
    box.append(list);
    els.schema.append(box);
  }
}

async function openCase(c) {
  current = c;
  els.lobby.hidden = true;
  els.caseView.hidden = false;
  els.meta.textContent = c.number + " · " + c.level;
  els.title.textContent = c.title;
  document.title = c.title + " | The Aurora Files";
  els.brief.replaceChildren(...c.brief.map((p) => el("p", "", p)));
  els.objectives.replaceChildren(...c.objectives.map((o) => el("li", "", o)));
  renderHints();
  els.notes.value = store.get("notes:" + c.id, "");
  els.sql.value = store.get("query:" + c.id, "SELECT name FROM sqlite_master WHERE type = 'table';");
  els.answerLabel.textContent = c.answerLabel;
  els.answer.value = "";
  els.feedback.textContent = "";
  els.feedback.className = "answer-feedback";
  els.solution.hidden = true;
  els.results.replaceChildren();
  window.scrollTo(0, 0);

  setReady(false);
  if (!SQL) {
    setStatus("Starting the SQL engine…"); // openCase runs again once it is ready
    return;
  }
  setStatus("Loading the case database…");
  try {
    await loadCaseDatabase(c);
    if (current !== c) return; // the player switched case while loading
    renderSchema();
    setReady(true);
    setStatus("Ready. Press Ctrl + Enter or click Run query.");
    const solvedWith = store.get("solved:" + c.id, false);
    if (solvedWith) showSolution(await unseal(c.id, solvedWith));
  } catch (e) {
    console.error(e);
    setStatus("The case database could not be loaded: " + e.message, true);
  }
}

// ---------- Queries ----------
function formatValue(v) {
  if (v === null || v === undefined) return null;
  if (v instanceof Uint8Array) return "<" + v.length + " bytes>";
  return String(v);
}

function renderResult(result) {
  const block = el("div", "result-block");
  const table = el("table");
  const thead = el("thead");
  const head = el("tr");
  for (const col of result.columns) head.append(el("th", "", col));
  thead.append(head);
  table.append(thead);
  const body = el("tbody");
  for (const row of result.values.slice(0, MAX_ROWS)) {
    const tr = el("tr");
    for (const v of row) {
      const text = formatValue(v);
      tr.append(text === null ? el("td", "is-null", "NULL") : el("td", "", text));
    }
    body.append(tr);
  }
  table.append(body);
  block.append(table);
  const n = result.values.length;
  block.append(el("div", "result-meta", n + " row" + (n === 1 ? "" : "s") + (n > MAX_ROWS ? " (showing the first " + MAX_ROWS + ")" : "")));
  return block;
}

function runQuery() {
  if (!db) return;
  const selected = els.sql.value.substring(els.sql.selectionStart, els.sql.selectionEnd);
  const sql = (selected.trim() ? selected : els.sql.value).trim();
  if (!sql) return;
  store.set("query:" + current.id, els.sql.value);
  const started = performance.now();
  try {
    const results = db.exec(sql);
    if (results.length === 0) {
      const changed = db.getRowsModified();
      els.results.replaceChildren(el("div", "result-meta result-block", changed ? changed + " rows changed." : "The query returned no rows."));
    } else {
      els.results.replaceChildren(...results.map(renderResult));
    }
    setStatus("Finished in " + Math.max(1, Math.round(performance.now() - started)) + " ms.");
  } catch (e) {
    els.results.replaceChildren(el("div", "result-error", e.message));
    setStatus("The query failed.", true);
  }
}

// ---------- Answers ----------
// An ending is encrypted with a key derived from the right answer: if it decrypts, the answer is right.
const normalize = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
const fromB64 = (s) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));

async function unseal(caseId, answer) {
  if (!sealed) {
    const res = await fetch("sealed.json");
    sealed = await res.json();
  }
  const box = sealed[caseId];
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(normalize(answer)), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: fromB64(box.salt), iterations: 150000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(box.iv) }, key, fromB64(box.data));
    return JSON.parse(new TextDecoder().decode(plain));
  } catch (e) {
    return null; // wrong answer
  }
}

function showSolution(result) {
  if (!result) return;
  els.solution.replaceChildren(
    el("p", "case-closed", "Case closed"),
    el("p", "", result.epilogue),
    el("p", "muted", "One query that cracks it:"),
  );
  const pre = el("pre");
  pre.append(el("code", "", result.query));
  els.solution.append(pre);
  els.solution.hidden = false;
}

async function submitAnswer(event) {
  event.preventDefault();
  const answer = els.answer.value;
  if (normalize(answer).split(" ").length < 2) {
    els.feedback.textContent = "Give the person's full name: first and last name.";
    els.feedback.className = "answer-feedback is-wrong";
    return;
  }
  els.feedback.textContent = "Checking the evidence…";
  els.feedback.className = "answer-feedback";
  if (!crypto.subtle) {
    els.feedback.textContent = "Answers can only be checked over HTTPS.";
    return;
  }
  const result = await unseal(current.id, answer);
  if (result) {
    store.set("solved:" + current.id, answer);
    els.feedback.textContent = "Correct! " + result.culprit + " is your culprit.";
    els.feedback.className = "answer-feedback is-right";
    showSolution(result);
    renderProgress();
  } else {
    els.feedback.textContent = "That does not fit the evidence. Keep digging.";
    els.feedback.className = "answer-feedback is-wrong";
    els.answerForm.classList.remove("shake");
    void els.answerForm.offsetWidth; // restart the animation
    els.answerForm.classList.add("shake");
  }
}

// ---------- Routing ----------
function route() {
  const c = CASES.find((x) => "#" + x.id === location.hash);
  if (c) {
    openCase(c);
  } else {
    current = null;
    els.caseView.hidden = true;
    els.lobby.hidden = false;
    document.title = "The Aurora Files | Rhaelyxs";
    renderLobby();
  }
}

els.run.addEventListener("click", runQuery);
els.resetDb.addEventListener("click", async () => {
  await loadCaseDatabase(current);
  renderSchema();
  els.results.replaceChildren();
  setStatus("The case data is back to its original state.");
});
els.sql.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runQuery(); }
});
els.hintButton.addEventListener("click", () => {
  store.set("hints:" + current.id, Math.min(current.hints.length, store.get("hints:" + current.id, 0) + 1));
  renderHints();
});
els.notes.addEventListener("input", () => store.set("notes:" + current.id, els.notes.value));
els.answerForm.addEventListener("submit", submitAnswer);
window.addEventListener("hashchange", route);

// Show the lobby or case straight away; the database engine loads in the background.
route();
window.initSqlJs({ locateFile: (file) => "vendor/" + file })
  .then((module) => {
    SQL = module;
    if (current) openCase(current);
  })
  .catch((e) => {
    console.error(e);
    setStatus("The SQL engine could not start: " + e.message, true);
  });
