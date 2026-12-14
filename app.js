const el = (id) => document.getElementById(id);
const SVG_NS = "http://www.w3.org/2000/svg";
const BOARD_WIDTH = 25;

const now = new Date();
const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
const allDays = daysOfTimetable();
const firstOpenDay = allDays.find((day) => day >= today) || allDays[allDays.length - 1];

const state = decodeTrip(location.hash) || {
  day: firstOpenDay,
  outbound: "1410",
  inbound: "0055",
  withVillage: true,
  names: [],
};

const openedFromInvite = state.names.length > 0;
let seatedHere = null;
let playing = null;
const boards = { out: [], back: [], price: [] };

function outboundTrain() {
  return TIMETABLE.outbound.find((train) => train.id === state.outbound) || TIMETABLE.outbound[1];
}

function inboundTrain() {
  return TIMETABLE.inbound.find((train) => train.id === state.inbound) || TIMETABLE.inbound[2];
}

function dirhams(amount) {
  return "Dh" + Math.round(amount).toLocaleString("en-GB");
}

function longDay(isoDay) {
  return new Date(isoDay + "T12:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

function tripUrl() {
  return location.origin + location.pathname + "#" + encodeTrip(state);
}

function openSeats() {
  const seats = taxisNeeded(Math.max(1, state.names.length)) * LAST_MILE.seatsPerTaxi;
  return seats - state.names.length;
}

function seatsInCurrentTaxi() {
  const people = state.names.length;
  if (people === 0) return 0;
  return people % 4 === 0 ? 4 : people % 4;
}

function keepReturnTrainValid() {
  if (minutesInLiwa(outboundTrain(), inboundTrain()) < 120) state.inbound = "0055";
}

function buildBoards() {
  TIMETABLE.outbound.forEach((train) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "board-row";
    row.addEventListener("click", () => {
      state.outbound = train.id;
      resetScrubber();
      update();
    });
    el("board-out").appendChild(row);
    boards.out.push({ train, row, cells: makeFlapCells(row, BOARD_WIDTH) });
  });
  TIMETABLE.inbound.forEach((train) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "board-row";
    row.addEventListener("click", () => {
      state.inbound = train.id;
      update();
    });
    el("board-back").appendChild(row);
    boards.back.push({ train, row, cells: makeFlapCells(row, BOARD_WIDTH) });
  });
  boards.price = makeFlapCells(el("price-flaps"), 5);
}

function renderBoards() {
  const people = state.names.length;
  boards.out.forEach(({ train, row, cells }) => {
    const chosen = train.id === state.outbound;
    const seats = chosen ? `${seatsInCurrentTaxi()}/4` : "";
    setFlapText(cells, `${train.leaves} LIWA ${train.arrives} DH${train.fareFrom} ${seats}`);
    row.setAttribute("aria-pressed", String(chosen));
    row.setAttribute(
      "aria-label",
      `${train.leaves} to Liwa, arrives ${train.arrives}, from ${train.fareFrom} dirhams` + (chosen ? `, chosen, ${people} going` : "")
    );
  });
  boards.back.forEach(({ train, row, cells }) => {
    const chosen = train.id === state.inbound;
    const tooShort = minutesInLiwa(outboundTrain(), train) < 120;
    setFlapText(cells, `${train.leaves} ABU DHABI ${train.arrives} ${train.nextDay ? "+1D" : ""}`);
    row.disabled = tooShort;
    row.setAttribute("aria-pressed", String(chosen));
    row.setAttribute(
      "aria-label",
      `${train.leaves} to Abu Dhabi, arrives ${train.arrives}${train.nextDay ? " next day" : ""}` + (tooShort ? ", too soon after arriving" : "")
    );
  });
  el("board-day").textContent = longDay(state.day);
}

function renderPrice() {
  const out = outboundTrain();
  const back = inboundTrain();
  const people = Math.max(1, state.names.length);
  const each = costPerPerson(people, out, back, state.withVillage).total;
  setFlapText(boards.price, "DH" + String(Math.round(each)).padStart(3, " "));
  el("price-label").textContent = state.names.length <= 1 ? "one person, right now" : `each of ${people}, right now`;
  el("price-spoken").textContent = `${dirhams(each)} each`;
  el("price-alone").textContent = dirhams(costPerPerson(1, out, back, state.withVillage).total);
  el("price-full").textContent = dirhams(costPerPerson(4, out, back, state.withVillage).total);
}

function renderInvite() {
  if (!openedFromInvite) return;
  el("invite").hidden = false;
  el("invite-title").textContent = `${state.names[0]} is going to Liwa on ${longDay(state.day)}`;
  const open = openSeats();
  el("invite-line").textContent =
    open > 0
      ? `${state.names.length} going so far. ${open} seat${open === 1 ? "" : "s"} left in the taxi.`
      : `${state.names.length} going. The taxi is full, and another one can start.`;
}

function renderDays() {
  const box = el("days");
  box.innerHTML = "";
  allDays.forEach((day) => {
    const date = new Date(day + "T12:00:00");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "day" + (day < today ? " past" : "");
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", String(day === state.day));
    button.setAttribute("aria-label", longDay(day));
    button.innerHTML =
      `<small>${date.toLocaleDateString("en-GB", { weekday: "short" })}</small>` +
      `<b>${date.getDate()}</b>` +
      `<small>${date.toLocaleDateString("en-GB", { month: "short" })}</small>`;
    button.addEventListener("click", () => {
      state.day = day;
      update();
    });
    box.appendChild(button);
    if (day === state.day && !renderDays.scrolled) {
      renderDays.scrolled = true;
      requestAnimationFrame(() => {
        box.scrollLeft = button.offsetLeft - box.clientWidth / 2 + button.clientWidth / 2;
      });
    }
  });
}

function renderWarning() {
  const out = outboundTrain();
  const back = inboundTrain();
  const notes = [];
  const villageMinutes = minutesVillageIsOpen(out, back, isFriOrSat(state.day));
  if (state.withVillage && villageMinutes < 150) {
    notes.push(`Liwa Village opens at 16:00, so these trains leave about ${hoursAndMinutes(Math.max(0, villageMinutes - 60))} inside it after the taxi rides.`);
  }
  if (back.nextDay) notes.push("The 00:55 train reaches Abu Dhabi at 02:15. Plan the ride home from the station before you go.");
  if (state.day < today) notes.push("This day has passed.");
  const box = el("trip-warning");
  box.hidden = notes.length === 0;
  box.textContent = notes.join(" ");
  el("with-village").checked = state.withVillage;
}

function renderSeats() {
  const box = el("taxis");
  box.innerHTML = "";
  const people = state.names.length;
  const taxis = taxisNeeded(Math.max(1, people));
  for (let taxi = 0; taxi < taxis; taxi += 1) {
    const riders = state.names.slice(taxi * 4, taxi * 4 + 4);
    const car = document.createElement("div");
    car.className = "car" + (riders.length === 4 ? " full" : "");
    const head = document.createElement("div");
    head.className = "car-head";
    head.innerHTML = `<span>Taxi ${taxi + 1}</span><span>${riders.length === 4 ? "Full · Dh25 each, return" : `${4 - riders.length} open`}</span>`;
    const cabin = document.createElement("div");
    cabin.className = "cabin";
    for (let seat = 0; seat < 4; seat += 1) {
      const name = riders[seat];
      const tile = document.createElement("div");
      tile.className = "seat " + (name ? "taken" : "open");
      tile.textContent = name || "open";
      if (name && name === seatedHere) {
        const leave = document.createElement("button");
        leave.type = "button";
        leave.textContent = "leave";
        leave.addEventListener("click", () => {
          state.names = state.names.filter((rider) => rider !== seatedHere);
          seatedHere = null;
          update();
        });
        tile.appendChild(leave);
      }
      cabin.appendChild(tile);
    }
    car.append(head, cabin);
    box.appendChild(car);
  }

  const out = outboundTrain();
  const back = inboundTrain();
  const status = el("seat-status");
  if (people === 0) {
    status.className = "status";
    status.textContent = "";
  } else {
    const each = costPerPerson(people, out, back, state.withVillage).total;
    const alone = costPerPerson(1, out, back, state.withVillage).total;
    const filled = people % 4 === 0;
    status.className = "status" + (filled ? " good" : "");
    status.textContent = filled
      ? `Taxi full. Each person pays ${dirhams(each)}, down from ${dirhams(alone)} alone. Book your trains.`
      : `${people} going: ${dirhams(each)} each. One more person brings it to ${dirhams(costPerPerson(people + 1, out, back, state.withVillage).total)}.`;
  }

  el("join").hidden = seatedHere !== null;
  el("join-button").textContent = people === 0 ? "Start the trip" : "Take a seat";
  el("seats-intro").textContent =
    people === 0
      ? "One taxi from Liwa Station seats four. Put your first name on a seat, then send the link to the people you want with you."
      : "Add your first name to take a seat, then pass the link on so the next person sees you on it.";

  el("share").hidden = people === 0;
  if (people > 0) {
    const open = openSeats();
    const seatsLine = open > 0 ? `${open} seat${open === 1 ? "" : "s"} left in the taxi.` : "The taxi is full, start the next one.";
    const message =
      `Liwa by train on ${longDay(state.day)}. ${out.leaves} from Abu Dhabi, back on the ${back.leaves}. ` +
      `${state.names.join(", ")} ${people === 1 ? "is" : "are"} going. ${seatsLine} ` +
      `About ${dirhams(costPerPerson(Math.min(4, people + 1), out, back, state.withVillage).total)} each if we fill it. ` +
      `Add your name: ${tripUrl()}`;
    el("share-whatsapp").href = "https://wa.me/?text=" + encodeURIComponent(message);
  }
}

function svg(tag, attributes, text) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderCurve() {
  const out = outboundTrain();
  const back = inboundTrain();
  const chart = el("curve");
  chart.innerHTML = "";
  const sizes = Array.from({ length: 12 }, (_, i) => i + 1);
  const costs = sizes.map((size) => costPerPerson(size, out, back, state.withVillage).total);
  const top = Math.max(...costs);
  const floor = Math.min(...costs) - 20;
  const x = (size) => 48 + (size - 1) * 50;
  const y = (cost) => 28 + (1 - (cost - floor) / (top - floor)) * 180;
  const people = Math.max(1, state.names.length);

  [top, costs[3]].forEach((cost) => {
    chart.appendChild(svg("line", { x1: 40, x2: 610, y1: y(cost), y2: y(cost), class: "curve-grid" }));
    chart.appendChild(svg("text", { x: 36, y: y(cost) + 4, class: "curve-axis", "text-anchor": "end" }, String(Math.round(cost))));
  });
  chart.appendChild(svg("polyline", { points: sizes.map((size) => `${x(size)},${y(costs[size - 1])}`).join(" "), class: "curve-line" }));
  sizes.forEach((size) => {
    const full = size % 4 === 0;
    const here = size === people;
    chart.appendChild(svg("circle", { cx: x(size), cy: y(costs[size - 1]), r: here ? 9 : full ? 6 : 4, class: "curve-dot" + (full ? " full" : "") + (here ? " here" : "") }));
    chart.appendChild(svg("text", { x: x(size), y: 240, class: "curve-axis", "text-anchor": "middle" }, String(size)));
    if (here || full) {
      chart.appendChild(svg("text", { x: x(size), y: y(costs[size - 1]) - 14, class: "curve-label" + (here ? " here" : ""), "text-anchor": "middle" }, "Dh" + Math.round(costs[size - 1])));
    }
  });
  chart.appendChild(svg("text", { x: 329, y: 257, class: "curve-axis", "text-anchor": "middle" }, "people in the group"));

  const cost = costPerPerson(people, out, back, state.withVillage);
  const cars = taxisNeeded(people);
  const rows = [
    [`Train there, ${out.leaves}`, `from ${dirhams(out.fareFrom)}`],
    [`Train back, ${back.leaves}`, `from ${dirhams(back.fareFrom)}`],
    [`Taxi, station to festival and back (${cars} car${cars === 1 ? "" : "s"}, ${dirhams(cost.taxiTotal)} split by ${people})`, dirhams(cost.taxiShare)],
  ];
  if (state.withVillage) rows.push(["Liwa Village entry", dirhams(cost.village)]);
  rows.push([people === 1 ? "You pay" : `Each of ${people} pays`, dirhams(cost.total)]);
  const list = el("breakdown");
  list.innerHTML = "";
  rows.forEach(([label, value], i) => {
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = label;
    dd.textContent = value;
    if (i === rows.length - 1) {
      dt.className = "total";
      dd.className = "total";
    }
    list.append(dt, dd);
  });
}

function renderModel() {
  const taxis = Number(el("m-taxis").value);
  const days = Number(el("m-days").value);
  el("m-taxis-out").textContent = taxis;
  el("m-days-out").textContent = days;
  const visitors = taxis * days * LAST_MILE.seatsPerTaxi;
  el("m-visitors").textContent = visitors.toLocaleString("en-GB");
  el("m-taxi").textContent = dirhams(taxis * days * LAST_MILE.taxiOneWay * 2);
  el("m-village").textContent = dirhams(visitors * VILLAGE.adultEntry);
}

function renderScene() {
  drawScene(Number(el("scrubber").value), outboundTrain(), inboundTrain(), state.names.length, isFriOrSat(state.day));
}

function resetScrubber() {
  stopPlaying();
  el("scrubber").value = Math.max(360, minutesOf(outboundTrain().leaves) - 20);
}

function stopPlaying() {
  if (playing) cancelAnimationFrame(playing);
  playing = null;
  el("play").textContent = "Play the day";
}

function playDay() {
  if (playing) return stopPlaying();
  const out = outboundTrain();
  const back = inboundTrain();
  const from = Math.max(360, minutesOf(out.leaves) - 40);
  const to = Math.min(1620, minutesOf(back.arrives) + (back.nextDay ? 1440 : 0) + 20);
  const seconds = reducedMotion ? 0 : 16;
  const started = performance.now();
  el("play").textContent = "Stop";
  const frame = (time) => {
    const share = seconds === 0 ? 1 : Math.min(1, (time - started) / (seconds * 1000));
    el("scrubber").value = Math.round((from + (to - from) * share) / 5) * 5;
    renderScene();
    if (share < 1) playing = requestAnimationFrame(frame);
    else stopPlaying();
  };
  playing = requestAnimationFrame(frame);
}

function toast(text) {
  const box = el("toast");
  box.textContent = text;
  box.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    box.hidden = true;
  }, 2400);
}

function update() {
  keepReturnTrainValid();
  history.replaceState(null, "", "#" + encodeTrip(state));
  renderInvite();
  renderBoards();
  renderPrice();
  renderDays();
  renderWarning();
  renderSeats();
  renderCurve();
  renderScene();
}

el("with-village").addEventListener("change", (event) => {
  state.withVillage = event.target.checked;
  update();
});

el("scrubber").addEventListener("input", () => {
  stopPlaying();
  renderScene();
});

el("play").addEventListener("click", playDay);
el("m-taxis").addEventListener("input", renderModel);
el("m-days").addEventListener("input", renderModel);

el("join").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = el("name").value.trim().replace(/[|#&=]/g, "").slice(0, 24);
  if (!name) return;
  if (state.names.some((rider) => rider.toLowerCase() === name.toLowerCase())) return toast("That name is already on a seat. Add an initial.");
  if (state.names.length >= 12) return toast("Twelve is the most one link holds. Start a second trip.");
  state.names.push(name);
  seatedHere = name;
  el("name").value = "";
  update();
  toast(state.names.length % 4 === 0 ? "Taxi full." : "You are on a seat. Now pass the link on.");
});

el("share-copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(tripUrl());
    toast("Link copied.");
  } catch (error) {
    toast("Copy the address from the bar above.");
  }
});

window.addEventListener("hashchange", () => location.reload());

buildBoards();
resetScrubber();
renderModel();
update();
