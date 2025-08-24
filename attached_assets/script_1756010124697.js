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
            currentTime: 25 * 60, // 25 minutes in seconds
            totalTime: 25 * 60,
            mode: 'work', // 'work', 'shortBreak', 'longBreak'
            sessionsCompleted: 0,
            interval: null
        };
        
        // Calendar state
        this.calendar = {
            currentDate: new Date(),
            selectedDate: null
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
    showSection('todos');
    updateTodoStats();
    renderSidebarPages();
    feather.replace();
});

// Navigation functionality
function initializeNavigation() {
    // Sidebar toggle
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
    
    // Navigation items
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const section = this.dataset.section;
            showSection(section);
        });
    });
}

function showSection(sectionName) {
    appState.currentSection = sectionName;
    
    // Update navigation active state
    navItems.forEach(item => {
        item.classList.remove('active');
        if (item.dataset.section === sectionName) {
            item.classList.add('active');
        }
    });
    
    // Show/hide sections
    sections.forEach(section => {
        section.classList.add('hidden');
    });
    
    const activeSection = document.getElementById(`${sectionName}-section`);
    if (activeSection) {
        activeSection.classList.remove('hidden');
    }
    
    // Special handling for pages sections
    if (sectionName === 'pages-dashboard') {
        renderPagesGrid();
        appState.currentPage = null; // Clear current page when going to dashboard
    } else if (sectionName === 'page-view') {
        // Page view section is handled by openPage function
    }
    
    // Update feather icons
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
        // Update existing todo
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
        // Create new todo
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
                    <h3 class="todo-title font-medium text-gray-900">${todo.title}</h3>
                    ${todo.description ? `<p class="todo-description text-sm text-gray-600 mt-1">${todo.description}</p>` : ''}
                    <p class="text-xs text-gray-400 mt-2">
                        Created ${new Date(todo.createdAt).toLocaleDateString()}
                    </p>
                </div>
                <div class="flex items-center space-x-2">
                    <button onclick="openTodoModal(${JSON.stringify(todo).replace(/"/g, '&quot;')})" 
                            class="text-gray-400 hover:text-pink-accent transition-colors">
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

// Todo statistics functionality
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
    
    // Load saved timer settings
    const savedSettings = appState.loadFromStorage('pomodoroSettings');
    if (savedSettings) {
        workDurationInput.value = savedSettings.work || 25;
        shortBreakInput.value = savedSettings.shortBreak || 5;
        longBreakInput.value = savedSettings.longBreak || 15;
    }
    
    // Save settings when changed
    [workDurationInput, shortBreakInput, longBreakInput].forEach(input => {
        input.addEventListener('change', function() {
            const settings = {
                work: parseInt(workDurationInput.value),
                shortBreak: parseInt(shortBreakInput.value),
                longBreak: parseInt(longBreakInput.value)
            };
            appState.saveToStorage('pomodoroSettings', settings);
            
            // Reset timer if not running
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
        
        document.getElementById('start-timer').textContent = 'Resume';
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
        // Timer finished
        completeSession();
    }
}

function completeSession() {
    appState.pomodoro.isRunning = false;
    clearInterval(appState.pomodoro.interval);
    
    // Play notification sound (if available)
    playNotificationSound();
    
    // Switch between work and break modes
    if (appState.pomodoro.mode === 'work') {
        appState.pomodoro.sessionsCompleted++;
        
        // Every 4th session is a long break
        if (appState.pomodoro.sessionsCompleted % 4 === 0) {
            appState.pomodoro.mode = 'longBreak';
            const longBreakDuration = parseInt(document.getElementById('long-break').value) || 15;
            appState.pomodoro.currentTime = longBreakDuration * 60;
            appState.pomodoro.totalTime = longBreakDuration * 60;
        } else {
            appState.pomodoro.mode = 'shortBreak';
            const shortBreakDuration = parseInt(document.getElementById('short-break').value) || 5;
            appState.pomodoro.currentTime = shortBreakDuration * 60;
            appState.pomodoro.totalTime = shortBreakDuration * 60;
        }
    } else {
        appState.pomodoro.mode = 'work';
        const workDuration = parseInt(document.getElementById('work-duration').value) || 25;
        appState.pomodoro.currentTime = workDuration * 60;
        appState.pomodoro.totalTime = workDuration * 60;
    }
    
    updateTimerDisplay();
    updateTimerButtons();
    updateProgressCircle();
    
    // Show notification
    showNotification();
}

function updateTimerDisplay() {
    const minutes = Math.floor(appState.pomodoro.currentTime / 60);
    const seconds = appState.pomodoro.currentTime % 60;
    const display = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    document.getElementById('timer-display').textContent = display;
    
    const modeText = {
        work: 'Work Session',
        shortBreak: 'Short Break',
        longBreak: 'Long Break'
    };
    
    document.getElementById('timer-mode').textContent = modeText[appState.pomodoro.mode];
}

function updateTimerButtons() {
    const startBtn = document.getElementById('start-timer');
    const pauseBtn = document.getElementById('pause-timer');
    
    if (appState.pomodoro.isRunning) {
        startBtn.style.display = 'none';
        pauseBtn.style.display = 'inline-flex';
    } else {
        startBtn.style.display = 'inline-flex';
        pauseBtn.style.display = 'none';
        startBtn.innerHTML = '<i data-feather="play" class="w-4 h-4 inline mr-2"></i>Start';
    }
    
    feather.replace();
}

function updateProgressCircle() {
    const circle = document.getElementById('progress-circle');
    const circumference = 2 * Math.PI * 45; // radius = 45
    const progress = (appState.pomodoro.totalTime - appState.pomodoro.currentTime) / appState.pomodoro.totalTime;
    const dashOffset = circumference - (progress * circumference);
    
    circle.style.strokeDashoffset = dashOffset;
}

function playNotificationSound() {
    // Create a simple beep sound using Web Audio API
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
        console.log('Audio not available');
    }
}

function showNotification() {
    const modeText = {
        work: 'Work session completed! Time for a break.',
        shortBreak: 'Break time over! Ready to work?',
        longBreak: 'Long break finished! Let\'s get back to work.'
    };
    
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Pomodoro Timer', {
            body: modeText[appState.pomodoro.mode],
            icon: '/favicon.ico'
        });
    } else if ('Notification' in window && Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                new Notification('Pomodoro Timer', {
                    body: modeText[appState.pomodoro.mode],
                    icon: '/favicon.ico'
                });
            }
        });
    }
}

// Calendar functionality
function initializeCalendar() {
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');
    const addEventBtn = document.getElementById('add-event-btn');
    const eventModal = document.getElementById('event-modal');
    const eventForm = document.getElementById('event-form');
    const cancelEvent = document.getElementById('cancel-event');
    
    prevMonthBtn.addEventListener('click', () => {
        appState.calendar.currentDate.setMonth(appState.calendar.currentDate.getMonth() - 1);
        renderCalendar();
    });
    
    nextMonthBtn.addEventListener('click', () => {
        appState.calendar.currentDate.setMonth(appState.calendar.currentDate.getMonth() + 1);
        renderCalendar();
    });
    
    addEventBtn.addEventListener('click', () => {
        openEventModal();
    });
    
    cancelEvent.addEventListener('click', () => {
        closeEventModal();
    });
    
    eventModal.addEventListener('click', (e) => {
        if (e.target === eventModal) {
            closeEventModal();
        }
    });
    
    eventForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveEvent();
    });
    
    renderCalendar();
}

function renderCalendar() {
    const currentMonthElement = document.getElementById('current-month');
    const calendarGrid = document.getElementById('calendar-grid');
    
    const currentDate = appState.calendar.currentDate;
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // Update month display
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    currentMonthElement.textContent = `${monthNames[month]} ${year}`;
    
    // Get first day of month and number of days
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    // Get previous month days to fill the grid
    const prevMonth = new Date(year, month - 1, 0);
    const daysInPrevMonth = prevMonth.getDate();
    
    let calendarHTML = '';
    
    // Previous month days
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        calendarHTML += `
            <div class="calendar-day other-month p-2 cursor-pointer" data-date="${dateStr}">
                <div class="font-medium text-sm">${day}</div>
                <div class="mt-1 space-y-1">${getEventsForDate(dateStr)}</div>
            </div>
        `;
    }
    
    // Current month days
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isToday = dateStr === todayStr;
        const isSelected = appState.calendar.selectedDate === dateStr;
        
        let dayClasses = 'calendar-day p-2 cursor-pointer';
        if (isToday) dayClasses += ' today';
        if (isSelected) dayClasses += ' selected';
        
        calendarHTML += `
            <div class="${dayClasses}" data-date="${dateStr}" onclick="selectDate('${dateStr}')">
                <div class="font-medium text-sm">${day}</div>
                <div class="mt-1 space-y-1">${getEventsForDate(dateStr)}</div>
            </div>
        `;
    }
    
    // Next month days to fill the grid
    const totalCells = calendarGrid.children.length || 42; // 6 weeks * 7 days
    const remainingCells = 42 - (startingDayOfWeek + daysInMonth);
    
    for (let day = 1; day <= remainingCells; day++) {
        const dateStr = `${year}-${String(month + 2).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        calendarHTML += `
            <div class="calendar-day other-month p-2 cursor-pointer" data-date="${dateStr}">
                <div class="font-medium text-sm">${day}</div>
                <div class="mt-1 space-y-1">${getEventsForDate(dateStr)}</div>
            </div>
        `;
    }
    
    calendarGrid.innerHTML = calendarHTML;
}

function getEventsForDate(dateStr) {
    const events = appState.events.filter(event => event.date === dateStr);
    return events.map(event => `
        <div class="event" onclick="editEvent('${event.id}')" title="${event.title}">
            ${event.title}
        </div>
    `).join('');
}

function selectDate(dateStr) {
    appState.calendar.selectedDate = dateStr;
    renderCalendar();
}

function openEventModal(event = null, selectedDate = null) {
    appState.editingEvent = event;
    const modal = document.getElementById('event-modal');
    const modalTitle = document.getElementById('event-modal-title');
    const titleInput = document.getElementById('event-title');
    const dateInput = document.getElementById('event-date');
    const timeInput = document.getElementById('event-time');
    const descriptionInput = document.getElementById('event-description');
    
    if (event) {
        modalTitle.textContent = 'Edit Event';
        titleInput.value = event.title;
        dateInput.value = event.date;
        timeInput.value = event.time || '';
        descriptionInput.value = event.description || '';
    } else {
        modalTitle.textContent = 'Add New Event';
        titleInput.value = '';
        dateInput.value = selectedDate || appState.calendar.selectedDate || '';
        timeInput.value = '';
        descriptionInput.value = '';
    }
    
    modal.classList.remove('hidden');
    modal.querySelector('.bg-white').classList.add('modal-enter');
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
    const time = document.getElementById('event-time').value;
    const description = document.getElementById('event-description').value.trim();
    
    if (!title || !date) return;
    
    if (appState.editingEvent) {
        // Update existing event
        const index = appState.events.findIndex(e => e.id === appState.editingEvent.id);
        if (index !== -1) {
            appState.events[index] = {
                ...appState.events[index],
                title,
                date,
                time,
                description,
                updatedAt: new Date().toISOString()
            };
        }
    } else {
        // Create new event
        const newEvent = {
            id: appState.generateId(),
            title,
            date,
            time,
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

function deleteEvent(id) {
    if (confirm('Are you sure you want to delete this event?')) {
        appState.events = appState.events.filter(e => e.id !== id);
        appState.saveToStorage('events', appState.events);
        renderCalendar();
    }
}

// Pages functionality
function initializePages() {
    const addPageBtn = document.getElementById('add-page-btn');
    const pageModal = document.getElementById('page-modal');
    const pageForm = document.getElementById('page-form');
    const cancelPage = document.getElementById('cancel-page');
    const backToPages = document.getElementById('back-to-pages');
    const sharePageView = document.getElementById('share-page-view');
    const deletePageView = document.getElementById('delete-page-view');
    const pageViewTitle = document.getElementById('page-view-title');
    const pageViewContent = document.getElementById('page-view-content');
    
    if (addPageBtn) {
        addPageBtn.addEventListener('click', function() {
            createNewPageDirect();
        });
    }
    
    if (cancelPage && pageModal) {
        cancelPage.addEventListener('click', function() {
            closePageModal();
        });
        
        pageModal.addEventListener('click', function(e) {
            if (e.target === pageModal) {
                closePageModal();
            }
        });
    }
    
    if (pageForm) {
        pageForm.addEventListener('submit', function(e) {
            e.preventDefault();
            createPageFromModal();
        });
    }
    
    if (backToPages) {
        backToPages.addEventListener('click', function() {
            showSection('pages-dashboard');
        });
    }
    
    if (sharePageView) {
        sharePageView.addEventListener('click', function() {
            if (appState.currentPage) {
                sharePageById(appState.currentPage.id);
            }
        });
    }
    
    if (deletePageView) {
        deletePageView.addEventListener('click', function() {
            if (appState.currentPage && confirm('Are you sure you want to delete this page?')) {
                deletePage(appState.currentPage.id);
            }
        });
    }
    
    // Auto-save page content
    let saveTimeout;
    if (pageViewTitle && pageViewContent) {
        [pageViewTitle, pageViewContent].forEach(element => {
            element.addEventListener('input', function() {
                if (appState.currentPage) {
                    clearTimeout(saveTimeout);
                    saveTimeout = setTimeout(() => {
                        saveCurrentPage();
                    }, 1000);
                }
            });
        });
    }
    
    renderPagesGrid();
    renderSidebarPages();
}

// Page modal functions
function openPageModal() {
    const modal = document.getElementById('page-modal');
    const titleInput = document.getElementById('page-title-input');
    
    titleInput.value = '';
    modal.classList.remove('hidden');
    modal.querySelector('.bg-white').classList.add('modal-enter');
    titleInput.focus();
}

function closePageModal() {
    const modal = document.getElementById('page-modal');
    modal.classList.add('hidden');
}

function createPageFromModal() {
    const title = document.getElementById('page-title-input').value.trim();
    
    if (!title) return;
    
    const newPage = {
        id: appState.generateId(),
        title,
        content: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    appState.pages.push(newPage);
    appState.saveToStorage('pages', appState.pages);
    
    closePageModal();
    renderPagesGrid();
    renderSidebarPages();
    
    // Open the new page for editing
    openPage(newPage.id);
}

// Render pages grid for dashboard
function renderPagesGrid() {
    const pagesGrid = document.getElementById('pages-grid');
    const emptyPagesDashboard = document.getElementById('empty-pages-dashboard');
    
    if (appState.pages.length === 0) {
        pagesGrid.innerHTML = '';
        emptyPagesDashboard.classList.remove('hidden');
        return;
    }
    
    emptyPagesDashboard.classList.add('hidden');
    
    pagesGrid.innerHTML = appState.pages.map(page => `
        <div class="page-card rounded-xl p-6 animate-fadeInUp" onclick="openPage('${page.id}')">
            <div class="flex items-start justify-between mb-4">
                <h3 class="text-lg font-semibold text-gray-900 truncate">${page.title}</h3>
                <div class="flex space-x-2">
                    <button onclick="event.stopPropagation(); sharePageById('${page.id}')" class="text-gray-400 hover:text-pink-accent transition-colors">
                        <i data-feather="share-2" class="w-4 h-4"></i>
                    </button>
                    <button onclick="event.stopPropagation(); deletePageConfirm('${page.id}')" class="text-gray-400 hover:text-red-500 transition-colors">
                        <i data-feather="trash-2" class="w-4 h-4"></i>
                    </button>
                </div>
            </div>
            <div class="page-card-content text-gray-600 text-sm mb-4">
                ${page.content ? page.content.substring(0, 150) + (page.content.length > 150 ? '...' : '') : 'No content yet...'}
            </div>
            <div class="flex items-center justify-between text-xs text-gray-500">
                <span>Created ${new Date(page.createdAt).toLocaleDateString()}</span>
                <span>Updated ${new Date(page.updatedAt).toLocaleDateString()}</span>
            </div>
        </div>
    `).join('');
    
    feather.replace();
}

// Render pages in sidebar
function renderSidebarPages() {
    const sidebarPagesList = document.getElementById('sidebar-pages-list');
    
    if (!sidebarPagesList) return;
    
    if (appState.pages.length === 0) {
        sidebarPagesList.innerHTML = '<div class="text-xs text-gray-500 px-3 py-2">No pages yet</div>';
        return;
    }
    
    sidebarPagesList.innerHTML = appState.pages.map(page => `
        <div class="sidebar-page-item ${appState.currentPage && appState.currentPage.id === page.id ? 'active' : ''}" 
             onclick="openPage('${page.id}')">
            <div class="flex items-center justify-between">
                <span class="truncate flex-1" title="${page.title}">${page.title}</span>
                <i data-feather="file-text" class="w-3 h-3 flex-shrink-0 ml-2"></i>
            </div>
        </div>
    `).join('');
    
    feather.replace();
}

// Create new page directly (bypassing modal)
function createNewPageDirect() {
    const newPage = {
        id: appState.generateId(),
        title: 'Untitled Page',
        content: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    appState.pages.push(newPage);
    appState.saveToStorage('pages', appState.pages);
    
    // Immediately open the new page for editing
    openPage(newPage.id);
    
    // Update renders
    renderPagesGrid();
    renderSidebarPages();
}

// Open a specific page for editing
function openPage(pageId) {
    const page = appState.pages.find(p => p.id === pageId);
    if (!page) return;
    
    appState.currentPage = page;
    
    // Show the page view section
    showSection('page-view');
    
    // Populate the page editor
    const titleElement = document.getElementById('page-view-title');
    const contentElement = document.getElementById('page-view-content');
    const lastModifiedElement = document.getElementById('page-last-modified');
    
    if (titleElement) titleElement.value = page.title;
    if (contentElement) contentElement.value = page.content;
    if (lastModifiedElement) lastModifiedElement.textContent = `Last modified ${new Date(page.updatedAt).toLocaleDateString()}`;
    
    // Update sidebar active state
    renderSidebarPages();
    
    // Focus on title for immediate editing
    setTimeout(() => {
        if (titleElement) {
            titleElement.focus();
            titleElement.select();
        }
    }, 100);
}

// Share a page by ID
function sharePageById(pageId) {
    const page = appState.pages.find(p => p.id === pageId);
    if (!page) return;
    
    const shareText = `${page.title}\n\n${page.content}\n\nCreated: ${new Date(page.createdAt).toLocaleDateString()}`;
    
    if (navigator.clipboard) {
        navigator.clipboard.writeText(shareText).then(() => {
            showToast('Page content copied to clipboard!');
        }).catch(() => {
            fallbackCopyTextToClipboard(shareText);
        });
    } else {
        fallbackCopyTextToClipboard(shareText);
    }
}

// Delete page with confirmation
function deletePageConfirm(pageId) {
    if (confirm('Are you sure you want to delete this page?')) {
        deletePage(pageId);
    }
}

// Delete a page
function deletePage(pageId) {
    appState.pages = appState.pages.filter(p => p.id !== pageId);
    appState.saveToStorage('pages', appState.pages);
    
    // If we're currently viewing the deleted page, go back to dashboard
    if (appState.currentPage && appState.currentPage.id === pageId) {
        appState.currentPage = null;
        showSection('pages-dashboard');
    }
    
    renderPagesGrid();
    renderSidebarPages();
    showToast('Page deleted successfully');
}

// Save current page content
function saveCurrentPage() {
    if (!appState.currentPage) return;
    
    const titleElement = document.getElementById('page-view-title');
    const contentElement = document.getElementById('page-view-content');
    
    if (!titleElement || !contentElement) return;
    
    appState.currentPage.title = titleElement.value || 'Untitled Page';
    appState.currentPage.content = contentElement.value;
    appState.currentPage.updatedAt = new Date().toISOString();
    
    // Update in the pages array
    const pageIndex = appState.pages.findIndex(p => p.id === appState.currentPage.id);
    if (pageIndex !== -1) {
        appState.pages[pageIndex] = { ...appState.currentPage };
        appState.saveToStorage('pages', appState.pages);
    }
    
    // Update the last modified display
    document.getElementById('page-last-modified').textContent = `Last modified ${new Date(appState.currentPage.updatedAt).toLocaleDateString()}`;
    
    // Update sidebar
    renderSidebarPages();
}

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + N for new items
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        
        switch (appState.currentSection) {
            case 'todos':
                openTodoModal();
                break;
            case 'calendar':
                openEventModal();
                break;
            case 'pages-dashboard':
            case 'page-view':
                openPageModal();
                break;
        }
    }
    
    // Escape to close modals
    if (e.key === 'Escape') {
        const todoModal = document.getElementById('todo-modal');
        const eventModal = document.getElementById('event-modal');
        const pageModal = document.getElementById('page-modal');
        
        if (!todoModal.classList.contains('hidden')) {
            closeTodoModal();
        }
        if (!eventModal.classList.contains('hidden')) {
            closeEventModal();
        }
        if (!pageModal.classList.contains('hidden')) {
            closePageModal();
        }
    }
});

// Initialize notification permission on load
if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
}
