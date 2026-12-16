const libraryKey = "acamesh-library";
const matrixKey = "acamesh-literature-matrix";
const citationStyleKey = "acamesh-citation-style";
const statuses = ["To read", "Reading", "Completed"];

const matrixBody = document.querySelector("#matrixBody");
const matrixEmpty = document.querySelector("#matrixEmpty");
const matrixTableWrap = document.querySelector("#matrixTableWrap");
const statusSummary = document.querySelector("#matrixStatusSummary");
const citationStyle = document.querySelector("#citationStyle");
const saveMatrixButton = document.querySelector("#saveMatrix");
const exportBackupButton = document.querySelector("#exportBackup");
const importBackupInput = document.querySelector("#importBackup");
const matrixSaveStatus = document.querySelector("#matrixSaveStatus");
const i18n = window.AcaMeshI18n;
const text = (key, fallback) => i18n?.t(key, fallback) || fallback;
const statusLabels = {
  "To read": ["toRead", "To read"],
  Reading: ["reading", "Reading"],
  Completed: ["completed", "Completed"]
};

function statusText(status) {
  const [key, fallback] = statusLabels[status] || statusLabels["To read"];
  return text(key, fallback);
}

function fieldPlaceholder(field) {
  const placeholders = {
    question: ["addResearchQuestion", "Add a research question"],
    method: ["addMethod", "Add method"],
    findings: ["addFindings", "Add findings"],
    notes: ["addNotes", "Add notes"]
  };
  const [key, fallback] = placeholders[field] || ["addNotes", `Add ${field}`];
  return text(key, fallback);
}

const readJson = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
};

const writeMatrix = (value) => localStorage.setItem(matrixKey, JSON.stringify(value));

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showSaveStatus(message, isError = false) {
  if (!matrixSaveStatus) return;
  matrixSaveStatus.textContent = message;
  matrixSaveStatus.classList.toggle("is-error", isError);
}

function getCitation(item, style) {
  const sourceId = String(item.id || "");
  const isDoi = /^10\.\d{4,9}\/\S+$/i.test(sourceId);
  const sourceUrl = isDoi ? `https://doi.org/${sourceId}` : "";
  const summary = String(item.summary || "");
  const yearMatch = summary.match(/\b(19|20)\d{2}\b/);
  const year = yearMatch ? yearMatch[0] : "n.d.";
  const authors = summary.replace(/\s*[·|•]\s*(19|20)\d{2}\b.*$/i, "").trim() || "AcaMesh";
  const title = String(item.title || "Untitled source");

  if (!isDoi) return `${title}. AcaMesh Research Library.`;
  if (style === "MLA 9") return `${authors}. “${title}.” ${year}, ${sourceUrl}`;
  if (style === "Chicago 17") return `${authors}. “${title}.” ${year}. ${sourceUrl}`;
  if (style === "Harvard") return `${authors} (${year}) ${title}. Available at: ${sourceUrl}`;
  if (style === "Vancouver") return `${authors}. ${title}. ${year}. ${sourceUrl}`;
  if (style === "IEEE") return `${authors}, “${title},” ${year}. [Online]. Available: ${sourceUrl}`;
  if (style === "AMA") return `${authors}. ${title}. Published ${year}. Accessed ${new Date().getFullYear()}. ${sourceUrl}`;
  if (style === "ACS") return `${authors}. ${title}. ${year}. ${sourceUrl}`;
  if (style === "Nature") return `${authors}. ${title} (${year}). ${sourceUrl}`;
  if (style === "Turabian") return `${authors}. “${title}.” ${year}. ${sourceUrl}`;
  if (style === "ISO 690") return `${authors}. ${title} [online]. ${year} [accessed ${new Date().toISOString().slice(0, 10)}]. Available at: ${sourceUrl}`;
  if (style === "OSCOLA") return `${authors}, ‘${title}’ (${year}) ${sourceUrl}`;
  return `${authors} (${year}). ${title}. ${sourceUrl}`;
}

function renderStatusSummary(library, savedMatrix) {
  if (!statusSummary) return;
  const total = library.length;
  const counts = statuses.reduce((result, status) => {
    result[status] = library.filter((item) => (savedMatrix[item.id]?.status || "To read") === status).length;
    return result;
  }, {});

  statusSummary.innerHTML = statuses.map((status) => {
    const count = counts[status];
    const percentage = total ? Math.round((count / total) * 100) : 0;
    return `
      <article class="matrix-status-card status-${status.toLowerCase().replaceAll(" ", "-")}">
        <div class="matrix-status-card-heading">
          <strong>${escapeHtml(statusText(status))}</strong>
          <span>${count} ${count === 1 ? text("source", "source") : text("sources", "sources")}</span>
        </div>
        <div class="matrix-progress-bar" aria-label="${percentage}% ${escapeHtml(statusText(status))}">
          <span style="width: ${percentage}%"></span>
        </div>
        <small>${percentage}% ${text("ofMatrix", "of your matrix")}</small>
      </article>
    `;
  }).join("");
}

function updateRow(id, field, value) {
  const matrix = readJson(matrixKey, {});
  matrix[id] = { ...(matrix[id] || {}), [field]: value };
  writeMatrix(matrix);
  return matrix;
}

function renderMatrix() {
  const library = readJson(libraryKey, []);
  const savedMatrix = readJson(matrixKey, {});
  const selectedStyle = citationStyle?.value || localStorage.getItem(citationStyleKey) || "APA 7";

  if (citationStyle) citationStyle.value = selectedStyle;
  matrixEmpty.hidden = library.length > 0;
  matrixTableWrap.hidden = library.length === 0;
  renderStatusSummary(library, savedMatrix);
  if (!library.length) {
    matrixBody.innerHTML = "";
    return;
  }

  matrixBody.innerHTML = library.map((item) => {
    const row = savedMatrix[item.id] || {};
    const status = statuses.includes(row.status) ? row.status : "To read";
    const citation = getCitation(item, selectedStyle);
    return `
      <tr data-matrix-id="${escapeHtml(item.id)}">
        <td class="matrix-source">
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.summary || item.type || text("savedSource", "Saved source"))}</span>
          <a href="research-entry.html?item=${encodeURIComponent(item.id)}">${escapeHtml(text("openEntry", "Open entry →"))}</a>
        </td>
        <td>
          <select class="matrix-status" data-field="status" aria-label="${escapeHtml(text("readingStatusFor", "Reading status for"))} ${escapeHtml(item.title)}">
            ${statuses.map((option) => `<option value="${escapeHtml(option)}" ${option === status ? "selected" : ""}>${escapeHtml(statusText(option))}</option>`).join("")}
          </select>
        </td>
        ${["question", "method", "findings", "notes"].map((field) => `
          <td><textarea data-field="${field}" rows="4" placeholder="${escapeHtml(fieldPlaceholder(field))}">${escapeHtml(row[field] || "")}</textarea></td>
        `).join("")}
        <td class="citation-cell">
          <p>${escapeHtml(citation)}</p>
          <button type="button" class="text-button copy-citation" data-citation="${escapeHtml(citation)}">${escapeHtml(text("copyCitation", "Copy citation"))}</button>
        </td>
        <td><button type="button" class="delete-matrix-row" data-delete-id="${escapeHtml(item.id)}">${escapeHtml(text("remove", "Remove"))}</button></td>
      </tr>
    `;
  }).join("");

  matrixBody.querySelectorAll("[data-field]").forEach((control) => {
    control.addEventListener("change", () => {
      const row = control.closest("tr");
      updateRow(row.dataset.matrixId, control.dataset.field, control.value);
      if (control.dataset.field === "status") renderMatrix();
      showSaveStatus(text("changesSaved", "Changes saved in this browser."));
    });
  });

  matrixBody.querySelectorAll("textarea[data-field]").forEach((control) => {
    control.addEventListener("blur", () => control.dispatchEvent(new Event("change")));
  });

  matrixBody.querySelectorAll(".copy-citation").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.citation);
        button.textContent = text("copied", "Copied ✓");
      } catch {
        showSaveStatus(text("copyFailed", "Copy failed. Select the citation text manually."), true);
      }
    });
  });

  matrixBody.querySelectorAll("[data-delete-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.deleteId;
      const library = readJson(libraryKey, []).filter((item) => item.id !== id);
      const matrix = readJson(matrixKey, {});
      delete matrix[id];
      localStorage.setItem(libraryKey, JSON.stringify(library));
      writeMatrix(matrix);
      renderMatrix();
      showSaveStatus(text("sourceRemoved", "Source removed from the matrix."));
    });
  });
}

citationStyle?.addEventListener("change", () => {
  localStorage.setItem(citationStyleKey, citationStyle.value);
  renderMatrix();
  showSaveStatus(`${citationStyle.value} ${text("citationsSelected", "citations selected.")}`);
});

saveMatrixButton?.addEventListener("click", () => {
  writeMatrix(readJson(matrixKey, {}));
  localStorage.setItem(citationStyleKey, citationStyle?.value || "APA 7");
  showSaveStatus(text("matrixSaved", "Literature Matrix saved."));
});

exportBackupButton?.addEventListener("click", () => {
  const backup = {
    app: "AcaMesh",
    version: 1,
    exportedAt: new Date().toISOString(),
    library: readJson(libraryKey, []),
    matrix: readJson(matrixKey, {}),
    citationStyle: citationStyle?.value || "APA 7"
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `acamesh-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
  showSaveStatus(text("backupDownloaded", "Backup downloaded."));
});

importBackupInput?.addEventListener("change", () => {
  const [file] = importBackupInput.files || [];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const backup = JSON.parse(reader.result);
      if (!Array.isArray(backup.library) || !backup.matrix || typeof backup.matrix !== "object") {
        throw new Error(text("invalidBackup", "Invalid backup format."));
      }
      localStorage.setItem(libraryKey, JSON.stringify(backup.library));
      writeMatrix(backup.matrix);
      localStorage.setItem(citationStyleKey, backup.citationStyle || "APA 7");
      renderMatrix();
      showSaveStatus(text("backupRestored", "Backup restored successfully."));
    } catch {
      showSaveStatus(text("invalidBackup", "This file is not a valid AcaMesh backup."), true);
    } finally {
      importBackupInput.value = "";
    }
  };
  reader.readAsText(file);
});

renderMatrix();
window.addEventListener("acamesh:languagechange", renderMatrix);
