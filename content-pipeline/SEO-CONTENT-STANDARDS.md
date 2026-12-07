# SEO content standards: blog articles and destination pages

Permanent rules from Ivan (owner, Airport Split Transfer), set on 2026-12-04.
They apply to every new article, every rewrite and every translation, in every
future session. They take precedence over older targets in
`content-pipeline/README.md` where the two differ (for example the old
"900 to 1400 words" target). Ivan does not need to repeat them.

Guiding rule: ten genuinely useful, different articles are worth more than fifty
generic ones that only take up space on Google.

**Mandatory:** before writing or editing any article, destination page or
marketing content involving Airport Split Transfer's services, read
[`AIRPORT-SPLIT-TRANSFER-FACTS.md`](AIRPORT-SPLIT-TRANSFER-FACTS.md), the
canonical document with the owner's confirmed facts. Where it covers a fact,
it overrides any other figure on the site or in these standards.

## 1. Quality over quantity

Never produce an article just to add a URL or to place a keyword. Do not create:

- generic SEO articles with no original value;
- several articles that answer almost the same question;
- articles that only swap the destination name in the same text;
- texts that repeat what other pages on this site already say;
- padded articles written to reach an imagined word count.

There is no minimum or maximum length. Write as much as it takes to answer the
search intent well, and stop there.

## 2. Original local knowledge and experience

Airport Split Transfer is a real local operator in Split and Dalmatia. Content
should carry information that helps a traveller and that a generic site would
not have:

- local roads and traffic, real distances and drive times;
- the difference between low season and peak season;
- practical information about Split Airport (arrivals, pickup, waiting);
- where hotels, ferry ports, marinas and attractions are and how drop-off works;
- the vehicles and what they carry (passengers, luggage, child seats);
- practical advice for families, groups and travellers with a lot of luggage.

Never invent personal experience, reviews, quotes or claims about what "we"
have seen or done. Where local experience or a fact is missing, list it under
**To confirm with Ivan** and leave the text generic. Do not fill the gap with
invented detail. Never claim that Ivan personally drives every ride.

## 3. Accuracy

Check every fact that can change before writing it, especially distances, drive
times, prices, tolls, opening hours, ferry and catamaran lines and timetables,
entry conditions for attractions (tickets, time slots, closures), and rules and
restrictions (borders, documents, swimming bans).

- Use official sources where they exist (operators, national parks, airport,
  Jadrolinija, bus companies) and note the source and the date checked.
- For anything seasonal or volatile, say it changes and tell the reader where
  to check, instead of printing a figure that will go stale.
- Drive times confirmed by the owner are in `AIRPORT-SPLIT-TRANSFER-FACTS.md`
  and take precedence. Otherwise our distances and drive times come from
  `tools/route_km.json` and `tools/route_min.json` (the figures on the route
  pages). Keep one figure per route across the whole site; if two pages
  disagree, flag it.
- **Our prices** come only from `js/pricing.js` (progressive tariff, return 5%
  off). Never invent a price or type an amount that differs from the pricing
  engine. Use the stamped `<span data-price="route:vehicle">` markup where the
  template supports it, and `python3 tools/check_prices.py` must stay OK.
- If a price or fact is not confirmed, do not present it as fact.

## 4. Structure

The reader gets the answer fast:

- a clear H1 that matches the search intent;
- a short introduction that answers the question at once (no long run-up);
- concrete facts, then H2/H3 sections that are genuinely useful;
- a table or comparison only where it really helps;
- practical tips;
- relevant internal links;
- a natural CTA to the matching service or the booking form.

No generic tourist phrases, no repeated conclusions, and never hide the main
answer deep in the article. Do not repeat the same paragraph twice in one page.

## 5. SEO requirements (every article)

- one clearly defined primary search intent and one primary keyword;
- natural secondary keywords (no keyword stuffing);
- a unique SEO title (60 characters or less, see the title rule in
  `content-pipeline/README.md`) and a good meta description (about 120 to 160
  characters);
- exactly one H1, meaningful H2/H3;
- natural internal links (to the route page, related guides, day trips);
- canonical and hreflang following the existing architecture
  (`tools/sync_i18n.py` writes hreflang; never change URLs).
- Avoid a year in the title unless the page is genuinely updated every year;
  if a year is used, it must be updated on 1 January in all six languages.
- The visible article date must match `datePublished` / `dateModified` in the
  JSON-LD. Never show a date earlier than the real publication date.
- Breadcrumb text must name the page itself.

Do not try to rank one URL for every possible keyword if it blurs the page's
focus. Never create a new URL before checking that no existing page already
covers the same intent (destination pages, blog, day trips, airport pages,
hotel pages, services).

## 6. Distinct purpose per page (no cannibalization)

Each page has its own job. Current roles:

| Page | Intent it owns |
|---|---|
| `/split-airport-transfers` | commercial: book a private transfer / "split airport taxi" |
| `/blog/split-airport-taxi-prices` | prices: what a taxi or transfer costs |
| `/blog/split-airport-transfer-guide` | informational: the options from the airport and how they compare |
| `/blog/split-airport-to-split-taxi-bus-transfer` | getting from the airport into Split city (bus, taxi, transfer) |
| `/destinations/<town>` | the route to that town and back (commercial, one page for both directions) |
| `/blog/split-to-makarska-guide` etc. | a specific informational angle that the route page does not cover |

Pages must not compete for the same keywords without a reason. A destination
page must contain information specific to that place; swapping "Makarska" for
"Trogir" or "Zadar" in the same template is not acceptable. Shared blocks
(booking steps, what is included) are fine only where they are really needed.
Every destination needs enough of its own content to justify its own page.

## 7. AI as an assistant, not an automatic content producer

Use Claude for research, structure, first drafts, keyword analysis, fact
checking, proofreading, translation and finding gaps. Never accept the first
generated text without a critical review: write for a real traveller who will
make a decision or book on the strength of it. Do not disguise AI origin with
artificial stylistic tricks; the goal is quality, originality and usefulness,
not avoiding AI detection.

## 8. User experience and conversion

An article must help the visitor take the next step: link the relevant service,
offer a price check, point to the booking form (`../index.html#booking`, or the
route deep link `?to=<key>#booking`), explain what is included, and answer
common questions. The CTA fits the context and never reads like an aggressive
advert dropped into an informational text.

## 9. Six languages

The site runs in EN, DE, SV, NO, HR and IT. Translations are localized, not
literal: each version must sound natural to a native speaker and use the words
a traveller would actually type into a search engine in that language. No
English constructions left in other languages, no English text segments. Keep
the existing URL, canonical and hreflang structure. DE, SV and NO are written
by hand; HR and IT are generated through `tools/hr|it/build.py` and the `tr_*`
dictionaries (see `content-pipeline/README.md`). House style in all languages:
no em dashes and no spaced en dashes used as dashes (" – "), no emojis.

## Workflow for every new article (run automatically)

1. Read `AIRPORT-SPLIT-TRANSFER-FACTS.md`, then the existing articles and topics (`blog/`, `destinations/`,
   `day-trips/`, `airports/`, `hotel-transfers/`, `services/`,
   `content-pipeline/history.md`, `content-pipeline/drafts/`).
2. Check whether a page with the same search intent already exists. If it
   does, propose improving that page instead of a new URL.
3. Research accurate, current information (official sources first) and note
   the sources.
4. Write original content following sections 1 to 8.
5. Apply all the rules above.
6. Check facts, prices (`check_prices.py`), distances and internal links.
7. Check the translations if they are part of the task (section 9).
8. Run a final SEO control: title, meta, single H1, headings, canonical,
   hreflang, JSON-LD, visible date, breadcrumb, CTA.

Every draft ends with **Facts to check** (each changeable fact and its source)
and **To confirm with Ivan** (first-hand questions). Nothing is published until
Ivan approves it.
