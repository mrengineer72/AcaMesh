import { supabase } from "./supabase-client.js";

const list = document.querySelector("#workspaceList");
const empty = document.querySelector("#workspaceEmpty");

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function render(workspaces) {
  list.innerHTML = workspaces.map((workspace) => `
    <article class="workspace-list-card">
      <div>
        <span class="workspace-status">${workspace.visibility === "shared" ? "SHARED WORKSPACE" : "PRIVATE WORKSPACE"}</span>
        <h3>${escapeHtml(workspace.name)}</h3>
        <p>${escapeHtml(workspace.research_question || workspace.question || "No research question added yet.")}</p>
      </div>
      <div class="workspace-card-actions">
        <a class="workspace-button" href="workspaces.html?workspace=${encodeURIComponent(workspace.id)}">Open workspace →</a>
        <button class="delete-workspace" type="button" data-workspace-id="${escapeHtml(workspace.id)}">Delete</button>
      </div>
    </article>
  `).join("");
  empty.hidden = workspaces.length > 0;

  list.querySelectorAll(".delete-workspace").forEach((button) => {
    button.addEventListener("click", async () => {
      const id = button.dataset.workspaceId;
      if (!window.confirm("Delete this workspace and its local project data?")) return;

      if (userData.user) {
        await supabase.from("workspaces").delete().eq("id", id).eq("owner_id", userData.user.id);
      }

      workspaces = workspaces.filter((workspace) => workspace.id !== id);
      localStorage.setItem("acamesh-workspaces", JSON.stringify(workspaces));
      localStorage.removeItem(`acamesh-collaborators-${id}`);
      localStorage.removeItem(`acamesh-tasks-${id}`);
      render(workspaces);
    });
  });
}

const { data: userData } = await supabase.auth.getUser();
let workspaces = [];

if (userData.user) {
  const { data } = await supabase
    .from("workspaces")
    .select("id,name,research_question,visibility,created_at")
    .order("created_at", { ascending: false });
  workspaces = data || [];
}

if (!workspaces.length) {
  workspaces = JSON.parse(localStorage.getItem("acamesh-workspaces") || "[]");
}

render(workspaces);
