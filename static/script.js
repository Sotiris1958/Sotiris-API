
// ====== GLOBALS ======
const API_URL = "/api/users";
// const API_URL = "http://localhost:5000/api/users";

let usersCache = [];
let filteredUsers = [];
let sortDir = { id: 1, name: 1, email: 1 };
let currentPage = 1;
let pageSize = 5;   // default
let totalServerItems = 0;
let serverPagination = false;
function changePageSize() {
    pageSize = parseInt(document.getElementById("pageSizeSelect").value);

    currentPage = 1; // Reset to first page

    // If server-side → reload page 1 from server
    if (serverPagination) {
        loadUsers();
    } else {
        // Client-side → re-render paginated UI
        render();
    }
}

function togglePaginationMode() {
    serverPagination = document.getElementById("serverPaginationToggle").checked;
    currentPage = 1;
    loadUsers();
}

// ====== UTILITIES ======
function toast(msg) {
    const div = document.createElement("div");
    div.className = "toast";
    div.innerText = msg;
    document.getElementById("toastContainer").appendChild(div);

    setTimeout(() => div.remove(), 3000);
}

// ====== DARK MODE ======
function toggleDarkMode() {
    document.body.classList.toggle("dark-mode");
    localStorage.setItem("darkMode", document.body.classList.contains("dark-mode"));
}

if (localStorage.getItem("darkMode") === "true") {
    document.body.classList.add("dark-mode");
}

// ====== LOAD USERS ======
// async function loadUsers() {
//     const res = await fetch(API_URL);
//     usersCache = await res.json();
//     filteredUsers = usersCache;
//     render();
// }

async function loadUsers() {
    if (!serverPagination) {
        // CLIENT-SIDE MODE (load all)
        const res = await fetch(API_URL);
        usersCache = await res.json();
        filteredUsers = usersCache;
        render();
    } else {
        // SERVER-SIDE MODE (load only 1 page)
        const res = await fetch(`${API_URL}?page=${currentPage}&size=${pageSize}`);
        const data = await res.json();

        // Server returns: { items: [...], total: ### }
        usersCache = data.items;
        filteredUsers = data.items;
        totalServerItems = data.total;

        renderServerPagination();
        renderTableServer();
    }
}

function renderTableServer() {
    const body = document.getElementById("userBody");
    body.innerHTML = "";

    usersCache.forEach(user => {
        const term = document.getElementById("liveSearch").value.toLowerCase();

        const row = document.createElement("tr");
        row.innerHTML = `
                    <td>${highlightMatch(String(user.id), term)}</td>
                    <td>${highlightMatch(user.name, term)}</td>
                    <td>${highlightMatch(user.email), term}</td>
                    <td>
                        <button class="btn-copy" onclick="copyForUpdate(${user.id}, '${user.name}', '${user.email}')">Copy for Update</button>
                        <button class="btn-delete" onclick="askDelete(${user.id})">Delete</button>
                    </td>
                `;
        body.appendChild(row);
    });
}

function renderServerPagination() {
    const totalPages = Math.ceil(totalServerItems / pageSize);
    let html = "";

    if (currentPage > 1)
        html += `<button onclick="gotoServerPage(${currentPage - 1})">Prev</button>`;

    for (let p = 1; p <= totalPages; p++)
        html += `<button onclick="gotoServerPage(${p})" 
                        style="${p === currentPage ? 'background:#337ab7;color:white;' : ''}">
                        ${p}
                        </button>`;

    if (currentPage < totalPages)
        html += `<button onclick="gotoServerPage(${currentPage + 1})">Next</button>`;

    document.getElementById("pagination").innerHTML = html;
}


function gotoServerPage(p) {
    currentPage = p;
    loadUsers();
}

// ====== LIVE SEARCH ======
// function liveSearchUsers() {
//     const term = document.getElementById("liveSearch").value.toLowerCase();
//     filteredUsers = usersCache.filter(u => u.name.toLowerCase().includes(term));
//     currentPage = 1;
//     render();
// }

function liveSearchUsers() {
    const term = document.getElementById("liveSearch").value.toLowerCase();
    // If empty → show everything again
    if (term.trim() === "") {
        filteredUsers = usersCache;
        currentPage = 1;
        render();
        return;
    }
    filteredUsers = usersCache.filter(u => {
        // Convert fields to lowercase for safe comparison
        const name = u.name.toLowerCase();
        const email = u.email.toLowerCase();
        const idStr = String(u.id).toLowerCase();
        // Check START-WITH rules for all fields
        return (
            name.startsWith(term) ||
            email.startsWith(term) ||
            idStr.startsWith(term)
        );
    });

    currentPage = 1;
    render();
}

// ====== RENDER ======
function render() {
    renderTable();
    renderPagination();
}

function renderTable() {
    const body = document.getElementById("userBody");
    body.innerHTML = "";

    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;

    filteredUsers.slice(start, end).forEach(user => {
        const row = document.createElement("tr");
        const term = document.getElementById("liveSearch").value.toLowerCase();
        row.innerHTML = `
                    <td>${highlightMatch(String(user.id), term)}</td>
                    <td>${highlightMatch(user.name, term)}</td>
                    <td>${highlightMatch(user.email, term)}</td>
                    <td>
                        <button class="btn-copy" onclick="copyForUpdate(${user.id}, '${user.name}', '${user.email}')">Copy for Update</button>
                        <button class="btn-delete" onclick="askDelete(${user.id})">Delete</button>
                    </td>
                `;
        body.appendChild(row);
    });
}

function renderPagination() {
    const totalPages = Math.ceil(filteredUsers.length / pageSize);
    let html = "";

    if (currentPage > 1)
        html += `<button onclick="gotoPage(${currentPage - 1})">Prev</button>`;

    for (let p = 1; p <= totalPages; p++)
        html += `<button onclick="gotoPage(${p})" 
                            style="${p === currentPage ? 'background:#337ab7;color:white;' : ''}">
                            ${p}
                        </button>`;

    if (currentPage < totalPages)
        html += `<button onclick="gotoPage(${currentPage + 1})">Next</button>`;

    document.getElementById("pagination").innerHTML = html;
}


function gotoPage(p) {
    currentPage = p;
    render();
}

// ====== SORTING ======
function sortTable(field) {
    sortDir[field] *= -1;

    filteredUsers.sort((a, b) => {
        if (a[field] < b[field]) return -1 * sortDir[field];
        if (a[field] > b[field]) return 1 * sortDir[field];
        return 0;
    });

    document.getElementById(`sort-id`).innerHTML = "";
    document.getElementById(`sort-name`).innerHTML = "";
    document.getElementById(`sort-email`).innerHTML = "";

    document.getElementById(`sort-${field}`).innerHTML =
        sortDir[field] === 1 ? "▲" : "▼";

    render();
}

// ====== CRUD ======
async function deleteUser(id) {
    await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    toast("User deleted");
    loadUsers();
}

async function updateUser() {
    const id = document.getElementById("updateId").value;
    const name = document.getElementById("updateName").value;
    const email = document.getElementById("updateEmail").value;

    await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email })
    });

    toast("User updated");
    loadUsers();
}

function copyForUpdate(id, name, email) {
    document.getElementById("updateId").value = id;
    document.getElementById("updateName").value = name;
    document.getElementById("updateEmail").value = email;
}

// ====== MODAL CREATE ======
function openModal() {
    document.getElementById("addUserModalBg").style.display = "flex";
}
function closeModal() {
    document.getElementById("addUserModalBg").style.display = "none";
}

async function createUserModal() {
    const name = document.getElementById("modalName").value;
    const email = document.getElementById("modalEmail").value;

    await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email })
    });

    toast("User created");
    closeModal();
    loadUsers();
}
function highlightMatch(text, term) {
    if (!term) return text;

    const lower = text.toLowerCase();
    term = term.toLowerCase();

    if (!lower.startsWith(term)) return text;

    const start = text.substring(0, term.length);
    const rest = text.substring(term.length);

    return `<span class="highlight">${start}</span>${rest}`;
}
function toggleSuperSearch() {
    const panel = document.getElementById("superSearchPanel");

    if (panel.style.maxHeight && panel.style.maxHeight !== "0px") {
        // CLOSE
        panel.style.maxHeight = "0px";
        panel.classList.remove("open");
    } else {
        // OPEN
        panel.style.maxHeight = "400px"; // enough for content
        panel.classList.add("open");
    }
}

function superSearch() {
    const nameTerm = document.getElementById("advName").value.toLowerCase();
    const emailTerm = document.getElementById("advEmail").value.toLowerCase();
    const idTerm = document.getElementById("advId").value.toLowerCase();
    const combine = document.getElementById("advCombine").checked;

    // If panel is closed, or all empty → use normal list
    if (
        (!nameTerm && !emailTerm && !idTerm && !combine)
    ) {
        filteredUsers = usersCache;
        currentPage = 1;
        render();
        return;
    }

    filteredUsers = usersCache.filter(u => {
        const name = u.name.toLowerCase();
        const email = u.email.toLowerCase();
        const idStr = String(u.id);

        if (combine) {
            return (
                name.startsWith(nameTerm) ||
                email.startsWith(emailTerm) ||
                idStr.startsWith(idTerm)
            );
        } else {
            let ok = true;
            if (nameTerm) ok = ok && name.startsWith(nameTerm);
            if (emailTerm) ok = ok && email.startsWith(emailTerm);
            if (idTerm) ok = ok && idStr.startsWith(idTerm);
            return ok;
        }
    });

    currentPage = 1;
    render();
}

function clearSuperSearch() {
    document.getElementById("advName").value = "";
    document.getElementById("advEmail").value = "";
    document.getElementById("advId").value = "";
    document.getElementById("advCombine").checked = false;

    filteredUsers = usersCache;
    currentPage = 1;
    render();
}

function convertToCSV(rows) {
    if (!rows.length) return "";

    const header = Object.keys(rows[0]).join(",");
    const data = rows
        .map(r => Object.values(r).map(v => `"${v}"`).join(","))
        .join("\n");

    return header + "\n" + data;
}

function downloadCSV(filename, csvContent) {
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}
function exportPageCSV() {
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    const rows = filteredUsers.slice(start, end);
    const csv = convertToCSV(rows);
    downloadCSV("users_page.csv", csv);
}
function exportAllCSV() {
    const csv = convertToCSV(filteredUsers);
    downloadCSV("users_all.csv", csv);
}

function downloadExcel(filename, rows) {
    if (!rows.length) return;

    // Minimal XLSX generation using XML (works in all browsers)
    let xml =
        '<?xml version="1.0"?>' +
        '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"' +
        ' xmlns:o="urn:schemas-microsoft-com:office:office"' +
        ' xmlns:x="urn:schemas-microsoft-com:office:excel"' +
        ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
        '<Worksheet ss:Name="Sheet1"><Table>';

    // Header row
    xml += "<Row>";
    Object.keys(rows[0]).forEach(h => {
        xml += `<Cell><Data ss:Type="String">${h}</Data></Cell>`;
    });
    xml += "</Row>";

    // Data rows
    rows.forEach(r => {
        xml += "<Row>";
        Object.values(r).forEach(v => {
            xml += `<Cell><Data ss:Type="String">${v}</Data></Cell>`;
        });
        xml += "</Row>";
    });

    xml += "</Table></Worksheet></Workbook>";

    const blob = new Blob([xml], {
        type: "application/vnd.ms-excel"
    });

    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
}

function exportPageExcel() {
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    const rows = filteredUsers.slice(start, end);
    downloadExcel("users_page.xls", rows);
}
function exportAllExcel() {
    downloadExcel("users_all.xls", filteredUsers);
}

let deleteId = null;

function askDelete(id) {
    deleteId = id;
    document.getElementById("deleteModalBg").style.display = "flex";
}

function closeDeleteModal() {
    deleteId = null;
    document.getElementById("deleteModalBg").style.display = "none";
}


async function confirmDelete() {
    if (!deleteId) return;

    const response = await fetch(`${API_URL}/${deleteId}`, { method: "DELETE" });

    closeDeleteModal();
    if (!response.ok) {
        toast("Deletion failed", "error");
        return;
    }

    toast("User deleted", "success");
    loadUsers();
}

loadUsers();