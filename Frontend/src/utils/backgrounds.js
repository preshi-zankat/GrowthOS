const svg = (body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 800' preserveAspectRatio='xMidYMax slice'>${body}</svg>`)}")`;

const mountains = svg(
  "<circle cx='900' cy='210' r='80' fill='#ffd7a1'/><path d='M0 560L260 300 480 520 720 260 1000 540 1200 400V800H0Z' fill='#4b4a7a'/><path d='M0 660L220 480 470 680 760 450 1010 660 1200 560V800H0Z' fill='#2b2b52'/>"
);
const forest = svg(
  Array.from({ length: 26 }, (_, i) => {
    const x = i * 48;
    const h = 180 + ((i * 73) % 150);
    return `<path d='M${x} ${800 - h}L${x + 55} 800H${x - 55}Z' fill='${i % 2 ? "#0d2f26" : "#123c30"}'/>`;
  }).join("")
);
const stars = svg(
  Array.from({ length: 110 }, (_, i) => `<circle cx='${(i * 197) % 1200}' cy='${(i * 331) % 800}' r='${(i % 3) * 0.7 + 0.8}' fill='white' opacity='${0.35 + (i % 5) * 0.13}'/>`).join("")
);

const scene = (image, colors) => `${image} center bottom / cover no-repeat, linear-gradient(${colors})`;

export const backgrounds = {
  cobalt: { label: "Cobalt", css: "linear-gradient(145deg,#1f4fe0,#101c52)" },
  mountains: { label: "Mountains", css: scene(mountains, "180deg,#3a3d6e,#c9786b") },
  forest: { label: "Forest", css: scene(forest, "180deg,#1d4f43,#6c9a7a") },
  night: { label: "Night sky", css: scene(stars, "180deg,#050a1f,#1b2550") },
  sunset: { label: "Sunset", css: "linear-gradient(160deg,#3b1c5a,#b0456b 55%,#e8895a)" },
  aurora: { label: "Aurora", css: "radial-gradient(ellipse at 25% 20%,#2fbf9f 0,transparent 55%),radial-gradient(ellipse at 80% 35%,#6a4bd1 0,transparent 55%),#08131f" },
  black: { label: "Black", css: "#000000" },
};
