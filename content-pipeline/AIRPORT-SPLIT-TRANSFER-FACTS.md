# Airport Split Transfer: confirmed business facts

The canonical reference for the owner's confirmed operational information
(Ivan, 2026-12-04). Every blog article, destination page, translation and piece of
marketing content about Airport Split Transfer's services uses these facts
instead of generic assumptions. Read this file before writing or editing such
content. Do not copy it into other files; link to it.

## 1. Confirmed transfer times

The owner's real-world estimates:

| Route | Confirmed driving time |
|---|---|
| Split Airport – Trogir | Approximately 10 minutes in normal conditions; up to 25 minutes in summer traffic |
| Split Airport – Baška Voda | Approximately 1 hour 15 minutes; motorway route |
| Split Airport – Makarska | Approximately 1 hour 45 minutes |
| Split Airport – Omiš | Approximately 1 hour during heavy summer traffic |
| Split Airport – Split Ferry Port | Approximately 30–45 minutes, depending on summer traffic |
| Split Airport – Plitvice Lakes | Approximately 2 hours 30 minutes |
| Split Airport – Dubrovnik | Approximately 3 hours 30 minutes; route via Pelješac Bridge |

Rules:

- Do not present summer traffic estimates as guaranteed journey times.
- Clearly distinguish normal conditions from summer congestion.
- Omiš: the owner confirmed approximately one hour because of heavy summer
  traffic. Do not invent a normal-condition estimate.
- Dubrovnik: never describe the route via Neum as the standard route. The
  confirmed standard route is via the Pelješac Bridge.
- Never promise exact arrival times.

## 2. Flight tracking and airport pickup

The business:

- monitors incoming flight status;
- adjusts the pickup time when a flight is delayed;
- does not charge extra for ordinary flight delays;
- provides 60 minutes of free waiting after landing;
- does not charge for a transfer when the flight is cancelled and the
  passenger does not arrive.

Do not invent additional cancellation or refund conditions.

## 3. Vehicles and capacity

| Vehicle | Passenger capacity |
|---|---|
| Škoda Superb | Up to 4 |
| Mercedes V-Class | Up to 7 |
| Renault Trafic | Up to 8 |

Do not describe the vehicles as minibuses unless the owner explicitly confirms
that this terminology is appropriate.

## 4. Van equipment

Both the Mercedes V-Class and the Renault Trafic have:

- air conditioning;
- passenger Wi-Fi;
- child seats available on request, in all categories: infant seats, seats for
  small children and booster seats.

Child seats must be requested in advance.

Luggage:

- The Mercedes V-Class has slightly less luggage space than the Renault Trafic.
- Do not invent an exact luggage capacity or suitcase count.
- Do not claim that both vans have identical luggage capacity.

## 5. Pricing rules

All current prices come from `js/pricing.js` and its actual calculation logic.

Never:

- invent route prices;
- copy old prices from blog articles without verification;
- manually override calculated prices;
- assume that a previous price is still valid.

If a price cannot be verified from the current pricing system, mark it for the
owner's confirmation.

## 6. How to use these facts

For every future article:

1. Read this document before writing.
2. Use confirmed facts when relevant to the topic.
3. Do not force every fact into every article.
4. Distinguish owner-confirmed information from externally researched information.
5. Verify changeable external information using current authoritative sources.
6. Never invent first-hand experiences or customer testimonials.
7. If a necessary fact is missing, ask the owner or mark it as unconfirmed.
8. Keep all six language versions factually consistent: EN, DE, SV, NO, HR and IT.

## Note: existing site figures that differ (recorded 2026-12-04)

These facts were confirmed after some pages were written. The pages below were
not changed when this file was created. When one of them is next edited (as
its own task, approved by Ivan), bring it in line with section 1 in all six languages.

- **Makarska:** the destination page, the Makarska blog articles and several
  other pages say about 1 hour 35 minutes. Confirmed now: about 1 hour 45 minutes.
- **Plitvice Lakes:** `blog/visiting-plitvice` says 2 hours 20 minutes.
  Confirmed: about 2 hours 30 minutes.
- **Dubrovnik:** `blog/split-to-dubrovnik-guide` describes the route through Neum
  (outdated). Other pages say 3 to 3.5 hours. Confirmed: about 3 hours 30 minutes via the
  Pelješac Bridge.
- **Split ferry port:** articles say 25–30 or about 35 minutes. Confirmed:
  about 30–45 minutes depending on summer traffic.
- **Trogir:** articles say 10–15 minutes. Confirmed: about 10 minutes, up to 25
  in summer traffic.
- **Omiš:** articles say about 55 minutes. Confirmed: about 1 hour in heavy
  summer traffic (no normal-condition figure).
- **Baška Voda:** `blog/split-airport-to-baska-voda-transfer` describes the
  coast road through Podstrana and Omiš. Confirmed: motorway route, about 1 hour 15 minutes.
- **"Minibus":** `blog/taxi-vs-private-transfer` uses the word. Not confirmed.
- **Drive times stamped on route pages** come from `tools/route_min.json`
  (computed estimates, checked by `tools/check_prices.py`). Changing that file
  is a separate task.
