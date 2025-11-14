/* ----------------------------
  Core data: courses object and helpers
---------------------------- */
let courses = {};
let activeCourseId = null;
let currentAddColumn = null;
let selectedTaskId = null;

function uid(prefix = "id") {
  return (
    prefix +
    "_" +
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 6)
  );
}

/* THEMES - pastel gradients */
const themes = {
  default: ["#a5b4fc", "#93c5fd", "#fde68a"],
  mint: ["#bbf7d0", "#99f6e4", "#bef264"],
  peach: ["#fed7aa", "#fecaca", "#fcd34d"],
  lavender: ["#e9d5ff", "#c4b5fd", "#fbcfe8"],
  sky: ["#bae6fd", "#a5f3fc", "#fef9c3"],
  rose: ["#fecdd3", "#fda4af", "#f9a8d4"],
  sand: ["#fde68a", "#fcd34d", "#fef3c7"],
};

function changeTheme(name) {
  const t = themes[name] || themes.default;
  document.documentElement.style.setProperty("--primary", t[0]);
  document.documentElement.style.setProperty("--secondary", t[1]);
  document.documentElement.style.setProperty("--accent", t[2]);
  document.documentElement.style.setProperty(
    "--bg-color",
    `linear-gradient(135deg, ${t[0]}, ${t[1]})`
  );
}

/* BACKGROUND UPLOAD/REMOVE (user-supplied image overrides gradient background) */
function handleBgUpload(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    document.body.style.backgroundImage = `url(${ev.target.result})`;
    document.body.style.backgroundSize = "cover";
    document.body.style.backgroundPosition = "center";
  };
  reader.readAsDataURL(file);
}
function removeBg() {
  document.body.style.backgroundImage = "";
}

/* ----------------------------
  Course management UI
---------------------------- */
function renderCourseButtons() {
  const container = document.getElementById("course-buttons");
  container.innerHTML = "";
  Object.keys(courses).forEach((id) => {
    const card = document.createElement("div");
    card.className = "course-card";
    const btn = document.createElement("button");
    btn.textContent = courses[id].name;
    btn.onclick = () => openBoard(id);
    card.appendChild(btn);

    const rename = document.createElement("button");
    rename.textContent = "✏️";
    rename.title = "Rename";
    rename.onclick = (ev) => {
      ev.stopPropagation();
      promptRenameSpecific(id);
    };
    card.appendChild(rename);

    const del = document.createElement("button");
    del.textContent = "🗑️";
    del.title = "Delete";
    del.onclick = (ev) => {
      ev.stopPropagation();
      promptDeleteSpecific(id);
    };
    card.appendChild(del);

    container.appendChild(card);
  });
}

function addCourse() {
  const name = prompt("Enter course name:");
  if (!name) return;
  const id = uid("course");
  courses[id] = { name, tasks: [] };
  renderCourseButtons();
}

function promptRenameSpecific(id) {
  const newName = prompt("Enter new name:", courses[id].name);
  if (newName) {
    courses[id].name = newName;
    renderCourseButtons();
    const board = document.getElementById(id);
    if (board) board.querySelector("h2").textContent = `${newName} Task Board`;
  }
}
function renameCourse() {
  const name = prompt("Enter exact course name to rename:");
  if (!name) return;
  const id = Object.keys(courses).find((k) => courses[k].name === name);
  if (!id) return alert("Course not found.");
  promptRenameSpecific(id);
}

function promptDeleteSpecific(id) {
  if (confirm(`Delete course "${courses[id].name}" and its board?`)) {
    const board = document.getElementById(id);
    if (board) board.remove();
    delete courses[id];
    renderCourseButtons();
    if (activeCourseId === id) goBackToMain();
  }
}
function deleteCourse() {
  const name = prompt("Enter exact course name to delete:");
  if (!name) return;
  const id = Object.keys(courses).find((k) => courses[k].name === name);
  if (!id) return alert("Course not found.");
  promptDeleteSpecific(id);
}

/* ----------------------------
  Open board (full-page view)
---------------------------- */
function openBoard(courseId) {
  activeCourseId = courseId;
  document.getElementById("main-menu").style.display = "none";

  let board = document.getElementById(courseId);
  if (!board) {
    board = document.createElement("div");
    board.id = courseId;
    board.className = "kanban-board";
    board.innerHTML = `
      <div class="board-top">
        <div style="display:flex;align-items:center;gap:10px;">
          <button class="back-btn" onclick="goBackToMain()">← Back</button>
          <h2 style="margin:0">${escapeHtml(
            courses[courseId].name
          )} Task Board</h2>
        </div>
        <div class="board-actions">
          <button class="control-btn" onclick="openAddPopup('${courseId}_todo')">+ Add Task</button>
         
        </div>
      </div>
      <div class="kanban">
        <div class="column" id="${courseId}_todo" ondragover="allowDrop(event)" ondrop="drop(event,'${courseId}_todo')">
          <h3>To-do</h3>
        </div>
        <div class="column" id="${courseId}_progress" ondragover="allowDrop(event)" ondrop="drop(event,'${courseId}_progress')">
          <h3>In Progress</h3>
        </div>
        <div class="column" id="${courseId}_done" ondragover="allowDrop(event)" ondrop="drop(event,'${courseId}_done')">
          <h3>Done</h3>
        </div>
      </div>
    `;
    document.body.appendChild(board);
  }
  // show only this board
  document
    .querySelectorAll(".kanban-board")
    .forEach((b) => (b.style.display = "none"));
  board.style.display = "block";
}

/* Back to main */
function goBackToMain() {
  document
    .querySelectorAll(".kanban-board")
    .forEach((b) => (b.style.display = "none"));
  document.getElementById("main-menu").style.display = "block";
  activeCourseId = null;
}

/* ----------------------------
  Add Task flow
---------------------------- */
function openAddPopup(columnFullId) {
  currentAddColumn = columnFullId;
  document.getElementById("input-task-name").value = "";
  document.getElementById("input-task-type").value = "Individual";
  document.getElementById("input-priority").value = "Medium";
  document.getElementById("input-date-given").value = "";
  document.getElementById("input-deadline").value = "";
  document.getElementById("input-notes").value = "";
  document.getElementById("addTaskOverlay").style.display = "flex";
}
function closeAddPopup() {
  document.getElementById("addTaskOverlay").style.display = "none";
}

function confirmAddTask() {
  const name = document.getElementById("input-task-name").value.trim();
  if (!name) {
    alert("Task name required");
    return;
  }
  const type = document.getElementById("input-task-type").value;
  const priority = document.getElementById("input-priority").value;
  const given = document.getElementById("input-date-given").value;
  const deadline = document.getElementById("input-deadline").value;
  const notes = document.getElementById("input-notes").value;
  const id = uid("task");

  const taskEl = document.createElement("div");
  taskEl.className = "task";
  taskEl.draggable = true;
  taskEl.id = id;
  taskEl.dataset.name = name;
  taskEl.dataset.type = type;
  taskEl.dataset.priority = priority;
  taskEl.dataset.given = given;
  taskEl.dataset.deadline = deadline;
  taskEl.dataset.notes = notes;

  taskEl.innerHTML = `${escapeHtml(name)}<br><small>${escapeHtml(
    type
  )} • ${escapeHtml(priority)} • Given ${escapeHtml(
    given || "N/A"
  )} • Due ${escapeHtml(deadline || "N/A")}</small>`;

  taskEl.addEventListener("click", (ev) => openViewPopup(ev.currentTarget.id));
  taskEl.addEventListener("dragstart", dragStart);
  taskEl.addEventListener("dragend", dragEnd);

  const col = document.getElementById(currentAddColumn);
  if (!col) {
    alert("Column not found");
    closeAddPopup();
    return;
  }
  col.appendChild(taskEl);

  const courseId = currentAddColumn.split("_").slice(0, -1).join("_");
  if (courses[courseId]) courses[courseId].tasks.push(id);
  closeAddPopup();
}

/* ----------------------------
  Drag & Drop (move element by id)
---------------------------- */
function dragStart(ev) {
  ev.dataTransfer.setData("text/plain", ev.target.id);
  ev.currentTarget.classList.add("dragging");
}
function dragEnd(ev) {
  ev.currentTarget.classList.remove("dragging");
}
function allowDrop(ev) {
  ev.preventDefault();
}
function drop(ev, columnId) {
  ev.preventDefault();
  const id = ev.dataTransfer.getData("text/plain");
  if (!id) return;
  const el = document.getElementById(id);
  if (!el) return;
  const colEl = document.getElementById(columnId);
  if (!colEl) return;
  colEl.appendChild(el);
}

/* ----------------------------
  View/Edit task popup
---------------------------- */
function openViewPopup(taskId) {
  selectedTaskId = taskId;
  const el = document.getElementById(taskId);
  if (!el) return;
  document.getElementById("edit-task-name").value = el.dataset.name || "";
  document.getElementById("edit-task-type").value =
    el.dataset.type || "Individual";
  document.getElementById("edit-priority").value =
    el.dataset.priority || "Medium";
  document.getElementById("edit-date-given").value = el.dataset.given || "";
  document.getElementById("edit-deadline").value = el.dataset.deadline || "";
  document.getElementById("edit-notes").value = el.dataset.notes || "";
  document.getElementById("viewTaskOverlay").style.display = "flex";
}
function closeViewPopup() {
  document.getElementById("viewTaskOverlay").style.display = "none";
  selectedTaskId = null;
}

function saveTaskEdits() {
  if (!selectedTaskId) return;
  const el = document.getElementById(selectedTaskId);
  if (!el) return;
  const name = document.getElementById("edit-task-name").value.trim();
  if (!name) {
    alert("Task name required");
    return;
  }
  el.dataset.name = name;
  el.dataset.type = document.getElementById("edit-task-type").value;
  el.dataset.priority = document.getElementById("edit-priority").value;
  el.dataset.given = document.getElementById("edit-date-given").value;
  el.dataset.deadline = document.getElementById("edit-deadline").value;
  el.dataset.notes = document.getElementById("edit-notes").value;
  el.innerHTML = `${escapeHtml(el.dataset.name)}<br><small>${escapeHtml(
    el.dataset.type
  )} • ${escapeHtml(el.dataset.priority)} • Given ${escapeHtml(
    el.dataset.given || "N/A"
  )} • Due ${escapeHtml(el.dataset.deadline || "N/A")}</small>`;
  // rebind
  el.addEventListener("click", (ev) => openViewPopup(ev.currentTarget.id));
  el.addEventListener("dragstart", dragStart);
  el.addEventListener("dragend", dragEnd);
  closeViewPopup();
}

function deleteCurrentTask() {
  if (!selectedTaskId) return;
  const el = document.getElementById(selectedTaskId);
  if (!el) return;
  if (confirm("Delete this task?")) {
    el.remove();
    // remove from course tasks array (optional)
    if (activeCourseId && courses[activeCourseId])
      courses[activeCourseId].tasks = courses[activeCourseId].tasks.filter(
        (t) => t !== selectedTaskId
      );
    closeViewPopup();
  }
}

/* Helpers */
function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;");
}

/* Init sample & render */
function init() {
  renderCourseButtons();
  if (Object.keys(courses).length === 0) {
    const sampleId = uid("course");
    courses[sampleId] = { name: "Course Sample", tasks: [] };
    renderCourseButtons();
  }
  changeTheme("default");
}
init();
