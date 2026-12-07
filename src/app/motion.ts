/** "smooth" unless the student or the device asks for reduced motion (Settings; Brief §27). */
export function scrollBehavior(): ScrollBehavior {
  const m = document.documentElement.dataset.motion;
  if (m === "reduce") return "auto";
  if (m === "full") return "smooth";
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}
