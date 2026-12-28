"use strict";
const KEY = "expense-tracker-sample-v1";
const $ = (id) => document.getElementById(id);
const fmt = (n) => "Rs " + Number(n).toLocaleString("en-PK", { maximumFractionDigits: 2 });

let expenses = load();

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; }
  catch { return []; }
}
function save() { localStorage.setItem(KEY, JSON.stringify(expenses)); }

function summarise(list) {
  const total = list.reduce((s, e) => s + e.amount, 0);
  const now = new Date();
  const month = list.filter((e) => {
    const d = new Date(e.date + "T00:00:00");
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  const byCat = {};
  list.forEach((e) => { byCat[e.category] = (byCat[e.category] || 0) + e.amount; });
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0] || null;
  return { total, monthTotal: month.reduce((s, e) => s + e.amount, 0), byCat, top };
}

function render() {
  const filter = $("filter").value;
  const visible = expenses
    .filter((e) => filter === "All" || e.category === filter)
    .sort((a, b) => b.date.localeCompare(a.date));
  const s = summarise(expenses);

  $("totalAmount").textContent = fmt(s.total);
  $("totalCount").textContent = expenses.length + (expenses.length === 1 ? " expense" : " expenses");
  $("monthAmount").textContent = fmt(s.monthTotal);
  $("monthLabel").textContent = new Date().toLocaleString("en-GB", { month: "long", year: "numeric" });
  $("topCategory").textContent = s.top ? s.top[0] : "—";
  $("topCategoryAmount").textContent = s.top ? fmt(s.top[1]) : "";

  $("categorySummary").innerHTML = Object.entries(s.byCat)
    .sort((a, b) => b[1] - a[1])
    .map(([c, v]) => `<span class="chip">${c}: ${fmt(v)}</span>`).join("");

  $("empty").style.display = visible.length ? "none" : "block";
  $("empty").textContent = expenses.length ? "No expenses in this category." : "No expenses yet. Add your first one above.";

  $("expenseList").innerHTML = visible.map((e) => `
    <li class="item">
      <div><b></b><small>${e.category} · ${e.date}</small></div>
      <span class="amt">${fmt(e.amount)}</span>
      <button class="del" type="button" data-id="${e.id}" aria-label="Delete expense">Delete</button>
    </li>`).join("");
  // Set titles via textContent to avoid HTML injection from user input
  document.querySelectorAll("#expenseList .item b").forEach((el, i) => { el.textContent = visible[i].title; });
  document.querySelectorAll(".del").forEach((btn) =>
    btn.addEventListener("click", () => {
      expenses = expenses.filter((e) => e.id !== btn.dataset.id);
      save(); render();
      $("formMsg").textContent = "Expense deleted.";
    }));
}

$("expenseForm").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const title = $("title").value.trim();
  const amount = parseFloat($("amount").value);
  if (!title || !(amount > 0) || !$("date").value) {
    $("formMsg").textContent = "Please fill title, a positive amount, and date.";
    return;
  }
  expenses.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    title, amount, category: $("category").value, date: $("date").value,
  });
  save(); render();
  ev.target.reset();
  $("date").value = new Date().toISOString().slice(0, 10);
  $("formMsg").textContent = "Expense added ✔";
});

$("filter").addEventListener("change", render);
$("date").value = new Date().toISOString().slice(0, 10);
render();
