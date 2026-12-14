/*
  Every number on the page comes from this file, and every entry names where it came from.
  Nothing here is measured by us. Fares move with demand: the page says "from".
*/

const SOURCES = {
  kt: {
    label: "Khaleej Times, 11 Dec 2026",
    url: "https://www.khaleejtimes.com/uae/transport/liwa-festival-tickets-train-taxi-fares-food-guide",
  },
  festival: {
    label: "Liwa International Festival, Plan your visit",
    url: "https://liwainternationalfestival.ae/en/plan-your-visit",
  },
  rail: {
    label: "Etihad Rail booking",
    url: "https://book.etihadrail.ae/",
  },
};

const TIMETABLE = {
  firstDay: "2026-12-10",
  lastDay: "2027-01-03",
  journeyMinutes: 80,
  outbound: [
    { id: "0800", leaves: "08:00", arrives: "09:20", fareFrom: 59 },
    { id: "1410", leaves: "14:10", arrives: "15:30", fareFrom: 79 },
    { id: "1525", leaves: "15:25", arrives: "16:45", fareFrom: 59 },
    { id: "1720", leaves: "17:20", arrives: "18:40", fareFrom: 59 },
  ],
  inbound: [
    { id: "1920", leaves: "19:20", arrives: "20:40", fareFrom: 59, nextDay: false },
    { id: "2120", leaves: "21:20", arrives: "22:40", fareFrom: 59, nextDay: false },
    { id: "0055", leaves: "00:55", arrives: "02:15", fareFrom: 59, nextDay: true },
  ],
  source: "kt",
};

const LAST_MILE = {
  taxiOneWay: 50,
  seatsPerTaxi: 4,
  shuttle: false,
  source: "kt",
};

const VILLAGE = {
  adultEntry: 25,
  opens: "16:00",
  closesWeekday: "00:00",
  closesFriSat: "02:00",
  source: "kt",
};

const SOLO_DAY_TRIP_QUOTED = 243;
