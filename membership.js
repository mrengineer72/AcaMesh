import { supabase } from "./supabase-client.js";

const form = document.querySelector("#membershipForm");
const status = document.querySelector("#membershipStatus");
const returnTo = new URLSearchParams(window.location.search).get("return");
const backLink = document.querySelector("#membershipBackLink");

if (backLink && returnTo === "admin.html") backLink.href = "admin.html";

function showStatus(message, type = "info") {
  status.textContent = message;
  status.dataset.type = type;
  status.hidden = false;
}

const { data, error } = await supabase.auth.getSession();
const user = data.session?.user;

if (error || !user) {
  window.location.href = "login.html";
} else {
  const metadata = user.user_metadata || {};
  document.querySelector("#email").value = user.email || "";
  document.querySelector("#name").value = metadata.full_name || "";
  document.querySelector("#gender").value = metadata.gender || "";
  document.querySelector("#maritalStatus").value = metadata.marital_status || "";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  showStatus("Saving your details…");

  const { error: updateError } = await supabase.auth.updateUser({
    data: {
      full_name: document.querySelector("#name").value.trim(),
      gender: document.querySelector("#gender").value,
      marital_status: document.querySelector("#maritalStatus").value
    }
  });

  if (updateError) {
    showStatus(updateError.message, "error");
  } else {
    showStatus("Membership details saved successfully.", "success");
  }

  button.disabled = false;
});
