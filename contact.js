import { supabase } from "./supabase-client.js";

const form = document.querySelector("#contactForm");
const submitButton = form?.querySelector("[type=submit]");
const successMessage = document.querySelector("#formSuccess");
const errorMessage = document.querySelector("#formError");

function setMessage(element, message) {
  if (!element) return;
  element.textContent = message;
  element.classList.add("visible");
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!submitButton) return;

  successMessage?.classList.remove("visible");
  errorMessage?.classList.remove("visible");
  submitButton.disabled = true;
  submitButton.textContent = "Sending…";

  const values = new FormData(form);
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user?.id || null;

  const { error } = await supabase.from("support_messages").insert({
    submitted_by: userId,
    name: String(values.get("name") || "").trim(),
    email: String(values.get("email") || "").trim(),
    subject: String(values.get("subject") || "").trim(),
    message: String(values.get("message") || "").trim()
  });

  if (error) {
    setMessage(errorMessage, `We could not send your message: ${error.message}`);
    submitButton.disabled = false;
    submitButton.textContent = "Send message →";
    return;
  }

  form.reset();
  setMessage(successMessage, "Your message has been received. We will respond by email.");
  submitButton.disabled = false;
  submitButton.textContent = "Send message →";
});
