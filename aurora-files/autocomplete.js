// Syntax-aware SQL autocomplete. Off until the player switches it on with the
// button or Ctrl + Space. Only words that can come next are suggested, so a
// query cannot, for example, be started with FROM.

// What may come next, given the finished words of the current statement.
export function expected(words, schema) {
  const tables = Object.keys(schema);
  const used = tables.filter((t) => words.includes(t.toUpperCase()));
  const columns = [...new Set((used.length ? used : tables).flatMap((t) => schema[t]))];
  const last = words[words.length - 1];
  if (!last) return ["SELECT", "INSERT INTO", "UPDATE", "DELETE FROM"];

  const first = words[0];
  // The latest clause word decides what a name or value can be followed by.
  const clause = [...words].reverse().find((w) => ["SELECT", "FROM", "JOIN", "ON", "WHERE", "GROUP", "ORDER", "LIMIT", "SET", "VALUES", "INTO", "UPDATE", "HAVING"].includes(w));

  if (last === "SELECT") return ["DISTINCT", "COUNT(", "SUM(", ...columns];
  if (last === "DISTINCT") return columns;
  if (last === "INSERT") return ["INTO"];
  if (last === "DELETE") return ["FROM"];
  if (["FROM", "JOIN", "INTO", "UPDATE"].includes(last)) return tables;
  if (last === "INNER") return ["JOIN"];
  if (last === "ORDER" || last === "GROUP") return ["BY"];
  if (["WHERE", "AND", "OR", "ON", "BY", "SET", "HAVING"].includes(last)) {
    return clause === "ORDER" || clause === "HAVING" ? [...columns, "COUNT(", "SUM("] : columns;
  }
  if (last === "(") return clause === "VALUES" || words[words.length - 2] === "IN" ? [] : columns;
  if (last === ",") {
    if (clause === "SELECT") return ["COUNT(", "SUM(", ...columns];
    if (clause === "VALUES" || clause === "WHERE") return [];
    return columns;
  }
  if (["=", "<>", "!=", "<", ">", "<=", ">=", "LIKE"].includes(last)) return clause === "ON" || clause === "SET" ? columns : [];
  if (last === "IN") return ["("];
  if (last === "LIMIT" || last === "VALUES") return [];

  // After a name, a value or a closing bracket.
  switch (clause) {
    case "SELECT": return ["FROM"];
    case "FROM": return first === "DELETE" ? ["WHERE"] : ["WHERE", "INNER JOIN", "GROUP BY", "ORDER BY", "LIMIT"];
    case "JOIN": return ["ON"];
    case "ON": return tables.some((t) => t.toUpperCase() === last) ? [] : ["=", "AND", "INNER JOIN", "WHERE", "GROUP BY", "ORDER BY", "LIMIT"];
    case "UPDATE": return ["SET"];
    case "SET": return ["=", "WHERE"];
    case "INTO": return last === ")" ? ["VALUES", "SELECT"] : ["(", "VALUES", "SELECT"];
    case "WHERE": {
      const afterValue = ["=", "<>", "!=", "<", ">", "<=", ">=", "LIKE"].includes(words[words.length - 2]) || last === ")";
      if (!afterValue) return ["=", "<>", "<", ">", "<=", ">=", "LIKE", "IN"];
      return first === "SELECT" ? ["AND", "OR", "GROUP BY", "ORDER BY", "LIMIT"] : ["AND", "OR"];
    }
    case "GROUP": return ["ORDER BY", "LIMIT"];
    case "ORDER": return ["ASC", "DESC", "LIMIT"];
    case "HAVING": return ["ORDER BY", "LIMIT"];
    default: return [];
  }
}

// The word being typed and what could complete it, or null inside a text value or comment.
export function suggest(text, schema) {
  const word = text.match(/[A-Za-z_]*$/)[0];
  const before = text.slice(0, text.length - word.length);
  const bare = before.replace(/--[^\n]*\n|\/\*[\s\S]*?\*\/|'(?:[^']|'')*'/g, (m) => (m[0] === "'" ? " 0 " : " "));
  if (/'|--|\/\*/.test(bare)) return null;
  const statement = bare.slice(bare.lastIndexOf(";") + 1).toUpperCase();
  const words = statement.match(/[A-Z_][A-Z0-9_]*|\d+|<>|!=|<=|>=|\S/g) || [];
  // "table.col": offer that table's columns.
  const table = before.match(/([A-Za-z_]+)\.$/);
  const options = table
    ? schema[Object.keys(schema).find((t) => t.toLowerCase() === table[1].toLowerCase())] || []
    : expected(words, schema);
  const items = options.filter((o) => o.toUpperCase().startsWith(word.toUpperCase()) && o.toUpperCase() !== word.toUpperCase());
  return { word, items: items.slice(0, 8) };
}

export function setupAutocomplete({ input, list, toggle, getSchema, store }) {
  let on = store.get("autocomplete", false);
  let found = null;
  let active = 0;

  function close() {
    found = null;
    list.replaceChildren();
    list.hidden = true;
  }
  function draw() {
    list.replaceChildren(...found.items.map((item, i) => {
      const option = document.createElement("li");
      option.textContent = item;
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", String(i === active));
      option.addEventListener("mousedown", (e) => { e.preventDefault(); accept(i); });
      return option;
    }));
    list.hidden = false;
  }
  function update() {
    if (!on || input.selectionStart !== input.selectionEnd) return close();
    const next = suggest(input.value.slice(0, input.selectionStart), getSchema());
    if (!next || !next.items.length) return close();
    found = next;
    active = 0;
    draw();
  }
  function accept(i) {
    const item = found.items[i];
    const end = input.selectionStart;
    input.setRangeText(item + (item.endsWith("(") ? "" : " "), end - found.word.length, end, "end");
    input.focus();
    update();
  }
  function showState() {
    toggle.textContent = "Autocomplete: " + (on ? "on" : "off") + " (Ctrl + Space)";
    toggle.setAttribute("aria-pressed", String(on));
  }
  function flip() {
    on = !on;
    store.set("autocomplete", on);
    showState();
    input.focus();
    update();
  }

  toggle.addEventListener("click", flip);
  input.addEventListener("input", update);
  input.addEventListener("click", update);
  input.addEventListener("blur", close);
  input.addEventListener("keydown", (e) => {
    if (e.code === "Space" && e.ctrlKey) { e.preventDefault(); flip(); return; }
    if (!found) return;
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (move) { e.preventDefault(); active = (active + move + found.items.length) % found.items.length; draw(); }
    else if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); accept(active); }
    else if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) close();
    else if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) close();
  });
  showState();
  return { close };
}
