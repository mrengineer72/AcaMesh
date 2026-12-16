const libraryKey = "acamesh-library";
const workspaceId = new URLSearchParams(window.location.search).get("workspace") || "default";
const collaboratorsKey = `acamesh-collaborators-${workspaceId}`;
const tasksKey = `acamesh-tasks-${workspaceId}`;

const read = (key) => JSON.parse(localStorage.getItem(key) || "[]");
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

const doiForm = document.querySelector("#doiForm");
const doiInput = document.querySelector("#doiInput");
const doiResult = document.querySelector("#doiResult");

doiForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const raw = doiInput.value.trim();
  const match = raw.match(/10\.\d{4,9}\/[\S]+/i);

  if (!match) {
    doiResult.textContent = "Enter a valid DOI, for example 10.1038/s41586-020-2649-2.";
    return;
  }

  const doi = match[0].replace(/[.,;]+$/, "");
  doiResult.textContent = "Searching the DOI record…";

  try {
    const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
    if (!response.ok) throw new Error("DOI record not found.");
    const { message } = await response.json();
    const title = message.title?.[0] || "Untitled source";
    const authors = (message.author || [])
      .map((author) => `${author.given || ""} ${author.family || ""}`.trim())
      .join(", ");
    const year = message.published?.["date-parts"]?.[0]?.[0] || "Year unavailable";

    doiResult.innerHTML = `
      <strong>${title}</strong>
      <span>${authors || "Author unavailable"} · ${year}</span>
      <a href="https://doi.org/${encodeURIComponent(doi)}" target="_blank" rel="noreferrer">Open DOI record ↗</a>
      <button type="button" class="text-button" id="saveDoi">Save to Library</button>
    `;

    document.querySelector("#saveDoi").addEventListener("click", () => {
      const library = read(libraryKey);
      if (!library.some((item) => item.id === doi)) {
        library.push({
          id: doi,
          type: "DOI SOURCE",
          title,
          summary: `${authors || "Author unavailable"} · ${year}`
        });
        write(libraryKey, library);
      }
      document.querySelector("#saveDoi").textContent = "Saved to Library ✓";
    });
  } catch (error) {
    doiResult.textContent = error.message || "The DOI search could not be completed.";
  }
});

const collaboratorList = document.querySelector("#collaboratorList");
const inviteForm = document.querySelector("#inviteForm");

function renderCollaborators() {
  if (!collaboratorList) return;
  const collaborators = read(collaboratorsKey);
  collaboratorList.innerHTML = collaborators.length
    ? collaborators.map((email) => `<span class="tool-chip">${email}</span>`).join("")
    : "<span class=\"tool-muted\">No collaborators added yet.</span>";
}

inviteForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const email = document.querySelector("#inviteEmail").value.trim();
  const collaborators = read(collaboratorsKey);
  if (!collaborators.includes(email)) collaborators.push(email);
  write(collaboratorsKey, collaborators);
  inviteForm.reset();
  renderCollaborators();
});

const taskList = document.querySelector("#taskList");
const taskForm = document.querySelector("#taskForm");

function renderTasks() {
  if (!taskList) return;
  const tasks = read(tasksKey);
  taskList.innerHTML = tasks.length
    ? tasks.map((task, index) => `
      <div class="task-row ${task.done ? "is-done" : ""}">
        <input type="checkbox" data-task-index="${index}" ${task.done ? "checked" : ""}>
        <span>${task.text}</span>
        <button type="button" class="delete-task" data-delete-task-index="${index}">Delete</button>
      </div>
    `).join("")
    : "<span class=\"tool-muted\">No tasks added yet.</span>";

  taskList.querySelectorAll("input[data-task-index]").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      const next = read(tasksKey);
      next[Number(checkbox.dataset.taskIndex)].done = checkbox.checked;
      write(tasksKey, next);
      renderTasks();
    });
  });

  taskList.querySelectorAll("button[data-delete-task-index]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = read(tasksKey);
      next.splice(Number(button.dataset.deleteTaskIndex), 1);
      write(tasksKey, next);
      renderTasks();
    });
  });
}

taskForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.querySelector("#taskInput");
  const tasks = read(tasksKey);
  tasks.push({ text: input.value.trim(), done: false });
  write(tasksKey, tasks);
  taskForm.reset();
  renderTasks();
});

renderCollaborators();
renderTasks();
