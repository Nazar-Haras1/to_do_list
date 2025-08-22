document.addEventListener('DOMContentLoaded', () => {
    const taskInput = document.getElementById('taskInput');
    const addBtn = document.getElementById('addBtn');
    const modal = document.getElementById('sectionModal');
    const modalButtons = document.querySelectorAll('.modal-actions .modal-btn');
    const modalCancelBtn = document.getElementById('modalCancel');
    const taskLists = document.querySelectorAll('.task-list');
    const taskTemplate = document.getElementById('task-template');
    
    // New references for tracking
    const writetaskSection = document.getElementById('writetaskSection');

    // Data structure to store tasks
    let tasks = {
        design: [],
        personal: [],
        house: []
    };
    let draggedItem = null; 

    /**
     * Saves the current task state to localStorage.
     */
    const saveTasks = () => {
        try {
            localStorage.setItem('tasks', JSON.stringify(tasks));
        } catch (e) {
            console.error("Error saving tasks to localStorage:", e);
        }
    };

    /**
     * Loads tasks from localStorage and renders them.
     */
    const loadTasks = () => {
        try {
            const storedTasks = localStorage.getItem('tasks');
            if (storedTasks) {
                tasks = JSON.parse(storedTasks);
            }
        } catch (e) {
            console.error("Error loading or parsing tasks from localStorage:", e);
            // Reset to an empty state to avoid further errors
            tasks = { design: [], personal: [], house: [] };
        } finally {
            renderTasks();
        }
    };

    /**
     * Generates a task HTML element from the template.
     */
    const createTaskElement = (task) => {
        const newCard = taskTemplate.content.cloneNode(true).querySelector('.task-card');
        const checkbox = newCard.querySelector('.homepage-checkbox');
        const taskTextSpan = newCard.querySelector('.task-text');

        newCard.dataset.id = task.id;
        taskTextSpan.textContent = task.text;
        checkbox.checked = task.completed;
        
        // Add the 'completed' class to the card and text if the task is done
        if (task.completed) {
            newCard.classList.add('completed');
            taskTextSpan.classList.add('completed');
        }

        return newCard;
    };

    /**
     * Clears existing lists and renders tasks from the tasks object.
     */
    const renderTasks = () => {
        taskLists.forEach(list => list.innerHTML = '');

        for (const section in tasks) {
            const listElement = document.querySelector(`.task-list[data-section="${section}"]`);
            if (listElement) {
                tasks[section].forEach(task => {
                    listElement.appendChild(createTaskElement(task));
                });
            }
        }
        checkOverlap();
    };
    
    /**
     * Checks if the fixed block overlaps with the last tasks and adds/removes a border class.
     */
    const checkOverlap = () => {
        const allTaskCards = document.querySelectorAll('.task-card');
        const lastTaskCard = allTaskCards[allTaskCards.length - 1];

        if (!lastTaskCard) {
            writetaskSection.classList.remove('overlay-active');
            return;
        }

        const lastTaskCardRect = lastTaskCard.getBoundingClientRect();
        const writetaskSectionRect = writetaskSection.getBoundingClientRect();

        // Overlap condition: the bottom of the last card is above the top of the fixed block
        if (lastTaskCardRect.bottom > writetaskSectionRect.top) {
            writetaskSection.classList.add('overlay-active');
        } else {
            writetaskSection.classList.remove('overlay-active');
        }
    };

    // Modal window functions
    const showModal = () => {
        modal.hidden = false;
    };

    const hideModal = () => {
        modal.hidden = true;
    };

    // Event handlers

    // 1. "Add" button click handler
    addBtn.addEventListener('click', () => {
        try {
            const taskText = taskInput.value.trim();
            if (taskText !== '') {
                showModal();
            }
        } catch (e) {
            console.error("Error handling 'Add' click:", e);
        }
    });

    // 2. Modal button handlers
    modalButtons.forEach(button => {
        button.addEventListener('click', () => {
            try {
                const taskText = taskInput.value.trim();
                const section = button.dataset.section;
                const taskId = Date.now().toString();

                if (taskText !== '') {
                    const newTask = {
                        id: taskId,
                        text: taskText,
                        completed: false,
                    };
                    tasks[section].push(newTask);
                    saveTasks();
                    renderTasks();
                    taskInput.value = '';
                    hideModal();
                }
            } catch (e) {
                console.error("Error handling modal button click:", e);
            }
        });
    });

    // 3. "Cancel" button handler in the modal
    modalCancelBtn.addEventListener('click', () => {
        try {
            hideModal();
        } catch (e) {
            console.error("Error handling 'Cancel' click:", e);
        }
    });

    // 4. Event handler for tasks (using event delegation)
    document.querySelector('.homepage-tasksection').addEventListener('click', (e) => {
        try {
            const target = e.target;
            const taskCard = target.closest('.task-card');
            if (!taskCard) return;

            const taskId = taskCard.dataset.id;
            const taskSection = taskCard.closest('.task-list').dataset.section;
            
            // Check if the delete button was clicked
            if (target.classList.contains('task-delete-btn')) {
                const taskIndex = tasks[taskSection].findIndex(t => t.id === taskId);
                if (taskIndex > -1) {
                    tasks[taskSection].splice(taskIndex, 1);
                    saveTasks();
                    renderTasks();
                }
            } else if (target.classList.contains('homepage-checkbox')) {
                // Toggle the completion status
                const task = tasks[taskSection].find(t => t.id === taskId);
                task.completed = target.checked;
                
                // Add/remove the 'completed' class for the card and text
                taskCard.classList.toggle('completed', task.completed);
                taskCard.querySelector('.task-text').classList.toggle('completed', task.completed);

                saveTasks();
            }
        } catch (e) {
            console.error("Error handling task click:", e);
        }
    });

    // 5. Drag and Drop functionality
    taskLists.forEach(list => {
        list.addEventListener('dragover', (e) => {
            e.preventDefault();
            list.classList.add('drag-over');
        });
        
        list.addEventListener('dragleave', () => {
            list.classList.remove('drag-over');
        });

        list.addEventListener('drop', (e) => {
            e.preventDefault();
            list.classList.remove('drag-over');
            const targetList = e.currentTarget;
            const targetSection = targetList.dataset.section;

            if (draggedItem) {
                const taskId = draggedItem.dataset.id;
                const oldSection = draggedItem.closest('.task-list').dataset.section;
                
                if (oldSection !== targetSection) {
                    // Move the task between sections
                    const draggedTaskIndex = tasks[oldSection].findIndex(t => t.id === taskId);
                    const [taskToMove] = tasks[oldSection].splice(draggedTaskIndex, 1);
                    tasks[targetSection].push(taskToMove);
                    saveTasks();
                    renderTasks();
                }
            }
        });
    });

    document.addEventListener('dragstart', (e) => {
        if (e.target.classList.contains('task-card')) {
            draggedItem = e.target;
            e.dataTransfer.effectAllowed = 'move';
            setTimeout(() => e.target.classList.add('dragging'), 0);
        }
    });
    
    document.addEventListener('dragend', (e) => {
        if (e.target.classList.contains('task-card')) {
            draggedItem = null;
            e.target.classList.remove('dragging');
        }
    });

    loadTasks();
    
    // Add event listeners to track overlap
    window.addEventListener('scroll', checkOverlap);
    window.addEventListener('resize', checkOverlap);
});
