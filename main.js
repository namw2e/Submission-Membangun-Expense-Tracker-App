/**
 * ========================================================
 * Expense Tracker App — main.js
 * ========================================================
 * Implementasi lengkap semua kriteria (Basic → Advanced)
 * Kriteria 1: DOM Manipulation
 * Kriteria 2: Web Storage API
 * Kriteria 3: Fitur Interaktif (Ubah Tipe & Pencarian)
 */

// --------------------------------------------------------
// STATE & STORAGE KEY
// --------------------------------------------------------
const STORAGE_KEY = 'expense-tracker-transactions';

/** [Basic] Array utama penyimpan semua data transaksi di memori */
let transactions = [];

/** State untuk mode edit (null = mode tambah baru) */
let editingId = null;

/** [Basic] Fungsi menghasilkan ID unik menggunakan timestamp */
function generateId() {
    return +new Date();
}

// --------------------------------------------------------
// WEB STORAGE HELPERS (Kriteria 2 — Basic)
// --------------------------------------------------------

/** Simpan array transaksi ke localStorage */
function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

/** Muat array transaksi dari localStorage saat halaman dibuka */
function loadFromStorage() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        transactions = JSON.parse(stored);
    }
}

// --------------------------------------------------------
// CUSTOM EVENT (Kriteria 2 — Advanced)
// Setiap kali data berubah, kirim sinyal 'transaction:updated'
// Satu listener merespons sinyal itu untuk render + update dasbor
// --------------------------------------------------------

/** Kirim sinyal bahwa data berubah */
function notifyDataChanged() {
    document.dispatchEvent(new Event('transaction:updated'));
}

/** Satu listener terpusat yang merespons semua perubahan data */
document.addEventListener('transaction:updated', () => {
    const keyword = searchInput.value.trim().toLowerCase();
    const filteredList = keyword
        ? transactions.filter((t) => t.title.toLowerCase().includes(keyword))
        : transactions;

    renderTransactions(filteredList);
    updateDashboard();
});

// --------------------------------------------------------
// DOM REFERENCES (Kriteria 1 — Basic)
// --------------------------------------------------------
const incomeList = document.getElementById('incomeList');
const expenseList = document.getElementById('expenseList');
const transactionForm = document.getElementById('transactionForm');
const titleInput = document.getElementById('transactionFormTitleInput');
const amountInput = document.getElementById('transactionFormAmountInput');
const dateInput = document.getElementById('transactionFormDateInput');
const typeSelect = document.getElementById('transactionFormTypeSelect');
const submitButton = document.querySelector('[data-testid="transactionFormSubmitButton"]');
const searchInput = document.getElementById('searchTransactionFormTitleInput');
const formHeading = document.getElementById('form-heading');

// Dashboard elements
const balanceEl = document.querySelector('.tracker-summary__balance-amount');
const incomeStatEl = document.querySelector('.tracker-summary__stat-amount--income');
const expenseStatEl = document.querySelector('.tracker-summary__stat-amount--expense');

// --------------------------------------------------------
// FORMAT CURRENCY
// --------------------------------------------------------
function formatRupiah(amount) {
    return 'Rp ' + amount.toLocaleString('id-ID');
}

// --------------------------------------------------------
// RENDER TRANSAKSI (Kriteria 1 — Basic)
// Menggunakan document.createElement() — bukan innerHTML+=
// --------------------------------------------------------

/**
 * Render daftar transaksi ke layar.
 * @param {Array} list - Array transaksi yang akan ditampilkan (bisa difilter)
 */
function renderTransactions(list) {
    // Kosongkan kontainer terlebih dahulu
    incomeList.innerHTML = '';
    expenseList.innerHTML = '';

    list.forEach((transaction) => {
        const card = createTransactionCard(transaction);
        if (transaction.type === 'income') {
            incomeList.appendChild(card);
        } else {
            expenseList.appendChild(card);
        }
    });
}

/**
 * Buat elemen kartu transaksi sesuai struktur yang ditentukan rubrik.
 * Semua atribut data-testid wajib ada dan nilainya tidak diubah.
 */
function createTransactionCard(transaction) {
    // Wrapper utama kartu
    const card = document.createElement('div');
    card.setAttribute('data-testid', 'transactionItem');
    card.classList.add('transaction-card');
    if (transaction.type === 'income') {
        card.classList.add('transaction-card--income');
    } else {
        card.classList.add('transaction-card--expense');
    }

    // Judul
    const title = document.createElement('h3');
    title.setAttribute('data-testid', 'transactionItemTitle');
    title.classList.add('transaction-card__title');
    title.textContent = transaction.title;

    // Nominal
    const amount = document.createElement('p');
    amount.setAttribute('data-testid', 'transactionItemAmount');
    amount.classList.add('transaction-card__amount');
    amount.textContent = 'Nominal: ' + formatRupiah(transaction.amount);

    // Tanggal
    const date = document.createElement('p');
    date.setAttribute('data-testid', 'transactionItemDate');
    date.classList.add('transaction-card__date');
    date.textContent = 'Tanggal: ' + transaction.date;

    // Tipe
    const type = document.createElement('p');
    type.setAttribute('data-testid', 'transactionItemType');
    type.classList.add('transaction-card__type');
    type.textContent = 'Tipe: ' + (transaction.type === 'income' ? 'Pemasukan' : 'Pengeluaran');

    // Wrapper tombol aksi
    const actions = document.createElement('div');
    actions.classList.add('transaction-card__actions');

    // Tombol Ubah Tipe (Kriteria 3 — Basic)
    const editTypeBtn = document.createElement('button');
    editTypeBtn.setAttribute('data-testid', 'transactionItemEditTypeButton');
    editTypeBtn.classList.add('btn', 'btn--secondary');
    editTypeBtn.textContent = 'Ubah Tipe';
    editTypeBtn.addEventListener('click', () => handleChangeType(transaction.id));

    // Tombol Edit (Kriteria 2 — Skilled)
    const editBtn = document.createElement('button');
    editBtn.classList.add('btn', 'btn--edit');
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => handleEdit(transaction.id));

    // Tombol Hapus (Kriteria 2 — Basic)
    const deleteBtn = document.createElement('button');
    deleteBtn.setAttribute('data-testid', 'transactionItemDeleteButton');
    deleteBtn.classList.add('btn', 'btn--danger');
    deleteBtn.textContent = 'Hapus';
    deleteBtn.addEventListener('click', () => handleDelete(transaction.id));

    actions.appendChild(editTypeBtn);
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    // Susun kartu
    card.appendChild(title);
    card.appendChild(amount);
    card.appendChild(date);
    card.appendChild(type);
    card.appendChild(actions);

    return card;
}

// --------------------------------------------------------
// UPDATE DASBOR (Kriteria 1 — Advanced)
// --------------------------------------------------------

/** Hitung dan tampilkan total saldo, pemasukan, pengeluaran */
function updateDashboard() {
    const totalIncome = transactions
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const balance = totalIncome - totalExpense;

    balanceEl.textContent = formatRupiah(balance);
    incomeStatEl.textContent = formatRupiah(totalIncome);
    expenseStatEl.textContent = formatRupiah(totalExpense);

    // Warna saldo: merah jika minus
    balanceEl.style.color = balance < 0 ? 'var(--color-expense, #ef4444)' : '';
}

// --------------------------------------------------------
// FORM HANDLER (Kriteria 1 — Basic + Skilled)
// --------------------------------------------------------

/** Reset form ke mode tambah baru */
function resetFormToAddMode() {
    editingId = null;
    transactionForm.reset();
    formHeading.textContent = 'Tambah Pencatatan Baru';
    submitButton.textContent = 'Simpan';
}

/**
 * Handler saat form disubmit.
 * [Basic]  — Ambil nilai input dan tambahkan transaksi baru
 * [Skilled] — Validasi input: alert jika judul kosong atau nominal < 1
 * [Skilled] — Jika mode edit, update transaksi yang ada
 */
transactionForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const title = titleInput.value.trim();
    const amount = Number(amountInput.value);
    const date = dateInput.value;
    const type = typeSelect.value;

    // [Skilled] Validasi input
    if (!title) {
        alert('Judul transaksi tidak boleh kosong!');
        return;
    }
    if (amount < 1) {
        alert('Nominal transaksi harus minimal Rp 1!');
        return;
    }

    if (editingId !== null) {
        // Mode edit — perbarui transaksi yang ada
        const index = transactions.findIndex((t) => t.id === editingId);
        if (index !== -1) {
            transactions[index] = { id: editingId, title, amount, date, type };
        }
        resetFormToAddMode();
    } else {
        // Mode tambah baru
        const newTransaction = {
            id: generateId(),
            title,
            amount,
            date,
            type,
        };
        transactions.push(newTransaction);
        transactionForm.reset();
    }

    saveToStorage();
    notifyDataChanged();
});

// --------------------------------------------------------
// HAPUS TRANSAKSI (Kriteria 2 — Basic)
// --------------------------------------------------------

function handleDelete(id) {
    transactions = transactions.filter((t) => t.id !== id);
    saveToStorage();
    notifyDataChanged();
}

// --------------------------------------------------------
// EDIT TRANSAKSI (Kriteria 2 — Skilled)
// --------------------------------------------------------

/**
 * Isi form dengan data transaksi yang dipilih untuk diedit.
 * Form berubah ke mode "Edit", tombol submit ganti teks.
 */
function handleEdit(id) {
    const transaction = transactions.find((t) => t.id === id);
    if (!transaction) return;

    editingId = id;
    titleInput.value = transaction.title;
    amountInput.value = transaction.amount;
    dateInput.value = transaction.date;
    typeSelect.value = transaction.type;

    formHeading.textContent = 'Edit Pencatatan';
    submitButton.textContent = 'Perbarui';

    // Scroll ke form agar user tahu form sudah terisi
    transactionForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// --------------------------------------------------------
// UBAH TIPE TRANSAKSI (Kriteria 3 — Basic)
// --------------------------------------------------------

/** Toggle tipe transaksi: income ↔ expense */
function handleChangeType(id) {
    const index = transactions.findIndex((t) => t.id === id);
    if (index === -1) return;

    transactions[index].type =
        transactions[index].type === 'income' ? 'expense' : 'income';

    saveToStorage();
    notifyDataChanged();
}

// --------------------------------------------------------
// PENCARIAN REAL-TIME (Kriteria 3 — Skilled + Advanced)
// --------------------------------------------------------

/**
 * [Skilled]  — Filter transaksi berdasarkan kata kunci saat user mengetik
 * [Advanced] — Saat dikosongkan, tampilkan semua transaksi kembali
 */
searchInput.addEventListener('input', () => {
    notifyDataChanged();
});

// Cegah form pencarian reload halaman
document.getElementById('searchTransactionForm').addEventListener('submit', (e) => {
    e.preventDefault();
    notifyDataChanged();
});

// --------------------------------------------------------
// INISIALISASI APLIKASI
// --------------------------------------------------------

/** Muat data dari localStorage saat halaman pertama kali dibuka */
loadFromStorage();

/** Trigger render + update dasbor awal */
notifyDataChanged();