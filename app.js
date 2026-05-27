// ===== ข้อมูลและการตั้งค่า =====
const STORAGE_KEY = 'driverFinanceData_v1';
const GOAL_KEY = 'driverFinanceGoal_v1';

const CATEGORIES = {
  income: [
    { id: 'trip', label: '💰 รายรับ', icon: '💰', color: '#10b981' },
    { id: 'tip', label: '💵 ทิป', icon: '💵', color: '#22c55e' },
    { id: 'other_income', label: '➕ รายรับอื่นๆ', icon: '➕', color: '#84cc16' },
  ],
  expense: [
    { id: 'fuel', label: '🔌 ค่าชาร์จไฟรถยนต์', icon: '🔌', color: '#ef4444' },
    { id: 'maintenance', label: '🔧 ค่าบำรุงรักษารถ', icon: '🔧', color: '#f97316' },
    { id: 'food', label: '🍜 ค่าอาหาร', icon: '🍜', color: '#f59e0b' },
    { id: 'personal', label: '🛒 ค่าใช้จ่ายส่วนตัว', icon: '🛒', color: '#a855f7' },
    { id: 'other_expense', label: '📌 รายจ่ายอื่นๆ', icon: '📌', color: '#6b7280' },
  ],
};

const CATEGORY_MAP = {};
[...CATEGORIES.income, ...CATEGORIES.expense].forEach(c => CATEGORY_MAP[c.id] = c);

let entries = loadEntries();
let monthlyGoal = loadGoal();
let currentType = 'income';
let currentFilter = 'all';
let selectedMonth = formatMonth(new Date());

// ===== UTILITY =====
function loadEntries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function loadGoal() {
  return Number(localStorage.getItem(GOAL_KEY)) || 0;
}

function saveGoal(amount) {
  localStorage.setItem(GOAL_KEY, String(amount));
  monthlyGoal = amount;
}

function formatMoney(n) {
  return '฿' + Number(n).toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function formatMonth(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
}

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function entriesInMonth(monthStr) {
  return entries.filter(e => e.date.startsWith(monthStr));
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2200);
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('monthFilter').value = selectedMonth;
  document.getElementById('entryDate').value = todayISO();

  setupTabs();
  setupTypeToggle();
  setupForm();
  setupGoalForm();
  setupFilter();
  setupMonthFilter();
  setupExport();
  setupClear();
  populateCategorySelect();
  render();
});

// ===== TAB SWITCHING =====
function setupTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
    });
  });
}

// ===== TYPE TOGGLE (รายรับ/รายจ่าย) =====
function setupTypeToggle() {
  document.querySelectorAll('.type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentType = btn.dataset.type;
      populateCategorySelect();
    });
  });
}

function populateCategorySelect() {
  const sel = document.getElementById('entryCategory');
  sel.innerHTML = '';
  CATEGORIES[currentType].forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.label;
    sel.appendChild(opt);
  });
}

// ===== FORM SUBMIT =====
function setupForm() {
  document.getElementById('entryForm').addEventListener('submit', e => {
    e.preventDefault();
    const entry = {
      id: Date.now() + Math.random().toString(36).slice(2, 7),
      type: currentType,
      date: document.getElementById('entryDate').value,
      category: document.getElementById('entryCategory').value,
      amount: parseFloat(document.getElementById('entryAmount').value),
      note: document.getElementById('entryNote').value.trim(),
    };
    entries.push(entry);
    saveEntries();
    e.target.reset();
    document.getElementById('entryDate').value = todayISO();
    showToast('✅ บันทึกเรียบร้อย');
    render();
  });
}

// ===== GOAL FORM =====
function setupGoalForm() {
  document.getElementById('goalInput').value = monthlyGoal || '';
  document.getElementById('goalForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = parseFloat(document.getElementById('goalInput').value);
    saveGoal(v);
    showToast('🎯 บันทึกเป้าหมายแล้ว');
    render();
  });
}

// ===== FILTER & MONTH =====
function setupFilter() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderList();
    });
  });
}

function setupMonthFilter() {
  document.getElementById('monthFilter').addEventListener('change', e => {
    selectedMonth = e.target.value;
    render();
  });
}

// ===== EXPORT CSV =====
function setupExport() {
  document.getElementById('exportBtn').addEventListener('click', () => {
    if (entries.length === 0) {
      showToast('ยังไม่มีข้อมูลให้ดาวน์โหลด');
      return;
    }
    const rows = [['วันที่', 'ประเภท', 'หมวดหมู่', 'จำนวนเงิน', 'หมายเหตุ']];
    [...entries].sort((a, b) => a.date.localeCompare(b.date)).forEach(e => {
      rows.push([
        e.date,
        e.type === 'income' ? 'รายรับ' : 'รายจ่าย',
        CATEGORY_MAP[e.category]?.label.replace(/^[^\s]+\s/, '') || e.category,
        e.amount,
        e.note || '',
      ]);
    });
    const csv = '﻿' + rows.map(r =>
      r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `รายรับรายจ่าย_${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('📥 ดาวน์โหลดเรียบร้อย');
  });
}

// ===== CLEAR =====
function setupClear() {
  document.getElementById('clearBtn').addEventListener('click', () => {
    if (entries.length === 0) {
      showToast('ไม่มีข้อมูลให้ลบ');
      return;
    }
    if (confirm('แน่ใจหรือไม่ที่จะลบข้อมูลทั้งหมด? การลบไม่สามารถยกเลิกได้')) {
      entries = [];
      saveEntries();
      showToast('🗑 ลบข้อมูลทั้งหมดแล้ว');
      render();
    }
  });
}

// ===== DELETE ONE =====
function deleteEntry(id) {
  if (!confirm('ลบรายการนี้?')) return;
  entries = entries.filter(e => e.id !== id);
  saveEntries();
  showToast('ลบแล้ว');
  render();
}

// ===== RENDER =====
function render() {
  renderDashboard();
  renderList();
  renderGoalTab();
}

function renderDashboard() {
  const monthEntries = entriesInMonth(selectedMonth);
  const incomes = monthEntries.filter(e => e.type === 'income');
  const expenses = monthEntries.filter(e => e.type === 'expense');

  const totalIncome = incomes.reduce((s, e) => s + e.amount, 0);
  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);
  const net = totalIncome - totalExpense;
  const tripCount = incomes.length;

  // days elapsed in this month (if current month) or total days in month
  const now = new Date();
  const isCurrentMonth = selectedMonth === formatMonth(now);
  const [y, m] = selectedMonth.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const divisor = isCurrentMonth ? now.getDate() : daysInMonth;
  const avgDaily = divisor > 0 ? totalIncome / divisor : 0;

  document.getElementById('totalIncome').textContent = formatMoney(totalIncome);
  document.getElementById('tripCount').textContent = `${tripCount} รายการ`;
  document.getElementById('totalExpense').textContent = formatMoney(totalExpense);
  document.getElementById('expenseCount').textContent = `${expenses.length} รายการ`;
  document.getElementById('netAmount').textContent = formatMoney(net);
  document.getElementById('avgDaily').textContent = `เฉลี่ย ${formatMoney(avgDaily)}/วัน`;

  // GOAL
  document.getElementById('goalAmount').textContent = formatMoney(monthlyGoal);
  const pct = monthlyGoal > 0 ? Math.min(100, (totalIncome / monthlyGoal) * 100) : 0;
  document.getElementById('goalProgress').style.width = pct + '%';
  document.getElementById('goalPercent').textContent = pct.toFixed(1) + '%';
  const remaining = Math.max(0, monthlyGoal - totalIncome);
  document.getElementById('goalRemaining').textContent =
    monthlyGoal > 0
      ? (remaining > 0 ? `เหลืออีก ${formatMoney(remaining)}` : '🎉 ทำได้ตามเป้าแล้ว!')
      : 'ยังไม่ได้ตั้งเป้า';

  renderBreakdown('incomeBreakdown', incomes, totalIncome, 'ยังไม่มีรายรับในเดือนนี้');
  renderBreakdown('expenseBreakdown', expenses, totalExpense, 'ยังไม่มีรายจ่ายในเดือนนี้');
}

function renderBreakdown(containerId, items, total, emptyMsg) {
  const container = document.getElementById(containerId);
  if (total === 0) {
    container.innerHTML = `<div class="empty-state">${emptyMsg}</div>`;
    return;
  }
  const byCat = {};
  items.forEach(e => {
    byCat[e.category] = (byCat[e.category] || 0) + e.amount;
  });

  container.innerHTML = '';
  Object.entries(byCat)
    .sort((a, b) => b[1] - a[1])
    .forEach(([catId, amt]) => {
      const cat = CATEGORY_MAP[catId];
      const pct = (amt / total) * 100;
      const item = document.createElement('div');
      item.className = 'breakdown-item';
      item.innerHTML = `
        <div class="breakdown-label">${cat?.label || catId}</div>
        <div class="breakdown-bar">
          <div class="breakdown-fill" style="width:${pct}%; background:${cat?.color || '#888'}"></div>
        </div>
        <div class="breakdown-amount">${formatMoney(amt)} <small>(${pct.toFixed(0)}%)</small></div>
      `;
      container.appendChild(item);
    });
}

function renderList() {
  const monthEntries = entriesInMonth(selectedMonth);
  const filtered = monthEntries
    .filter(e => currentFilter === 'all' || e.type === currentFilter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  const container = document.getElementById('entryList');
  if (filtered.length === 0) {
    container.innerHTML = '<div class="empty-state">ยังไม่มีรายการในเดือนนี้<br><small>กดแท็บ ➕ บันทึก เพื่อเพิ่ม</small></div>';
    return;
  }

  container.innerHTML = '';
  filtered.forEach(e => {
    const cat = CATEGORY_MAP[e.category];
    const item = document.createElement('div');
    item.className = 'entry-item';
    const meta = [formatDate(e.date)];
    if (e.note) meta.push(e.note);

    item.innerHTML = `
      <div class="entry-icon ${e.type}">${cat?.icon || '•'}</div>
      <div class="entry-info">
        <div class="cat">${cat?.label.replace(/^[^\s]+\s/, '') || e.category}</div>
        <div class="meta">${meta.join(' • ')}</div>
      </div>
      <div class="entry-amount ${e.type}">${e.type === 'income' ? '+' : '−'}${formatMoney(e.amount)}</div>
      <button class="delete-btn" data-id="${e.id}" title="ลบรายการนี้">✕</button>
    `;
    container.appendChild(item);
  });

  container.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteEntry(btn.dataset.id));
  });
}

function renderGoalTab() {
  const monthEntries = entriesInMonth(selectedMonth);
  const totalIncome = monthEntries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);
  const totalExpense = monthEntries.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  document.getElementById('goalIncomeShow').textContent = formatMoney(totalIncome);
  document.getElementById('goalExpenseShow').textContent = formatMoney(totalExpense);
  document.getElementById('goalNetShow').textContent = formatMoney(totalIncome - totalExpense);
}
