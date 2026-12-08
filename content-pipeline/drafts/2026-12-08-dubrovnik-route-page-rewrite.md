# DRAFT 2026-12-08: rewrite of the existing route page `destinations/dubrovnik.html`

Status: draft for Ivan's approval. Nothing here is published. Type: **improvement of an existing route page**, not a new URL.

## Why this instead of a new article

- **Ivan's permanent rules (`SEO-CONTENT-STANDARDS.md`, 2026-12-04) come first:** quality over quantity; check whether a page with the same intent already exists and improve it instead of creating a new URL. Eight earlier drafts are still waiting for a decision (Mostar, Split before your flight, Korčula, Tisno, Vis, Imotski, Arriving at Split Airport, winter). A ninth new topic would add to the queue without adding value.
- **The current Dubrovnik page is factually wrong and thin:**
  - its opening sentence says the route crosses the Neum corridor;
  - the confirmed standard route is the Pelješac Bridge, about 3 hours 30 minutes (`AIRPORT-SPLIT-TRANSFER-FACTS.md`), while the page says 3 h 10 min;
  - 439 words, 73 % of its text shared with the Zadar page;
  - 112 impressions in 3 months at position 46.
- **The benchmark audit of 7 Dec named it the first route page to rewrite.**
- **No overlap with other pages:**
  - `blog/split-airport-to-dubrovnik-worth-it` answers "is it worth flying into Split for Dubrovnik";
  - `airports/dubrovnik-airport` covers transfers *from* Dubrovnik Airport;
  - `day-trips/dubrovnik-ston` is a day trip.

  This page owns one intent: the private transfer from Split Airport to Dubrovnik and back.
- **Candidates checked and rejected this week:**
  - a new destination page: every main place already has one;
  - Medjugorje: overlaps the pending Mostar draft;
  - Neum: the confirmed route no longer goes through it;
  - Pag/Zrće: no first-hand input;
  - a winter article: already drafted on 1 Dec, better merged into `best-time-to-visit-split`.

## Proposed SEO title (60 chars)

Split Airport to Dubrovnik Transfer | Airport Split Transfer

## Proposed meta description (156 chars)

Private transfer from Split Airport to Dubrovnik over the Pelješac Bridge, about 3 hours 30 minutes. Fixed price per vehicle, shown instantly when you book.

## H1

Private Transfer from Split Airport to Dubrovnik

## Hero line (replaces the Neum sentence)

Dubrovnik's walled Old Town is about 3 hours 30 minutes from Split Airport, on a route that crosses the Pelješac Bridge and stays inside Croatia.

## Facts strip (stamped, nothing typed by hand)

- Distance: 246 km (from `tools/route_km.json`, as today)
- Travel time: about 3 h 30 min (owner-confirmed). See "Technical note" below.
- From `<span data-price="dubrovnik:skoda">` car and `<span data-price="dubrovnik:trafic">` van (stamped from `js/pricing.js`; no amount in this draft)
- -5 % automatic return discount (existing)

## Body

### Split Airport to Dubrovnik at a glance

Your driver meets you in the arrivals hall at Split Airport with a name board and takes you straight to your address in Dubrovnik. The drive takes about 3 hours 30 minutes. In summer traffic it can take longer, so the time is a guide, not a promise. The price is fixed per vehicle before you travel, so a family of four pays the same as one traveller in the same car.

### The route: motorway, then the Pelješac Bridge

The first part of the journey is on the motorway heading south. Near the end of the mainland stretch the road crosses the Pelješac Bridge, opened in 2022, and continues over the Pelješac peninsula past Ston before rejoining the coast road into Dubrovnik.

The bridge keeps the whole journey inside Croatia. The older coast road through Neum crosses Bosnia and Herzegovina, with a border check at each end, and is not our standard route. Keep your passport or ID card with you anyway, as you would anywhere in the region.

### A stop on the way

[PENDING IVAN'S CONFIRMATION, see question 1] On a long drive a short break helps, especially with children. If you would like to stop, tell us when you book so the timing can be planned.

### Arriving in Dubrovnik

The Old Town inside the walls is closed to cars. The driver takes you to the nearest point a car can reach [PENDING: confirm the usual drop-off point, see question 2]. From there it is a short walk, often with steps. If your accommodation is in the Old Town or up the stairs above it, write the exact address in the booking and the driver will confirm the best place to stop before the day.

For hotels outside the walls, the car goes to the entrance.

### Vehicles for a long drive

- **Škoda Superb:** up to 4 passengers.
- **Mercedes V-Class:** up to 7 passengers.
- **Renault Trafic:** up to 8 passengers.

Both vans have air conditioning and passenger Wi-Fi, which makes a difference on a drive of three and a half hours. The V-Class has slightly less luggage space than the Trafic, so a large group with a lot of luggage is usually better in the Trafic.

Child seats are available in every category (infant seats, seats for small children and boosters) and must be requested in advance.

### Price and what is included

The booking form shows the exact fixed price for your address and vehicle straight away, before you enter any contact details. Included:

- tolls and fuel;
- meet and greet in arrivals;
- flight tracking;
- 60 minutes of free waiting after landing;
- free cancellation.

If your flight is cancelled and you do not arrive, there is no charge. A return transfer booked together is 5 % off the total.

### Flying into Dubrovnik instead?

If you land at Dubrovnik Airport, see our Dubrovnik Airport transfers page (link).

### Dubrovnik to Split Airport (`#to-airport` section)

We pick you up at your address in Dubrovnik and drive you directly to Split Airport. Tell us your flight time when you book and we will suggest a pickup time with enough buffer for the drive of about 3 hours 30 minutes, summer traffic and check-in [PENDING: Ivan's usual buffer, see question 3]. If your plans change, message us on WhatsApp.

Button: `../index.html?from=dubrovnik#booking` (existing).

## FAQ (5)

**How long is the drive from Split Airport to Dubrovnik?**
About 3 hours 30 minutes over the Pelješac Bridge. In summer traffic it can take longer, so allow extra time for onward plans.

**Do we cross a border on the way to Dubrovnik?**
No. Our standard route uses the Pelješac Bridge and stays inside Croatia. Keep your passport or ID card with you anyway.

**How much is a transfer from Split Airport to Dubrovnik?**
The price is fixed per vehicle, not per passenger. Enter your Dubrovnik address in the booking form to see the exact price for the car and the vans straight away. Tolls, fuel and meet and greet are included.

**Can you drive into Dubrovnik's Old Town?**
No car can enter the Old Town. The driver stops at the nearest point a car can reach and confirms it with you before the day.

**Which vehicle is best for a group with a lot of luggage?**
For up to 8 passengers with a lot of luggage, the Renault Trafic, which has more luggage space than the Mercedes V-Class. Both vans have air conditioning and Wi-Fi.

## Planned internal links

- `blog/split-airport-to-dubrovnik-worth-it.html` (is it worth flying into Split)
- `airports/dubrovnik-airport.html` (transfers from Dubrovnik Airport)
- `day-trips/dubrovnik-ston.html` (the day trip)
- `destinations/makarska.html` (the Riviera on the same road south)
- `fleet.html` (vehicles)
- `blog/split-to-dubrovnik-guide.html`: link only after that article's outdated Neum route is corrected (audit 4 Dec).
- Booking: `../index.html?to=dubrovnik#booking` and `?from=dubrovnik` (existing).

## Facts to check

| Fact | Source / status |
|---|---|
| About 3 h 30 min, route via the Pelješac Bridge | Owner-confirmed (`AIRPORT-SPLIT-TRANSFER-FACTS.md`) |
| 246 km | `tools/route_km.json` (Google), already on the page |
| Pelješac Bridge opened in 2022 and the route stays inside Croatia | Public record (opened July 2022); consistent with `blog/split-airport-to-dubrovnik-worth-it` |
| Motorway for the first part, then the bridge, past Ston, then the coast road | General road network; **Ivan to confirm the description** |
| Neum road crosses Bosnia and Herzegovina with border checks | Public knowledge; stated as the older road, not our standard route |
| Old Town closed to cars; drop-off at the nearest point | General knowledge; exact usual point **to confirm with Ivan** |
| Vans: A/C, Wi-Fi, child seats all categories on request in advance; V-Class less luggage than Trafic | Owner-confirmed (facts document) |
| 60 min free waiting, no charge if the flight is cancelled and the passenger does not arrive, free cancellation, -5 % return | Owner-confirmed / site terms |
| Price | Not stated: stamped from `js/pricing.js` only |

## Technical note for Phase 2

The travel time on route pages is checked by `tools/check_prices.py` (2b) against `tools/route_min.json` (188 min, about 3 h 10). Showing the owner-confirmed 3 h 30 needs one of these, decided with Ivan when this page is built:

- add `dubrovnik` to `TIME_SKIP` in `check_prices.py` with a comment that the owner-confirmed time applies; or
- update `route_min.json` for Dubrovnik.

The same applies to the other routes in the facts document.

## Questions for Ivan

1. **Stops on the way:** can guests stop on the way (for example in Ston, or for a coffee break)? Is a short stop included, or agreed and priced separately?
2. **Old Town:** where do you usually drop guests going to the Old Town (Pile Gate, Ploče Gate, another point)? Is there anything guests should know about arriving there in summer?
3. **Return to Split Airport:** how much time before the flight do you usually plan when picking up in Dubrovnik? Do drivers ever use the Neum road instead of the bridge, and if so, when?
