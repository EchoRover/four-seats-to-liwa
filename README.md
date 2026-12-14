# Four Seats to Liwa

Tatweer Hackathon Edition 2, Track 2: Community (From visitors to opportunity). Team Bueno.

**Live demo:** https://echorover.github.io/four-seats-to-liwa/

The train reaches Liwa. The taxi from the station costs the same full or empty. This page lets a group of people without a car fill the four seats of one taxi, so the day trip gets cheaper for each of them and Liwa gets four visitors where it would have had none.

Status on 14 Dec 2026: the core works in the browser. It has not been tested with real people yet. Section 7 says exactly what is evidence and what is still a guess.

## 1. The challenge and the problem

Track 2 asks how the people of Al Dhafra can turn visits into lasting opportunity, and one of its own prompts is to connect visitors to the region.

Our problem is narrower. Liwa Station opened on 30 November 2026, so for the first time a person in Abu Dhabi without a car can reach Liwa in 1 hour 20 minutes. But the station is not at the festival. There is no festival shuttle, and the taxi to Tal Moreeb is about Dh50 each way per car. A person travelling alone pays all of it.

| | Alone | Four sharing one taxi |
|---|---|---|
| Train, return | Dh118 | Dh118 |
| Taxi, return | Dh100 | Dh25 |
| Liwa Village entry | Dh25 | Dh25 |
| **Day trip** | **Dh243** | **Dh168** |

The Dh243 figure is Khaleej Times' own total for a solo day trip (11 Dec 2026). The four-person column is our arithmetic on their prices.

The last useful train back also leaves Liwa at 00:55 and reaches Abu Dhabi at 02:15. That is a different trip alone than with three friends.

## 2. Who it is for, and their situation

**The visitor who does not exist yet:** residents of Abu Dhabi who have no car. Students, people early in their jobs, people who share one family car. Before 30 November they could not make this trip at all. The builder of this page is a student in Abu Dhabi, and this is the group he can reach and test with.

**Who in Al Dhafra gains:** the taxi drivers working from Liwa Station, who carry four paying visitors instead of one for the same fare or wait for none, and the stalls and food sellers at the festival who get customers who could not come before. We have not spoken to a Liwa taxi driver or stall owner. See section 7.

How many people are in this group, and how many of them would go, we do not know. That is what the tests are for.

## 3. The solution

One page, no account, no app.

1. Pick a day inside the festival timetable (10 Dec 2026 to 3 Jan 2027).
2. Pick a train out and a train back. The page refuses pairs that leave under two hours in Liwa, and warns when Liwa Village will be closed for most of the stay.
3. Put your first name on a seat. The page shows what each person pays now and what they pay if one more joins.
4. Send the link to your group. The trip (day, trains, names) is carried in the link itself. Each friend opens it, sees who is going and how many seats are left, adds their name and passes it on.
5. When four seats fill, the taxi is full and the page tells everyone to book their own train.

The page is built around three things a person can watch:

- **A station departure board.** The four trains are rows on a split-flap board. Tap a row to choose it. The board shows how many of the taxi's four seats are taken, and a large price display flips down as each seat fills.
- **The day, drawn.** A scene of the route from Abu Dhabi to Tal Moreeb with a time slider. Drag it or press play and the train, the taxi, the sky and the lights of Liwa Village move through the chosen day, with a line saying what is happening and what it costs at that moment. It is a drawing, not a map, and says so.
- **Why four.** A chart of cost per person for groups of 1 to 12. It falls until the taxi is full, jumps when a second car is needed, and falls again.

A last panel, "What reaches Liwa", multiplies the same prices by a number of filled taxis and days that the reader sets. It is labelled as arithmetic, not a forecast.

Nothing is stored on a server. Nobody is booked or charged by this page.

## 4. Impact and testable claims

Claims we can be proved wrong on:

- **C1.** A person who has never been to Liwa can open an invite link, understand what the day costs and when they would get home, and take a seat in under two minutes without help.
- **C2.** Seeing the price fall as seats fill makes a person more willing to go than seeing the solo price. We will ask each tester for a yes or no on the solo trip first, then show the shared trip.
- **C3.** At least one group of four real people will fill a taxi for a real date before the final submission on 19 December.

What we do not claim: that anyone has travelled, that any money has reached Liwa, or that taxi drivers want this.

## 5. Feasibility and deployment

- Cost to run: none. Static files on GitHub Pages. No backend, no keys, no database.
- Who maintains it: one file, `data.js`, holds the timetable and prices with their sources. When Etihad Rail changes the timetable, that file changes.
- Obstacles we know about:
  - Fares move with demand. The page says "from" and links to Etihad Rail for the real price.
  - The taxi price is what drivers told a reporter, not a meter reading.
  - We do not know how many taxis wait at Liwa Station after midnight.
  - Because the trip lives in the link, two people adding their names at the same moment make two versions of the link. For a group of friends passing one message along this is fine. A shared counter needs a small server and is the next step.
  - The four-trains-each-way timetable is for the festival. We have not confirmed the service after 3 January.

## 6. Scalability

- Any group that can pass a link can use it: a university hostel, a workers' accommodation, a company team.
- The same arithmetic applies to any station that is a taxi ride from the place people want to reach. Adding a destination is a new block in `data.js`.
- With a shared counter, a local host in Liwa (a farm, a family kitchen) could open a day with a minimum number of seats and only run it when they fill.

## 7. Evidence and validation

**From published sources (not ours):**

- Train times, the "from Dh59" fare, Dh79 seen on the 14:10, about Dh50 per taxi each way as told by drivers at Liwa Station, no festival shuttle, Liwa Village entry Dh25 and opening hours, Dh243 for a solo day trip: [Khaleej Times, 11 Dec 2026](https://www.khaleejtimes.com/uae/transport/liwa-festival-tickets-train-taxi-fares-food-guide).
- Festival timetable dates and "taxis will be available at Liwa Station": [Liwa International Festival, Plan your visit](https://liwainternationalfestival.ae/en/plan-your-visit).

- Our own cross-check of the taxi price: Liwa Station (23.12027, 53.81871) to the Tal Moreeb festival pin is 25.6 km and about 26 minutes by road (Google Maps, 14 Dec 2026). The published [Abu Dhabi taxi tariff](https://admobility.gov.ae/taxi-fares) of about Dh5 flagfall plus Dh1.82 per km gives about Dh52 one way, in line with the drivers' Dh50. This is arithmetic on a tariff, not a fare we paid.

**From us:**

- `node test_trip.js` checks that the page's arithmetic reproduces the Dh243 solo figure and the timetable rules.
- Tests with real people: **not run yet.** Results will be added to `EVIDENCE.md` with the date, each tester's role, what they did and what they said, including what went wrong.

**What already exists (checked 14 Dec 2026):** the official festival page lists trains, taxis and car rental but does not help people share a taxi. We read the public repositories of other Edition 2 teams that we could find on GitHub; several are trip planners or guides, and some mention the train as one way to arrive. We did not find one built on splitting the station taxi. We may have missed private work.

**The hardest question, answered now:** "Friends can already agree this in a WhatsApp group." Yes. What the group chat lacks is the number. Nobody in the chat knows the taxi is Dh100 flat, which train still gets them home, or that the fourth person is worth Dh8 to each of the other three. The page puts those in the message that starts the chat.

## 8. How to run or verify it, and tools used

Open the live demo, or clone and open `index.html`. No build step.

```
python3 -m http.server 8000     # then open http://localhost:8000
node test_trip.js               # checks the cost and timetable logic
```

To see an invite as a friend would, open:
`index.html#d=2026-12-26&o=1410&r=0055&v=1&n=Evan|Sara|Arjun`

Files: `index.html`, `styles.css`, `app.js` (the page), `flaps.js` (the split-flap board), `scene.js` (the drawn day), `trip.js` (cost and timetable logic), `data.js` (every number and its source), `test_trip.js`.

Tools: plain HTML, CSS and JavaScript. Written during the hackathon with AI coding assistants (Claude and Codex), directed and reviewed by the team.

MIT licence.
