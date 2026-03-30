/**
 * MRU LMS
 * Core Application Logic
 */

// ==========================================
// STATE & DATA MANAGEMENT (localStorage)
// ==========================================

const STORAGE_KEYS = {
    USERS: 'lms_users',
    BOOKS: 'lms_books',
    BORROWS: 'lms_borrows',
    CURRENT_USER: 'lms_currentUser',
    THEME: 'lms_theme'
};

// Initial Demo Data
const initialBooks = [
    { id: 'b1', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', category: 'Fiction', status: 'available' },
    { id: 'b2', title: '1984', author: 'George Orwell', category: 'Fiction', status: 'available' },
    { id: 'b3', title: 'To Kill a Mockingbird', author: 'Harper Lee', category: 'Fiction', status: 'available' },
    { id: 'b4', title: 'The Design of Everyday Things', author: 'Don Norman', category: 'Technology', status: 'available' },
    { id: 'b5', title: 'Clean Code', author: 'Robert C. Martin', category: 'Technology', status: 'available' }
];

// Data Access Methods
const db = {
    getUsers: () => JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || [],
    saveUsers: (users) => localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users)),
    
    getBooks: () => {
        let books = JSON.parse(localStorage.getItem(STORAGE_KEYS.BOOKS));
        if (!books) {
            books = initialBooks;
            localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books));
        }
        return books;
    },
    saveBooks: (books) => localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books)),
    
    getBorrows: () => JSON.parse(localStorage.getItem(STORAGE_KEYS.BORROWS)) || [],
    saveBorrows: (borrows) => localStorage.setItem(STORAGE_KEYS.BORROWS, JSON.stringify(borrows)),
    
    getCurrentUser: () => JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER)),
    setCurrentUser: (user) => localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user)),
    clearCurrentUser: () => localStorage.removeItem(STORAGE_KEYS.CURRENT_USER)
};

// Utility: Generate Unique ID
const generateId = () => '_' + Math.random().toString(36).substr(2, 9);

// Utility: Format Date (YYYY-MM-DD -> Dec 12, 2023)
const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
};

// Utility: Calculate Days Difference
const getDaysDifference = (dueDateString) => {
    const due = new Date(dueDateString);
    const today = new Date();
    today.setHours(0,0,0,0);
    const diffTime = due - today;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// ==========================================
// UI & NOTIFICATION SYSTEM
// ==========================================

const UI = {
    showView: (viewId) => {
        document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        
        const targetView = document.getElementById(viewId);
        targetView.classList.remove('hidden');
        targetView.classList.add('active');
    },
    
    showTab: (containerClass, tabId, btnId) => {
        // Find container context
        const context = document.getElementById(tabId).closest(`.${containerClass}`) || document;
        
        // Hide all tabs in this context
        context.querySelectorAll('.tab-pane').forEach(t => t.classList.add('hidden'));
        context.querySelectorAll('.tab-pane').forEach(t => t.classList.remove('active'));
        
        // Deactivate all nav buttons in parent context
        if(btnId) {
            const navContext = btnId.closest('.sidebar-nav') || btnId.closest('.auth-tabs');
            navContext.querySelectorAll('button').forEach(b => b.classList.remove('active'));
            btnId.classList.add('active');
        }
        
        // Show target tab
        const targetTab = document.getElementById(tabId);
        targetTab.classList.remove('hidden');
        targetTab.classList.add('active');
    },

    toast: (message, type = 'info') => {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle';
        
        toast.innerHTML = `
            <span><i class="fa-solid fa-${icon}"></i> &nbsp;${message}</span>
            <i class="fa-solid fa-times" style="cursor:pointer" onclick="this.parentElement.remove()"></i>
        `;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    openModal: (modalId) => {
        const modal = document.getElementById(modalId);
        modal.classList.remove('hidden');
    },

    closeModal: (modalId) => {
        const modal = document.getElementById(modalId);
        modal.classList.add('hidden');
    }
};

// Event Listeners for Tab Navigation
document.addEventListener('click', (e) => {
    // Auth Tabs
    if (e.target.matches('.auth-tabs .tab-btn')) {
        const target = e.target.dataset.target;
        
        document.querySelectorAll('.auth-tabs .tab-btn').forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');
        
        document.querySelectorAll('.auth-form').forEach(form => form.classList.add('hidden'));
        document.getElementById(`form-${target}`).classList.remove('hidden');
    }
    
    // Sidebar Tabs (Admin & User)
    if (e.target.closest('.sidebar-nav .nav-btn')) {
        const btn = e.target.closest('.sidebar-nav .nav-btn');
        const target = btn.dataset.target;
        UI.showTab('dashboard-content', target, btn);
        
        // Update page header title
        const dashboard = btn.closest('.view');
        const titleEl = dashboard.querySelector('.content-header h1');
        titleEl.textContent = btn.textContent.trim();
    }
    
    // Close Modals
    if (e.target.matches('.close-modal')) {
        e.target.closest('.modal').classList.add('hidden');
    }
});

// ==========================================
// AUTHENTICATION LOGIC
// ==========================================

const Auth = {
    init: () => {
        Auth.bindEvents();
        Auth.checkAuthState();
    },

    bindEvents: () => {
        // Admin Login
        document.getElementById('form-login-admin').addEventListener('submit', (e) => {
            e.preventDefault();
            const user = document.getElementById('al-username').value;
            const pass = document.getElementById('al-password').value;
            
            if (user === 'admin' && pass === 'admin123') {
                db.setCurrentUser({ role: 'admin', username: 'Administrator' });
                e.target.reset();
                UI.toast('Admin login successful', 'success');
                App.loadAdminDashboard();
            } else {
                UI.toast('Invalid admin credentials', 'error');
            }
        });

        // User Signup
        document.getElementById('form-signup-user').addEventListener('submit', (e) => {
            e.preventDefault();
            const user = document.getElementById('us-username').value.trim();
            const pass = document.getElementById('us-password').value;
            
            if(!user || !pass) return UI.toast('Please fill all fields', 'warning');
            
            let users = db.getUsers();
            if (users.find(u => u.username === user)) {
                return UI.toast('Username already exists', 'error');
            }
            
            users.push({ id: generateId(), username: user, password: pass, role: 'user' });
            db.saveUsers(users);
            
            e.target.reset();
            UI.toast('Account created successfully! Please login.', 'success');
            
            // Switch to user login tab
            document.querySelector('.tab-btn[data-target="login-user"]').click();
        });

        // User Login
        document.getElementById('form-login-user').addEventListener('submit', (e) => {
            e.preventDefault();
            const user = document.getElementById('ul-username').value.trim();
            const pass = document.getElementById('ul-password').value;
            
            const users = db.getUsers();
            const matchedUser = users.find(u => u.username === user && u.password === pass);
            
            if (matchedUser) {
                db.setCurrentUser({ id: matchedUser.id, username: matchedUser.username, role: 'user' });
                e.target.reset();
                UI.toast(`Welcome back, ${matchedUser.username}!`, 'success');
                App.loadUserDashboard();
            } else {
                UI.toast('Invalid username or password', 'error');
            }
        });

        // Logout
        document.querySelectorAll('.btn-logout').forEach(btn => {
            btn.addEventListener('click', () => {
                db.clearCurrentUser();
                UI.toast('Logged out successfully', 'info');
                UI.showView('auth-view');
            });
        });
    },

    checkAuthState: () => {
        const currentUser = db.getCurrentUser();
        if (currentUser) {
            if (currentUser.role === 'admin') {
                App.loadAdminDashboard();
            } else {
                App.loadUserDashboard();
            }
        } else {
            UI.showView('auth-view');
        }
    }
};

// ==========================================
// ADMIN LOGIC
// ==========================================

const Admin = {
    init: () => {
        Admin.bindEvents();
    },
    
    bindEvents: () => {
        // Add Book
        document.getElementById('add-book-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const titleInput = document.getElementById('add-title');
            const authorInput = document.getElementById('add-author');
            const categorySelect = document.getElementById('add-category');
            
            const books = db.getBooks();
            books.push({
                id: generateId(),
                title: titleInput.value.trim(),
                author: authorInput.value.trim(),
                category: categorySelect.value,
                status: 'available'
            });
            
            db.saveBooks(books);
            UI.toast('Book added successfully!', 'success');
            
            titleInput.value = '';
            authorInput.value = '';
            categorySelect.value = '';
            
            Admin.refreshData();
        });

        // Search Books
        document.getElementById('admin-search-book').addEventListener('input', (e) => {
            Admin.renderBooksTable(e.target.value, document.getElementById('admin-filter-category').value);
        });

        // Filter Books by Category
        document.getElementById('admin-filter-category').addEventListener('change', (e) => {
            Admin.renderBooksTable(document.getElementById('admin-search-book').value, e.target.value);
        });

        // Edit Book
        document.getElementById('edit-book-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const id = document.getElementById('edit-book-id').value;
            const newTitle = document.getElementById('edit-title').value.trim();
            const newAuthor = document.getElementById('edit-author').value.trim();
            const newCategory = document.getElementById('edit-category').value;
            
            let books = db.getBooks();
            const bookIndex = books.findIndex(b => b.id === id);
            
            if(bookIndex !== -1) {
                books[bookIndex].title = newTitle;
                books[bookIndex].author = newAuthor;
                books[bookIndex].category = newCategory;
                db.saveBooks(books);
                UI.toast('Book updated successfully', 'success');
                UI.closeModal('edit-modal');
                Admin.refreshData();
            }
        });
    },

    refreshData: () => {
        Admin.updateStats();
        Admin.renderBooksTable(document.getElementById('admin-search-book').value, document.getElementById('admin-filter-category').value);
        Admin.renderBorrowedTable();
    },

    updateStats: () => {
        const books = db.getBooks();
        const users = db.getUsers();
        
        const total = books.length;
        const issued = books.filter(b => b.status === 'issued').length;
        const available = total - issued;
        
        document.getElementById('stat-total-books').textContent = total;
        document.getElementById('stat-issued-books').textContent = issued;
        document.getElementById('stat-available-books').textContent = available;
        document.getElementById('stat-active-users').textContent = users.length;
    },

    renderBooksTable: (searchFilter = '', categoryFilter = '') => {
        const tbody = document.getElementById('admin-books-table-body');
        let books = db.getBooks();
        
        if (categoryFilter) {
            books = books.filter(b => b.category === categoryFilter);
        }

        if (searchFilter) {
            const query = searchFilter.toLowerCase();
            books = books.filter(b => 
                b.title.toLowerCase().includes(query) || 
                b.author.toLowerCase().includes(query)
            );
        }
        
        tbody.innerHTML = '';
        
        if (books.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center">No books found.</td></tr>';
            return;
        }

        books.forEach((book, idx) => {
            const statusClass = book.status === 'available' ? 'status-available' : 'status-issued';
            const tr = document.createElement('tr');
            
            tr.innerHTML = `
                <td>#${idx + 1}</td>
                <td><strong>${book.title}</strong></td>
                <td>${book.author}</td>
                <td>${book.category || 'N/A'}</td>
                <td><span class="status-badge ${statusClass}">${book.status.toUpperCase()}</span></td>
                <td>
                    <button class="btn btn-outline btn-sm" onclick="Admin.editBook('${book.id}')"><i class="fa-solid fa-edit"></i></button>
                    <button class="btn btn-danger btn-sm" onclick="Admin.deleteBook('${book.id}')" ${book.status==='issued'?'disabled':''} title="${book.status==='issued'?'Cannot delete issued book':''}"><i class="fa-solid fa-trash"></i></button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    renderBorrowedTable: () => {
        const tbody = document.getElementById('admin-borrowed-table-body');
        const borrows = db.getBorrows();
        const books = db.getBooks();
        const users = db.getUsers();
        
        tbody.innerHTML = '';
        
        // Active borrows only
        const activeBorrows = borrows.filter(b => b.status === 'active');
        
        if (activeBorrows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center">No active borrow logs.</td></tr>';
            return;
        }

        activeBorrows.forEach(borrow => {
            const book = books.find(b => b.id === borrow.bookId);
            const user = users.find(u => u.id === borrow.userId);
            
            // Skip if missing relations (edge case in local data modification)
            if(!book || !user) return;

            const daysDiff = getDaysDifference(borrow.dueDate);
            let statusBadge = '';
            
            if (daysDiff < 0) {
                statusBadge = `<span class="status-badge status-issued">OVERDUE</span>`;
            } else if (daysDiff <= 2) {
                statusBadge = `<span class="status-badge status-due-soon">DUE SOON</span>`;
            } else {
                statusBadge = `<span class="status-badge status-available">ON TRACK</span>`;
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${book.title}</strong></td>
                <td>${user.username}</td>
                <td>${formatDate(borrow.borrowDate)}</td>
                <td>${formatDate(borrow.dueDate)}</td>
                <td>${statusBadge}</td>
            `;
            tbody.appendChild(tr);
        });
    },

    deleteBook: (id) => {
        if(confirm('Are you sure you want to delete this book?')) {
            let books = db.getBooks();
            books = books.filter(b => b.id !== id);
            db.saveBooks(books);
            UI.toast('Book deleted successfully', 'success');
            Admin.refreshData();
        }
    },

    editBook: (id) => {
        const books = db.getBooks();
        const book = books.find(b => b.id === id);
        if(book) {
            document.getElementById('edit-book-id').value = book.id;
            document.getElementById('edit-title').value = book.title;
            document.getElementById('edit-author').value = book.author;
            if (book.category) {
                document.getElementById('edit-category').value = book.category;
            } else {
                document.getElementById('edit-category').value = '';
            }
            UI.openModal('edit-modal');
        }
    }
};

// ==========================================
// USER LOGIC
// ==========================================

const User = {
    MAX_BORROW_LIMIT: 3,

    init: () => {
        User.bindEvents();
    },

    bindEvents: () => {
        // Search Library
        document.getElementById('user-search-book').addEventListener('input', (e) => {
            User.renderLibraryGrid(e.target.value, document.getElementById('user-filter-category').value);
        });

        // Filter Library by Category
        document.getElementById('user-filter-category').addEventListener('change', (e) => {
            User.renderLibraryGrid(document.getElementById('user-search-book').value, e.target.value);
        });

        // Borrow Form Submit
        document.getElementById('borrow-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const bookId = document.getElementById('borrow-book-id').value;
            const deadline = document.getElementById('borrow-deadline').value;
            
            if(!deadline) return UI.toast('Please select a due date', 'warning');
            
            // Check past date
            if(getDaysDifference(deadline) < 0) {
                return UI.toast('Due date cannot be in the past', 'error');
            }

            const currentUser = db.getCurrentUser();
            let borrows = db.getBorrows();
            
            // Re-verify limit
            const activeCount = borrows.filter(b => b.userId === currentUser.id && b.status === 'active').length;
            if (activeCount >= User.MAX_BORROW_LIMIT) {
                UI.closeModal('borrow-modal');
                return UI.toast(`Limit reached! You can only borrow up to ${User.MAX_BORROW_LIMIT} books.`, 'error');
            }

            // Update Book status
            let books = db.getBooks();
            const bookIndex = books.findIndex(b => b.id === bookId);
            
            if(books[bookIndex].status === 'issued') {
                return UI.toast('This book is already issued', 'error');
            }
            
            books[bookIndex].status = 'issued';
            db.saveBooks(books);

            // Add Borrow Record
            borrows.push({
                id: generateId(),
                userId: currentUser.id,
                bookId: bookId,
                borrowDate: new Date().toISOString(),
                dueDate: deadline,
                status: 'active'
            });
            db.saveBorrows(borrows);

            UI.toast('Book borrowed successfully!', 'success');
            UI.closeModal('borrow-modal');
            User.refreshData();
        });
    },

    refreshData: () => {
        const currentUser = db.getCurrentUser();
        document.getElementById('display-username').textContent = currentUser.username;
        
        User.renderLibraryGrid(document.getElementById('user-search-book').value, document.getElementById('user-filter-category').value);
        User.renderBorrowedTable();
        User.checkLimits();
        User.generateDeadlineAlerts();
    },

    checkLimits: () => {
        const currentUser = db.getCurrentUser();
        const borrows = db.getBorrows();
        const activeCount = borrows.filter(b => b.userId === currentUser.id && b.status === 'active').length;
        
        document.getElementById('user-limit-count').textContent = activeCount;
        
        const percentage = (activeCount / User.MAX_BORROW_LIMIT) * 100;
        const progressEl = document.getElementById('user-limit-progress');
        progressEl.style.width = `${percentage}%`;
        
        if(activeCount === User.MAX_BORROW_LIMIT) {
            progressEl.style.background = 'linear-gradient(90deg, #ef4444, #dc2626)';
        } else {
            progressEl.style.background = 'linear-gradient(90deg, var(--primary-color), var(--accent-color))';
        }
        
        return activeCount;
    },

    generateDeadlineAlerts: () => {
        const currentUser = db.getCurrentUser();
        const borrows = db.getBorrows();
        const books = db.getBooks();
        const container = document.getElementById('deadline-alerts-container');
        
        container.innerHTML = '';
        
        const activeBorrows = borrows.filter(b => b.userId === currentUser.id && b.status === 'active');
        
        activeBorrows.forEach(borrow => {
            const daysLeft = getDaysDifference(borrow.dueDate);
            const book = books.find(b => b.id === borrow.bookId);
            
            if (!book) return;

            if (daysLeft < 0) {
                container.innerHTML += `
                    <div class="page-alert" style="background: rgba(239, 68, 68, 0.1); border-color: rgba(239, 68, 68, 0.3);">
                        <i class="fa-solid fa-triangle-exclamation" style="color: #ef4444;"></i>
                        <div>
                            <strong>OVERDUE:</strong> Your book "${book.title}" was due on ${formatDate(borrow.dueDate)}. Please return it immediately.
                        </div>
                    </div>
                `;
            } else if (daysLeft <= 2) {
                container.innerHTML += `
                    <div class="page-alert">
                        <i class="fa-solid fa-clock"></i>
                        <div>
                            <strong>Reminder:</strong> Your book "${book.title}" is due in ${daysLeft} day(s).
                        </div>
                    </div>
                `;
            }
        });
    },

    renderLibraryGrid: (searchFilter = '', categoryFilter = '') => {
        const grid = document.getElementById('user-books-grid');
        let books = db.getBooks();
        
        if (categoryFilter) {
            books = books.filter(b => b.category === categoryFilter);
        }

        if (searchFilter) {
            const query = searchFilter.toLowerCase();
            books = books.filter(b => 
                b.title.toLowerCase().includes(query) || 
                b.author.toLowerCase().includes(query)
            );
        }
        
        grid.innerHTML = '';
        
        if (books.length === 0) {
            grid.innerHTML = '<p class="text-center" style="grid-column: 1/-1;">No books found matching your search.</p>';
            return;
        }

        const currentActiveCount = User.checkLimits();
        
        books.forEach(book => {
            const isAvailable = book.status === 'available';
            const statusBadgeClass = isAvailable ? 'status-available' : 'status-issued';
            const actionBtn = isAvailable 
                ? `<button class="btn btn-primary book-action" onclick="User.initiateBorrow('${book.id}', '${book.title.replace(/'/g, "\\'")}')" ${currentActiveCount >= User.MAX_BORROW_LIMIT ? 'disabled title="Borrow limit reached"' : ''}><i class="fa-solid fa-hand-holding-hand"></i> Borrow Book</button>`
                : `<button class="btn btn-outline book-action" disabled><i class="fa-solid fa-lock"></i> Currently Issued</button>`;

            const card = document.createElement('div');
            card.className = 'book-card glass-panel';
            card.innerHTML = `
                <div class="book-icon"><i class="fa-solid fa-book-journal-whills"></i></div>
                <div class="book-meta">
                    <h3 class="book-title">${book.title}</h3>
                    <p class="book-author">By ${book.author}</p>
                    <div class="book-status-card">
                        <span class="status-badge ${statusBadgeClass}">${book.status.toUpperCase()}</span>
                        ${book.category ? `<span class="glass-badge" style="margin-left: 8px;">${book.category}</span>` : ''}
                    </div>
                </div>
                ${actionBtn}
            `;
            grid.appendChild(card);
        });
    },

    renderBorrowedTable: () => {
        const tbody = document.getElementById('user-borrowed-table-body');
        const borrows = db.getBorrows();
        const books = db.getBooks();
        const currentUser = db.getCurrentUser();
        
        tbody.innerHTML = '';
        
        const myActiveBorrows = borrows.filter(b => b.userId === currentUser.id && b.status === 'active');
        
        if (myActiveBorrows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center">You haven\'t borrowed any books yet.</td></tr>';
            return;
        }

        myActiveBorrows.forEach(borrow => {
            const book = books.find(b => b.id === borrow.bookId);
            if(!book) return;

            const daysLeft = getDaysDifference(borrow.dueDate);
            let daysText = daysLeft < 0 ? `<span style="color:#ef4444">Overdue by ${Math.abs(daysLeft)} days</span>` : `${daysLeft} days`;
            
            if (daysLeft === 0) daysText = `<span style="color:#f59e0b">Due Today</span>`;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${book.title}</strong></td>
                <td>${book.author}</td>
                <td>${formatDate(borrow.borrowDate)}</td>
                <td><strong>${formatDate(borrow.dueDate)}</strong></td>
                <td>${daysText}</td>
                <td>
                    <button class="btn btn-primary btn-sm" onclick="User.returnBook('${borrow.id}', '${book.id}')">
                        <i class="fa-solid fa-rotate-left"></i> Return
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    initiateBorrow: (bookId, bookTitle) => {
        const currentUser = db.getCurrentUser();
        const borrows = db.getBorrows();
        const activeCount = borrows.filter(b => b.userId === currentUser.id && b.status === 'active').length;
        
        if (activeCount >= User.MAX_BORROW_LIMIT) {
            return UI.toast(`You have reached the limit of ${User.MAX_BORROW_LIMIT} books`, 'error');
        }

        document.getElementById('borrow-book-id').value = bookId;
        document.getElementById('borrow-book-title').textContent = bookTitle;
        
        // Set min date to today for deadline
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('borrow-deadline').setAttribute('min', today);
        document.getElementById('borrow-deadline').value = '';
        
        UI.openModal('borrow-modal');
    },

    returnBook: (borrowId, bookId) => {
        if(confirm('Are you sure you want to return this book?')) {
            let borrows = db.getBorrows();
            let books = db.getBooks();
            
            // Mark borrow as returned
            const borrowIndex = borrows.findIndex(b => b.id === borrowId);
            if(borrowIndex > -1) {
                borrows[borrowIndex].status = 'returned';
                borrows[borrowIndex].returnDate = new Date().toISOString();
                db.saveBorrows(borrows);
            }
            
            // Mark book as available
            const bookIndex = books.findIndex(b => b.id === bookId);
            if(bookIndex > -1) {
                books[bookIndex].status = 'available';
                db.saveBooks(books);
            }
            
            UI.toast('Book returned successfully!', 'success');
            User.refreshData();
        }
    }
};

// ==========================================
// THEME LOGIC
// ==========================================

const ThemeManager = {
    init: () => {
        const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        document.getElementById('theme-toggle').addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem(STORAGE_KEYS.THEME, newTheme);
        });
    }
};

// ==========================================
// APP INITIALIZATION
// ==========================================

const App = {
    init: () => {
        ThemeManager.init();
        Auth.init();
        Admin.init();
        User.init();
    },

    loadAdminDashboard: () => {
        UI.showView('admin-view');
        // Trigger click on first tab to reset state
        document.querySelector('#admin-view .nav-btn[data-target="admin-overview"]').click();
        Admin.refreshData();
    },

    loadUserDashboard: () => {
        UI.showView('user-view');
        // Trigger click on first tab to reset state
        document.querySelector('#user-view .nav-btn[data-target="user-library"]').click();
        User.refreshData();
    }
};

// Boot up
document.addEventListener('DOMContentLoaded', App.init);
