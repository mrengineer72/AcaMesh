import { supabase } from "./supabase-client.js";

const form = document.querySelector("#inviteForm");
const workspaceSelect = document.querySelector("#inviteWorkspace");
const status = document.querySelector("#inviteStatus");
const inviteLink = document.querySelector("#inviteLink");
const collaboratorDirectory = document.querySelector("#collaboratorDirectory");
const collaboratorEmpty = document.querySelector("#collaboratorEmpty");

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showStatus(message, type = "info") {
  status.textContent = message;
  status.dataset.type = type;
  status.hidden = false;
}

const { data: userData } = await supabase.auth.getUser();
let workspaces = [];
let invitedPeople = [];

if (userData.user) {
  const { data } = await supabase
    .from("workspaces")
    .select("id,name")
    .eq("owner_id", userData.user.id)
    .order("created_at", { ascending: false });
  workspaces = data || [];

  const { data: invites } = await supabase
    .from("workspace_invites")
    .select("email,status,workspace_id")
    .eq("inviter_id", userData.user.id)
    .order("created_at", { ascending: false });
  invitedPeople = invites || [];
}

if (!workspaces.length) {
  workspaces = JSON.parse(localStorage.getItem("acamesh-workspaces") || "[]");
}

if (!invitedPeople.length) {
  invitedPeople = JSON.parse(localStorage.getItem("acamesh-collaborators-default") || "[]")
    .map((email) => ({ email, status: "local" }));
}

function renderDirectory() {
  if (!collaboratorDirectory) return;
  collaboratorDirectory.innerHTML = invitedPeople.map((person) => `
    <article class="profile-row">
      <div class="profile-avatar avatar-blue">${escapeHtml(person.email.slice(0, 2).toUpperCase())}</div>
      <div class="profile-info">
        <h3>${escapeHtml(person.email)}</h3>
        <p>Workspace collaborator</p>
        <span>${person.status === "accepted" ? "Member" : "Invitation pending"}</span>
      </div>
    </article>
  `).join("");
  collaboratorEmpty.hidden = invitedPeople.length > 0;
}

workspaces.forEach((workspace) => {
  const option = document.createElement("option");
  option.value = workspace.id;
  option.textContent = workspace.name;
  workspaceSelect.appendChild(option);
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!userData.user) {
    window.location.href = "login.html";
    return;
  }

  const email = document.querySelector("#inviteEmail").value.trim().toLowerCase();
  const workspaceId = workspaceSelect.value;
  let token = crypto.randomUUID();

  const { data, error } = await supabase
    .from("workspace_invites")
    .insert({ workspace_id: workspaceId, inviter_id: userData.user.id, email })
    .select("token")
    .single();

  if (!error && data?.token) token = data.token;

  if (error) {
    const localInvites = JSON.parse(localStorage.getItem("acamesh-collaborators-default") || "[]");
    if (!localInvites.includes(email)) {
      localInvites.push(email);
      localStorage.setItem("acamesh-collaborators-default", JSON.stringify(localInvites));
    }
  }

  const url = `${window.location.origin}/invite.html?token=${encodeURIComponent(token)}`;
  const subject = encodeURIComponent("AcaMesh workspace invitation");
  const body = encodeURIComponent(`You have been invited to join a research workspace on AcaMesh. Open this link to continue: ${url}`);

  inviteLink.href = `mailto:${email}?subject=${subject}&body=${body}`;
  inviteLink.textContent = "Open email app and send invitation →";
  inviteLink.hidden = false;
  if (!invitedPeople.some((person) => person.email === email)) {
    invitedPeople.unshift({ email, status: "pending" });
    renderDirectory();
  }
  showStatus(error ? "Invitation link created. Run supabase-schema.sql to enable cross-account acceptance." : "Invitation created. Send it from your email app.", error ? "info" : "success");
});

renderDirectory();
