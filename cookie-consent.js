const cookieBanner = document.querySelector("#cookieBanner");
const acceptCookies = document.querySelector("#acceptCookies");
const rejectCookies = document.querySelector("#rejectCookies");

const cookieChoice = localStorage.getItem("acamesh-cookie-choice");

if (!cookieChoice && cookieBanner) {
  cookieBanner.classList.add("visible");
}

acceptCookies?.addEventListener("click", () => {
  localStorage.setItem("acamesh-cookie-choice", "accepted");
  cookieBanner.classList.remove("visible");
});

rejectCookies?.addEventListener("click", () => {
  localStorage.setItem("acamesh-cookie-choice", "rejected");
  cookieBanner.classList.remove("visible");
});