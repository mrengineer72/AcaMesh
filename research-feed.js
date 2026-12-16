import { supabase } from "./supabase-client.js";

const approvedResearch = document.querySelector("#approvedResearch");
const approvedResearchEmpty = document.querySelector("#approvedResearchEmpty");
const i18n = window.AcaMeshI18n;
const text = (key, fallback) => i18n?.t(key, fallback) || fallback;

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

async function renderApprovedResearch() {
  if (!approvedResearch) return;
  const { data, error } = await supabase
    .from("research_submissions")
    .select("id,title,doi,source_url,open_access_url,abstract,created_at,reviewed_at")
    .eq("status", "approved")
    .order("reviewed_at", { ascending: false });

  if (error || !data?.length) {
    if (approvedResearchEmpty) {
      approvedResearchEmpty.hidden = false;
      approvedResearchEmpty.textContent = text("approvedEmpty", "Approved community sources will appear here.");
    }
    return;
  }
  approvedResearchEmpty.hidden = true;
  approvedResearch.innerHTML = data.map((item) => `
    <article class="research-card">
        <small>${escapeHtml(text("approvedSource", "APPROVED SOURCE"))}</small>
      <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.abstract || text("openAccessSource", "Open-access research source."))}</p>
      <div class="article-meta">
        ${item.doi ? `<span>DOI: ${escapeHtml(item.doi)}</span>` : ""}
          <span>${escapeHtml(text("communityReviewed", "Community reviewed"))}</span>
      </div>
        ${safeUrl(item.open_access_url) ? `<a href="${escapeHtml(safeUrl(item.open_access_url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(text("readOpenAccess", "Read open access →"))}</a>` : item.doi ? `<a href="https://doi.org/${encodeURIComponent(item.doi)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text("openDoi", "Open DOI →"))}</a>` : ""}
    </article>
  `).join("");
}

renderApprovedResearch();
window.addEventListener("acamesh:languagechange", renderApprovedResearch);
