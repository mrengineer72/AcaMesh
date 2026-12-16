import { supabase } from "./supabase-client.js";

const gate = document.querySelector("#adminGate");
const panel = document.querySelector("#adminPanel");
const list = document.querySelector("#submissionList");
const refreshButton = document.querySelector("#refreshSubmissions");
const statusFilter = document.querySelector("#submissionStatusFilter");
const submissionHeading = document.querySelector("#submissionHeading");
const supportPanel = document.querySelector("#supportAdminPanel");
const supportList = document.querySelector("#supportMessageList");
const refreshSupportButton = document.querySelector("#refreshSupport");
const supportStatusFilter = document.querySelector("#supportStatusFilter");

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

function showGate(message, isError = false) {
  gate.textContent = message;
  gate.classList.toggle("is-error", isError);
  gate.hidden = false;
  panel.hidden = true;
}

async function loadSubmissions() {
  const heading = {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
    all: "All"
  }[statusFilter?.value || "pending"] || "Pending";
  if (submissionHeading) submissionHeading.innerHTML = `${heading} <em>sources.</em>`;
  list.innerHTML = "<p class=\"tool-muted\">Loading submissions…</p>";
  let query = supabase
    .from("research_submissions")
    .select("*")
    .order("created_at", { ascending: false });
  if (statusFilter?.value && statusFilter.value !== "all") query = query.eq("status", statusFilter.value);
  const { data, error } = await query;

  if (error) {
    list.innerHTML = `<p class="form-note is-error">Could not load submissions: ${escapeHtml(error.message)}</p>`;
    return;
  }

  if (!data?.length) {
    list.innerHTML = "<p class=\"tool-muted\">No submissions yet.</p>";
    return;
  }

  list.innerHTML = data.map((submission) => `
    <article class="admin-submission-card" data-submission-id="${escapeHtml(submission.id)}">
      <div class="admin-submission-heading">
        <div>
          <small>${escapeHtml(submission.status.toUpperCase())}</small>
          <h3>${escapeHtml(submission.title)}</h3>
        </div>
        <time>${new Date(submission.created_at).toLocaleDateString()}</time>
      </div>
      <p>${escapeHtml(submission.abstract || "No note supplied.")}</p>
      <div class="admin-submission-links">
        ${submission.doi ? `<a href="https://doi.org/${encodeURIComponent(submission.doi)}" target="_blank" rel="noreferrer">DOI ↗</a>` : ""}
        ${safeUrl(submission.open_access_url) ? `<a href="${escapeHtml(safeUrl(submission.open_access_url))}" target="_blank" rel="noreferrer">Open-access link ↗</a>` : ""}
      </div>
      <textarea class="admin-review-note" rows="3" placeholder="Optional reviewer note">${escapeHtml(submission.reviewer_note || "")}</textarea>
      <div class="admin-submission-actions">
        <button type="button" class="approve-submission" data-status="approved">Approve</button>
        <button type="button" class="reject-submission" data-status="rejected">Reject</button>
        <button type="button" class="delete-submission" data-delete-submission>Delete</button>
      </div>
    </article>
  `).join("");

  list.querySelectorAll("[data-status]").forEach((button) => {
    button.addEventListener("click", async () => {
      const card = button.closest("[data-submission-id]");
      const { data: sessionData } = await supabase.auth.getSession();
      const { error } = await supabase
        .from("research_submissions")
        .update({
          status: button.dataset.status,
          reviewer_note: card.querySelector(".admin-review-note").value.trim(),
          reviewed_by: sessionData.session?.user?.id || null,
          reviewed_at: new Date().toISOString()
        })
        .eq("id", card.dataset.submissionId);
      if (error) {
        button.textContent = "Failed";
        return;
      }
      await loadSubmissions();
    });
  });

  list.querySelectorAll("[data-delete-submission]").forEach((button) => {
    button.addEventListener("click", async () => {
      const card = button.closest("[data-submission-id]");
      if (!window.confirm("Delete this submission permanently?")) return;
      const { error } = await supabase.from("research_submissions").delete().eq("id", card.dataset.submissionId);
      if (!error) await loadSubmissions();
    });
  });
}

async function loadSupportMessages() {
  if (!supportList) return;
  supportList.innerHTML = "<p class=\"tool-muted\">Loading support messages…</p>";
  let query = supabase
    .from("support_messages")
    .select("*")
    .order("created_at", { ascending: false });
  if (supportStatusFilter?.value && supportStatusFilter.value !== "all") {
    query = query.eq("status", supportStatusFilter.value);
  }
  const { data, error } = await query;

  if (error) {
    supportList.innerHTML = `<p class="form-note is-error">Could not load support messages: ${escapeHtml(error.message)}</p>`;
    return;
  }

  if (!data?.length) {
    supportList.innerHTML = "<p class=\"tool-muted\">No support messages yet.</p>";
    return;
  }

  supportList.innerHTML = data.map((message) => `
    <article class="admin-submission-card" data-support-id="${escapeHtml(message.id)}">
      <div class="admin-submission-heading">
        <div>
          <small>${escapeHtml(message.status.replace("_", " ").toUpperCase())}</small>
          <h3>${escapeHtml(message.subject)}</h3>
          <p class="support-sender">${escapeHtml(message.name)} · <a href="mailto:${escapeHtml(message.email)}">${escapeHtml(message.email)}</a></p>
        </div>
        <time>${new Date(message.created_at).toLocaleDateString()}</time>
      </div>
      <p class="support-message-body">${escapeHtml(message.message)}</p>
      <textarea class="admin-review-note" rows="3" placeholder="Optional admin note">${escapeHtml(message.admin_note || "")}</textarea>
      <div class="admin-submission-actions">
        <button type="button" class="support-progress" data-support-status="in_progress">Mark in progress</button>
        <button type="button" class="approve-submission" data-support-status="resolved">Mark resolved</button>
        <button type="button" class="delete-submission" data-delete-support>Delete</button>
      </div>
    </article>
  `).join("");

  supportList.querySelectorAll("[data-support-status]").forEach((button) => {
    button.addEventListener("click", async () => {
      const card = button.closest("[data-support-id]");
      const { error: updateError } = await supabase
        .from("support_messages")
        .update({
          status: button.dataset.supportStatus,
          admin_note: card.querySelector(".admin-review-note").value.trim(),
          updated_at: new Date().toISOString()
        })
        .eq("id", card.dataset.supportId);
      if (updateError) {
        button.textContent = "Failed";
        return;
      }
      await loadSupportMessages();
    });
  });

  supportList.querySelectorAll("[data-delete-support]").forEach((button) => {
    button.addEventListener("click", async () => {
      const card = button.closest("[data-support-id]");
      if (!window.confirm("Delete this support message permanently?")) return;
      const { error: deleteError } = await supabase
        .from("support_messages")
        .delete()
        .eq("id", card.dataset.supportId);
      if (!deleteError) await loadSupportMessages();
    });
  });
}

async function initialise() {
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session?.user) {
    showGate("Please log in with the admin account first.", true);
    return;
  }

  const { data: isAdmin, error } = await supabase.rpc("is_site_admin");
  if (error || !isAdmin) {
    showGate("This account does not have admin access.", true);
    return;
  }

  gate.hidden = true;
  panel.hidden = false;
  if (supportPanel) supportPanel.hidden = false;
  await loadSubmissions();
  await loadSupportMessages();
}

refreshButton?.addEventListener("click", loadSubmissions);
statusFilter?.addEventListener("change", loadSubmissions);
refreshSupportButton?.addEventListener("click", loadSupportMessages);
supportStatusFilter?.addEventListener("change", loadSupportMessages);
initialise();
