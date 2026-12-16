const libraryKey = "acamesh-library";
const workspaceId = new URLSearchParams(window.location.search).get("workspace") || "default";
const collaboratorsKey = `acamesh-collaborators-${workspaceId}`;
const tasksKey = `acamesh-tasks-${workspaceId}`;
const i18n = window.AcaMeshI18n;
const text = (key, fallback) => i18n?.t(key, fallback) || fallback;

const read = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

const doiForm = document.querySelector("#doiForm");
const doiInput = document.querySelector("#doiInput");
const doiResult = document.querySelector("#doiResult");

doiForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const raw = doiInput.value.trim();
  const match = raw.match(/10\.\d{4,9}\/[\S]+/i);

  if (!match) {
    doiResult.textContent = text("invalidDoi", "Enter a valid DOI, for example 10.1038/s41586-020-2649-2.");
    return;
  }

  const doi = match[0].replace(/[.,;]+$/, "");
  doiResult.textContent = text("searchingDoi", "Searching the DOI record…");

  try {
    const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
    if (!response.ok) throw new Error(text("doiNotFound", "DOI record not found."));
    const { message } = await response.json();
    const title = message.title?.[0] || text("untitledSource", "Untitled source");
    const authors = (message.author || [])
      .map((author) => `${author.given || ""} ${author.family || ""}`.trim())
      .join(", ");
    const authorLabel = authors || text("authorUnavailable", "Author unavailable");
    const year = message.published?.["date-parts"]?.[0]?.[0] || text("yearUnavailable", "Year unavailable");

    doiResult.innerHTML = `
      <strong>${escapeHtml(title)}</strong>
      <span>${escapeHtml(authorLabel)} · ${escapeHtml(year)}</span>
      <a href="https://doi.org/${encodeURIComponent(doi)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text("openDoi", "Open DOI record ↗"))}</a>
      <button type="button" class="text-button" id="saveDoi">${escapeHtml(text("saveToLibrary", "Save to Library"))}</button>
    `;

    document.querySelector("#saveDoi").addEventListener("click", () => {
      const library = read(libraryKey);
      if (!library.some((item) => item.id === doi)) {
        library.push({
          id: doi,
          type: "DOI SOURCE",
          title,
          summary: `${authorLabel} · ${year}`
        });
        write(libraryKey, library);
      }
      document.querySelector("#saveDoi").textContent = text("savedToLibrary", "Saved to Library ✓");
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
    ? collaborators.map((email) => `<span class="tool-chip">${escapeHtml(email)}</span>`).join("")
    : `<span class="tool-muted">${escapeHtml(text("noCollaborators", "No collaborators added yet."))}</span>`;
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
        <span>${escapeHtml(task.text)}</span>
        <button type="button" class="delete-task" data-delete-task-index="${index}">${escapeHtml(text("deleteTask", "Delete"))}</button>
      </div>
    `).join("")
    : `<span class="tool-muted">${escapeHtml(text("noTasks", "No tasks added yet."))}</span>`;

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

window.addEventListener("acamesh:languagechange", () => {
  renderCollaborators();
  renderTasks();
});
