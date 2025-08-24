// Global state management
class AppState {
    constructor() {
        this.currentSection = 'todos';
        this.sidebarCollapsed = false;
        this.todos = this.loadFromStorage('todos') || [];
        this.events = this.loadFromStorage('events') || [];
        this.pages = this.loadFromStorage('pages') || [];
        this.currentPage = null;
        this.editingTodo = null;
        this.editingEvent = null;
        
        // Pomodoro state
        this.pomodoro = {
            isRunning: false,
            currentTime: 25 * 60,
            totalTime: 25 * 60,
            mode: 'work',
            sessionsCompleted: 0,
            interval: null
        };
        
        // Calendar state
        this.calendar = {
            currentDate: new Date(),
            selectedDate: null
        };
        
        // Block editor state
        this.editor = {
            currentBlock: null,
            slashMenuVisible: false,
            slashMenuPosition: { x: 0, y: 0 }
        };
    }
    
    loadFromStorage(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error(`Error loading ${key} from storage:`, error);
            return null;
        }
    }
    
    saveToStorage(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (error) {
            console.error(`Error saving ${key} to storage:`, error);
        }
    }
    
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
}

// Initialize app state
const appState = new AppState();

// DOM elements
const sidebar = document.getElementById('sidebar');
const mainContent = document.getElementById('main-content');
const sidebarToggle = document.getElementById('sidebar-toggle');
const navItems = document.querySelectorAll('.nav-item');
const sections = document.querySelectorAll('.section');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
    initializeTodos();
    initializePomodoro();
    initializeCalendar();
    initializePages();
    initializeEditor();
    showSection('todos');
    updateTodoStats();
    renderSidebarPages();
    feather.replace();
});

// Navigation functionality
function initializeNavigation() {
    sidebarToggle.addEventListener('click', function() {
        appState.sidebarCollapsed = !appState.sidebarCollapsed;
        
        if (appState.sidebarCollapsed) {
            sidebar.classList.add('sidebar-collapsed');
            mainContent.classList.add('main-content-expanded');
        } else {
            sidebar.classList.remove('sidebar-collapsed');
            mainContent.classList.remove('main-content-expanded');
        }
    });
    
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const section = this.dataset.section;
            showSection(section);
        });
    });
}

function showSection(sectionName) {
    appState.currentSection = sectionName;
    
    navItems.forEach(item => {
        item.classList.remove('active');
        if (item.dataset.section === sectionName) {
            item.classList.add('active');
        }
    });
    
    sections.forEach(section => {
        section.classList.add('hidden');
    });
    
    const activeSection = document.getElementById(`${sectionName}-section`);
    if (activeSection) {
        activeSection.classList.remove('hidden');
    }
    
    if (sectionName === 'pages-dashboard') {
        renderPagesGrid();
        appState.currentPage = null;
    }
    
    feather.replace();
}

// To-do List functionality
function initializeTodos() {
    const addTodoBtn = document.getElementById('add-todo-btn');
    const todoModal = document.getElementById('todo-modal');
    const todoForm = document.getElementById('todo-form');
    const cancelTodo = document.getElementById('cancel-todo');
    
    addTodoBtn.addEventListener('click', function() {
        openTodoModal();
    });
    
    cancelTodo.addEventListener('click', function() {
        closeTodoModal();
    });
    
    todoModal.addEventListener('click', function(e) {
        if (e.target === todoModal) {
            closeTodoModal();
        }
    });
    
    todoForm.addEventListener('submit', function(e) {
        e.preventDefault();
        saveTodo();
    });
    
    renderTodos();
}

function openTodoModal(todo = null) {
    appState.editingTodo = todo;
    const modal = document.getElementById('todo-modal');
    const modalTitle = document.getElementById('todo-modal-title');
    const titleInput = document.getElementById('todo-title');
    const descriptionInput = document.getElementById('todo-description');
    
    if (todo) {
        modalTitle.textContent = 'Edit Task';
        titleInput.value = todo.title;
        descriptionInput.value = todo.description || '';
    } else {
        modalTitle.textContent = 'Add New Task';
        titleInput.value = '';
        descriptionInput.value = '';
    }
    
    modal.classList.remove('hidden');
    modal.querySelector('.bg-white').classList.add('modal-enter');
    titleInput.focus();
}

function closeTodoModal() {
    const modal = document.getElementById('todo-modal');
    modal.classList.add('hidden');
    appState.editingTodo = null;
}

function saveTodo() {
    const title = document.getElementById('todo-title').value.trim();
    const description = document.getElementById('todo-description').value.trim();
    
    if (!title) return;
    
    if (appState.editingTodo) {
        const index = appState.todos.findIndex(t => t.id === appState.editingTodo.id);
        if (index !== -1) {
            appState.todos[index] = {
                ...appState.todos[index],
                title,
                description,
                updatedAt: new Date().toISOString()
            };
        }
    } else {
        const newTodo = {
            id: appState.generateId(),
            title,
            description,
            completed: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        appState.todos.push(newTodo);
    }
    
    appState.saveToStorage('todos', appState.todos);
    renderTodos();
    updateTodoStats();
    closeTodoModal();
}

function toggleTodo(id) {
    const todo = appState.todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        todo.updatedAt = new Date().toISOString();
        appState.saveToStorage('todos', appState.todos);
        renderTodos();
        updateTodoStats();
    }
}

function deleteTodo(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        appState.todos = appState.todos.filter(t => t.id !== id);
        appState.saveToStorage('todos', appState.todos);
        renderTodos();
        updateTodoStats();
    }
}

function renderTodos() {
    const container = document.getElementById('todos-container');
    const emptyState = document.getElementById('empty-todos');
    
    if (appState.todos.length === 0) {
        container.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }
    
    emptyState.classList.add('hidden');
    
    container.innerHTML = appState.todos.map(todo => `
        <div class="todo-item bg-white border border-gray-200 rounded-lg p-4 transition-all duration-200 ${todo.completed ? 'todo-completed' : ''}">
            <div class="flex items-start space-x-3">
                <input type="checkbox" ${todo.completed ? 'checked' : ''} 
                       class="todo-checkbox mt-1" 
                       onchange="toggleTodo('${todo.id}')">
                <div class="flex-1 min-w-0">
                    <h3 class="todo-title font-medium text-gray-900 text-sm">${todo.title}</h3>
                    ${todo.description ? `<p class="todo-description text-xs text-gray-600 mt-1">${todo.description}</p>` : ''}
                    <p class="text-xs text-gray-400 mt-2">
                        Created ${new Date(todo.createdAt).toLocaleDateString()}
                    </p>
                </div>
                <div class="flex items-center space-x-2">
                    <button onclick="openTodoModal(${JSON.stringify(todo).replace(/"/g, '&quot;')})" 
                            class="text-gray-400 hover:text-gray-600 transition-colors">
                        <i data-feather="edit-2" class="w-4 h-4"></i>
                    </button>
                    <button onclick="deleteTodo('${todo.id}')" 
                            class="text-gray-400 hover:text-red-500 transition-colors">
                        <i data-feather="trash-2" class="w-4 h-4"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
    
    feather.replace();
}

function updateTodoStats() {
    const totalTasks = appState.todos.length;
    const completedTasks = appState.todos.filter(t => t.completed).length;
    const pendingTasks = totalTasks - completedTasks;
    const progressPercentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
    
    document.getElementById('total-tasks').textContent = totalTasks;
    document.getElementById('completed-tasks').textContent = completedTasks;
    document.getElementById('pending-tasks').textContent = pendingTasks;
    document.getElementById('progress-bar').style.width = progressPercentage + '%';
}

// Pomodoro Timer functionality
function initializePomodoro() {
    const startBtn = document.getElementById('start-timer');
    const pauseBtn = document.getElementById('pause-timer');
    const resetBtn = document.getElementById('reset-timer');
    const workDurationInput = document.getElementById('work-duration');
    const shortBreakInput = document.getElementById('short-break');
    const longBreakInput = document.getElementById('long-break');
    
    startBtn.addEventListener('click', startPomodoro);
    pauseBtn.addEventListener('click', pausePomodoro);
    resetBtn.addEventListener('click', resetPomodoro);
    
    const savedSettings = appState.loadFromStorage('pomodoroSettings');
    if (savedSettings) {
        workDurationInput.value = savedSettings.work || 25;
        shortBreakInput.value = savedSettings.shortBreak || 5;
        longBreakInput.value = savedSettings.longBreak || 15;
    }
    
    [workDurationInput, shortBreakInput, longBreakInput].forEach(input => {
        input.addEventListener('change', function() {
            const settings = {
                work: parseInt(workDurationInput.value),
                shortBreak: parseInt(shortBreakInput.value),
                longBreak: parseInt(longBreakInput.value)
            };
            appState.saveToStorage('pomodoroSettings', settings);
            
            if (!appState.pomodoro.isRunning) {
                resetPomodoro();
            }
        });
    });
    
    updateTimerDisplay();
}

function startPomodoro() {
    if (!appState.pomodoro.isRunning) {
        appState.pomodoro.isRunning = true;
        appState.pomodoro.interval = setInterval(updateTimer, 1000);
        
        document.getElementById('start-timer').innerHTML = '<i data-feather="play" class="w-4 h-4 inline mr-1"></i>Resume';
        updateTimerButtons();
    }
}

function pausePomodoro() {
    if (appState.pomodoro.isRunning) {
        appState.pomodoro.isRunning = false;
        clearInterval(appState.pomodoro.interval);
        updateTimerButtons();
    }
}

function resetPomodoro() {
    appState.pomodoro.isRunning = false;
    clearInterval(appState.pomodoro.interval);
    
    const workDuration = parseInt(document.getElementById('work-duration').value) || 25;
    appState.pomodoro.currentTime = workDuration * 60;
    appState.pomodoro.totalTime = workDuration * 60;
    appState.pomodoro.mode = 'work';
    
    updateTimerDisplay();
    updateTimerButtons();
    updateProgressCircle();
}

function updateTimer() {
    if (appState.pomodoro.currentTime > 0) {
        appState.pomodoro.currentTime--;
        updateTimerDisplay();
        updateProgressCircle();
    } else {
        completeSession();
    }
}

function completeSession() {
    appState.pomodoro.isRunning = false;
    clearInterval(appState.pomodoro.interval);
    
    if (appState.pomodoro.mode === 'work') {
        appState.pomodoro.sessionsCompleted++;
        if (appState.pomodoro.sessionsCompleted % 4 === 0) {
            startBreak('longBreak');
        } else {
            startBreak('shortBreak');
        }
    } else {
        startWorkSession();
    }
    
    updateTimerButtons();
}

function startBreak(type) {
    const duration = parseInt(document.getElementById(type === 'longBreak' ? 'long-break' : 'short-break').value);
    appState.pomodoro.currentTime = duration * 60;
    appState.pomodoro.totalTime = duration * 60;
    appState.pomodoro.mode = type;
    updateTimerDisplay();
    updateProgressCircle();
}

function startWorkSession() {
    const workDuration = parseInt(document.getElementById('work-duration').value);
    appState.pomodoro.currentTime = workDuration * 60;
    appState.pomodoro.totalTime = workDuration * 60;
    appState.pomodoro.mode = 'work';
    updateTimerDisplay();
    updateProgressCircle();
}

function updateTimerDisplay() {
    const minutes = Math.floor(appState.pomodoro.currentTime / 60);
    const seconds = appState.pomodoro.currentTime % 60;
    document.getElementById('timer-display').textContent = 
        `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    const modeText = {
        'work': 'Work Session',
        'shortBreak': 'Short Break',
        'longBreak': 'Long Break'
    };
    document.getElementById('timer-mode').textContent = modeText[appState.pomodoro.mode];
}

function updateProgressCircle() {
    const circle = document.getElementById('progress-circle');
    const progress = 1 - (appState.pomodoro.currentTime / appState.pomodoro.totalTime);
    const circumference = 2 * Math.PI * 45;
    const offset = circumference * (1 - progress);
    circle.style.strokeDashoffset = offset;
}

function updateTimerButtons() {
    const startBtn = document.getElementById('start-timer');
    const pauseBtn = document.getElementById('pause-timer');
    
    if (appState.pomodoro.isRunning) {
        startBtn.innerHTML = '<i data-feather="play" class="w-4 h-4 inline mr-1"></i>Resume';
        pauseBtn.classList.remove('bg-gray-200', 'text-gray-700');
        pauseBtn.classList.add('bg-notion-text', 'text-white');
    } else {
        startBtn.innerHTML = '<i data-feather="play" class="w-4 h-4 inline mr-1"></i>Start';
        pauseBtn.classList.add('bg-gray-200', 'text-gray-700');
        pauseBtn.classList.remove('bg-notion-text', 'text-white');
    }
    
    feather.replace();
}

// Calendar functionality
function initializeCalendar() {
    const prevBtn = document.getElementById('prev-month');
    const nextBtn = document.getElementById('next-month');
    const addEventBtn = document.getElementById('add-event-btn');
    const eventModal = document.getElementById('event-modal');
    const eventForm = document.getElementById('event-form');
    const cancelEvent = document.getElementById('cancel-event');
    
    prevBtn.addEventListener('click', () => {
        appState.calendar.currentDate.setMonth(appState.calendar.currentDate.getMonth() - 1);
        renderCalendar();
    });
    
    nextBtn.addEventListener('click', () => {
        appState.calendar.currentDate.setMonth(appState.calendar.currentDate.getMonth() + 1);
        renderCalendar();
    });
    
    addEventBtn.addEventListener('click', openEventModal);
    
    cancelEvent.addEventListener('click', closeEventModal);
    
    eventModal.addEventListener('click', function(e) {
        if (e.target === eventModal) {
            closeEventModal();
        }
    });
    
    eventForm.addEventListener('submit', function(e) {
        e.preventDefault();
        saveEvent();
    });
    
    renderCalendar();
}

function renderCalendar() {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    
    document.getElementById('current-month').textContent = 
        `${monthNames[appState.calendar.currentDate.getMonth()]} ${appState.calendar.currentDate.getFullYear()}`;
    
    const firstDay = new Date(appState.calendar.currentDate.getFullYear(), appState.calendar.currentDate.getMonth(), 1);
    const lastDay = new Date(appState.calendar.currentDate.getFullYear(), appState.calendar.currentDate.getMonth() + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    const grid = document.getElementById('calendar-grid');
    grid.innerHTML = '';
    
    for (let i = 0; i < 42; i++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(startDate.getDate() + i);
        
        const dayElement = document.createElement('div');
        dayElement.className = 'calendar-day';
        
        if (currentDate.getMonth() !== appState.calendar.currentDate.getMonth()) {
            dayElement.classList.add('other-month');
        }
        
        if (currentDate.toDateString() === new Date().toDateString()) {
            dayElement.classList.add('today');
        }
        
        const dayEvents = appState.events.filter(event => 
            new Date(event.date).toDateString() === currentDate.toDateString()
        );
        
        dayElement.innerHTML = `
            <div class="text-sm font-medium mb-1">${currentDate.getDate()}</div>
            ${dayEvents.map(event => `
                <div class="event" onclick="event.stopPropagation(); editEvent('${event.id}')">${event.title}</div>
            `).join('')}
        `;
        
        dayElement.addEventListener('click', (e) => {
            // Only open add event dialog if clicking on empty space
            if (e.target === dayElement || e.target.classList.contains('text-sm')) {
                selectDate(currentDate);
            }
        });
        grid.appendChild(dayElement);
    }
}

function selectDate(date) {
    appState.calendar.selectedDate = date;
    // Fix timezone issue by using local date format
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    document.getElementById('event-date').value = `${year}-${month}-${day}`;
    openEventModal();
}

function openEventModal(event = null) {
    appState.editingEvent = event;
    const modal = document.getElementById('event-modal');
    const modalTitle = document.getElementById('event-modal-title');
    const titleInput = document.getElementById('event-title');
    const dateInput = document.getElementById('event-date');
    const descriptionInput = document.getElementById('event-description');
    
    if (event) {
        modalTitle.textContent = 'Edit Event';
        titleInput.value = event.title;
        dateInput.value = event.date;
        descriptionInput.value = event.description || '';
    } else {
        modalTitle.textContent = 'Add New Event';
        titleInput.value = '';
        if (!dateInput.value) {
            dateInput.value = new Date().toISOString().split('T')[0];
        }
        descriptionInput.value = '';
    }
    
    modal.classList.remove('hidden');
    titleInput.focus();
}

function closeEventModal() {
    const modal = document.getElementById('event-modal');
    modal.classList.add('hidden');
    appState.editingEvent = null;
}

function saveEvent() {
    const title = document.getElementById('event-title').value.trim();
    const date = document.getElementById('event-date').value;
    const description = document.getElementById('event-description').value.trim();
    
    if (!title || !date) return;
    
    if (appState.editingEvent) {
        const index = appState.events.findIndex(e => e.id === appState.editingEvent.id);
        if (index !== -1) {
            appState.events[index] = {
                ...appState.events[index],
                title,
                date,
                description,
                updatedAt: new Date().toISOString()
            };
        }
    } else {
        const newEvent = {
            id: appState.generateId(),
            title,
            date,
            description,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        appState.events.push(newEvent);
    }
    
    appState.saveToStorage('events', appState.events);
    renderCalendar();
    closeEventModal();
}

function editEvent(id) {
    const event = appState.events.find(e => e.id === id);
    if (event) {
        openEventModal(event);
    }
}

// Pages functionality
function initializePages() {
    const addPageBtn = document.getElementById('add-page-btn');
    const backToPages = document.getElementById('back-to-pages');
    const sharePageBtn = document.getElementById('share-page-btn');
    const deletePageBtn = document.getElementById('delete-page-btn');
    
    addPageBtn.addEventListener('click', createNewPage);
    backToPages.addEventListener('click', () => showSection('pages-dashboard'));
    sharePageBtn.addEventListener('click', sharePageAsPDF);
    deletePageBtn.addEventListener('click', deleteCurrentPage);
}

function createNewPage() {
    const newPage = {
        id: appState.generateId(),
        title: 'Untitled',
        content: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    appState.pages.push(newPage);
    appState.saveToStorage('pages', appState.pages);
    openPage(newPage);
    renderSidebarPages();
}

function createNewPageDirect() {
    createNewPage();
}

function openPage(page) {
    appState.currentPage = page;
    showSection('page-view');
    
    document.getElementById('page-title').value = page.title;
    const editor = document.getElementById('page-editor');
    editor.innerHTML = page.content || '<div class="block-placeholder text-gray-400 text-sm">Type \'/\' for commands</div>';
    
    renderSidebarPages();
}

function saveCurrentPage() {
    if (!appState.currentPage) return;
    
    const title = document.getElementById('page-title').value.trim() || 'Untitled';
    const content = document.getElementById('page-editor').innerHTML;
    
    appState.currentPage.title = title;
    appState.currentPage.content = content;
    appState.currentPage.updatedAt = new Date().toISOString();
    
    const index = appState.pages.findIndex(p => p.id === appState.currentPage.id);
    if (index !== -1) {
        appState.pages[index] = appState.currentPage;
    }
    
    appState.saveToStorage('pages', appState.pages);
    renderSidebarPages();
    renderPagesGrid();
}

function deleteCurrentPage() {
    if (!appState.currentPage) return;
    
    if (confirm('Are you sure you want to delete this page?')) {
        appState.pages = appState.pages.filter(p => p.id !== appState.currentPage.id);
        appState.saveToStorage('pages', appState.pages);
        showSection('pages-dashboard');
        renderSidebarPages();
        renderPagesGrid();
    }
}

function sharePageAsPDF() {
    if (!appState.currentPage) return;
    
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF();
    
    // Get page content
    const title = document.getElementById('page-title').value || 'Untitled';
    const content = document.getElementById('page-editor').innerText || '';
    
    // Add title
    pdf.setFontSize(20);
    pdf.text(title, 20, 30);
    
    // Add content
    pdf.setFontSize(12);
    const lines = pdf.splitTextToSize(content, 170);
    pdf.text(lines, 20, 50);
    
    // Save the PDF
    pdf.save(`${title}.pdf`);
}

function renderPagesGrid() {
    const grid = document.getElementById('pages-grid');
    const emptyState = document.getElementById('empty-pages');
    
    if (appState.pages.length === 0) {
        grid.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }
    
    emptyState.classList.add('hidden');
    
    grid.innerHTML = appState.pages.map(page => `
        <div class="page-card" onclick="openPage(${JSON.stringify(page).replace(/"/g, '&quot;')})">
            <div class="flex items-center space-x-2 mb-3">
                <i data-feather="file-text" class="w-4 h-4 text-gray-400"></i>
                <h3 class="font-medium text-sm truncate">${page.title}</h3>
            </div>
            <div class="page-card-content text-xs text-gray-600">
                ${page.content ? page.content.replace(/<[^>]*>/g, '').substring(0, 100) + '...' : 'No content yet'}
            </div>
            <div class="flex justify-between items-center text-xs text-gray-400 mt-3">
                <span>Created ${new Date(page.createdAt).toLocaleDateString()}</span>
                <span>Updated ${new Date(page.updatedAt).toLocaleDateString()}</span>
            </div>
        </div>
    `).join('');
    
    feather.replace();
}

function renderSidebarPages() {
    const container = document.getElementById('sidebar-pages-list');
    
    container.innerHTML = appState.pages.map(page => `
        <div class="sidebar-page-item ${appState.currentPage && appState.currentPage.id === page.id ? 'active' : ''}" 
             onclick="openPage(${JSON.stringify(page).replace(/"/g, '&quot;')})">
            <div class="flex items-center space-x-2 w-full">
                <svg class="sidebar-page-icon" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5L14 4.5zM9.5 3A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h5.5v2z"/>
                </svg>
                <div class="flex-1 min-w-0">
                    <div class="text-sm truncate">${page.title}</div>
                    <div class="text-xs text-gray-400">${new Date(page.createdAt).toLocaleDateString()}</div>
                </div>
            </div>
        </div>
    `).join('');
}

// Block editor functionality
function initializeEditor() {
    const pageEditor = document.getElementById('page-editor');
    const pageTitleInput = document.getElementById('page-title');
    const slashMenu = document.getElementById('slash-menu');
    
    // Auto-save on input
    pageEditor.addEventListener('input', debounce(saveCurrentPage, 1000));
    pageTitleInput.addEventListener('input', debounce(saveCurrentPage, 1000));
    
    // Handle slash commands
    pageEditor.addEventListener('keydown', handleEditorKeydown);
    pageEditor.addEventListener('input', handleEditorInput);
    
    // Handle slash menu selection
    document.querySelectorAll('.slash-command').forEach(command => {
        command.addEventListener('click', () => {
            const type = command.dataset.type;
            insertBlock(type);
            hideSlashMenu();
        });
    });
    
    // Hide slash menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!slashMenu.contains(e.target) && !pageEditor.contains(e.target)) {
            hideSlashMenu();
        }
    });
}

function handleEditorKeydown(e) {
    const selection = window.getSelection();
    const range = selection.getRangeAt(0);
    
    if (e.key === '/') {
        // Show slash menu on next tick
        setTimeout(() => {
            const rect = range.getBoundingClientRect();
            showSlashMenu(rect.left, rect.bottom + window.scrollY);
        }, 0);
    } else if (e.key === 'Enter') {
        e.preventDefault();
        insertNewBlock();
    } else if (e.key === 'Escape') {
        hideSlashMenu();
    }
}

function handleEditorInput(e) {
    const editor = document.getElementById('page-editor');
    
    // Remove placeholder if there's content
    if (editor.innerText.trim()) {
        const placeholder = editor.querySelector('.block-placeholder');
        if (placeholder) {
            placeholder.remove();
        }
    } else if (!editor.querySelector('.block-placeholder')) {
        // Add placeholder if empty
        editor.innerHTML = '<div class="block-placeholder text-gray-400 text-sm">Type \'/\' for commands</div>';
    }
}

function showSlashMenu(x, y) {
    const slashMenu = document.getElementById('slash-menu');
    slashMenu.style.left = x + 'px';
    slashMenu.style.top = y + 'px';
    slashMenu.classList.remove('hidden');
    appState.editor.slashMenuVisible = true;
}

function hideSlashMenu() {
    const slashMenu = document.getElementById('slash-menu');
    slashMenu.classList.add('hidden');
    appState.editor.slashMenuVisible = false;
}

function insertBlock(type) {
    const selection = window.getSelection();
    const range = selection.getRangeAt(0);
    
    // Remove the slash character
    const textNode = range.startContainer;
    if (textNode.nodeType === Node.TEXT_NODE) {
        const text = textNode.textContent;
        const slashIndex = text.lastIndexOf('/');
        if (slashIndex !== -1) {
            textNode.textContent = text.substring(0, slashIndex) + text.substring(slashIndex + 1);
        }
    }
    
    let blockElement;
    
    switch (type) {
        case 'heading1':
            blockElement = document.createElement('h1');
            blockElement.className = 'block block-heading1';
            blockElement.textContent = 'Heading 1';
            break;
        case 'heading2':
            blockElement = document.createElement('h2');
            blockElement.className = 'block block-heading2';
            blockElement.textContent = 'Heading 2';
            break;
        case 'heading3':
            blockElement = document.createElement('h3');
            blockElement.className = 'block block-heading3';
            blockElement.textContent = 'Heading 3';
            break;
        case 'todo':
            blockElement = document.createElement('div');
            blockElement.className = 'block block-todo';
            blockElement.innerHTML = '<input type="checkbox" class="mr-2"><span contenteditable="true">To-do</span>';
            break;
        case 'bullet':
            blockElement = document.createElement('div');
            blockElement.className = 'block block-bullet';
            blockElement.innerHTML = '<span contenteditable="true">List item</span>';
            break;
        case 'quote':
            blockElement = document.createElement('blockquote');
            blockElement.className = 'block block-quote';
            blockElement.textContent = 'Quote';
            break;
        case 'code':
            blockElement = document.createElement('pre');
            blockElement.className = 'block block-code';
            blockElement.innerHTML = '<code contenteditable="true">Code</code>';
            break;
        default:
            blockElement = document.createElement('div');
            blockElement.className = 'block';
            blockElement.textContent = 'Text';
    }
    
    // Insert the block
    range.deleteContents();
    range.insertNode(blockElement);
    
    // Position cursor at the end of the new block
    const newRange = document.createRange();
    newRange.selectNodeContents(blockElement);
    newRange.collapse(false);
    selection.removeAllRanges();
    selection.addRange(newRange);
    
    blockElement.focus();
}

function insertNewBlock() {
    const selection = window.getSelection();
    const range = selection.getRangeAt(0);
    
    const newBlock = document.createElement('div');
    newBlock.className = 'block';
    newBlock.contentEditable = true;
    newBlock.innerHTML = '<br>';
    
    range.insertNode(newBlock);
    
    const newRange = document.createRange();
    newRange.setStart(newBlock, 0);
    newRange.collapse(true);
    selection.removeAllRanges();
    selection.addRange(newRange);
    
    newBlock.focus();
}

// Utility function for debouncing
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}
