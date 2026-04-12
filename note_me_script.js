// ==================== DATABASE MODULE ====================
class LocalDatabase {
    constructor() {
        this.STORAGE_KEY = 'note_me_tasks';
    }
    
    async getAll() {
        const tasks = localStorage.getItem(this.STORAGE_KEY);
        return tasks ? JSON.parse(tasks) : [];
    }
    
    async add(task) {
        const tasks = await this.getAll();
        tasks.unshift(task);
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(tasks));
        return task;
    }
    
    async update(id, updates) {
        const tasks = await this.getAll();
        const index = tasks.findIndex(t => t.id === id);
        if (index !== -1) {
            tasks[index] = { ...tasks[index], ...updates };
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(tasks));
        }
    }
    
    async delete(id) {
        const tasks = await this.getAll();
        const filtered = tasks.filter(t => t.id !== id);
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filtered));
    }
    
    async clear() {
        localStorage.removeItem(this.STORAGE_KEY);
    }
}

// Initialize database
const db = new LocalDatabase();

// ==================== UI ELEMENTS ====================
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const themeBtn = document.getElementById('themeBtn');
const urduToggle = document.getElementById('urduToggle');
const body = document.body;

// ==================== TEXT FORMATTING ====================
function format(command) {
    document.execCommand(command, false, null);
    document.getElementById('taskContent').focus();
}

function changeFont(fontName) {
    document.execCommand('fontName', false, fontName);
    document.getElementById('taskContent').focus();
}

// ==================== THEME TOGGLE ====================
themeBtn.addEventListener('click', () => {
    body.classList.toggle('dark-mode');
    themeBtn.innerText = body.classList.contains('dark-mode') ? "☀️ Light Mode" : "🌙 Dark Mode";
    localStorage.setItem('theme', body.classList.contains('dark-mode') ? 'dark' : 'light');
});

// Load saved theme
if (localStorage.getItem('theme') === 'dark') {
    body.classList.add('dark-mode');
    themeBtn.innerText = "☀️ Light Mode";
}

// ==================== LANGUAGE TOGGLE ====================
urduToggle.addEventListener('click', () => {
    body.classList.toggle('urdu-mode');
    const isUrdu = body.classList.contains('urdu-mode');
    document.getElementById('mainTitle').innerText = isUrdu ? "نوٹ می" : "Note ME";
    document.getElementById('subTitle').innerText = isUrdu ? "سادہ نوٹس۔ تیز کارروائی" : "Simple Notes. Swift Action.";
    document.getElementById('addBtn').innerText = isUrdu ? "نوٹ شامل کریں" : "Add Task";
    document.getElementById('taskTitle').placeholder = isUrdu ? "عنوان درج کریں..." : "Enter Title...";
    urduToggle.innerText = isUrdu ? "English" : "اردو (Urdu)";
    localStorage.setItem('language', isUrdu ? 'urdu' : 'english');
});

// Load saved language
if (localStorage.getItem('language') === 'urdu') {
    body.classList.add('urdu-mode');
    document.getElementById('mainTitle').innerText = "نوٹ می";
    document.getElementById('subTitle').innerText = "سادہ نوٹس۔ تیز کارروائی";
    document.getElementById('addBtn').innerText = "نوٹ شامل کریں";
    document.getElementById('taskTitle').placeholder = "عنوان درج کریں...";
    urduToggle.innerText = "English";
}

// ==================== DICTIONARY FEATURE (FIXED) ====================
let selectedText = '';
let dictTimeout;

// Function to get selected text
function getSelectedText() {
    const selection = window.getSelection();
    const text = selection.toString().trim();
    return text;
}

// Handle text selection (for copying, etc.)
document.addEventListener('mouseup', (e) => {
    // Clear previous timeout
    clearTimeout(dictTimeout);
    
    // Get selected text
    const text = getSelectedText();
    
    // Store selected text for potential dictionary lookup
    if (text && text.length > 1 && /^[a-zA-Z\s]+$/.test(text)) {
        selectedText = text;
        
        // Don't auto-show dictionary - wait for double click
        // This allows normal text selection for copying
    }
});

// Double click for dictionary (doesn't interfere with normal selection)
document.addEventListener('dblclick', async (e) => {
    // Get the double-clicked text
    const selection = window.getSelection();
    const word = selection.toString().trim();
    
    // Check if it's a valid word (letters only, no spaces)
    if (word && word.length > 1 && word.length < 30 && /^[a-zA-Z]+$/.test(word)) {
        e.preventDefault();
        await fetchDefinition(word);
    }
});

async function fetchDefinition(word) {
    try {
        // Show loading state
        document.getElementById('dictWord').innerText = word;
        document.getElementById('dictDefinition').innerText = "Loading definition...";
        document.getElementById('dictUrdu').innerHTML = "Loading translation...";
        document.getElementById('dictionaryArea').style.display = 'block';
        
        // Fetch English definition
        const enRes = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word.toLowerCase()}`);
        
        if (!enRes.ok) {
            throw new Error('Word not found');
        }
        
        const enData = await enRes.json();
        
        // Fetch Urdu translation
        const urRes = await fetch(`https://api.mymemory.translated.net/get?q=${word}&langpair=en|ur`);
        const urData = await urRes.json();
        
        if (enData && enData[0] && enData[0].meanings && enData[0].meanings[0]) {
            const definition = enData[0].meanings[0].definitions[0].definition;
            const partOfSpeech = enData[0].meanings[0].partOfSpeech;
            document.getElementById('dictDefinition').innerHTML = `<strong>📖 Definition (${partOfSpeech}):</strong><br>${definition}`;
        } else {
            document.getElementById('dictDefinition').innerHTML = "Definition not found.";
        }
        
        document.getElementById('dictUrdu').innerHTML = `<strong>🇵🇰 Urdu Translation:</strong><br>${urData.responseData.translatedText}`;
        
    } catch (e) { 
        console.error("Error fetching dict", e);
        document.getElementById('dictDefinition').innerHTML = "⚠️ Definition not found for this word.";
        document.getElementById('dictUrdu').innerHTML = "Translation unavailable.";
    }
}

// Close dictionary
document.getElementById('closeDict').onclick = () => {
    document.getElementById('dictionaryArea').style.display = 'none';
};

// Close dictionary when clicking outside
document.addEventListener('click', (e) => {
    const dict = document.getElementById('dictionaryArea');
    if (dict.style.display === 'block' && !dict.contains(e.target)) {
        // Don't close if we're selecting text
        const selection = window.getSelection();
        if (!selection.toString()) {
            dict.style.display = 'none';
        }
    }
});

// ==================== TASK CRUD OPERATIONS ====================
async function createTask(title, content, completed = false, id = null) {
    const card = document.createElement('div');
    card.className = 'task-card';
    if (completed) card.classList.add('completed');
    const taskId = id || Date.now().toString();
    card.dataset.id = taskId;
    
    card.innerHTML = `
        <h3>${escapeHtml(title)}</h3>
        <div class="task-content">${content}</div>
        <div class="task-actions">
            <button class="done-btn">${completed ? '↺ Undo' : '✓ Mark Done'}</button>
            <button class="del-btn">🗑 Delete</button>
        </div>
    `;
    
    // Mark as done/undo
    card.querySelector('.done-btn').addEventListener('click', async (e) => {
        e.stopPropagation();
        const newStatus = !card.classList.contains('completed');
        card.classList.toggle('completed');
        card.querySelector('.done-btn').innerText = newStatus ? '↺ Undo' : '✓ Mark Done';
        await db.update(taskId, { completed: newStatus });
        updateStats();
    });
    
    // Delete task
    card.querySelector('.del-btn').addEventListener('click', async (e) => {
        e.stopPropagation();
        if (confirm('Delete this note?')) {
            card.style.animation = 'fadeOut 0.3s ease';
            setTimeout(async () => {
                card.remove();
                await db.delete(taskId);
                updateStats();
            }, 200);
        }
    });
    
    taskList.prepend(card);
}

// Helper to prevent XSS attacks
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Add new task
addBtn.addEventListener('click', async () => {
    const title = document.getElementById('taskTitle').value.trim();
    const content = document.getElementById('taskContent').innerHTML.trim();
    
    if (!title || content === "" || content === "<br>") {
        alert("Please fill in both title and content!");
        return;
    }
    
    const task = {
        id: Date.now().toString(),
        title: title,
        content: content,
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    await db.add(task);
    await createTask(title, content, false, task.id);
    updateStats();
    
    // Clear inputs
    document.getElementById('taskTitle').value = "";
    document.getElementById('taskContent').innerHTML = "";
    
    // Show success feedback
    addBtn.style.transform = 'scale(0.95)';
    setTimeout(() => {
        addBtn.style.transform = '';
    }, 200);
});

// Load all tasks from database
async function loadTasks() {
    taskList.innerHTML = '<div style="text-align:center; padding:20px;">📝 Loading notes...</div>';
    const tasks = await db.getAll();
    taskList.innerHTML = '';
    
    if (tasks.length === 0) {
        taskList.innerHTML = '<div style="text-align:center; padding:40px; opacity:0.7;">✨ No notes yet. Create your first note above!</div>';
        return;
    }
    
    // Display tasks (newest first)
    tasks.forEach(task => {
        createTask(task.title, task.content, task.completed, task.id);
    });
    updateStats();
}

// Update statistics
function updateStats() {
    const tasks = document.querySelectorAll('.task-card');
    const completed = document.querySelectorAll('.task-card.completed');
    let statsDiv = document.querySelector('.stats');
    
    if (!statsDiv) {
        statsDiv = document.createElement('div');
        statsDiv.className = 'stats';
        taskList.parentNode.appendChild(statsDiv);
    }
    
    const percentage = tasks.length > 0 ? Math.round((completed.length / tasks.length) * 100) : 0;
    statsDiv.innerHTML = `📊 Total: ${tasks.length} | ✅ Completed: ${completed.length} | 📈 Progress: ${percentage}%`;
}

// ==================== EXPORT/IMPORT FEATURES ====================
// Export to Excel
document.getElementById('exportExcelBtn').addEventListener('click', async () => {
    const tasks = await db.getAll();
    
    if (tasks.length === 0) {
        alert('No notes to export!');
        return;
    }
    
    // Prepare data for export
    const exportData = tasks.map(task => ({
        'ID': task.id,
        'Title': task.title,
        'Content': task.content.replace(/<[^>]*>/g, ''), // Strip HTML tags
        'Completed': task.completed ? 'Yes' : 'No',
        'Created Date': new Date(task.createdAt).toLocaleString()
    }));
    
    // Create worksheet
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'My Notes');
    
    // Auto-size columns
    ws['!cols'] = [{wch:15}, {wch:30}, {wch:50}, {wch:10}, {wch:20}];
    
    // Download file
    XLSX.writeFile(wb, `notes_backup_${new Date().toISOString().split('T')[0]}.xlsx`);
    
    // Show success message
    alert(`✅ Exported ${tasks.length} notes successfully!`);
});

// Import from Excel/JSON
document.getElementById('importExcelBtn').addEventListener('click', () => {
    document.getElementById('fileInput').click();
});

document.getElementById('fileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const fileExt = file.name.split('.').pop().toLowerCase();
    
    try {
        if (fileExt === 'json') {
            // Import JSON
            const text = await file.text();
            const tasks = JSON.parse(text);
            await importTasks(tasks);
        } else if (fileExt === 'xlsx') {
            // Import Excel
            const data = await file.arrayBuffer();
            const workbook = XLSX.read(data);
            const worksheet = workbook.Sheets[workbook.SheetNames[0]];
            const tasks = XLSX.utils.sheet_to_json(worksheet);
            await importTasks(tasks);
        } else {
            alert('Please select a .json or .xlsx file');
        }
    } catch (error) {
        console.error('Import error:', error);
        alert('Error importing file. Please check the format.');
    }
    
    document.getElementById('fileInput').value = '';
});

async function importTasks(importedTasks) {
    if (!importedTasks || importedTasks.length === 0) {
        alert('No tasks found in file!');
        return;
    }
    
    const confirmImport = confirm(`Import ${importedTasks.length} notes? This will ADD to your existing notes.`);
    if (!confirmImport) return;
    
    let importedCount = 0;
    for (const task of importedTasks) {
        // Map Excel columns to our format
        const newTask = {
            id: Date.now() + importedCount + Math.random(),
            title: task.Title || task.title || 'Untitled',
            content: task.Content || task.content || '',
            completed: (task.Completed === 'Yes' || task.completed === true),
            createdAt: new Date().toISOString()
        };
        
        await db.add(newTask);
        await createTask(newTask.title, newTask.content, newTask.completed, newTask.id);
        importedCount++;
    }
    
    updateStats();
    alert(`✅ Successfully imported ${importedCount} notes!`);
}

// ==================== KEYBOARD SHORTCUTS ====================
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter to add task
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        addBtn.click();
    }
    
    // Escape to close dictionary
    if (e.key === 'Escape') {
        document.getElementById('dictionaryArea').style.display = 'none';
    }
    
    // Ctrl/Cmd + S to save (also triggers add)
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        addBtn.click();
    }
});

// ==================== AUTO-SAVE DRAFT ====================
let draftTimeout;
const titleInput = document.getElementById('taskTitle');
const contentEditable = document.getElementById('taskContent');

function saveDraft() {
    const draft = {
        title: titleInput.value,
        content: contentEditable.innerHTML,
        timestamp: new Date().getTime()
    };
    localStorage.setItem('note_draft', JSON.stringify(draft));
}

titleInput.addEventListener('input', () => {
    clearTimeout(draftTimeout);
    draftTimeout = setTimeout(saveDraft, 1000);
});

contentEditable.addEventListener('input', () => {
    clearTimeout(draftTimeout);
    draftTimeout = setTimeout(saveDraft, 1000);
});

// Load draft
const savedDraft = localStorage.getItem('note_draft');
if (savedDraft) {
    const draft = JSON.parse(savedDraft);
    // Only load draft if it's less than 24 hours old
    const isRecent = (new Date().getTime() - draft.timestamp) < 24 * 60 * 60 * 1000;
    
    if (isRecent && (draft.title || (draft.content && draft.content !== '<br>'))) {
        const loadDraft = confirm('📝 You have an unsaved draft. Load it?');
        if (loadDraft) {
            titleInput.value = draft.title;
            contentEditable.innerHTML = draft.content || '';
        }
        localStorage.removeItem('note_draft');
    } else {
        localStorage.removeItem('note_draft');
    }
}

// ==================== ADD CSS ANIMATION ====================
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: translateX(0); }
        to { opacity: 0; transform: translateX(100px); }
    }
    
    .task-card {
        animation: slideIn 0.3s ease;
    }
    
    @keyframes slideIn {
        from {
            opacity: 0;
            transform: translateY(-20px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    #taskContent:empty:before {
        content: attr(data-placeholder);
        color: #999;
    }
    
    .task-content {
        word-wrap: break-word;
        margin: 10px 0;
    }
    
    button {
        transition: all 0.2s ease;
    }
    
    button:active {
        transform: scale(0.95);
    }
`;
document.head.appendChild(style);

// ==================== INITIALIZE APP ====================
loadTasks();

// Add placeholder for content
contentEditable.setAttribute('data-placeholder', 'Write your task details here...');

// Show welcome message for first-time users
(async () => {
    const tasks = await db.getAll();
    if (tasks.length === 0) {
        setTimeout(async () => {
            const welcomeNote = {
                id: 'welcome_' + Date.now(),
                title: '🎉 Welcome to Note ME!',
                content: '✨ <b>Features:</b><br>• <b>Double-click</b> any word for dictionary<br>• Rich text formatting (Bold, Italic, etc.)<br>• Dark/Light mode toggle<br>• Urdu language support<br>• Export/Import to Excel<br>• Keyboard shortcuts: <b>Ctrl+Enter</b> to save<br>• Auto-save drafts<br><br>Start writing your first note above!',
                completed: false,
                createdAt: new Date().toISOString()
            };
            await db.add(welcomeNote);
            await createTask(welcomeNote.title, welcomeNote.content, false, welcomeNote.id);
            updateStats();
        }, 500);
    }
})();