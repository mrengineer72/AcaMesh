import { supabase } from "./supabase-client.js";

const actions = document.querySelector(".auth-actions");

if (actions) {
  const i18n = window.AcaMeshI18n;
  const loginLink = actions.querySelector("#loginLink, .login-link");
  const joinLink = actions.querySelector("#joinLink, .join-button");
  const welcomeUser = actions.querySelector("#welcomeUser") || document.createElement("a");
  const signOutButton = actions.querySelector("#signOutButton") || document.createElement("button");
  const returnFromProfile = window.location.pathname.endsWith("/admin.html") ? "?return=admin.html" : "";
  let activeUser = null;

  if (returnFromProfile) sessionStorage.setItem("acamesh-return-to", "admin.html");

  welcomeUser.id = "welcomeUser";
  welcomeUser.className = "welcome-user";
  welcomeUser.href = `membership.html${returnFromProfile}`;
  signOutButton.id = "signOutButton";
  signOutButton.className = "sign-out-button";
  signOutButton.type = "button";
  signOutButton.textContent = "Sign out";
  if (!welcomeUser.parentElement) actions.prepend(welcomeUser);
  if (!signOutButton.parentElement) actions.append(signOutButton);

  function renderAuth(user) {
    activeUser = user || null;
    const signedIn = Boolean(user);
    welcomeUser.hidden = !signedIn;
    signOutButton.hidden = !signedIn;
    if (loginLink) loginLink.hidden = signedIn;
    if (joinLink) joinLink.hidden = signedIn;
    actions.querySelectorAll(".login-link, .join-button").forEach((element) => {
      element.hidden = signedIn;
      element.style.display = signedIn ? "none" : "";
    });
    if (!signedIn) return;

    const metadata = user.user_metadata || {};
    const fullName = metadata.full_name || user.email?.split("@")[0] || "Researcher";
    let title = "";
    if (metadata.gender === "male") title = "Mr. ";
    if (metadata.gender === "female") {
      title = metadata.marital_status === "married" ? "Mrs. " : "Ms. ";
    }
    const welcome = i18n?.format("welcome", "Welcome {name}", { name: `${title}${fullName}` }) || `Welcome ${title}${fullName}`;
    welcomeUser.textContent = welcome;
  }

  signOutButton.addEventListener("click", async () => {
    signOutButton.disabled = true;
    const { error } = await supabase.auth.signOut();
    if (!error) window.location.href = "login.html";
    signOutButton.disabled = false;
  });

  const { data } = await supabase.auth.getSession();
  renderAuth(data.session?.user || null);
  supabase.auth.onAuthStateChange((_event, session) => {
    renderAuth(session?.user || null);
  });
  window.addEventListener("acamesh:languagechange", () => renderAuth(activeUser));
}
