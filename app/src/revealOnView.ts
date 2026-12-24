const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const revealed = new WeakSet<Element>();
const running = new Map<Element, Animation>();

motion.addEventListener("change", (event) => {
  if (event.matches) {
    for (const animation of running.values()) animation.cancel();
  }
});

const observer =
  typeof IntersectionObserver === "undefined"
    ? null
    : new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const element = entry.target;
            if (
              entry.intersectionRatio <= 0 ||
              !element.isConnected ||
              revealed.has(element)
            )
              continue;

            observer?.unobserve(element);
            revealed.add(element);
            if (
              motion.matches ||
              typeof element.animate !== "function" ||
              element.contains(document.activeElement)
            )
              continue;

            const opacity = Number(getComputedStyle(element).opacity);
            const animation = element.animate(
              [
                { opacity: opacity * 0.12, filter: "blur(6px)" },
                { opacity, filter: "blur(0px)" },
              ],
              { duration: 480, easing: "ease-out" },
            );
            running.set(element, animation);

            const cancel = () => animation.cancel();
            const cleanup = () => {
              running.delete(element);
              element.removeEventListener("focusin", cancel);
            };
            element.addEventListener("focusin", cancel);
            void animation.finished.then(cleanup, cleanup);
          }
        },
        { threshold: [0, 0.01] },
      );

// A stable callback ref observes each element once. Unanimated content stays visible.
export function revealOnView(element: HTMLElement | null) {
  if (!element || !observer || revealed.has(element)) return;
  observer.observe(element);
  return () => {
    observer.unobserve(element);
    running.get(element)?.cancel();
  };
}
