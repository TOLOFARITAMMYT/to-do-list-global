 // DOM Elements
        const taskForm = document.getElementById('task-form');
        const taskList = document.getElementById('task-list');
        const emptyState = document.getElementById('empty-state');
        const priorityBtns = document.querySelectorAll('.priority-btn');
        const filterBtns = document.querySelectorAll('.filter-btn');
        const notification = document.getElementById('notification');
        const progressBar = document.getElementById('progress-bar');
        const searchInput = document.getElementById('search-input');
        const sortSelect = document.getElementById('sort-select');
        const clearCompletedBtn = document.getElementById('clear-completed');
        const clearAllBtn = document.getElementById('clear-all');
        const cancelBtn = document.getElementById('cancel-btn');
        const formTitle = document.getElementById('form-title');
        const submitBtn = document.getElementById('submit-btn');
        const submitText = document.getElementById('submit-text');
        const lastSavedEl = document.getElementById('last-saved');
        
        // Stats elements
        const totalTasksEl = document.getElementById('total-tasks');
        const completedTasksEl = document.getElementById('completed-tasks');
        const pendingTasksEl = document.getElementById('pending-tasks');
        
        // Task data
        let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        let currentFilter = 'all';
        let editTaskId = null;
        let searchQuery = '';
        let sortBy = 'date-added';
        
        // Initialize app
        document.addEventListener('DOMContentLoaded', () => {
            renderTasks();
            updateStats();
            updateLastSaved();
            setupEventListeners();
            setupDateToday();
            
            // Load sample tasks if empty
            if (tasks.length === 0) {
                loadSampleTasks();
            }
        });
        
        // Set today's date as default
        function setupDateToday() {
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('task-date').min = today;
        }
        
        // Event listeners setup
        function setupEventListeners() {
            // Priority buttons
            priorityBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    priorityBtns.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    document.getElementById('task-priority').value = btn.dataset.priority;
                });
            });
            
            // Filter buttons
            filterBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    filterBtns.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    currentFilter = btn.dataset.filter;
                    renderTasks();
                });
            });
            
            // Form submission
            taskForm.addEventListener('submit', handleFormSubmit);
            
            // Search input
            searchInput.addEventListener('input', (e) => {
                searchQuery = e.target.value.toLowerCase();
                renderTasks();
            });
            
            // Sort select
            sortSelect.addEventListener('change', (e) => {
                sortBy = e.target.value;
                renderTasks();
            });
            
            // Clear completed button
            clearCompletedBtn.addEventListener('click', clearCompletedTasks);
            
            // Clear all button
            clearAllBtn.addEventListener('click', clearAllTasks);
            
            // Cancel edit button
            cancelBtn.addEventListener('click', cancelEdit);
            
            // Keyboard shortcuts
            document.addEventListener('keydown', handleKeyboardShortcuts);
        }
        
        // Handle keyboard shortcuts
        function handleKeyboardShortcuts(e) {
            // Ctrl + / to focus search
            if (e.ctrlKey && e.key === '/') {
                e.preventDefault();
                searchInput.focus();
            }
            
            // Escape to cancel edit
            if (e.key === 'Escape' && editTaskId) {
                cancelEdit();
            }
            
            // Ctrl + Enter to submit form when focused
            if (e.ctrlKey && e.key === 'Enter' && 
                (document.activeElement === document.getElementById('task-title') || 
                 document.activeElement === document.getElementById('task-desc'))) {
                e.preventDefault();
                taskForm.requestSubmit();
            }
        }
        
        // Handle form submission
        function handleFormSubmit(e) {
            e.preventDefault();
            
            const title = document.getElementById('task-title').value.trim();
            const description = document.getElementById('task-desc').value.trim();
            const priority = document.getElementById('task-priority').value;
            const dueDate = document.getElementById('task-date').value;
            
            // Validation
            if (!title) {
                showNotification('Error', 'Please enter a task title', 'error');
                document.getElementById('task-title').focus();
                return;
            }
            
            if (editTaskId) {
                // Edit existing task
                const taskIndex = tasks.findIndex(task => task.id === editTaskId);
                if (taskIndex !== -1) {
                    tasks[taskIndex] = {
                        ...tasks[taskIndex],
                        title,
                        description,
                        priority,
                        dueDate,
                        updatedAt: new Date().toISOString()
                    };
                    
                    showNotification('Task Updated', `"${title}" has been updated`, 'success');
                }
                exitEditMode();
            } else {
                // Add new task
                const newTask = {
                    id: Date.now().toString(),
                    title,
                    description,
                    priority,
                    dueDate,
                    completed: false,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };
                
                tasks.unshift(newTask);
                showNotification('Task Added', `"${title}" has been added`, 'success');
            }
            
            // Save to localStorage and update UI
            saveTasks();
            renderTasks();
            updateStats();
            
            // Reset form
            taskForm.reset();
            setupDateToday();
            priorityBtns.forEach(btn => btn.classList.remove('active'));
            document.querySelector('.priority-btn[data-priority="low"]').classList.add('active');
            document.getElementById('task-priority').value = 'low';
            
            // Focus on title input
            document.getElementById('task-title').focus();
        }
        
        // Cancel edit mode
        function cancelEdit() {
            exitEditMode();
            taskForm.reset();
            setupDateToday();
            priorityBtns.forEach(btn => btn.classList.remove('active'));
            document.querySelector('.priority-btn[data-priority="low"]').classList.add('active');
            document.getElementById('task-priority').value = 'low';
            showNotification('Edit Cancelled', 'Task edit has been cancelled', 'warning');
        }
        
        // Exit edit mode
        function exitEditMode() {
            editTaskId = null;
            formTitle.textContent = 'Add New Task';
            submitText.textContent = 'Add Task';
            submitBtn.querySelector('i').className = 'fas fa-plus-circle';
            cancelBtn.style.display = 'none';
        }
        
        // Render tasks based on current filter, search, and sort
        function renderTasks() {
            // Filter tasks
            let filteredTasks = filterTasks(tasks);
            
            // Search tasks
            if (searchQuery) {
                filteredTasks = filteredTasks.filter(task => 
                    task.title.toLowerCase().includes(searchQuery) || 
                    task.description.toLowerCase().includes(searchQuery)
                );
            }
            
            // Sort tasks
            filteredTasks = sortTasks(filteredTasks);
            
            // Clear task list
            taskList.innerHTML = '';
            
            // Show empty state if no tasks
            if (filteredTasks.length === 0) {
                const emptyMessage = searchQuery 
                    ? 'No tasks match your search'
                    : currentFilter === 'today'
                    ? 'No tasks due today'
                    : currentFilter === 'completed'
                    ? 'No completed tasks yet'
                    : currentFilter === 'pending'
                    ? 'No pending tasks'
                    : 'No tasks yet';
                    
                emptyState.querySelector('h3').textContent = emptyMessage;
                taskList.appendChild(emptyState);
                emptyState.style.display = 'block';
                return;
            }
            
            emptyState.style.display = 'none';
            
            // Create task items
            filteredTasks.forEach(task => {
                const taskItem = createTaskElement(task);
                taskList.appendChild(taskItem);
            });
        }
        
        // Filter tasks based on current filter
        function filterTasks(tasks) {
            const today = new Date().toISOString().split('T')[0];
            
            switch (currentFilter) {
                case 'pending':
                    return tasks.filter(task => !task.completed);
                case 'completed':
                    return tasks.filter(task => task.completed);
                case 'today':
                    return tasks.filter(task => task.dueDate === today);
                default:
                    return tasks;
            }
        }
        
        // Sort tasks based on current sort option
        function sortTasks(tasks) {
            const sortedTasks = [...tasks];
            
            switch (sortBy) {
                case 'due-date':
                    return sortedTasks.sort((a, b) => {
                        if (!a.dueDate && !b.dueDate) return 0;
                        if (!a.dueDate) return 1;
                        if (!b.dueDate) return -1;
                        return new Date(a.dueDate) - new Date(b.dueDate);
                    });
                case 'priority':
                    const priorityOrder = { high: 3, medium: 2, low: 1 };
                    return sortedTasks.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
                case 'alphabetical':
                    return sortedTasks.sort((a, b) => a.title.localeCompare(b.title));
                case 'date-added':
                default:
                    return sortedTasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            }
        }
        
        // Create a task element
        function createTaskElement(task) {
            const taskItem = document.createElement('div');
            taskItem.className = `task-item ${task.completed ? 'completed' : ''}`;
            taskItem.setAttribute('data-id', task.id);
            
            // Check if task is overdue
            const today = new Date().toISOString().split('T')[0];
            if (task.dueDate && !task.completed && task.dueDate < today) {
                taskItem.classList.add('overdue');
            }
            
            // Priority color coding
            let priorityClass = 'priority-low';
            if (task.priority === 'medium') priorityClass = 'priority-medium';
            if (task.priority === 'high') priorityClass = 'priority-high';
            
            // Format dates
            const dueDate = task.dueDate ? formatDate(task.dueDate) : 'No due date';
            const createdDate = formatDate(task.createdAt.split('T')[0], true);
            
            taskItem.innerHTML = `
                <div class="task-checkbox">
                    <input type="checkbox" ${task.completed ? 'checked' : ''}>
                </div>
                <div class="task-content">
                    <div class="task-title">${escapeHtml(task.title)}</div>
                    <div class="task-desc">${escapeHtml(task.description) || '<span style="color: #adb5bd; font-style: italic;">No description</span>'}</div>
                    <div class="task-meta">
                        <span class="task-priority ${priorityClass}">${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} Priority</span>
                        <span class="task-date"><i class="far fa-calendar"></i> Due: ${dueDate}</span>
                        <span class="task-date"><i class="far fa-clock"></i> Added: ${createdDate}</span>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="task-btn edit" title="Edit Task">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="task-btn delete" title="Delete Task">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            
            // Add event listeners to task buttons
            const checkbox = taskItem.querySelector('input[type="checkbox"]');
            const editBtn = taskItem.querySelector('.edit');
            const deleteBtn = taskItem.querySelector('.delete');
            
            checkbox.addEventListener('change', () => toggleTaskComplete(task.id));
            editBtn.addEventListener('click', () => editTask(task.id));
            deleteBtn.addEventListener('click', () => deleteTask(task.id));
            
            return taskItem;
        }
        
        // Toggle task completion status
        function toggleTaskComplete(taskId) {
            const taskIndex = tasks.findIndex(task => task.id === taskId);
            if (taskIndex !== -1) {
                tasks[taskIndex].completed = !tasks[taskIndex].completed;
                tasks[taskIndex].updatedAt = new Date().toISOString();
                saveTasks();
                renderTasks();
                updateStats();
                
                const task = tasks[taskIndex];
                const action = task.completed ? 'completed' : 'marked as pending';
                showNotification('Task Updated', `"${task.title}" ${action}`, 'success');
            }
        }
        
        // Edit a task
        function editTask(taskId) {
            const task = tasks.find(t => t.id === taskId);
            if (task) {
                document.getElementById('task-title').value = task.title;
                document.getElementById('task-desc').value = task.description || '';
                document.getElementById('task-priority').value = task.priority;
                document.getElementById('task-date').value = task.dueDate || '';
                
                // Update priority buttons
                priorityBtns.forEach(btn => btn.classList.remove('active'));
                document.querySelector(`.priority-btn[data-priority="${task.priority}"]`).classList.add('active');
                
                // Change form to edit mode
                editTaskId = taskId;
                formTitle.textContent = 'Edit Task';
                submitText.textContent = 'Update Task';
                submitBtn.querySelector('i').className = 'fas fa-save';
                cancelBtn.style.display = 'flex';
                
                // Scroll to form
                document.querySelector('.input-section').scrollIntoView({ behavior: 'smooth' });
                document.getElementById('task-title').focus();
                
                showNotification('Editing Task', `Now editing "${task.title}"`, 'info');
            }
        }
        
        // Delete a task
        function deleteTask(taskId) {
            const taskIndex = tasks.findIndex(task => task.id === taskId);
            const taskTitle = tasks[taskIndex].title;
            
            tasks.splice(taskIndex, 1);
            saveTasks();
            renderTasks();
            updateStats();
            
            showNotification('Task Deleted', `"${taskTitle}" has been deleted`, 'warning');
        }
        
        // Clear completed tasks
        function clearCompletedTasks() {
            const completedCount = tasks.filter(task => task.completed).length;
            
            if (completedCount === 0) {
                showNotification('No Completed Tasks', 'There are no completed tasks to clear', 'info');
                return;
            }
            
            if (confirm(`Are you sure you want to delete ${completedCount} completed task${completedCount > 1 ? 's' : ''}?`)) {
                tasks = tasks.filter(task => !task.completed);
                saveTasks();
                renderTasks();
                updateStats();
                
                showNotification('Tasks Cleared', `${completedCount} completed task${completedCount > 1 ? 's' : ''} deleted`, 'success');
            }
        }
        
        // Clear all tasks
        function clearAllTasks() {
            if (tasks.length === 0) {
                showNotification('No Tasks', 'There are no tasks to clear', 'info');
                return;
            }
            
            if (confirm(`Are you sure you want to delete all ${tasks.length} tasks? This cannot be undone.`)) {
                tasks = [];
                saveTasks();
                renderTasks();
                updateStats();
                
                showNotification('All Tasks Cleared', 'All tasks have been deleted', 'warning');
            }
        }
        
        // Update statistics
        function updateStats() {
            const total = tasks.length;
            const completed = tasks.filter(task => task.completed).length;
            const pending = total - completed;
            const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;
            
            totalTasksEl.textContent = total;
            completedTasksEl.textContent = completed;
            pendingTasksEl.textContent = pending;
            progressBar.style.width = `${completionPercentage}%`;
            
            // Update progress bar color based on completion
            if (completionPercentage < 30) {
                progressBar.style.background = 'linear-gradient(to right, #e63946, #f72585)';
            } else if (completionPercentage < 70) {
                progressBar.style.background = 'linear-gradient(to right, #f8961e, #f9c74f)';
            } else {
                progressBar.style.background = 'linear-gradient(to right, var(--primary), var(--secondary))';
            }
        }
        
        // Update last saved time
        function updateLastSaved() {
            const lastSaved = localStorage.getItem('tasks_last_saved');
            if (lastSaved) {
                const date = new Date(lastSaved);
                lastSavedEl.textContent = `Last saved: ${date.toLocaleString()}`;
            }
        }
        
        // Show notification
        function showNotification(title, message, type) {
            const notificationTitle = document.getElementById('notification-title');
            const notificationMessage = document.getElementById('notification-message');
            const notificationIcon = notification.querySelector('i');
            
            notificationTitle.textContent = title;
            notificationMessage.textContent = message;
            
            // Set icon based on type
            if (type === 'error') {
                notificationIcon.className = 'fas fa-exclamation-circle';
                notificationIcon.style.color = 'var(--danger)';
            } else if (type === 'warning') {
                notificationIcon.className = 'fas fa-exclamation-triangle';
                notificationIcon.style.color = 'var(--warning)';
            } else if (type === 'info') {
                notificationIcon.className = 'fas fa-info-circle';
                notificationIcon.style.color = 'var(--primary)';
            } else {
                notificationIcon.className = 'fas fa-check-circle';
                notificationIcon.style.color = 'var(--primary)';
            }
            
            notification.classList.add('show');
            
            // Auto hide after 3 seconds
            setTimeout(() => {
                notification.classList.remove('show');
            }, 3000);
        }
        
        // Save tasks to localStorage
        function saveTasks() {
            localStorage.setItem('tasks', JSON.stringify(tasks));
            localStorage.setItem('tasks_last_saved', new Date().toISOString());
            updateLastSaved();
        }
        
        // Load sample tasks
        function loadSampleTasks() {
            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            
            tasks = [
                {
                    id: '1',
                    title: 'Welcome to TaskFlow',
                    description: 'This is a sample task. Try adding, editing, and completing tasks!',
                    priority: 'medium',
                    dueDate: today.toISOString().split('T')[0],
                    completed: false,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: '2',
                    title: 'Complete project proposal',
                    description: 'Finish writing the proposal document and send to client',
                    priority: 'high',
                    dueDate: tomorrow.toISOString().split('T')[0],
                    completed: true,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: '3',
                    title: 'Buy groceries',
                    description: 'Milk, eggs, bread, fruits, and vegetables',
                    priority: 'low',
                    dueDate: today.toISOString().split('T')[0],
                    completed: false,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: '4',
                    title: 'Schedule team meeting',
                    description: 'Coordinate with team members for weekly sync',
                    priority: 'medium',
                    dueDate: '',
                    completed: false,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: '5',
                    title: 'Overdue task example',
                    description: 'This task is overdue to demonstrate the overdue styling',
                    priority: 'high',
                    dueDate: yesterday.toISOString().split('T')[0],
                    completed: false,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                }
            ];
            saveTasks();
            renderTasks();
            updateStats();
            
            showNotification('Sample Tasks Loaded', 'Welcome! Sample tasks have been loaded to get you started.', 'info');
        }
        
        // Format date for display
        function formatDate(dateString, showRelative = false) {
            if (!dateString) return 'No date';
            
            const date = new Date(dateString);
            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            
            if (showRelative) {
                const diffTime = Math.abs(today - date);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                
                if (diffDays === 0) return 'Today';
                if (diffDays === 1) return 'Yesterday';
                if (diffDays < 7) return `${diffDays} days ago`;
            }
            
            // Format as "Mon, Jan 15"
            return date.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
            });
        }
        
        // Escape HTML to prevent XSS
        function escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }