const scene = document.querySelector(".scene");

document.addEventListener("mousemove", (event) => {
  const x = (event.clientX / window.innerWidth - 0.5) * 2;
  const y = (event.clientY / window.innerHeight - 0.5) * 2;

  scene.style.transform = `
    rotateY(${x * 5}deg)
    rotateX(${-y * 4}deg)
    translateY(-6px)
  `;
});

document.addEventListener("mouseleave", () => {
  scene.style.transform = "";
});