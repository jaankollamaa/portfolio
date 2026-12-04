// SQLab Island browser player.
// The game is a PostgreSQL database (dump.sql from github.com/laowantong/sqlab_island).
// PGlite runs PostgreSQL inside the browser, so nothing is sent to the server and
// every visitor gets their own island. Progress is kept in the browser's IndexedDB.
import { PGlite } from "./vendor/pglite/index.js";
import { pgcrypto } from "./vendor/pglite/contrib/pgcrypto.js";

const DB_PATH = "idb://sqlab-island-v1";
const STORY_KEY = "sqlab-island-story";
const QUERY_KEY = "sqlab-island-query";
const MAX_ROWS = 500;

const els = {
  sql: document.getElementById("sql"),
  run: document.getElementById("run"),
  reset: document.getElementById("reset"),
  status: document.getElementById("status"),
  results: document.getElementById("results"),
  story: document.getElementById("story"),
  schemaTables: document.getElementById("schema-tables"),
  schemaDiagram: document.getElementById("schema-diagram"),
};

let db = null;
let busy = false;

// ---------- Small helpers ----------
function setStatus(text, isError = false) {
  els.status.textContent = text;
  els.status.classList.toggle("is-error", isError);
}

function setBusy(value) {
  busy = value;
  els.run.disabled = value || !db;
  els.reset.disabled = value || !db;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatValue(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Uint8Array) {
    const hex = Array.from(value.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
    return "\\x" + hex + (value.length > 16 ? "…" : "");
  }
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    // Storage may be full or blocked; the game still works, it just won't remember.
  }
}

// ---------- Database setup ----------
async function loadDump() {
  setStatus("Building the island (first visit only)…");
  const response = await fetch("dump.sql");
  if (!response.ok) throw new Error("Could not download dump.sql (" + response.status + ")");
  const dump = await response.text();
  // The dump is written for the psql command-line tool: drop the lines that
  // create and switch databases, PGlite already gives us one to work in.
  const sql = dump
    .split("\n")
    .filter((line) => !/^\s*(DROP DATABASE|CREATE DATABASE|\\c\b)/i.test(line))
    .join("\n");
  await db.exec(sql);
}

async function openDatabase() {
  try {
    db = await PGlite.create(DB_PATH, { extensions: { pgcrypto } });
  } catch (e) {
    // IndexedDB can be unavailable (private windows in some browsers): play in memory.
    console.warn("Persistent storage unavailable, using memory only.", e);
    db = await PGlite.create({ extensions: { pgcrypto } });
  }
  const check = await db.query("SELECT to_regclass('public.sqlab_msg') IS NOT NULL AS ready");
  if (!check.rows[0].ready) await loadDump();
}

async function resetDatabase() {
  if (!confirm("Restart SQLab Island? Your changes to the database and the story so far will be lost.")) return;
  setBusy(true);
  try {
    setStatus("Restarting…");
    await db.exec("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
    await loadDump();
    saveJSON(STORY_KEY, []);
    renderStory();
    els.sql.value = "SELECT decrypt(42)";
    saveJSON(QUERY_KEY, els.sql.value);
    els.results.replaceChildren();
    await renderSchema();
    setStatus("The island is back to how you found it.");
  } catch (e) {
    console.error(e);
    setStatus("Restart failed: " + e.message, true);
  } finally {
    setBusy(false);
  }
}

// ---------- Story ----------
function renderStory() {
  // Keep the "how to play" box, replace everything after it.
  const intro = els.story.querySelector(".intro-entry");
  els.story.replaceChildren(intro);
  for (const entry of loadJSON(STORY_KEY, [])) addStoryEntry(entry, false);
}

function addStoryEntry(entry, scroll = true) {
  const box = el("div", "story-entry" + (entry.error ? " is-error" : ""));
  if (entry.token) box.append(el("p", "story-token", "Token " + entry.token));
  box.append(el("div", "story-text", entry.text));
  els.story.append(box);
  if (scroll) box.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function recordStory(token, text) {
  const story = loadJSON(STORY_KEY, []);
  const last = story[story.length - 1];
  if (last && last.text === text) return; // same message twice in a row
  const entry = { token, text, error: text.startsWith("🔴") };
  story.push(entry);
  saveJSON(STORY_KEY, story);
  addStoryEntry(entry);
}

// ---------- Running queries ----------
function renderResult(result) {
  const block = el("div", "result-block");
  const fields = result.fields || [];
  if (fields.length === 0) {
    const affected = result.affectedRows ?? 0;
    block.append(el("div", "result-meta", "Done. " + affected + " row" + (affected === 1 ? "" : "s") + " affected."));
    return block;
  }
  const table = el("table");
  const head = el("tr");
  for (const field of fields) head.append(el("th", "", field.name));
  const thead = el("thead");
  thead.append(head);
  table.append(thead);
  const body = el("tbody");
  for (const row of result.rows.slice(0, MAX_ROWS)) {
    const tr = el("tr");
    for (const field of fields) {
      const value = formatValue(row[field.name]);
      tr.append(value === null ? el("td", "is-null", "NULL") : el("td", "", value));
    }
    body.append(tr);
  }
  table.append(body);
  block.append(table);
  const count = result.rows.length;
  let meta = count + " row" + (count === 1 ? "" : "s");
  if (count > MAX_ROWS) meta += " (showing the first " + MAX_ROWS + ")";
  block.append(el("div", "result-meta", meta));
  return block;
}

// A query like SELECT decrypt(123) returns a story message: show it in the story log.
function collectStory(sql, results) {
  if (!/decrypt\s*\(/i.test(sql)) return;
  for (const result of results) {
    const fields = result.fields || [];
    if (fields.length !== 1 || result.rows.length !== 1) continue;
    const text = result.rows[0][fields[0].name];
    if (typeof text !== "string") continue;
    const tokenMatch = sql.match(/decrypt\s*\(\s*(\d+)\s*\)/i);
    recordStory(tokenMatch ? tokenMatch[1] : "", text);
  }
}

async function runQuery() {
  if (busy || !db) return;
  const selected = els.sql.value.substring(els.sql.selectionStart, els.sql.selectionEnd);
  const sql = (selected.trim() ? selected : els.sql.value).trim();
  if (!sql) return;
  saveJSON(QUERY_KEY, els.sql.value);
  setBusy(true);
  setStatus("Running…");
  const started = performance.now();
  try {
    const results = await db.exec(sql);
    els.results.replaceChildren(...results.map(renderResult));
    collectStory(sql, results);
    setStatus("Finished in " + Math.round(performance.now() - started) + " ms.");
  } catch (e) {
    els.results.replaceChildren(el("div", "result-error", e.message));
    setStatus("The query failed.", true);
  } finally {
    setBusy(false);
  }
}

// ---------- Schema ----------
async function renderSchema() {
  els.schemaTables.replaceChildren();
  els.schemaDiagram.replaceChildren();
  try {
    const res = await db.query("SELECT value FROM sqlab_metadata WHERE name = 'table_structures'");
    const tables = res.rows[0] ? res.rows[0].value : {};
    for (const [name, columns] of Object.entries(tables)) {
      const card = el("div", "schema-table");
      card.append(el("strong", "", name));
      const list = el("ul");
      for (const column of columns) list.append(el("li", "", column));
      card.append(list);
      els.schemaTables.append(card);
    }
  } catch (e) {
    els.schemaTables.append(el("p", "muted", "The schema could not be read (was sqlab_metadata changed?)."));
  }
  for (const theme of ["dark", "light"]) {
    const img = el("img", "schema-img schema-" + theme);
    img.src = "relational_schema_" + theme + ".svg";
    img.alt = "Relational schema: inhabitant, village and item tables";
    els.schemaDiagram.append(img);
  }
}

// ---------- Start ----------
els.run.addEventListener("click", runQuery);
els.reset.addEventListener("click", resetDatabase);
els.sql.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    runQuery();
  }
});

const savedQuery = loadJSON(QUERY_KEY, null);
if (savedQuery) els.sql.value = savedQuery;
renderStory();
setBusy(true);

openDatabase()
  .then(renderSchema)
  .then(() => {
    db && setBusy(false);
    setStatus("Ready. Press Ctrl + Enter or click Run query.");
  })
  .catch((e) => {
    console.error(e);
    setStatus("The database could not start: " + e.message, true);
  });
