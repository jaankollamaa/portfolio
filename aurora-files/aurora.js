// The Aurora Files: an original SQL mystery game.
// Each case is a SQLite database built in the browser with sql.js from cases/*.sql.
// Tasks are solved in order. The game checks what a query returns, or what it
// changed in the database, never the text of the query's answer.
import { CASES } from "./cases.js?v=3";
import { setupAutocomplete } from "./autocomplete.js?v=3";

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
  meta: $("case-meta"), title: $("case-title"), brief: $("case-brief"),
  taskTitle: $("task-title"), taskGoal: $("task-goal"), taskNeeds: $("task-needs"), taskTools: $("task-tools"), feedback: $("task-feedback"),
  clues: $("clues"), hint: $("hint"), hintButton: $("hint-button"), notes: $("notes"),
  sql: $("sql"), run: $("run"), resetDb: $("reset-db"), status: $("status"), results: $("results"), schema: $("schema"),
};

let SQL = null;       // the sql.js module
let db = null;        // database of the open case
let current = null;   // the open case
const sqlCache = {};  // case id -> SQL script text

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

// ---------- Progress ----------
const stepsDone = (c) => Math.min(c.steps.length, store.get("step:" + c.id, 0));
const isSolved = (c) => stepsDone(c) === c.steps.length;
const isUnlocked = (c) => { const i = CASES.indexOf(c); return i === 0 || isSolved(CASES[i - 1]); };

function renderProgress() {
  const solved = CASES.filter(isSolved).length;
  els.progress.textContent = solved + " / " + CASES.length + " cases closed";
}

function renderLobby() {
  els.caseList.replaceChildren();
  for (const c of CASES) {
    const solved = isSolved(c);
    const unlocked = isUnlocked(c);
    const card = el("article", "card case-card");
    const top = el("div", "case-card-top");
    top.append(el("span", "level level-" + c.level.toLowerCase(), c.level));
    const state = solved ? "Closed ✓" : unlocked ? stepsDone(c) + " / " + c.steps.length + " tasks" : "Locked";
    top.append(el("span", "case-state" + (solved ? " is-solved" : ""), state));
    card.append(top);
    card.append(el("p", "card-label", c.number));
    card.append(el("h3", "", c.title));
    card.append(el("p", "", c.teaser));
    const row = el("div", "button-row");
    if (unlocked) {
      const link = el("a", "button primary", solved ? "Review case" : "Open case file");
      link.href = "#" + c.id;
      row.append(link);
    } else {
      row.append(el("span", "muted", "Close the previous case first."));
    }
    card.append(row);
    els.caseList.append(card);
  }
  renderProgress();
}

// ---------- The case database ----------
// A fresh database with the changes of the first `done` tasks already made.
function buildDb(c, done) {
  const fresh = new SQL.Database();
  fresh.exec(sqlCache[c.id]);
  for (const step of c.steps.slice(0, done)) if (step.change) fresh.exec(step.ref);
  return fresh;
}

function tableNames(database) {
  const found = database.exec("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name");
  return found.length ? found[0].values.map((row) => row[0]) : [];
}
const columnsOf = (database, table) => database.exec(`PRAGMA table_info("${table}")`)[0].values.map((c) => [c[1], c[2]]);

// All data as text, to compare two databases. Automatic id numbers are ignored.
function snapshot(database) {
  return JSON.stringify(tableNames(database).map((table) => {
    const columns = columnsOf(database, table).map(([name]) => name).filter((name) => name !== "id");
    const found = database.exec(`SELECT ${columns.map((n) => `"${n}"`).join(", ")} FROM "${table}"`);
    return [table, columns, found.length ? found[0].values.map((r) => JSON.stringify(r)).sort() : []];
  }));
}

function renderSchema() {
  els.schema.replaceChildren();
  for (const name of tableNames(db)) {
    const count = db.exec(`SELECT COUNT(*) FROM "${name}"`)[0].values[0][0];
    const columns = columnsOf(db, name);
    const box = el("div", "schema-table");
    const button = el("button", "schema-name", name);
    button.type = "button";
    button.title = "Preview the first rows of " + name;
    button.addEventListener("click", () => {
      const preview = db.exec(`SELECT * FROM "${name}" LIMIT 10`);
      els.results.replaceChildren(...(preview.length ? preview.map(renderResult) : [el("div", "result-meta result-block", "The table is empty.")]));
      setStatus("Preview of " + name + " (does not count towards the task).");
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

// ---------- The current task ----------
const TOOL_NAMES = { COMPARE: "comparison (= <> < > <= >=)", JOIN: "INNER JOIN" };

function renderTask() {
  const done = stepsDone(current);
  const step = current.steps[done];
  els.taskTitle.textContent = step ? "Task " + (done + 1) + " of " + current.steps.length : "All tasks done";
  els.taskGoal.textContent = step ? step.goal : "This case is closed. Open the case list for the next one.";
  els.taskNeeds.textContent = step ? "Tables: " + step.needs : "";
  els.taskTools.replaceChildren(...(step ? step.tools : []).map((t) => el("li", "", TOOL_NAMES[t] || t)));
  els.clues.replaceChildren(...current.steps.slice(0, done).map((s) => el("li", "", s.clue)));
  els.hint.hidden = true;
  els.hint.textContent = step ? step.hint : "";
  els.hintButton.hidden = !step;
}

function setFeedback(text, kind) {
  els.feedback.textContent = text;
  els.feedback.className = "task-feedback" + (kind ? " is-" + kind : "");
}

// Words and operators of a query, without comments and text values.
function tokens(sql) {
  const bare = sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^']|'')*'/g, (m) => (m[0] === "'" ? " '' " : " "));
  return (bare.toUpperCase().match(/[A-Z_][A-Z0-9_]*|<>|!=|<=|>=|\S/g) || []);
}

function usesTool(words, tool) {
  if (tool === "COMPARE") return words.some((w) => ["=", "==", "<>", "!=", "<", ">", "<=", ">="].includes(w));
  if (tool === "JOIN") return words.some((w, i) => w === "JOIN" && !["LEFT", "RIGHT", "FULL", "OUTER", "CROSS"].includes(words[i - 1]));
  const parts = tool.split(" ");
  return words.some((w, i) => parts.every((part, j) => words[i + j] === part));
}

// Does the result hold the expected data? The order of the columns is free.
function compareResult(got, expected, ordered) {
  if (!got) return expected.values.length ? "Your query returned no rows." : "";
  const width = expected.columns.length;
  if (got.columns.length !== width) return "Return exactly " + width + " column" + (width === 1 ? "" : "s") + "; you returned " + got.columns.length + ".";
  if (got.values.length !== expected.values.length) return "The number of rows is not right yet (you have " + got.values.length + ").";
  const rows = (values) => { const list = values.map((r) => JSON.stringify(r)); return JSON.stringify(ordered ? list : list.sort()); };
  const orders = (items) => items.length ? items.flatMap((x, i) => orders([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [x, ...rest])) : [[]];
  const wanted = rows(expected.values);
  if (orders([...Array(width).keys()]).some((order) => rows(got.values.map((r) => order.map((i) => r[i]))) === wanted)) return "";
  return ordered ? "Check the values and the sort order." : "The rows are not the ones the task asks for.";
}

function completeStep() {
  const step = current.steps[stepsDone(current)];
  store.set("step:" + current.id, stepsDone(current) + 1);
  renderTask();
  renderProgress();
  setFeedback("Correct! " + step.clue, "right");
}

function checkStep(sql, results) {
  const done = stepsDone(current);
  const step = current.steps[done];
  if (!step) return;
  const words = tokens(sql);
  const writes = words.some((w) => ["INSERT", "UPDATE", "DELETE", "DROP", "ALTER", "CREATE"].includes(w));
  const missing = step.tools.filter((t) => !usesTool(words, t)).map((t) => TOOL_NAMES[t] || t);

  if (step.change) {
    if (!writes) return; // looking around is free
    const before = buildDb(current, done);
    const after = buildDb(current, done + 1);
    const now = snapshot(db);
    if (now === snapshot(before)) setFeedback("Nothing changed. Check your WHERE condition.", "wrong");
    else if (now !== snapshot(after)) setFeedback("The data changed, but not the way the task asks. Press Reset data and try again.", "wrong");
    else if (missing.length) setFeedback("Right change, but this task asks you to use " + missing.join(", ") + ". Press Reset data and try again.", "wrong");
    else completeStep();
    before.close();
    after.close();
    return;
  }

  if (writes) return;
  const clean = buildDb(current, done);
  const found = clean.exec(step.ref);
  const expected = found[0] || { columns: [], values: [] };
  clean.close();
  const problem = compareResult(results[results.length - 1], expected, step.ordered);
  if (problem) setFeedback("Not yet. " + problem, "wrong");
  else if (missing.length || !step.tables.every((t) => words.includes(t.toUpperCase()))) {
    setFeedback("The result is right, but get it from " + step.tables.join(", ") + " and use " + step.tools.map((t) => TOOL_NAMES[t] || t).join(", ") + ".", "wrong");
  } else completeStep();
}

// ---------- Case view ----------
async function openCase(c) {
  current = c;
  els.lobby.hidden = true;
  els.caseView.hidden = false;
  els.meta.textContent = c.number + " · " + c.level;
  els.title.textContent = c.title;
  document.title = c.title + " | The Aurora Files";
  els.brief.replaceChildren(...c.brief.map((p) => el("p", "", p)));
  renderTask();
  setFeedback("");
  els.notes.value = store.get("notes:" + c.id, "");
  els.sql.value = store.get("sql:" + c.id, "");
  els.results.replaceChildren();
  autocomplete.close();
  renderProgress();
  window.scrollTo(0, 0);

  setReady(false);
  if (!SQL) {
    setStatus("Starting the SQL engine…"); // openCase runs again once it is ready
    return;
  }
  setStatus("Loading the case database…");
  try {
    if (!sqlCache[c.id]) {
      const res = await fetch(c.db);
      if (!res.ok) throw new Error("Could not download the case database (" + res.status + ")");
      sqlCache[c.id] = await res.text();
    }
    if (current !== c) return; // the player switched case while loading
    if (db) db.close();
    db = buildDb(c, stepsDone(c));
    renderSchema();
    setReady(true);
    setStatus("Ready. Press Ctrl + Enter or click Run query.");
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
  if (!db || els.run.disabled) return;
  const selected = els.sql.value.substring(els.sql.selectionStart, els.sql.selectionEnd);
  const sql = (selected.trim() ? selected : els.sql.value).trim();
  if (!sql) return;
  store.set("sql:" + current.id, els.sql.value);
  const started = performance.now();
  try {
    const results = db.exec(sql);
    if (results.length === 0) {
      const writes = /^\s*(insert|update|delete)\b/i.test(sql);
      const changed = writes ? db.getRowsModified() : 0;
      els.results.replaceChildren(el("div", "result-meta result-block", writes ? changed + " row" + (changed === 1 ? "" : "s") + " changed." : "The query returned no rows."));
    } else {
      els.results.replaceChildren(...results.map(renderResult));
    }
    setStatus("Finished in " + Math.max(1, Math.round(performance.now() - started)) + " ms.");
    renderSchema();
    checkStep(sql, results);
  } catch (e) {
    els.results.replaceChildren(el("div", "result-error", e.message));
    setStatus("The query failed.", true);
  }
}

// ---------- Autocomplete ----------
const autocomplete = setupAutocomplete({
  input: els.sql,
  list: $("suggestions"),
  toggle: $("ac-toggle"),
  store,
  getSchema: () => db ? Object.fromEntries(tableNames(db).map((t) => [t, columnsOf(db, t).map(([name]) => name)])) : {},
});

// ---------- Routing ----------
function route() {
  const c = CASES.find((x) => "#" + x.id === location.hash);
  if (c && isUnlocked(c)) {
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
els.resetDb.addEventListener("click", () => {
  db.close();
  db = buildDb(current, stepsDone(current));
  renderSchema();
  els.results.replaceChildren();
  setFeedback("");
  setStatus("The data is back to the start of this task.");
});
els.sql.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runQuery(); }
});
els.hintButton.addEventListener("click", () => { els.hint.hidden = false; els.hintButton.hidden = true; });
els.notes.addEventListener("input", () => store.set("notes:" + current.id, els.notes.value));
window.addEventListener("hashchange", route);

// Reset game: forget all progress, notes and queries. The autocomplete setting stays.
$("reset-game").addEventListener("click", () => {
  if (!window.confirm("Reset the whole game? All progress, notes and saved queries will be deleted.")) return;
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("aurora:") && key !== "aurora:autocomplete") localStorage.removeItem(key);
    }
  } catch (e) { /* nothing was saved */ }
  if (location.hash) location.hash = "";
  else route();
});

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
