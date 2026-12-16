const libraryGrid = document.querySelector("#libraryGrid");
const emptyLibrary = document.querySelector("#emptyLibrary");
const libraryKey = "acamesh-library";
const matrixKey = "acamesh-literature-matrix";
const i18n = window.AcaMeshI18n;
const text = (key, fallback) => i18n?.t(key, fallback) || fallback;

const readJson = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

let savedItems = readJson(libraryKey, []);

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderLibrary() {
  libraryGrid.innerHTML = "";
  emptyLibrary.hidden = savedItems.length > 0;
  const matrix = readJson(matrixKey, {});

  savedItems.forEach((item) => {
    const card = document.createElement("article");
    card.className = "research-card";
    const statusValue = matrix[item.id]?.status || "To read";
    const statusKeys = { "To read": ["toRead", "To read"], Reading: ["reading", "Reading"], Completed: ["completed", "Completed"] };
    const [statusKey, statusFallback] = statusKeys[statusValue] || ["toRead", "To read"];
    const status = text(statusKey, statusFallback);
    card.innerHTML = `
      <small>${escapeHtml(item.type || text("savedSource", "SAVED SOURCE"))}</small>
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.summary || text("savedSource", "Saved source"))}</p>
      <span class="library-status">${escapeHtml(status)}</span>
      <a href="research-entry.html?item=${encodeURIComponent(item.id)}">${escapeHtml(text("openEntry", "Open entry →"))}</a>
      <button type="button" class="delete-library-item" data-library-id="${escapeHtml(item.id)}">${escapeHtml(text("removeFromLibrary", "Remove from library"))}</button>
    `;
    libraryGrid.appendChild(card);
  });

  libraryGrid.querySelectorAll("[data-library-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.libraryId;
      savedItems = savedItems.filter((item) => item.id !== id);
      const matrix = readJson(matrixKey, {});
      delete matrix[id];
      localStorage.setItem(libraryKey, JSON.stringify(savedItems));
      localStorage.setItem(matrixKey, JSON.stringify(matrix));
      renderLibrary();
    });
  });
}

renderLibrary();
window.addEventListener("acamesh:languagechange", renderLibrary);
