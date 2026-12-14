const FLAP_CHARS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:/+";
const FLAP_STEP_MS = 42;
const FLAP_MAX_STEPS = 9;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function makeFlapCells(container, width) {
  const cells = [];
  for (let i = 0; i < width; i += 1) {
    const cell = document.createElement("span");
    cell.className = "flap";
    cell.textContent = " ";
    cell.dataset.char = " ";
    container.appendChild(cell);
    cells.push(cell);
  }
  return cells;
}

function showFlapChar(cell, char) {
  cell.dataset.char = char;
  cell.textContent = char;
  cell.classList.toggle("blank", char === " ");
}

function flapTo(cell, target) {
  cell.flapTarget = target;
  if (cell.dataset.char === target) return;
  if (reducedMotion || FLAP_CHARS.indexOf(target) === -1) {
    showFlapChar(cell, target);
    return;
  }
  if (cell.flapTimer) return;
  const total = FLAP_CHARS.length;
  let at = Math.max(0, FLAP_CHARS.indexOf(cell.dataset.char));
  const distance = (FLAP_CHARS.indexOf(target) - at + total) % total;
  if (distance > FLAP_MAX_STEPS) {
    at = (FLAP_CHARS.indexOf(target) - FLAP_MAX_STEPS + total) % total;
  }
  cell.flapTimer = setInterval(() => {
    if (cell.dataset.char === cell.flapTarget) {
      clearInterval(cell.flapTimer);
      cell.flapTimer = null;
      return;
    }
    at = (at + 1) % total;
    showFlapChar(cell, FLAP_CHARS[at]);
    cell.classList.remove("tick");
    void cell.offsetWidth;
    cell.classList.add("tick");
    if (FLAP_CHARS[at] === cell.flapTarget) {
      clearInterval(cell.flapTimer);
      cell.flapTimer = null;
    }
  }, FLAP_STEP_MS);
}

function setFlapText(cells, text) {
  const padded = text.toUpperCase().padEnd(cells.length, " ").slice(0, cells.length);
  cells.forEach((cell, i) => {
    setTimeout(() => flapTo(cell, padded[i]), reducedMotion ? 0 : i * 14);
  });
}
