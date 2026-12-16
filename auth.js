import { supabase } from "./supabase-client.js";

const form = document.querySelector("#authForm");
const status = document.querySelector("#authStatus");
const isSignup = document.body.classList.contains("signup-page");
const inviteToken = new URLSearchParams(window.location.search).get("invite");
const i18n = window.AcaMeshI18n;
const text = (key, fallback) => i18n?.t(key, fallback) || fallback;

function showStatus(message, type = "info") {
  status.textContent = message;
  status.dataset.type = type;
  status.hidden = false;
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = form.querySelector("button[type=submit]");
  submitButton.disabled = true;
  showStatus(isSignup ? text("accountCreating", "Creating your account…") : text("signingIn", "Signing you in…"));

  const email = document.querySelector("#email").value.trim();
  const password = document.querySelector("#password").value;

  try {
    if (isSignup) {
      const fullName = document.querySelector("#name").value.trim();
      const gender = document.querySelector("#gender").value;
      const maritalStatus = document.querySelector("#maritalStatus").value;
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            gender,
            marital_status: maritalStatus
          },
          emailRedirectTo: `${window.location.origin}/login.html${inviteToken ? `?invite=${encodeURIComponent(inviteToken)}` : ""}`
        }
      });
      if (error) throw error;
      showStatus(text("accountCreated", "Account created. Check your email to confirm your account."), "success");
      form.reset();
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      window.location.href = inviteToken
        ? `invite.html?token=${encodeURIComponent(inviteToken)}`
        : "index.html";
    }
  } catch (error) {
    showStatus(error.message || text("genericError", "Something went wrong. Please try again."), "error");
  } finally {
    submitButton.disabled = false;
  }
});
