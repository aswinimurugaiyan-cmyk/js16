// todo.js
(() => {
  const LS_KEY = 'todos';                // localStorage key for todos
  const SS_EDIT_KEY = 'todo-editing-id'; // sessionStorage key for current editing id

  // ---- inject minimal styles + build UI ----
  const style = document.createElement('style');
  style.textContent = `
    .todo-app{max-width:720px;margin:18px auto;font-family:Inter,Segoe UI,Arial}
    .card{background:#fff;padding:16px;border-radius:10px;border:1px solid #e6e6ef}
    .row{display:flex;gap:8px;align-items:center}
    input[type="text"],select{flex:1;padding:8px;border-radius:8px;border:1px solid #cfcfe6}
    button{padding:8px 12px;border-radius:8px;border:none;background:#4f46e5;color:#fff;cursor:pointer}
    .btn-ghost{background:#f1f5f9;color:#111;border:1px solid #e6e8f0}
    ul.todo-list{list-style:none;padding:0;margin-top:12px}
    li.todo-item{display:flex;align-items:center;gap:10px;padding:10px;border-radius:8px;border:1px solid #f0f1f7;margin-bottom:8px;background:#fbfbff}
    li.todo-item.editing{box-shadow:0 0 0 3px rgba(79,70,229,0.08);border-color:#c7c3ff}
    .desc{flex:1}
    .badge{padding:4px 8px;border-radius:999px;font-size:0.85rem;border:1px solid #e8e8f3}
    .priority-low{background:#f0fdf4;border-color:#bbf7d0;color:#166534}
    .priority-med{background:#fffbeb;border-color:#fde68a;color:#92400e}
    .priority-high{background:#fff7f7;border-color:#fecaca;color:#7f1d1d}
    .small{font-size:0.85rem;color:#666}
    .controls button{margin-left:6px}
    .completed .desc{text-decoration:line-through;color:#6b7280}
    .empty{color:#6b7280;padding:20px;text-align:center}
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'todo-app';
  root.innerHTML = `
    <div class="card">
      <h2 style="margin:0 0 8px 0">📝 Personal To-Do List</h2>

      <form id="todoForm" class="row" style="gap:10px">
        <input id="todoDesc" type="text" placeholder="Add a task description..." required />
        <select id="todoPriority">
          <option value="Low">Low</option>
          <option value="Medium" selected>Medium</option>
          <option value="High">High</option>
        </select>
        <button id="submitBtn" type="submit">Add</button>
        <button id="clearAll" type="button" class="btn-ghost">Clear All</button>
      </form>

      <div style="margin-top:8px" class="row">
        <div id="editIndicator" class="small" style="flex:1"></div>
        <div class="small">Tasks saved in <code>localStorage</code></div>
      </div>

      <ul id="todoList" class="todo-list"></ul>
      <div id="emptyMsg" class="empty hidden">No tasks yet — add your first task above.</div>
    </div>
  `;
  document.body.appendChild(root);

  // ---- element refs ----
  const form = document.getElementById('todoForm');
  const descIn = document.getElementById('todoDesc');
  const prioIn = document.getElementById('todoPriority');
  const submitBtn = document.getElementById('submitBtn');
  const clearAllBtn = document.getElementById('clearAll');
  const todoList = document.getElementById('todoList');
  const editIndicator = document.getElementById('editIndicator');
  const emptyMsg = document.getElementById('emptyMsg');

  // ---- data helpers ----
  function loadTodos() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveTodos(todos) {
    localStorage.setItem(LS_KEY, JSON.stringify(todos));
  }

  function getEditingId() {
    return sessionStorage.getItem(SS_EDIT_KEY);
  }

  function setEditingId(id) {
    if (id == null) {
      sessionStorage.removeItem(SS_EDIT_KEY);
    } else {
      sessionStorage.setItem(SS_EDIT_KEY, String(id));
    }
    refreshEditIndicator();
  }

  // ---- rendering ----
  function render() {
    const todos = loadTodos();
    todoList.innerHTML = '';
    if (!todos.length) {
      emptyMsg.classList.remove('hidden');
    } else {
      emptyMsg.classList.add('hidden');
    }

    const editingId = getEditingId();

    todos.forEach(todo => {
      const li = document.createElement('li');
      li.className = 'todo-item' + (todo.completed ? ' completed' : '') + (String(todo.id) === editingId ? ' editing' : '');
      li.dataset.id = todo.id;

      // priority badge class
      const prioClass = todo.priority === 'High' ? 'priority-high' : (todo.priority === 'Medium' ? 'priority-med' : 'priority-low');

      li.innerHTML = `
        <input type="checkbox" class="chk-complete" ${todo.completed ? 'checked' : ''} aria-label="Mark complete" />
        <div class="desc">
          <div><strong>${escapeHtml(todo.description)}</strong></div>
          <div class="small">created: ${new Date(todo.createdAt).toLocaleString()}</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
          <span class="badge ${prioClass}">${todo.priority}</span>
          <div class="controls">
            <button class="btn-ghost btn-edit" title="Edit">Edit</button>
            <button class="btn-ghost btn-delete" title="Delete">Delete</button>
          </div>
        </div>
      `;
      todoList.appendChild(li);
    });
  }

  // small helper to avoid injecting HTML from user
  function escapeHtml(str = '') {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  // ---- UI state for editing ----
  function refreshEditIndicator() {
    const id = getEditingId();
    if (id) {
      const todos = loadTodos();
      const t = todos.find(x => String(x.id) === String(id));
      if (t) {
        editIndicator.textContent = `Editing: "${t.description}" (priority: ${t.priority}) — changes will update this task.`;
        submitBtn.textContent = 'Save';
        descIn.focus();
      } else {
        // stale id
        setEditingId(null);
        editIndicator.textContent = '';
        submitBtn.textContent = 'Add';
      }
    } else {
      editIndicator.textContent = '';
      submitBtn.textContent = 'Add';
    }
    // ensure the editing li is highlighted
    Array.from(todoList.children).forEach(li => {
      if (li.dataset.id === id) li.classList.add('editing');
      else li.classList.remove('editing');
    });
  }

  // ---- add or save task ----
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = descIn.value.trim();
    const prio = prioIn.value;

    if (!text) {
      alert('Please enter a task description.');
      descIn.focus();
      return;
    }

    const todos = loadTodos();
    const editingId = getEditingId();

    if (editingId) {
      // update existing
      const idx = todos.findIndex(t => String(t.id) === String(editingId));
      if (idx > -1) {
        todos[idx].description = text;
        todos[idx].priority = prio;
        todos[idx].updatedAt = Date.now();
        saveTodos(todos);
        setEditingId(null);
        descIn.value = '';
        prioIn.value = 'Medium';
        render();
        return;
      } else {
        // fallback if editing id no longer exists
        setEditingId(null);
      }
    }

    // create new todo
    const newTodo = {
      id: Date.now(),
      description: text,
      priority: prio,
      createdAt: Date.now(),
      updatedAt: null,
      completed: false
    };
    todos.unshift(newTodo); // newest on top
    saveTodos(todos);
    descIn.value = '';
    prioIn.value = 'Medium';
    render();
  });

  // ---- event delegation for list (edit, delete, toggle complete) ----
  todoList.addEventListener('click', e => {
    const li = e.target.closest('li.todo-item');
    if (!li) return;
    const id = li.dataset.id;
    const todos = loadTodos();
    const idx = todos.findIndex(t => String(t.id) === String(id));
    if (idx === -1) return;

    // Delete
    if (e.target.classList.contains('btn-delete')) {
      if (!confirm('Delete this task?')) return;
      // if currently editing this, clear edit state
      if (getEditingId() && String(getEditingId()) === String(id)) setEditingId(null);
      todos.splice(idx, 1);
      saveTodos(todos);
      render();
      return;
    }

    // Edit
    if (e.target.classList.contains('btn-edit')) {
      // populate form with existing values and set editing id in sessionStorage
      descIn.value = todos[idx].description;
      prioIn.value = todos[idx].priority;
      setEditingId(id);
      refreshEditIndicator();
      return;
    }

    // Toggle complete (if clicking checkbox)
    if (e.target.classList.contains('chk-complete')) {
      todos[idx].completed = e.target.checked;
      todos[idx].updatedAt = Date.now();
      saveTodos(todos);
      render();
      return;
    }
  });

  // support pressing Enter in the description to submit quickly
  descIn.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }
  });

  // Clear all button
  clearAllBtn.addEventListener('click', () => {
    if (!confirm('Clear ALL tasks? This cannot be undone.')) return;
    localStorage.removeItem(LS_KEY);
    setEditingId(null);
    render();
  });

  // When page loads: initialize and restore editing state (if any)
  function init() {
    // ensure empty message toggled
    const todos = loadTodos();
    if (!todos.length) {
      emptyMsg.classList.remove('hidden');
    } else {
      emptyMsg.classList.add('hidden');
    }

    render();

    // if sessionStorage indicates editing id, prefill form and highlight
    const editingId = getEditingId();
    if (editingId) {
      const t = todos.find(x => String(x.id) === String(editingId));
      if (t) {
        descIn.value = t.description;
        prioIn.value = t.priority;
      } else {
        setEditingId(null);
      }
    }
    refreshEditIndicator();
  }

  // expose a small API on window for debugging (optional)
  window._todoApp = {
    loadTodos,
    saveTodos,
    render,
    getEditingId,
    setEditingId
  };

  init();
})();
