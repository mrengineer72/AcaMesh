const providers = {
  chatgpt: {
    name: "ChatGPT",
    url: "https://chatgpt.com/"
  },
  claude: {
    name: "Claude",
    url: "https://claude.ai/"
  },
  gemini: {
    name: "Google Gemini",
    url: "https://gemini.google.com/app"
  },
  perplexity: {
    name: "Perplexity",
    url: "https://www.perplexity.ai/"
  }
};

const form = document.querySelector("#aiForm");
const questionInput = document.querySelector("#aiQuestion");
const contextInput = document.querySelector("#aiContext");
const providerInput = document.querySelector("#aiProvider");
const submitButton = form?.querySelector("[type=submit]");
const status = document.querySelector("#aiStatus");
const i18n = window.AcaMeshI18n;

function text(key, fallback, values) {
  if (values && i18n?.format) return i18n.format(key, fallback, values);
  return i18n?.t(key, fallback) || fallback;
}

function setStatus(message, type = "success") {
  if (!status) return;
  status.hidden = false;
  status.dataset.type = type;
  status.textContent = message;
}

async function copyPrompt(prompt) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(prompt);
    return true;
  }

  const helper = document.createElement("textarea");
  helper.value = prompt;
  helper.style.position = "fixed";
  helper.style.opacity = "0";
  document.body.append(helper);
  helper.select();
  const copied = document.execCommand("copy");
  helper.remove();
  return copied;
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!questionInput || !providerInput || !submitButton) return;

  const question = questionInput.value.trim();
  const context = contextInput?.value.trim() || "";
  const provider = providers[providerInput.value];
  if (!question || !provider) return;

  const prompt = [
    "I am working on academic research. Please answer carefully and do not invent citations.",
    "Structure the response with: short answer, evidence, methods or assumptions, limitations, and suggested follow-up sources.",
    `Research question:\n${question}`,
    context ? `Paper context or notes:\n${context}` : "No paper context was supplied."
  ].join("\n\n");

  submitButton.disabled = true;
  submitButton.textContent = text("preparing", "Preparing…");
  status.hidden = true;
  const providerWindow = window.open(provider.url, "_blank", "noopener,noreferrer");

  try {
    const copied = await copyPrompt(prompt);
    if (!providerWindow) {
      setStatus(text("popupBlocked", "The AI site could not open. Allow pop-ups for AcaMesh and try again."), "error");
      return;
    }
    setStatus(
      copied
        ? text("aiOpenedCopied", "{provider} opened. Your prepared prompt is copied; paste it into the chat.", { provider: provider.name })
        : text("aiOpenedNotCopied", "{provider} opened. Copy the prompt from AcaMesh and paste it into the chat.", { provider: provider.name }),
      copied ? "success" : "error"
    );
  } catch (error) {
    console.warn("Could not prepare AI prompt:", error);
    setStatus(text("aiCopyError", "The AI site opened, but the prompt could not be copied automatically."), "error");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = text("aiSubmit", "Open selected AI →");
  }
});
