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

function text(key, fallback, values) {
  // Read at call time: site-preferences.js loads after this script.
  const i18n = window.AcaMeshI18n;
  if (values && i18n?.format) return i18n.format(key, fallback, values);
  return i18n?.t(key, fallback) || fallback;
}

function setStatus(message, type = "success") {
  if (!status) return;
  status.hidden = false;
  status.dataset.type = type;
  status.textContent = message;
}

// window.open() always returns null with "noopener", which looks the same as a
// blocked pop-up. Open a blank tab first, cut its opener, then navigate without
// sending a referrer.
function openProvider(url) {
  const providerWindow = window.open("", "_blank");
  if (!providerWindow) return false;
  providerWindow.opener = null;
  const link = providerWindow.document.createElement("a");
  link.href = url;
  link.rel = "noreferrer";
  providerWindow.document.body.append(link);
  link.click();
  return true;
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

  try {
    // Start copying before the new tab takes focus from this page.
    const copying = copyPrompt(prompt);
    copying.catch(() => {});
    if (!openProvider(provider.url)) {
      setStatus(text("popupBlocked", "The AI site could not open. Allow pop-ups for AcaMesh and try again."), "error");
      return;
    }
    const copied = await copying;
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
