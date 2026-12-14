function minutesOf(clock) {
  const [h, m] = clock.split(":").map(Number);
  return h * 60 + m;
}

function taxisNeeded(people) {
  return Math.max(1, Math.ceil(people / LAST_MILE.seatsPerTaxi));
}

function costPerPerson(people, outbound, inbound, withVillage) {
  const train = outbound.fareFrom + inbound.fareFrom;
  const taxiTotal = taxisNeeded(people) * LAST_MILE.taxiOneWay * 2;
  const taxiShare = taxiTotal / people;
  const village = withVillage ? VILLAGE.adultEntry : 0;
  return {
    train,
    taxiShare,
    taxiTotal,
    village,
    total: train + taxiShare + village,
  };
}

function minutesInLiwa(outbound, inbound) {
  const arrive = minutesOf(outbound.arrives);
  const leave = minutesOf(inbound.leaves) + (inbound.nextDay ? 24 * 60 : 0);
  return leave - arrive;
}

function minutesVillageIsOpen(outbound, inbound, isFriOrSat) {
  const arrive = minutesOf(outbound.arrives);
  const leave = minutesOf(inbound.leaves) + (inbound.nextDay ? 24 * 60 : 0);
  const opens = minutesOf(VILLAGE.opens);
  const closes = isFriOrSat ? 26 * 60 : 24 * 60;
  return Math.max(0, Math.min(leave, closes) - Math.max(arrive, opens));
}

function isFriOrSat(isoDay) {
  const weekday = new Date(isoDay + "T12:00:00").getDay();
  return weekday === 5 || weekday === 6;
}

function daysOfTimetable() {
  const days = [];
  const cursor = new Date(TIMETABLE.firstDay + "T12:00:00");
  const end = new Date(TIMETABLE.lastDay + "T12:00:00");
  while (cursor <= end) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

function hoursAndMinutes(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

function encodeTrip(trip) {
  const params = new URLSearchParams();
  params.set("d", trip.day);
  params.set("o", trip.outbound);
  params.set("r", trip.inbound);
  params.set("v", trip.withVillage ? "1" : "0");
  params.set("n", trip.names.join("|"));
  return params.toString();
}

function decodeTrip(hash) {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  if (!params.get("d")) return null;
  const names = (params.get("n") || "")
    .split("|")
    .map((name) => name.trim().slice(0, 24))
    .filter(Boolean)
    .slice(0, 12);
  return {
    day: params.get("d"),
    outbound: params.get("o"),
    inbound: params.get("r"),
    withVillage: params.get("v") !== "0",
    names,
  };
}

if (typeof module !== "undefined") {
  module.exports = {
    minutesOf,
    taxisNeeded,
    costPerPerson,
    minutesInLiwa,
    minutesVillageIsOpen,
    isFriOrSat,
    daysOfTimetable,
    hoursAndMinutes,
    encodeTrip,
    decodeTrip,
  };
}
