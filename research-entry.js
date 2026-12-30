import { supabase } from "./supabase-client.js";

const entries = {
  "climate-city": {
    type: "01 / RESEARCH NOTE",
    title: "Climate and city life",
    summary: "A reading path across climate justice, public health and urban design.",
    description: "This research path connects climate justice, public health and urban design through a focused set of sources and questions."
  },
  "city-adaptation": {
    type: "02 / OPEN QUESTION",
    title: "How can cities adapt better?",
    summary: "A discussion about resilient infrastructure, public space and community planning.",
    description: "Explore the relationship between resilient infrastructure, public space and the communities that use it."
  },
  "responsible-materials": {
    type: "04 / RESEARCH COLLECTION",
    title: "Responsible materials",
    summary: "A collection of sources about sustainable materials, engineering and future design.",
    description: "A source collection for comparing sustainable materials, engineering decisions and future-facing design practices."
  },
  "better-questions": {
    type: "05 / FIELD NOTE",
    title: "Designing better questions",
    summary: "A practical guide to turning a broad interest into a clear research question.",
    description: "Use this field note to move from a broad topic toward a focused, researchable question."
  },
  "legitimate-sources": {
    type: "06 / OPEN ACCESS",
    title: "Finding legitimate sources",
    summary: "A guide to DOI records, preprints and institutional repositories.",
    description: "Learn how to identify DOI records, preprints and trustworthy institutional repository links."
  }
};

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

const item = new URLSearchParams(window.location.search).get("item");
const savedItems = JSON.parse(localStorage.getItem("acamesh-library") || "[]");
const savedItem = savedItems.find((saved) => saved.id === item);
const entry = entries[item] || savedItem || entries["climate-city"];
const saveButton = document.querySelector("#saveEntry");
const status = document.querySelector("#entryStatus");
const trail = document.querySelector("#entryTrail");

document.title = `${entry.title} — AcaMesh`;
document.querySelector("#entryTitle").textContent = entry.title;
document.querySelector("#entrySummary").textContent = entry.summary;
document.querySelector("#entryType").textContent = entry.type;
document.querySelector("#entryDescription").textContent = entry.description;

const sourceHref = savedItem?.id?.startsWith("10.")
  ? `https://doi.org/${encodeURIComponent(savedItem.id)}`
  : "workspaces.html#doi-tool";
trail.innerHTML = `
  <p class="section-label">SOURCE TRAIL</p>
  <div class="source-trail-item">
    <strong>${savedItem?.id?.startsWith("10.") ? "DOI source" : "Source collection"}</strong>
    <span>${savedItem?.id?.startsWith("10.") ? escapeHtml(savedItem.id) : "Add DOI records, notes and open-access links to continue this path."}</span>
    <a href="${sourceHref}" ${savedItem?.id?.startsWith("10.") ? 'target="_blank" rel="noreferrer"' : ""}>
      ${savedItem?.id?.startsWith("10.") ? "Open DOI record ↗" : "Search a DOI →"}
    </a>
  </div>
  <div class="source-trail-item">
    <strong>Next step</strong>
    <span>Turn this source into a question, note or task in your workspace.</span>
    <a href="workspaces.html#clear-progress">Add a research task →</a>
  </div>
`;

if (savedItems.some((saved) => saved.id === item)) {
  saveButton.textContent = "Saved to library ✓";
  saveButton.disabled = true;
}

saveButton.addEventListener("click", async () => {
  const { data } = await supabase.auth.getSession();
  if (!data.session?.user) {
    window.location.href = "login.html";
    return;
  }

  const next = [...savedItems, { id: item, ...entry }];
  localStorage.setItem("acamesh-library", JSON.stringify(next));
  saveButton.textContent = "Saved to library ✓";
  saveButton.disabled = true;
  status.textContent = "This entry was added to your library.";
  status.classList.add("visible");
});
