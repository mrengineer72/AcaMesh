import { supabase } from "./supabase-client.js";

const form = document.querySelector("#workspaceForm");
const status = document.querySelector("#workspaceStatus");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = document.querySelector("#workspaceName").value.trim();
  const question = document.querySelector("#workspaceQuestion").value.trim();
  const visibility = document.querySelector("#workspaceVisibility").value;
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) {
    window.location.href = "login.html";
    return;
  }

  let workspace;
  const { data, error } = await supabase
    .from("workspaces")
    .insert({ owner_id: userData.user.id, name, research_question: question, visibility })
    .select()
    .single();

  if (!error) workspace = data;

  if (!workspace) {
    const workspaces = JSON.parse(localStorage.getItem("acamesh-workspaces") || "[]");
    workspace = { id: crypto.randomUUID(), name, question, visibility, createdAt: new Date().toISOString() };
    workspaces.push(workspace);
    localStorage.setItem("acamesh-workspaces", JSON.stringify(workspaces));
  }
  status.textContent = "Workspace created. Opening your workspace…";
  status.dataset.type = "success";
  status.hidden = false;
  window.setTimeout(() => {
    window.location.href = `workspaces.html?workspace=${encodeURIComponent(workspace.id)}`;
  }, 500);
});
