const STORAGE_KEY = "taskflow_tasks_v2";

const taskForm = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");
const taskTemplate = document.getElementById("taskTemplate");
const clearAllBtn = document.getElementById("clearAllBtn");
const clearDoneBtn = document.getElementById("clearDoneBtn");
const taskSummary = document.getElementById("taskSummary");
const totalCount = document.getElementById("totalCount");
const progressCount = document.getElementById("progressCount");
const doneCount = document.getElementById("doneCount");
const overdueCount = document.getElementById("overdueCount");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const priorityFilter = document.getElementById("priorityFilter");
const sortFilter = document.getElementById("sortFilter");
const formTitle = document.getElementById("formTitle");
const formHint = document.getElementById("formHint");
const submitBtn = document.getElementById("submitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const editTaskId = document.getElementById("editTaskId");
const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const priorityInput = document.getElementById("priority");
const deadlineInput = document.getElementById("deadline");

let tasks = loadTasks();

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function priorityWeight(priority) {
  if (priority === "Высокий") return 0;
  if (priority === "Средний") return 1;
  return 2;
}

function isOverdue(task) {
  if (task.status === "Готово") return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(task.deadline) < today;
}

function createTask(formData) {
  return {
    id: Date.now(),
    title: formData.get("title").trim(),
    description: formData.get("description").trim(),
    priority: formData.get("priority"),
    deadline: formData.get("deadline"),
    status: "Новая",
    createdAt: Date.now(),
  };
}

function getPriorityClass(priority) {
  if (priority === "Высокий") return "priority-high";
  if (priority === "Средний") return "priority-medium";
  return "priority-low";
}

function getStatusClass(status) {
  if (status === "Готово") return "status-done";
  if (status === "В работе") return "status-progress";
  return "status-new";
}

function renderStats() {
  totalCount.textContent = tasks.length;
  progressCount.textContent = tasks.filter((task) => task.status === "В работе").length;
  doneCount.textContent = tasks.filter((task) => task.status === "Готово").length;
  overdueCount.textContent = tasks.filter((task) => isOverdue(task)).length;
}

function getFilteredTasks() {
  const query = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;
  const priority = priorityFilter.value;
  const sortMode = sortFilter.value;

  let filtered = tasks.filter((task) => {
    const matchesQuery =
      !query ||
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query);

    const matchesStatus = status === "Все" || task.status === status;
    const matchesPriority = priority === "Все" || task.priority === priority;

    return matchesQuery && matchesStatus && matchesPriority;
  });

  filtered = filtered.sort((a, b) => {
    if (sortMode === "deadline") {
      return new Date(a.deadline) - new Date(b.deadline);
    }

    if (sortMode === "priority") {
      return priorityWeight(a.priority) - priorityWeight(b.priority);
    }

    return (b.createdAt || b.id) - (a.createdAt || a.id);
  });

  return filtered;
}

function renderSummary(visibleTasks) {
  if (!tasks.length) {
    taskSummary.textContent = "Пока задач нет.";
    return;
  }

  if (!visibleTasks.length) {
    taskSummary.textContent = "По выбранным фильтрам ничего не найдено.";
    return;
  }

  taskSummary.textContent = `Показано задач: ${visibleTasks.length} из ${tasks.length}.`;
}

function renderEmptyState(text) {
  taskList.innerHTML = `
    <div class="empty-state">
      <h3>${text}</h3>
      <p>Попробуй изменить фильтры или добавить новую задачу.</p>
    </div>
  `;
}

function startEdit(task) {
  editTaskId.value = String(task.id);
  titleInput.value = task.title;
  descriptionInput.value = task.description;
  priorityInput.value = task.priority;
  deadlineInput.value = task.deadline;
  formTitle.textContent = "Редактирование задачи";
  formHint.textContent = `Сейчас редактируется задача ID ${task.id}.`;
  submitBtn.textContent = "Сохранить изменения";
  cancelEditBtn.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetFormState() {
  taskForm.reset();
  editTaskId.value = "";
  priorityInput.value = "Средний";
  formTitle.textContent = "Новая задача";
  formHint.textContent = "Заполни форму, и задача сразу появится в списке.";
  submitBtn.textContent = "Добавить задачу";
  cancelEditBtn.classList.add("hidden");
}

function renderTasks() {
  const visibleTasks = getFilteredTasks();
  renderStats();
  renderSummary(visibleTasks);

  if (!tasks.length) {
    renderEmptyState("Список пока пуст");
    return;
  }

  if (!visibleTasks.length) {
    renderEmptyState("Нет задач по текущему фильтру");
    return;
  }

  taskList.innerHTML = "";

  visibleTasks.forEach((task) => {
    const fragment = taskTemplate.content.cloneNode(true);
    const card = fragment.querySelector(".task-card");
    const idNode = fragment.querySelector(".task-id");
    const titleNode = fragment.querySelector(".task-title");
    const descriptionNode = fragment.querySelector(".task-description");
    const priorityNode = fragment.querySelector(".priority-badge");
    const deadlineNode = fragment.querySelector(".deadline-chip");
    const statusNode = fragment.querySelector(".status-chip");
    const statusSelect = fragment.querySelector(".status-select");
    const editBtn = fragment.querySelector(".edit-btn");
    const deleteBtn = fragment.querySelector(".delete-btn");

    const overdue = isOverdue(task);

    idNode.textContent = `ID ${task.id}`;
    titleNode.textContent = task.title;
    descriptionNode.textContent = task.description;
    priorityNode.textContent = task.priority;
    deadlineNode.textContent = overdue ? `Просрочено: ${task.deadline}` : `Дедлайн: ${task.deadline}`;
    statusNode.textContent = task.status;
    statusSelect.value = task.status;

    priorityNode.classList.add(getPriorityClass(task.priority));
    statusNode.classList.add(getStatusClass(task.status));

    if (overdue) {
      card.classList.add("overdue");
      deadlineNode.classList.add("overdue-chip");
    }

    statusSelect.addEventListener("change", (event) => {
      task.status = event.target.value;
      saveTasks();
      renderTasks();
    });

    editBtn.addEventListener("click", () => {
      startEdit(task);
    });

    deleteBtn.addEventListener("click", () => {
      tasks = tasks.filter((item) => item.id !== task.id);
      saveTasks();
      if (Number(editTaskId.value) === task.id) {
        resetFormState();
      }
      renderTasks();
    });

    taskList.appendChild(fragment);
  });
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(taskForm);
  const title = formData.get("title").trim();
  const description = formData.get("description").trim();
  const deadline = formData.get("deadline");

  if (!title || !description || !deadline) {
    return;
  }

  const existingId = Number(editTaskId.value);

  if (existingId) {
    tasks = tasks.map((task) =>
      task.id === existingId
        ? {
            ...task,
            title,
            description,
            priority: formData.get("priority"),
            deadline,
          }
        : task
    );
  } else {
    tasks.unshift(createTask(formData));
  }

  saveTasks();
  resetFormState();
  renderTasks();
});

cancelEditBtn.addEventListener("click", () => {
  resetFormState();
});

searchInput.addEventListener("input", renderTasks);
statusFilter.addEventListener("change", renderTasks);
priorityFilter.addEventListener("change", renderTasks);
sortFilter.addEventListener("change", renderTasks);

clearDoneBtn.addEventListener("click", () => {
  tasks = tasks.filter((task) => task.status !== "Готово");
  saveTasks();
  renderTasks();
});

clearAllBtn.addEventListener("click", () => {
  tasks = [];
  saveTasks();
  resetFormState();
  renderTasks();
});

renderTasks();
