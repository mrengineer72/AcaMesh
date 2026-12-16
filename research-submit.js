import { supabase } from "./supabase-client.js";

const form = document.querySelector("#researchSubmissionForm");
const status = document.querySelector("#submissionStatus");
const i18n = window.AcaMeshI18n;
const text = (key, fallback) => i18n?.t(key, fallback) || fallback;

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session?.user) {
    status.textContent = text("loginRequired", "Please log in before sending a source for review.");
    status.classList.add("is-error");
    return;
  }

  const formData = new FormData(form);
  const payload = {
    submitted_by: sessionData.session.user.id,
    title: String(formData.get("title") || "").trim(),
    doi: String(formData.get("doi") || "").trim() || null,
    open_access_url: String(formData.get("openAccessUrl") || "").trim() || null,
    abstract: String(formData.get("abstract") || "").trim() || null
  };

  status.textContent = text("sendingReview", "Sending for review…");
  status.classList.remove("is-error");
  const { data, error } = await supabase.from("research_submissions").insert(payload).select("id").single();
  if (error) {
    status.textContent = error.message;
    status.classList.add("is-error");
    return;
  }

  form.reset();
  status.textContent = text("sourceSent", "Your source was sent for admin review.");
});
