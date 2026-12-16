import { supabase } from "./supabase-client.js";

const token = new URLSearchParams(window.location.search).get("token");
const message = document.querySelector("#inviteMessage");
const action = document.querySelector("#inviteAction");

if (!token) {
  message.textContent = "This invitation link is incomplete.";
} else {
  const { data } = await supabase.auth.getSession();
  if (!data.session?.user) {
    message.textContent = "Create an account or log in with the invited institutional email to join this workspace.";
    action.href = `signup.html?invite=${encodeURIComponent(token)}`;
    action.textContent = "Create account →";
    action.hidden = false;
  } else {
    const { data: result, error } = await supabase.rpc("accept_workspace_invite", { invite_token: token });
    if (error) {
      message.textContent = error.message;
      action.href = "workspaces.html";
      action.textContent = "Open Workspaces →";
    } else {
      message.textContent = "You joined the workspace. Opening it now…";
      action.href = `workspaces.html?workspace=${encodeURIComponent(result)}`;
      action.textContent = "Open workspace →";
    }
    action.hidden = false;
  }
}
