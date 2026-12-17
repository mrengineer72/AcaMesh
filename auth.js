import { supabase } from "./supabase-client.js";

const form = document.querySelector("#authForm");
const status = document.querySelector("#authStatus");
const isSignup = document.body.classList.contains("signup-page");
const inviteToken = new URLSearchParams(window.location.search).get("invite");
const resetRequested = new URLSearchParams(window.location.search).get("reset") === "1";
const productionOrigin = "https://acamesh.com";
const i18n = window.AcaMeshI18n;
const text = (key, fallback) => i18n?.t(key, fallback) || fallback;

const resetPanel = document.querySelector("#passwordResetPanel");
const resetForm = document.querySelector("#passwordResetForm");
const resetStatus = document.querySelector("#passwordResetStatus");

function showResetStatus(message, type = "info") {
  if (!resetStatus) return;
  resetStatus.textContent = message;
  resetStatus.dataset.type = type;
  resetStatus.hidden = false;
}

function showResetPanel() {
  if (!resetPanel) return;
  form.hidden = true;
  resetPanel.hidden = false;
  document.querySelector("#newPassword")?.focus();
}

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
          emailRedirectTo: `${productionOrigin}/login.html${inviteToken ? `?invite=${encodeURIComponent(inviteToken)}` : ""}`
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

document.querySelector("#forgotPasswordButton")?.addEventListener("click", async () => {
  const emailInput = document.querySelector("#email");
  const email = emailInput?.value.trim();
  if (!email) {
    showStatus("Enter your email address first.", "error");
    emailInput?.focus();
    return;
  }

  const button = document.querySelector("#forgotPasswordButton");
  button.disabled = true;
  showStatus("Sending a password reset link…");

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${productionOrigin}/login.html?reset=1`
    });
    if (error) throw error;
    showStatus("If an account uses this email, a password reset link is on its way.", "success");
  } catch (error) {
    showStatus(error.message || "Could not send the reset link. Please try again.", "error");
  } finally {
    button.disabled = false;
  }
});

resetForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = document.querySelector("#newPassword")?.value || "";
  const confirmation = document.querySelector("#confirmPassword")?.value || "";
  const submitButton = resetForm.querySelector("button[type=submit]");

  if (password !== confirmation) {
    showResetStatus("The passwords do not match.", "error");
    return;
  }

  submitButton.disabled = true;
  showResetStatus("Updating your password…");
  try {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    showResetStatus("Password updated. Redirecting you to AcaMesh…", "success");
    resetForm.reset();
    window.setTimeout(() => { window.location.href = "index.html"; }, 1200);
  } catch (error) {
    showResetStatus(error.message || "Could not update your password. Request a new reset link and try again.", "error");
  } finally {
    submitButton.disabled = false;
  }
});

supabase.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") showResetPanel();
});

if (resetRequested) showResetPanel();
