const el = (id) => document.getElementById(id);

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

function outboundTrain() {
  return TIMETABLE.outbound.find((train) => train.id === state.outbound) || TIMETABLE.outbound[1];
}

function inboundTrain() {
  return TIMETABLE.inbound.find((train) => train.id === state.inbound) || TIMETABLE.inbound[2];
}

function dirhams(amount) {
  return "Dh" + Math.round(amount);
}

function longDay(isoDay) {
  return new Date(isoDay + "T12:00:00").toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function tripUrl() {
  return location.origin + location.pathname + "#" + encodeTrip(state);
}

function saveToLink() {
  history.replaceState(null, "", "#" + encodeTrip(state));
}

function renderHero() {
  const out = TIMETABLE.outbound[0];
  const back = TIMETABLE.inbound[0];
  el("hero-alone").textContent = dirhams(costPerPerson(1, out, back, true).total);
  el("hero-four").textContent = dirhams(costPerPerson(4, out, back, true).total);
}

function renderInvite() {
  if (!openedFromInvite) return;
  const host = state.names[0];
  el("invite").hidden = false;
  el("invite-title").textContent = `${host} is going to Liwa on ${longDay(state.day)}`;
  const open = openSeats();
  el("invite-line").textContent =
    open > 0
      ? `${state.names.length} going so far. ${open} seat${open === 1 ? "" : "s"} left in the taxi. Take one below.`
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
    if (day === state.day) {
      requestAnimationFrame(() => button.scrollIntoView({ block: "nearest", inline: "center" }));
    }
  });
}

function trainButton(train, selected, direction) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "choice";
  button.setAttribute("aria-pressed", String(selected));
  const arrival = direction === "inbound" && train.nextDay ? `${train.arrives} next day` : train.arrives;
  button.innerHTML = `<b>${train.leaves}</b><span>arrives ${arrival} · from Dh${train.fareFrom}</span>`;
  return button;
}

function renderTrains() {
  const outBox = el("outbound");
  const inBox = el("inbound");
  outBox.innerHTML = "";
  inBox.innerHTML = "";
  TIMETABLE.outbound.forEach((train) => {
    const button = trainButton(train, train.id === state.outbound, "outbound");
    button.addEventListener("click", () => {
      state.outbound = train.id;
      update();
    });
    outBox.appendChild(button);
  });
  TIMETABLE.inbound.forEach((train) => {
    const button = trainButton(train, train.id === state.inbound, "inbound");
    const tooShort = minutesInLiwa(outboundTrain(), train) < 120;
    button.disabled = tooShort;
    button.addEventListener("click", () => {
      state.inbound = train.id;
      update();
    });
    inBox.appendChild(button);
  });
  el("with-village").checked = state.withVillage;
}

function keepReturnTrainValid() {
  if (minutesInLiwa(outboundTrain(), inboundTrain()) < 120) {
    state.inbound = "0055";
  }
}

function renderWarning() {
  const out = outboundTrain();
  const back = inboundTrain();
  const notes = [];
  const villageMinutes = minutesVillageIsOpen(out, back, isFriOrSat(state.day));
  if (state.withVillage && villageMinutes < 150) {
    notes.push(
      `Liwa Village opens at 16:00, so these trains leave about ${hoursAndMinutes(Math.max(0, villageMinutes - 60))} inside it after the taxi rides.`
    );
  }
  if (back.nextDay) {
    notes.push("The 00:55 train reaches Abu Dhabi at 02:15. Plan the ride home from the station before you go.");
  }
  if (state.day < today) {
    notes.push("This day has passed.");
  }
  const box = el("trip-warning");
  box.hidden = notes.length === 0;
  box.textContent = notes.join(" ");
}

function openSeats() {
  const seats = taxisNeeded(Math.max(1, state.names.length)) * LAST_MILE.seatsPerTaxi;
  return seats - state.names.length;
}

function renderSeats() {
  const box = el("taxis");
  box.innerHTML = "";
  const people = state.names.length;
  const taxis = taxisNeeded(Math.max(1, people));
  for (let taxi = 0; taxi < taxis; taxi += 1) {
    const riders = state.names.slice(taxi * 4, taxi * 4 + 4);
    const wrap = document.createElement("div");
    wrap.className = "taxi" + (riders.length === 4 ? " full" : "");
    const head = document.createElement("div");
    head.className = "taxi-head";
    head.innerHTML =
      `<span>Taxi ${taxi + 1}</span>` +
      `<span>${riders.length === 4 ? "Full. Dh25 each, return." : `${4 - riders.length} open`}</span>`;
    const row = document.createElement("div");
    row.className = "seat-row";
    for (let seat = 0; seat < 4; seat += 1) {
      const name = riders[seat];
      const tile = document.createElement("div");
      tile.className = "seat " + (name ? "taken" : "open");
      if (name) {
        tile.textContent = name;
        if (name === seatedHere) {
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
      } else {
        tile.textContent = "open";
      }
      row.appendChild(tile);
    }
    wrap.append(head, row);
    box.appendChild(wrap);
  }

  const status = el("seat-status");
  const out = outboundTrain();
  const back = inboundTrain();
  if (people === 0) {
    status.className = "status";
    status.textContent = "";
  } else {
    const now = costPerPerson(people, out, back, state.withVillage).total;
    const alone = costPerPerson(1, out, back, state.withVillage).total;
    const filled = people % 4 === 0;
    status.className = "status" + (filled ? " good" : "");
    if (filled) {
      status.textContent = `Taxi full. Each person pays ${dirhams(now)}, down from ${dirhams(alone)} alone. Book your trains.`;
    } else {
      const next = costPerPerson(people + 1, out, back, state.withVillage).total;
      status.textContent = `${people} going: ${dirhams(now)} each. One more person brings it to ${dirhams(next)}.`;
    }
  }

  el("join").hidden = seatedHere !== null;
  el("join-button").textContent = people === 0 ? "Start the trip" : "Take a seat";
  el("seats-intro").textContent =
    people === 0
      ? "One taxi from Liwa Station seats four. Put your first name on a seat, then send the link to the people you want with you."
      : "Add your first name to take a seat, then pass the link on so the next person sees you on it.";

  const share = el("share");
  share.hidden = people === 0;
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

function renderBars() {
  const out = outboundTrain();
  const back = inboundTrain();
  const box = el("bars");
  box.innerHTML = "";
  const people = Math.max(1, state.names.length);
  const top = costPerPerson(1, out, back, state.withVillage).total;
  for (let size = 1; size <= 8; size += 1) {
    const cost = costPerPerson(size, out, back, state.withVillage).total;
    const row = document.createElement("div");
    row.className = "bar-row" + (size === people ? " now" : "") + (size % 4 === 0 ? " best" : "");
    row.innerHTML =
      `<span>${size === 1 ? "alone" : size + " people"}</span>` +
      `<span class="bar-track"><span class="bar-fill" style="width:${(cost / top) * 100}%"></span></span>` +
      `<span class="bar-value">${dirhams(cost)}</span>`;
    box.appendChild(row);
  }

  const cost = costPerPerson(people, out, back, state.withVillage);
  const rows = [
    [`Train there, ${out.leaves}`, `from ${dirhams(out.fareFrom)}`],
    [`Train back, ${back.leaves}`, `from ${dirhams(back.fareFrom)}`],
    [
      `Taxi, station to festival and back (${taxisNeeded(people)} car${taxisNeeded(people) === 1 ? "" : "s"}, ${dirhams(cost.taxiTotal)} split by ${people})`,
      dirhams(cost.taxiShare),
    ],
  ];
  if (state.withVillage) rows.push(["Liwa Village entry", dirhams(cost.village)]);
  const list = el("breakdown");
  list.innerHTML = "";
  rows.forEach(([label, value]) => {
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = value;
    list.append(dt, dd);
  });
  const dt = document.createElement("dt");
  dt.className = "total";
  dt.textContent = people === 1 ? "You pay" : `Each of ${people} pays`;
  const dd = document.createElement("dd");
  dd.className = "total";
  dd.textContent = dirhams(cost.total);
  list.append(dt, dd);
}

function renderTimeline() {
  const out = outboundTrain();
  const back = inboundTrain();
  const friSat = isFriOrSat(state.day);
  const steps = [
    { time: out.leaves, text: "Train leaves Abu Dhabi", note: "1 h 20 min, one stop at Madinat Zayed." },
    { time: out.arrives, text: "Arrive at Liwa Station", note: "Taxis wait at the station. There is no festival shuttle. The station has a seating area with coffee and snacks." },
  ];
  const arrive = minutesOf(out.arrives);
  const opens = minutesOf(VILLAGE.opens);
  if (opens - arrive > 90) {
    steps.push({
      time: "",
      gap: true,
      text: `${hoursAndMinutes(opens - arrive)} before Liwa Village opens`,
      note: "The festival grounds at Tal Moreeb are free to enter. A group that fills a taxi can use these hours; a person alone pays the whole fare for every extra ride.",
    });
  }
  if (state.withVillage) {
    steps.push({
      time: arrive > opens ? "" : VILLAGE.opens,
      text: arrive > opens ? "Liwa Village is already open" : "Liwa Village opens",
      note: `Open until ${friSat ? "02:00 (Friday and Saturday)" : "midnight (Sunday to Thursday)"}. Food stalls, cafes, rides, shows.`,
    });
  }
  steps.push({
    time: back.leaves,
    text: `Train leaves Liwa${back.nextDay ? " (just after midnight)" : ""}`,
    note: "Be in the taxi about an hour before. The ride is reported as roughly 26 km; we have not timed it.",
  });
  steps.push({ time: back.arrives, text: `Back in Abu Dhabi${back.nextDay ? ", next day" : ""}`, note: "" });

  const list = el("timeline");
  list.innerHTML = "";
  steps.forEach((step) => {
    const item = document.createElement("li");
    if (step.gap) item.className = "gap";
    const time = step.time ? `<time>${step.time}</time>` : "";
    item.innerHTML = `${time}${step.text}${step.note ? `<small>${step.note}</small>` : ""}`;
    list.appendChild(item);
  });
}

function renderStays() {
  const out = outboundTrain();
  const back = inboundTrain();
  const people = Math.max(1, state.names.length);
  const cost = costPerPerson(people, out, back, state.withVillage);
  const lines = [
    `${dirhams(cost.taxiTotal)} in fares to ${taxisNeeded(people) === 1 ? "a taxi driver" : taxisNeeded(people) + " taxi drivers"} working from Liwa Station.`,
  ];
  if (state.withVillage) {
    lines.push(`${dirhams(cost.village * people)} in Liwa Village entry for ${people} ${people === 1 ? "person" : "people"}.`);
  }
  lines.push(
    people >= 4
      ? `${people} people who came without a car and have the evening to eat and buy in Liwa.`
      : "With four people the same taxi brings four visitors instead of one, for the same fare."
  );
  const list = el("stays");
  list.innerHTML = "";
  lines.forEach((line) => {
    const item = document.createElement("li");
    item.textContent = line;
    list.appendChild(item);
  });
}

function toast(text) {
  const box = el("toast");
  box.textContent = text;
  box.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    box.hidden = true;
  }, 2200);
}

function update() {
  keepReturnTrainValid();
  saveToLink();
  renderInvite();
  renderDays();
  renderTrains();
  renderWarning();
  renderSeats();
  renderBars();
  renderTimeline();
  renderStays();
}

el("with-village").addEventListener("change", (event) => {
  state.withVillage = event.target.checked;
  update();
});

el("join").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = el("name").value.trim().replace(/[|#&=]/g, "").slice(0, 24);
  if (!name) return;
  if (state.names.some((rider) => rider.toLowerCase() === name.toLowerCase())) {
    toast("That name is already on a seat. Add an initial.");
    return;
  }
  if (state.names.length >= 12) {
    toast("Twelve is the most one link holds. Start a second trip.");
    return;
  }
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
    prompt("Copy this link", tripUrl());
  }
});

renderHero();
update();

window.addEventListener("hashchange", () => location.reload());
