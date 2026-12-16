import { supabase } from "./supabase-client.js";

const welcomeUser = document.querySelector("#welcomeUser");
const loginLink = document.querySelector("#loginLink");
const joinLink = document.querySelector("#joinLink");
const membershipLink = document.querySelector("#membershipLink");
const signOutButton = document.querySelector("#signOutButton");

if (welcomeUser) {
  const { data } = await supabase.auth.getUser();
  const user = data.user;

  if (user) {
    const metadata = user.user_metadata || {};
    const fullName = metadata.full_name || user.email?.split("@")[0] || "Researcher";
    let title = "";

    if (metadata.gender === "male") title = "Mr. ";
    if (metadata.gender === "female") {
      title = metadata.marital_status === "married" ? "Mrs. " : "Ms. ";
    }

    welcomeUser.textContent = `Welcome ${title}${fullName}`;
    welcomeUser.hidden = false;
    loginLink.hidden = true;
    joinLink.hidden = true;
    membershipLink.hidden = false;
    signOutButton.hidden = false;

    signOutButton.addEventListener("click", async () => {
      signOutButton.disabled = true;
      const { error } = await supabase.auth.signOut();
      if (!error) window.location.href = "login.html";
      signOutButton.disabled = false;
    });
  }
}
