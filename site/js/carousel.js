/* Homepage project carousel. Add a slide by copying a .proj-slide in the homepage HTML. */
(function () {
  const root = document.querySelector("#projects-teaser");
  if (!root) return;
  const slides = [...root.querySelectorAll(".proj-slide")];
  const prev = root.querySelector(".proj-prev");
  const next = root.querySelector(".proj-next");
  const count = root.querySelector(".proj-count");
  if (slides.length < 2 || !prev || !next) return;
  let i = Math.max(0, slides.findIndex((slide) => !slide.hidden));

  function show(n) {
    i = (n + slides.length) % slides.length;
    slides.forEach((slide, idx) => {
      slide.hidden = idx !== i;
    });
    if (count) count.textContent = i + 1 + " of " + slides.length;
  }

  prev.addEventListener("click", () => show(i - 1));
  next.addEventListener("click", () => show(i + 1));
  root.addEventListener("keydown", (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    show(event.key === "ArrowLeft" ? i - 1 : i + 1);
  });

  show(i);
})();
