const SCENE_X = { abuDhabi: 90, station: 610, moreeb: 852 };
const TAXI_DRAWN_MINUTES = 30;
const SUNRISE = 7 * 60;
const SUNSET = 17 * 60 + 45;

const SKY_KEYS = [
  [300, "#070b1d", "#151b3a"],
  [395, "#27345f", "#d98a62"],
  [470, "#4a90cf", "#bcdcee"],
  [960, "#4b8fcb", "#cfe3ec"],
  [1040, "#31406f", "#f0914f"],
  [1100, "#151a3c", "#4a3560"],
  [1160, "#070b1d", "#151b3a"],
  [1700, "#070b1d", "#151b3a"],
];

function mixHex(a, b, share) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * share).toString(16).padStart(2, "0")).join("");
}

function skyAt(minute) {
  for (let i = 0; i < SKY_KEYS.length - 1; i += 1) {
    const [t0, top0, bottom0] = SKY_KEYS[i];
    const [t1, top1, bottom1] = SKY_KEYS[i + 1];
    if (minute >= t0 && minute <= t1) {
      const share = (minute - t0) / (t1 - t0);
      return { top: mixHex(top0, top1, share), bottom: mixHex(bottom0, bottom1, share) };
    }
  }
  return { top: SKY_KEYS[0][1], bottom: SKY_KEYS[0][2] };
}

function lerp(from, to, share) {
  return from + (to - from) * Math.min(1, Math.max(0, share));
}

function clockOf(minute) {
  const wrapped = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(wrapped / 60)).padStart(2, "0") + ":" + String(wrapped % 60).padStart(2, "0");
}

function placeAt(minute, outbound, inbound) {
  const leave = minutesOf(outbound.leaves);
  const arrive = minutesOf(outbound.arrives);
  const back = minutesOf(inbound.leaves) + (inbound.nextDay ? 1440 : 0);
  const home = back + TIMETABLE.journeyMinutes;
  const taxiOutStart = arrive + 10;
  const taxiOutEnd = taxiOutStart + TAXI_DRAWN_MINUTES;
  const taxiBackEnd = back - 20;
  const taxiBackStart = taxiBackEnd - TAXI_DRAWN_MINUTES;
  const { abuDhabi, station, moreeb } = SCENE_X;

  if (minute < leave) return { phase: "before", train: abuDhabi, taxi: station, group: abuDhabi };
  if (minute < arrive) {
    const x = lerp(abuDhabi, station, (minute - leave) / (arrive - leave));
    return { phase: "trainOut", train: x, taxi: station, group: x };
  }
  if (minute < taxiOutStart) return { phase: "station", train: station, taxi: station, group: station };
  if (minute < taxiOutEnd) {
    const x = lerp(station, moreeb, (minute - taxiOutStart) / TAXI_DRAWN_MINUTES);
    return { phase: "taxiOut", train: station, taxi: x, group: x };
  }
  if (minute < taxiBackStart) return { phase: "festival", train: station, taxi: moreeb - 34, group: moreeb };
  if (minute < taxiBackEnd) {
    const x = lerp(moreeb, station, (minute - taxiBackStart) / TAXI_DRAWN_MINUTES);
    return { phase: "taxiBack", train: station, taxi: x, group: x };
  }
  if (minute < back) return { phase: "waiting", train: station, taxi: station, group: station };
  if (minute < home) {
    const x = lerp(station, abuDhabi, (minute - back) / TIMETABLE.journeyMinutes);
    return { phase: "trainBack", train: x, taxi: station, group: x };
  }
  return { phase: "home", train: abuDhabi, taxi: station, group: abuDhabi };
}

function captionAt(minute, place, outbound, inbound, people, friSat) {
  const riders = Math.max(1, people);
  const share = Math.round(LAST_MILE.taxiOneWay / Math.min(riders, LAST_MILE.seatsPerTaxi));
  const closes = friSat ? 26 * 60 : 24 * 60;
  switch (place.phase) {
    case "before":
      return `Abu Dhabi, before the ${outbound.leaves}. ${people} of 4 seats taken.`;
    case "trainOut":
      return "On the train. 1 h 20 min, one stop at Madinat Zayed.";
    case "station":
      return "Liwa Station. Taxis wait here. There is no festival shuttle.";
    case "taxiOut":
      return riders === 1
        ? "One person in the taxi: the whole Dh50 for this ride."
        : `${riders} in the taxi: about Dh${share} each for this ride.`;
    case "festival":
      if (minute < minutesOf(VILLAGE.opens)) return "Tal Moreeb. The festival grounds are free to enter. Liwa Village opens at 16:00.";
      if (minute < closes) return `Liwa Village is open until ${friSat ? "02:00" : "midnight"}. Food stalls, rides, shows.`;
      return "Liwa Village has closed.";
    case "taxiBack":
      return "Taxi back to the station.";
    case "waiting":
      return `Liwa Station, waiting for the ${inbound.leaves}.`;
    case "trainBack":
      return "On the train home.";
    default:
      return `Back in Abu Dhabi at ${inbound.arrives}.`;
  }
}

function drawScene(minute, outbound, inbound, people, friSat) {
  const sky = skyAt(minute);
  document.getElementById("sky-top").setAttribute("stop-color", sky.top);
  document.getElementById("sky-bottom").setAttribute("stop-color", sky.bottom);

  const daylight = minute >= SUNRISE && minute <= SUNSET;
  const sun = document.getElementById("sun");
  const moon = document.getElementById("moon");
  const dayShare = (minute - SUNRISE) / (SUNSET - SUNRISE);
  sun.setAttribute("cx", lerp(60, 940, dayShare));
  sun.setAttribute("cy", 250 - Math.sin(Math.PI * Math.min(1, Math.max(0, dayShare))) * 190);
  sun.setAttribute("opacity", daylight ? 1 : 0);
  const nightShare = ((minute - SUNSET + 1440) % 1440) / (1440 - (SUNSET - SUNRISE));
  moon.setAttribute("cx", lerp(120, 900, nightShare));
  moon.setAttribute("cy", 200 - Math.sin(Math.PI * nightShare) * 150);
  moon.setAttribute("opacity", daylight ? 0 : 1);
  const dark = minute < SUNRISE - 30 || minute > SUNSET + 45;
  document.getElementById("stars").setAttribute("opacity", dark ? 0.9 : 0);
  document.getElementById("dunes-far").setAttribute("fill", dark ? "#3a2a22" : "#b9793a");
  document.getElementById("dunes-near").setAttribute("fill", dark ? "#2a1f1a" : "#96602c");

  const closes = friSat ? 26 * 60 : 24 * 60;
  const villageOpen = minute >= minutesOf(VILLAGE.opens) && minute < closes;
  document.getElementById("village").setAttribute("opacity", villageOpen ? 1 : 0.15);

  const place = placeAt(minute, outbound, inbound);
  document.getElementById("train").setAttribute("transform", `translate(${place.train} 0)`);
  document.getElementById("taxi").setAttribute("transform", `translate(${place.taxi} 0)`);

  const group = document.getElementById("group");
  group.innerHTML = "";
  const dots = Math.min(8, Math.max(1, people));
  const riding = place.phase === "trainOut" || place.phase === "trainBack";
  const y = riding ? 252 : place.phase === "festival" ? 246 : 254;
  for (let i = 0; i < dots; i += 1) {
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("cx", place.group + (i - (dots - 1) / 2) * 9);
    dot.setAttribute("cy", y);
    dot.setAttribute("r", 3.6);
    dot.setAttribute("fill", i < people ? "#3ddc84" : "#ffffff");
    dot.setAttribute("stroke", "#0d1017");
    dot.setAttribute("stroke-width", 1);
    group.appendChild(dot);
  }

  document.getElementById("scene-time").textContent = clockOf(minute) + (minute >= 1440 ? " next day" : "");
  document.getElementById("scene-caption").textContent = captionAt(minute, place, outbound, inbound, people, friSat);
}

if (typeof module !== "undefined") {
  module.exports = { placeAt, skyAt, clockOf, captionAt, SCENE_X };
}
