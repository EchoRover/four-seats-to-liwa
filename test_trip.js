const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const context = { module: { exports: {} }, URLSearchParams, Date, Math };
vm.createContext(context);
vm.runInContext(fs.readFileSync(__dirname + "/data.js", "utf8") + "\n" + fs.readFileSync(__dirname + "/trip.js", "utf8") +
  "\nmodule.exports.TIMETABLE = TIMETABLE; module.exports.SOLO = SOLO_DAY_TRIP_QUOTED;", context);
const t = context.module.exports;
const out = t.TIMETABLE.outbound;
const back = t.TIMETABLE.inbound;

assert.strictEqual(t.costPerPerson(1, out[0], back[0], true).total, t.SOLO, "solo day trip matches the Dh243 Khaleej Times quoted");
assert.strictEqual(t.costPerPerson(4, out[0], back[0], true).total, 168);
assert.strictEqual(t.costPerPerson(5, out[0], back[0], true).total, 118 + 40 + 25);
assert.strictEqual(t.taxisNeeded(4), 1);
assert.strictEqual(t.taxisNeeded(5), 2);
assert.strictEqual(t.minutesInLiwa(out[0], back[2]), (24 * 60 + 55) - (9 * 60 + 20));
assert.strictEqual(t.minutesInLiwa(out[3], back[0]), 40);
assert.strictEqual(t.minutesVillageIsOpen(out[1], back[1], false), (21 * 60 + 20) - 16 * 60);
assert.strictEqual(t.minutesVillageIsOpen(out[1], back[2], false), 8 * 60);
assert.strictEqual(t.minutesVillageIsOpen(out[1], back[2], true), (24 * 60 + 55) - 16 * 60);
assert.strictEqual(t.isFriOrSat("2026-12-26"), true);
assert.strictEqual(t.isFriOrSat("2026-12-14"), false);
assert.strictEqual(t.daysOfTimetable().length, 25);
const trip = { day: "2026-12-26", outbound: "1410", inbound: "0055", withVillage: true, names: ["Evan", "Sara"] };
assert.deepStrictEqual(JSON.parse(JSON.stringify(t.decodeTrip("#" + t.encodeTrip(trip)))), trip);
assert.strictEqual(t.decodeTrip(""), null);
console.log("trip.js: all checks pass");
