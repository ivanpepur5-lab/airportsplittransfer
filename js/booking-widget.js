/* ==========================================================================
   PREMIUM TRANSFER — Shared booking widget
   Single source of truth for the quick-booking form used on the homepage
   and on split-airport-transfers.html in every language. The markup
   lives in partials/booking-widget[.de|.sv].html; this file fetches it into
   <div id="booking-widget-mount"></div> and wires up all interactivity.
   Depends on js/pricing.js (VEHICLES, DESTINATION_NAMES, calculateTotal,
   formatEUR, vehiclesForPassengers) being loaded first.
   ========================================================================== */

// The page's <html lang> picks the UI strings and which translated copy of
// the widget markup to load (partials/booking-widget[.de|.sv].html).
const BW_LANG = (function(){
  const l = (document.documentElement.lang || 'en').slice(0, 2);
  return (l === 'de' || l === 'sv' || l === 'no' || l === 'hr' || l === 'it') ? l : 'en';
})();
const BW_SCRIPT_SRC = document.currentScript ? document.currentScript.src : '';
const BW_TEXT = {
  en: {
    datePlaceholder: 'Select date',
    legend: 'Trip Details', legendReturn: 'Outbound & Return',
    date: 'Date', dateReturn: 'Outbound Date', time: 'Time', timeReturn: 'Outbound Time',
    oneway: 'One way', ret: 'Return', priceOneway: '(one way)', priceReturn: '(return)',
    noteReturn: 'Return fare: includes an automatic 5% discount on the total price.',
    noteOneway: km => `${km} km · fixed price, all-inclusive.`,
    at: ' at ', sending: 'Sending...', submit: 'Book Now',
    error: 'Something went wrong sending your booking. Please try again or contact us on WhatsApp.'
  },
  de: {
    datePlaceholder: 'Datum wählen',
    legend: 'Fahrtdetails', legendReturn: 'Hin- & Rückfahrt',
    date: 'Datum', dateReturn: 'Hinfahrtdatum', time: 'Uhrzeit', timeReturn: 'Hinfahrtzeit',
    oneway: 'Einfache Fahrt', ret: 'Rückfahrt', priceOneway: '(einfache Fahrt)', priceReturn: '(Hin- & Rückfahrt)',
    noteReturn: 'Rückfahrtpreis: enthält automatisch 5% Rabatt auf den Gesamtpreis.',
    noteOneway: km => `${km} km · Festpreis, alles inklusive.`,
    at: ' um ', sending: 'Wird gesendet...', submit: 'Jetzt Buchen',
    error: 'Beim Senden Ihrer Buchung ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut oder kontaktieren Sie uns per WhatsApp.'
  },
  sv: {
    datePlaceholder: 'Välj datum',
    legend: 'Resedetaljer', legendReturn: 'Utresa & Retur',
    date: 'Datum', dateReturn: 'Utresedatum', time: 'Tid', timeReturn: 'Utresetid',
    oneway: 'Enkel Resa', ret: 'Returresa', priceOneway: '(enkel resa)', priceReturn: '(retur)',
    noteReturn: 'Returpris: inkluderar automatiskt 5 % rabatt på totalpriset.',
    noteOneway: km => `${km} km · fast pris, allt inkluderat.`,
    at: ' kl. ', sending: 'Skickar...', submit: 'Boka Nu',
    error: 'Något gick fel när din bokning skickades. Försök igen eller kontakta oss via WhatsApp.'
  },
  no: {
    datePlaceholder: 'Velg dato',
    legend: 'Reisedetaljer', legendReturn: 'Utreise & Retur',
    date: 'Dato', dateReturn: 'Utreisedato', time: 'Klokkeslett', timeReturn: 'Utreisetid',
    oneway: 'Enveis', ret: 'Tur-retur', priceOneway: '(enveis)', priceReturn: '(tur-retur)',
    noteReturn: 'Tur-retur-pris: inkluderer automatisk 5 % rabatt på totalprisen.',
    noteOneway: km => `${km} km · fastpris, alt inkludert.`,
    at: ' kl. ', sending: 'Sender...', submit: 'Bestill Nå',
    error: 'Noe gikk galt da bestillingen skulle sendes. Prøv igjen eller kontakt oss på WhatsApp.'
  },
  hr: {
    datePlaceholder: 'Odaberi datum',
    legend: 'Detalji vožnje', legendReturn: 'Polazak i povratak',
    date: 'Datum', dateReturn: 'Datum polaska', time: 'Vrijeme', timeReturn: 'Vrijeme polaska',
    oneway: 'U jednom smjeru', ret: 'Povratna', priceOneway: '(u jednom smjeru)', priceReturn: '(povratna)',
    noteReturn: 'Povratna cijena: uključuje automatski popust od 5% na ukupnu cijenu.',
    noteOneway: km => `${km} km · fiksna cijena, sve uključeno.`,
    at: ' u ', sending: 'Šaljem...', submit: 'Rezerviraj',
    error: 'Nešto je pošlo po krivu pri slanju rezervacije. Pokušajte ponovno ili nam se javite na WhatsApp.'
  },
  it: {
    datePlaceholder: 'Scegli la data',
    legend: 'Dettagli del viaggio', legendReturn: 'Andata e ritorno',
    date: 'Data', dateReturn: 'Data di andata', time: 'Ora', timeReturn: 'Ora di andata',
    oneway: 'Solo andata', ret: 'Andata e ritorno', priceOneway: '(solo andata)', priceReturn: '(andata e ritorno)',
    noteReturn: 'Prezzo andata e ritorno: include automaticamente uno sconto del 5% sul totale.',
    noteOneway: km => `${km} km · prezzo fisso, tutto incluso.`,
    at: ' alle ', sending: 'Invio in corso...', submit: 'Prenota ora',
    error: 'Si è verificato un errore durante l\'invio della prenotazione. Riprova o contattaci su WhatsApp.'
  }
}[BW_LANG];

let currentTrip = 'oneway';
let currentVehicle = 'skoda';
let currentDistanceKm = null;   // real driving distance once resolved — the only thing pricing depends on now
let currentDistanceKey = '';    // routeKey() the distance above was resolved for; a price is only valid while it still matches
let distanceService = null;     // lazy-created google.maps.DistanceMatrixService instance (legacy fallback only)

/** Normalised pickup|dropoff pair — identifies which route a distance belongs to. */
function routeKey(){
  return document.getElementById('b-pickup').value.trim().toLowerCase() + '|' +
         document.getElementById('b-dropoff').value.trim().toLowerCase();
}

function setTripType(type){
  currentTrip = type;
  document.getElementById('trip-oneway').classList.toggle('active', type==='oneway');
  document.getElementById('trip-return').classList.toggle('active', type==='return');
  document.getElementById('b-trip-type').value = type;
  const isReturn = type === 'return';
  document.getElementById('return-fields-row').style.display = isReturn ? 'grid' : 'none';
  document.getElementById('trip-details-legend').textContent = isReturn ? BW_TEXT.legendReturn : BW_TEXT.legend;
  document.getElementById('b-date-label').textContent = isReturn ? BW_TEXT.dateReturn : BW_TEXT.date;
  document.getElementById('b-time-label').textContent = isReturn ? BW_TEXT.timeReturn : BW_TEXT.time;
  const rd = document.getElementById('b-return-date'), rt = document.getElementById('b-return-time');
  if(isReturn){ rd.setAttribute('required',''); rt.setAttribute('required',''); }
  else { rd.removeAttribute('required'); rt.removeAttribute('required'); rd.value=''; rt.value=''; }
  updateSummary();
}

function selectVehicle(key){
  const opt = document.getElementById('vopt-' + key);
  if(opt.classList.contains('disabled')) return;
  currentVehicle = key;
  document.querySelectorAll('.vehicle-opt').forEach(el => el.classList.remove('active'));
  opt.classList.add('active');
  document.getElementById('b-vehicle').value = key;
  updateSummary();
}

function onPaxChange(){
  const pax = parseInt(document.getElementById('b-pax').value, 10);
  const eligible = vehiclesForPassengers(pax);
  Object.keys(VEHICLES).forEach(key => {
    const opt = document.getElementById('vopt-' + key);
    if(eligible.includes(key)){
      opt.classList.remove('disabled');
    } else {
      opt.classList.add('disabled');
      opt.classList.remove('active');
    }
  });
  if(!eligible.includes(currentVehicle)){
    currentVehicle = eligible[0];
    document.getElementById('b-vehicle').value = currentVehicle || '';
    document.querySelectorAll('.vehicle-opt').forEach(el => el.classList.remove('active'));
    if(currentVehicle) document.getElementById('vopt-' + currentVehicle).classList.add('active');
  }
  updateSummary();
}

/**
 * Animates a price element's displayed number from whatever it last showed
 * (tracked in data-val) up or down to the new total, instead of the value
 * just snapping — most noticeable the first time a route prices out, where
 * it counts up from zero.
 */
function animatePriceTo(el, to){
  if(!el) return;
  const animId = (el._animId || 0) + 1;
  el._animId = animId; // a newer call supersedes any animation still running on this element
  const from = Number(el.dataset.val || 0);
  if(from === to){ el.textContent = formatEUR(to); el.dataset.val = to; return; }
  const duration = 500;
  const start = performance.now();
  function tick(now){
    if(el._animId !== animId) return;
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = formatEUR(Math.round(from + (to - from) * eased));
    if(progress < 1) requestAnimationFrame(tick);
    else el.dataset.val = to;
  }
  requestAnimationFrame(tick);
}

/**
 * Recomputes and re-renders everything from current state: same-address
 * check, tiered price (via pricing.js calculateTotal), the live price bar,
 * the sidebar summary, the trip-summary card, and the hidden Netlify Forms
 * fields that carry the quoted price/distance through to the driver.
 */
function updateSummary(){
  const pax = document.getElementById('b-pax').value;
  const isReturn = currentTrip === 'return';
  const pickupText = document.getElementById('b-pickup').value.trim();
  const dropoffText = document.getElementById('b-dropoff').value.trim();

  const sameAddress = pickupText && dropoffText && pickupText.toLowerCase() === dropoffText.toLowerCase();
  document.getElementById('address-error').style.display = sameAddress ? 'block' : 'none';

  const bothEntered = pickupText.length > 0 && dropoffText.length > 0;

  const distanceValid = currentDistanceKm != null && currentDistanceKey === routeKey();
  const total = (!sameAddress && distanceValid)
    ? calculateTotal(currentDistanceKm, currentVehicle, currentTrip)
    : null;

  // state: 'empty' (nothing entered yet), 'priced' (distance resolved), 'unpriced' (entered but no distance yet / same address)
  let state;
  if(!bothEntered){
    state = 'empty';
  } else if(total === null){
    state = 'unpriced';
  } else {
    state = 'priced';
  }

  // Compact form: the vehicles and contact fields open once the route has
  // either a price or a finished lookup that couldn't price it.
  if(bothEntered && !sameAddress && currentDistanceKey === routeKey()){
    openStep2();
    trackPriceView(total !== null, total);
  }

  // --- Price on each vehicle card, so switching vehicle never looks like a price jump ---
  ['skoda', 'vclass', 'trafic'].forEach(key => {
    const el = document.getElementById('vprice-' + key);
    if(!el) return;
    const p = state === 'priced' ? calculateTotal(currentDistanceKm, key, currentTrip) : null;
    el.textContent = p === null ? '' : formatEUR(p);
  });
  // Hints under the cards: prompt before an address is entered, fallback when it can't be priced.
  document.getElementById('live-price-loading').style.display = 'none';
  document.getElementById('live-price-empty').style.display = state === 'empty' ? 'block' : 'none';
  document.getElementById('live-price-unpriced').style.display = state === 'unpriced' ? 'block' : 'none';
  document.getElementById('live-price-bar').style.display = state === 'priced' ? 'none' : 'block';
  // Total for the selected vehicle, repeated on the submit button.
  const submitPrice = document.getElementById('submit-price');
  if(submitPrice) submitPrice.textContent = state === 'priced' ? ' · ' + formatEUR(total) : '';

  // --- Sidebar price summary ---
  document.getElementById('summary-empty').style.display = state === 'empty' ? 'block' : 'none';
  document.getElementById('summary-priced').style.display = state === 'priced' ? 'block' : 'none';
  document.getElementById('summary-unpriced').style.display = state === 'unpriced' ? 'block' : 'none';
  document.getElementById('summary-box').classList.toggle('is-empty', state === 'empty');
  if(state === 'priced'){
    document.getElementById('sum-route').textContent = pickupText + ' → ' + dropoffText;
    document.getElementById('sum-trip').textContent = isReturn ? BW_TEXT.ret : BW_TEXT.oneway;
    document.getElementById('sum-vehicle').textContent = VEHICLES[currentVehicle] ? VEHICLES[currentVehicle].name : '—';
    document.getElementById('sum-pax').textContent = pax;
    animatePriceTo(document.getElementById('sum-total'), total);
    document.getElementById('sum-note').textContent = isReturn
      ? BW_TEXT.noteReturn
      : BW_TEXT.noteOneway(currentDistanceKm.toFixed(1));
  }

  // --- Hidden fields so the real Netlify Forms submission carries the quote ---
  document.getElementById('b-distance-km').value = distanceValid ? currentDistanceKm.toFixed(1) : '';
  document.getElementById('b-calculated-price').value = total != null ? total : '';

  const waNumbers = {skoda:'385917856056', vclass:'385955482972', trafic:'385955482972'};
  const waBtn = document.getElementById('wa-btn');
  if(waBtn && waNumbers[currentVehicle]) waBtn.href = 'https://wa.me/' + waNumbers[currentVehicle];

  const date = document.getElementById('b-date').value;
  const time = document.getElementById('b-time').value;
  const rDate = document.getElementById('b-return-date').value;
  const rTime = document.getElementById('b-return-time').value;
  document.getElementById('ts-route').textContent = (pickupText || '—') + ' → ' + (dropoffText || '—');
  document.getElementById('ts-trip').textContent = isReturn ? BW_TEXT.ret : BW_TEXT.oneway;
  document.getElementById('ts-outbound').textContent = (date || '—') + (time ? BW_TEXT.at + time : '');
  document.getElementById('ts-pax').textContent = pax;
  document.getElementById('ts-return-row').style.display = isReturn ? 'flex' : 'none';
  if(isReturn){
    document.getElementById('ts-return').textContent = (rDate || '—') + (rTime ? BW_TEXT.at + rTime : '');
  }
}

/**
 * Compact form only (the partials without #bw-step2 skip all of this).
 * Once open it stays open, so editing the route never hides what the guest
 * has already typed further down.
 */
function openStep2(){
  const step2 = document.getElementById('bw-step2');
  if(step2) step2.classList.add('is-open');
  const seePrice = document.getElementById('bw-see-price');
  if(seePrice) seePrice.hidden = true;
}
// "See fixed price" under the short form: shows the next step before the
// route is filled in. With an address missing it takes the guest to that
// field; with both filled it opens the vehicles and prices straight away.
function onSeePriceClick(){
  const pickup = document.getElementById('b-pickup');
  const dropoff = document.getElementById('b-dropoff');
  const missing = !pickup.value.trim() ? pickup : (!dropoff.value.trim() ? dropoff : null);
  if(missing){
    missing.focus();
    const field = missing.closest('.field') || missing;
    field.classList.remove('bw-nudge');
    void field.offsetWidth;
    field.classList.add('bw-nudge');
    return;
  }
  openStep2();
  updateSummary();
}
// Phones show an empty date input as a blank box; give it a placeholder
// until a date is picked (CSS draws it from data-placeholder).
function syncDatePlaceholders(){
  ['b-date', 'b-return-date'].forEach(id => {
    const el = document.getElementById(id);
    if(!el) return;
    el.setAttribute('data-placeholder', BW_TEXT.datePlaceholder);
    el.classList.toggle('has-value', !!el.value);
  });
}
// GA4 "view_price": the guest has reached the vehicles and prices. Sent
// once per page view, the first time the rest of the form opens, so that
// view_price -> generate_lead shows how many who saw a price went on to book.
// price_shown is "no" when the route could not be priced (the guest only saw
// the "contact us for a quote" hint).
let priceViewTracked = false;
function trackPriceView(priced, total){
  if(priceViewTracked || !document.getElementById('bw-step2')) return;
  if(typeof sendGaEvent !== 'function' || typeof placeForAnalytics !== 'function') return;
  priceViewTracked = true;
  const params = {
    form_location: 'booking_form',
    pickup: placeForAnalytics(document.getElementById('b-pickup').value),
    destination: placeForAnalytics(document.getElementById('b-dropoff').value),
    trip_type: currentTrip,
    price_shown: priced ? 'yes' : 'no'
  };
  if(priced){ params.value = total; params.currency = 'EUR'; }
  Object.keys(params).forEach(k => { if(params[k] === undefined) delete params[k]; });
  sendGaEvent('view_price', params);
}

// If Maps never answers (blocked, offline, no key), the guest must still be
// able to book: open the rest of the form shortly after they leave a filled
// route field, and the "can't find your destination" hint covers the price.
let step2FallbackTimer = null;
function armStep2Fallback(){
  clearTimeout(step2FallbackTimer);
  step2FallbackTimer = setTimeout(() => {
    // Never open the rest of the form while the guest is still typing an address;
    // leaving the field (blur) arms this again.
    const typing = document.activeElement && (document.activeElement.id === 'b-pickup' || document.activeElement.id === 'b-dropoff');
    if(typing) return;
    if(document.getElementById('b-pickup').value.trim() && document.getElementById('b-dropoff').value.trim()){
      openStep2();
      updateSummary();
      // Only when Maps is missing altogether; a lookup still in flight reports itself.
      if(typeof google === 'undefined' || !google.maps) trackPriceView(false);
    }
  }, 2500);
}

function showTripSummary(){
  document.getElementById('trip-summary-view').style.display = 'block';
  document.getElementById('trip-edit-view').style.display = 'none';
}
function showTripEdit(){
  document.getElementById('trip-summary-view').style.display = 'none';
  document.getElementById('trip-edit-view').style.display = 'block';
}

/** Swaps pickup and dropoff — text and hidden lat/lng together. Distance is symmetric, so it stays valid. */
function swapAddresses(){
  const pickupInput = document.getElementById('b-pickup');
  const dropoffInput = document.getElementById('b-dropoff');
  const pLat = document.getElementById('b-pickup-lat'), pLng = document.getElementById('b-pickup-lng');
  const dLat = document.getElementById('b-dropoff-lat'), dLng = document.getElementById('b-dropoff-lng');

  const wasValid = currentDistanceKm != null && currentDistanceKey === routeKey();
  const tmpText = pickupInput.value; pickupInput.value = dropoffInput.value; dropoffInput.value = tmpText;
  if(wasValid) currentDistanceKey = routeKey();
  const tmpLat = pLat.value; pLat.value = dLat.value; dLat.value = tmpLat;
  const tmpLng = pLng.value; pLng.value = dLng.value; dLng.value = tmpLng;

  updateSummary();
}

/**
 * Initializes Google Places Autocomplete on the pickup/dropoff fields.
 * Called by the Google Maps script's callback once it has loaded.
 * Restricted to Croatia. Selecting a suggestion fills the field with a
 * clean formatted address and immediately kicks off a real distance lookup.
 */
// For most addresses place.formatted_address is already a good, specific
// display value. But for large natural-feature POIs (national parks,
// lakes, mountains...) Google often has no street-level address for it and
// formatted_address collapses to just the country (e.g. "Hrvatska") —
// silently dropping the place name itself. Prepending place.name whenever
// it isn't already part of the address keeps those cases readable, e.g.
// "Nacionalni park Krka, Hrvatska" instead of a bare "Hrvatska".
function placeDisplayValue(place){
  if(!place) return '';
  const name = (place.name || '').trim();
  const address = (place.formatted_address || '').trim();
  if(name && address && !address.toLowerCase().includes(name.toLowerCase())){
    return name + ', ' + address;
  }
  return address || name || '';
}

/**
 * Address suggestions.
 *
 * Preferred: Places API (New) autocomplete data (AutocompleteSuggestion), shown
 * in our own list under the existing text input. The legacy
 * google.maps.places.Autocomplete widget is closed to new Google customers, and
 * the new PlaceAutocompleteElement would replace the input itself; keeping the
 * input means its name, its styling and every piece of code reading its value
 * stay exactly as they are.
 *
 * Fallback: if the new API cannot be used (not enabled for the key, network
 * error) the first failing request switches the page to the legacy widget, so
 * visitors keep getting suggestions.
 *
 * Google requires its attribution next to predictions shown outside a Google
 * map; the list ends with the text "Google Maps" in the permitted style.
 */
let suggestInstances = [];
let suggestNewBroken = false;

function placeDisplayValueNew(place){
  return placeDisplayValue({ name: place && place.displayName, formatted_address: place && place.formattedAddress });
}

function attachAddressSuggestions(placesLib, inputId, latId, lngId){
  const input = document.getElementById(inputId);
  if(!input) return;
  const host = input.closest('.field') || input.parentNode;
  const list = document.createElement('ul');
  list.className = 'addr-suggest';
  list.id = inputId + '-suggest';
  list.setAttribute('role', 'listbox');
  list.hidden = true;
  host.appendChild(list);
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', list.id);

  let items = [], active = -1, token = null, timer = null, seq = 0, disabled = false;

  function close(){
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }
  function highlight(i){
    active = i;
    Array.from(list.querySelectorAll('li[role="option"]')).forEach((li, n) => li.setAttribute('aria-selected', n === i ? 'true' : 'false'));
    if(i >= 0){
      input.setAttribute('aria-activedescendant', inputId + '-opt-' + i);
      const li = document.getElementById(inputId + '-opt-' + i);
      if(li && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
  }
  function render(){
    list.textContent = '';
    items.forEach((s, i) => {
      const li = document.createElement('li');
      li.id = inputId + '-opt-' + i;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.dataset.i = i;
      const main = document.createElement('span');
      main.textContent = s.placePrediction.mainText ? s.placePrediction.mainText.toString() : s.placePrediction.text.toString();
      li.appendChild(main);
      const sec = s.placePrediction.secondaryText ? s.placePrediction.secondaryText.toString() : '';
      if(sec){ const small = document.createElement('small'); small.textContent = sec; li.appendChild(small); }
      list.appendChild(li);
    });
    const attr = document.createElement('li');
    attr.className = 'addr-attr';
    attr.setAttribute('role', 'presentation');
    attr.textContent = 'Google Maps';
    list.appendChild(attr);
    list.hidden = items.length === 0;
    input.setAttribute('aria-expanded', items.length ? 'true' : 'false');
    active = -1;
  }
  function fetchSuggestions(){
    const text = input.value.trim();
    if(disabled || text.length < 2){ items = []; close(); return; }
    if(!token) token = new placesLib.AutocompleteSessionToken();
    const mine = ++seq;
    placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
      input: text, includedRegionCodes: ['hr'], sessionToken: token
    }).then(res => {
      if(mine !== seq || disabled) return; // a newer keystroke owns the list
      items = (res.suggestions || []).filter(s => s.placePrediction).slice(0, 5);
      render();
    }, err => {
      if(mine !== seq || disabled) return;
      console.warn('Places API (New) failed, switching to the legacy autocomplete:', err);
      suggestNewBroken = true;
      suggestInstances.forEach(x => x.disable());
      initPlacesAutocompleteLegacy();
    });
  }
  function choose(i){
    const s = items[i];
    if(!s) return;
    const prediction = s.placePrediction;
    clearTimeout(timer); seq++; items = []; close();
    token = null; // the session ends with a selection
    const fallbackText = prediction.text.toString();
    const place = prediction.toPlace();
    place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] }).then(() => {
      input.value = placeDisplayValueNew(place) || fallbackText;
      if(place.location){
        document.getElementById(latId).value = place.location.lat();
        document.getElementById(lngId).value = place.location.lng();
      }
    }, () => { input.value = fallbackText; }).then(() => { updateSummary(); maybeFetchDistance(); });
  }

  input.addEventListener('input', () => {
    if(disabled) return;
    clearTimeout(timer);
    timer = setTimeout(fetchSuggestions, 180);
  });
  input.addEventListener('keydown', e => {
    if(disabled || list.hidden || !items.length) return;
    if(e.key === 'ArrowDown'){ e.preventDefault(); highlight((active + 1) % items.length); }
    else if(e.key === 'ArrowUp'){ e.preventDefault(); highlight(active <= 0 ? items.length - 1 : active - 1); }
    else if(e.key === 'Enter' && active >= 0){ e.preventDefault(); choose(active); }
    else if(e.key === 'Escape'){ close(); }
  });
  input.addEventListener('blur', () => setTimeout(close, 150));
  list.addEventListener('mousedown', e => {
    e.preventDefault(); // keep focus in the input so blur does not close the list first
    const li = e.target.closest('li[role="option"]');
    if(li) choose(parseInt(li.dataset.i, 10));
  });
  suggestInstances.push({ disable(){ disabled = true; clearTimeout(timer); items = []; close(); list.remove(); } });
}

function initPlacesAutocomplete(){
  if(typeof google === 'undefined' || !google.maps || !google.maps.places) return;
  if(!suggestNewBroken && typeof google.maps.importLibrary === 'function'){
    google.maps.importLibrary('places').then(lib => {
      if(!lib.AutocompleteSuggestion || !lib.AutocompleteSessionToken) throw new Error('Places API (New) classes missing');
      attachAddressSuggestions(lib, 'b-pickup', 'b-pickup-lat', 'b-pickup-lng');
      attachAddressSuggestions(lib, 'b-dropoff', 'b-dropoff-lat', 'b-dropoff-lng');
      maybeFetchDistance();
    }).catch(err => {
      console.warn('Places library unavailable, using the legacy autocomplete:', err);
      suggestNewBroken = true;
      initPlacesAutocompleteLegacy();
    });
    return;
  }
  initPlacesAutocompleteLegacy();
}

let legacyAutocompleteStarted = false;
function initPlacesAutocompleteLegacy(){
  if(legacyAutocompleteStarted) return;
  legacyAutocompleteStarted = true;
  if(typeof google === 'undefined' || !google.maps || !google.maps.places || !google.maps.places.Autocomplete) return;

  const pickupInput = document.getElementById('b-pickup');
  const dropoffInput = document.getElementById('b-dropoff');
  const options = { componentRestrictions: { country: 'hr' }, fields: ['geometry', 'formatted_address', 'name'] };

  const pickupAutocomplete = new google.maps.places.Autocomplete(pickupInput, options);
  pickupAutocomplete.addListener('place_changed', () => {
    const place = pickupAutocomplete.getPlace();
    const display = placeDisplayValue(place);
    if(display) pickupInput.value = display;
    if(place && place.geometry && place.geometry.location){
      document.getElementById('b-pickup-lat').value = place.geometry.location.lat();
      document.getElementById('b-pickup-lng').value = place.geometry.location.lng();
    }
    updateSummary();
    maybeFetchDistance();
  });

  const dropoffAutocomplete = new google.maps.places.Autocomplete(dropoffInput, options);
  dropoffAutocomplete.addListener('place_changed', () => {
    const place = dropoffAutocomplete.getPlace();
    const display = placeDisplayValue(place);
    if(display) dropoffInput.value = display;
    if(place && place.geometry && place.geometry.location){
      document.getElementById('b-dropoff-lat').value = place.geometry.location.lat();
      document.getElementById('b-dropoff-lng').value = place.geometry.location.lng();
    }
    updateSummary();
    maybeFetchDistance();
  });

  // Maps just became ready — if a route was already typed/prefilled before
  // this finished loading (e.g. the ?to= deep-link case), the earlier
  // maybeFetchDistance() call would have silently no-opped on google.maps
  // being undefined with no retry. Give it one more shot now.
  maybeFetchDistance();
}
// If the Google Maps script hasn't loaded yet (or the API key isn't set), this
// callback simply never fires — the fields still work as plain text inputs,
// they just won't show autocomplete suggestions. The distance lookup below
// still works from the typed address text directly in that case.

let distanceFetchTimer = null;
let lastDistanceFetchKey = '';

/** Debounced trigger — called on every keystroke and after every Places selection. */
function maybeFetchDistance(){
  clearTimeout(distanceFetchTimer);
  const p = document.getElementById('b-pickup').value.trim(), d = document.getElementById('b-dropoff').value.trim();
  const willFetch = p && d && p.toLowerCase() !== d.toLowerCase() &&
    !(currentDistanceKm != null && currentDistanceKey === routeKey()) &&
    typeof google !== 'undefined' && google.maps;
  if(willFetch){
    document.getElementById('live-price-bar').style.display = 'block';
    document.getElementById('live-price-unpriced').style.display = 'none';
    document.getElementById('live-price-loading').style.display = 'block';
  }
  distanceFetchTimer = setTimeout(() => {
    const pickupText = document.getElementById('b-pickup').value.trim();
    const dropoffText = document.getElementById('b-dropoff').value.trim();
    if(!pickupText || !dropoffText) return;
    if(pickupText.toLowerCase() === dropoffText.toLowerCase()) return; // same-address guard handles this in updateSummary
    const key = pickupText.toLowerCase() + '|' + dropoffText.toLowerCase();
    if(key === lastDistanceFetchKey && currentDistanceKm != null && currentDistanceKey === key) return; // avoid refetching the same pair
    lastDistanceFetchKey = key;
    fetchDistance(pickupText, dropoffText);
  }, 600);
}

/**
 * Real driving distance, in km, for two typed addresses.
 *
 * Preferred: the Routes library (google.maps.routes.RouteMatrix), the
 * replacement for the deprecated DistanceMatrixService. It is the
 * browser-safe client library (the raw REST endpoints do not support CORS
 * from the browser), and it geocodes the typed address text itself, so this
 * works whether or not a Places suggestion was explicitly clicked.
 * TRAFFIC_UNAWARE keeps the distance independent of the time of day, as the
 * old service was, so a route always prices the same.
 *
 * Fallback: if the Routes library cannot be used (not loaded, the Routes API
 * not enabled for the key, network error), the legacy DistanceMatrixService
 * answers instead for the rest of the page view, so pricing never goes dark.
 *
 * Both lookups resolve to a number of km, or null when no driving route exists.
 */
let routeMatrixClass = null;       // google.maps.routes.RouteMatrix, once the library is imported
let routesLibraryBroken = false;   // true after a Routes failure: use the legacy service from then on

function lookupDistanceKmRoutes(pickupText, dropoffText){
  const load = routeMatrixClass
    ? Promise.resolve(routeMatrixClass)
    : google.maps.importLibrary('routes').then(lib => (routeMatrixClass = lib.RouteMatrix));
  return load.then(RouteMatrix => RouteMatrix.computeRouteMatrix({
    origins: [pickupText],
    destinations: [dropoffText],
    travelMode: 'DRIVING',
    routingPreference: 'TRAFFIC_UNAWARE',
    fields: ['distanceMeters', 'condition']
  })).then(response => {
    const rows = response && response.matrix && response.matrix.rows;
    const item = rows && rows[0] && rows[0].items && rows[0].items[0];
    if(item && item.condition === 'ROUTE_EXISTS' && item.distanceMeters != null) return item.distanceMeters / 1000;
    return null;
  });
}

function lookupDistanceKmLegacy(pickupText, dropoffText){
  return new Promise(resolve => {
    if(!distanceService) distanceService = new google.maps.DistanceMatrixService();
    distanceService.getDistanceMatrix({
      origins: [pickupText],
      destinations: [dropoffText],
      travelMode: google.maps.TravelMode.DRIVING,
      unitSystem: google.maps.UnitSystem.METRIC
    }, (response, status) => {
      if(status !== 'OK'){
        console.warn('DistanceMatrixService failed:', status);
        resolve(null);
        return;
      }
      const element = response && response.rows && response.rows[0] && response.rows[0].elements && response.rows[0].elements[0];
      resolve(element && element.status === 'OK' ? element.distance.value / 1000 : null);
    });
  });
}

function fetchDistance(pickupText, dropoffText){
  if(typeof google === 'undefined' || !google.maps){
    console.warn('Google Maps not loaded — cannot calculate distance.');
    return;
  }
  document.getElementById('live-price-bar').style.display = 'block';
  document.getElementById('live-price-empty').style.display = 'none';
  document.getElementById('live-price-unpriced').style.display = 'none';
  document.getElementById('live-price-loading').style.display = 'block';

  const requestKey = pickupText.toLowerCase() + '|' + dropoffText.toLowerCase();
  const done = km => {
    if(requestKey !== routeKey()) return; // the addresses changed while this was in flight — a newer lookup owns the price
    currentDistanceKey = requestKey;
    if(km == null) console.warn('No driving route found between these addresses.');
    // One decimal, exactly what is submitted as distance_km: the price shown and
    // the price the server recomputes from the submitted value are then identical.
    currentDistanceKm = km == null ? null : Math.round(km * 10) / 10;
    updateSummary();
  };
  const legacy = () => lookupDistanceKmLegacy(pickupText, dropoffText).then(done);

  if(routesLibraryBroken || typeof google.maps.importLibrary !== 'function') return legacy();
  lookupDistanceKmRoutes(pickupText, dropoffText)
    .then(km => ({ ok: true, km }), err => ({ ok: false, err }))
    .then(r => {
      if(r.ok) return done(r.km);
      console.warn('Routes library failed, using DistanceMatrixService:', r.err);
      routesLibraryBroken = true;
      return legacy();
    });
}

// GA4 key event, fired once the booking form has actually been accepted by
// Netlify Forms (see the fetch().then() success handler in submitBooking()
// below) — never on a failed/pending submission. Pushed as a plain object
// with an "event" key, which is the shape a Google Tag Manager container's
// Custom Event trigger listens for on window.dataLayer, so this becomes
// visible in GTM's Preview mode the moment a GTM snippet is added to the
// site. Today there's no GTM container installed here (GA4 loads directly
// via gtag.js — see the consent-gated script in <head>), so gtag() is also
// called directly to actually get the event into GA4 right now. If GTM is
// added later and given its own GA4 event tag on this same dataLayer
// event, drop the direct gtag() call below to avoid double-counting.
function trackQualifyLead(){
  const params = {
    form_name: 'booking',
    trip_type: (document.getElementById('b-trip-type') || {}).value || 'oneway',
    vehicle: currentVehicle || (document.getElementById('b-vehicle') || {}).value || '',
    passengers: (document.getElementById('b-pax') || {}).value || '',
  };
  const price = parseFloat((document.getElementById('b-calculated-price') || {}).value);
  if(Number.isFinite(price) && price > 0){
    params.value = price;
    params.currency = 'EUR';
  }
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(Object.assign({ event: 'qualify_lead' }, params));
  if(typeof gtag === 'function'){
    gtag('event', 'qualify_lead', params);
  }
  // GA4 conversion: same moment (accepted submission), town-level route only.
  if(typeof trackGenerateLead === 'function'){
    trackGenerateLead({
      form_location: 'booking_form',
      pickup: placeForAnalytics((document.getElementById('b-pickup') || {}).value),
      destination: placeForAnalytics((document.getElementById('b-dropoff') || {}).value),
      trip_type: params.trip_type,
      vehicle: params.vehicle,
      value: params.value,
      currency: params.currency,
    });
  }
}

function submitBooking(e){
  e.preventDefault();
  // Safety net: never submit a vehicle that can't seat the entered
  // passengers, even if some path failed to keep the hidden b-vehicle
  // field in sync with the visible selection. Suitcases are deliberately
  // not part of this: the count says nothing about bag size, so it is
  // passed along as information only and never changes the vehicle.
  const submitPax = parseInt(document.getElementById('b-pax').value, 10);
  const vehicleFits = key => VEHICLES[key] && submitPax >= VEHICLES[key].minPax && submitPax <= VEHICLES[key].maxPax;
  if(!vehicleFits(currentVehicle)){
    const fallbackVehicle = Object.keys(VEHICLES).find(vehicleFits);
    if(fallbackVehicle){
      currentVehicle = fallbackVehicle;
      document.getElementById('b-vehicle').value = fallbackVehicle;
      document.querySelectorAll('.vehicle-opt').forEach(el => el.classList.toggle('active', el.id === 'vopt-' + fallbackVehicle));
    }
  }
  // Hidden price/distance fields must describe exactly this route and vehicle.
  updateSummary();
  const pickupText = document.getElementById('b-pickup').value.trim();
  const dropoffText = document.getElementById('b-dropoff').value.trim();
  if(pickupText && dropoffText && pickupText.toLowerCase() === dropoffText.toLowerCase()){
    document.getElementById('address-error').style.display = 'block';
    document.getElementById('b-dropoff').focus();
    return false;
  }
  const form = document.getElementById('booking-form');
  const submitBtn = form.querySelector('button[type="submit"]');
  const formData = new FormData(form);
  const submitPriceEl = document.getElementById('submit-price');
  if(submitBtn){ submitBtn.disabled = true; submitBtn.textContent = BW_TEXT.sending; }
  fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(formData).toString()
  })
    .then((response) => {
      // fetch() only rejects on a network-level failure — an HTTP error
      // status (e.g. Netlify rejecting a spam-flagged or malformed
      // submission) still resolves this .then(), so without this check
      // both the success UI and the qualify_lead tracking below would fire
      // on a submission that was never actually recorded.
      if(!response.ok){
        throw new Error('Netlify Forms submission failed with status ' + response.status);
      }
      form.style.display = 'none';
      trackQualifyLead();
      // Copy the already-computed trip summary into the success card — same
      // values updateSummary() keeps in the sidebar, no recalculation. Only
      // shown if a price actually resolved; otherwise there's nothing
      // reliable to copy, so the trip summary block stays hidden.
      const wasPriced = document.getElementById('summary-priced').style.display === 'block';
      document.querySelector('.success-summary').style.display = wasPriced ? 'block' : 'none';
      if(wasPriced){
        const copyText = (fromId, toId) => {
          document.getElementById(toId).textContent = document.getElementById(fromId).textContent;
        };
        copyText('sum-route', 'succ-route');
        copyText('sum-trip', 'succ-trip');
        copyText('sum-vehicle', 'succ-vehicle');
        copyText('sum-pax', 'succ-pax');
        // The sidebar total may still be mid count-up animation — use the submitted number itself.
        document.getElementById('succ-total').textContent = formatEUR(Number(formData.get('calculated_price')));
      }
      document.getElementById('summary-box').style.display = 'none';
      document.getElementById('booking-confirm').classList.add('show');
      // block:'start' (not 'center') so the checkmark at the top of the card
      // is what lands in view — the card is taller than the viewport on
      // mobile, so centering it can scroll the icon off the top edge.
      document.getElementById('booking-confirm').scrollIntoView({ behavior: 'smooth', block: 'start' });
    })
    .catch((error) => {
      alert(BW_TEXT.error);
      console.error(error);
    })
    .finally(() => {
      if(submitBtn){
        submitBtn.disabled = false;
        submitBtn.textContent = BW_TEXT.submit;
        if(submitPriceEl) submitBtn.appendChild(submitPriceEl);
        updateSummary();
      }
    });
  return false;
}

// Prefill from query params (?to=&pax=&date=&time=&vehicle=&trip=&return_date=&return_time=)
// so links from Fleet/Destinations pages land here with details already filled in.
// The destination name is filled in as plain text — the real price still comes
// from an actual Routes library lookup, same as manually typed addresses.
// Runs once the widget markup has actually been injected into the page (see
// initBookingWidget below) rather than on DOMContentLoaded, since the fields
// it reads don't exist until then.
// The time fields are <select>s on a 15-minute grid now. A link can still
// carry any time (e.g. ?time=10:37), and assigning a value a <select> has no
// option for silently leaves it empty — so add the option rather than lose it.
function setTimeValue(id, value){
  const el = document.getElementById(id);
  if(!el || !value) return;
  if(el.tagName === 'SELECT' && !Array.from(el.options).some(o => o.value === value)){
    const opt = document.createElement('option');
    opt.value = value; opt.textContent = value;
    el.appendChild(opt);
  }
  el.value = value;
}

function runBookingPrefill(){
  const params = new URLSearchParams(window.location.search);
  let gotEnough = false;
  const toKey = params.get('to');
  if(toKey && DESTINATION_NAMES[toKey]){
    document.getElementById('b-dropoff').value = DESTINATION_NAMES[toKey];
    document.getElementById('b-pickup').value = 'Split Airport (SPU), Croatia';
    gotEnough = true;
  }
  // ?pickup=<key>&to=<key>: a pickup other than Split Airport, used by the
  // pages for Dubrovnik Airport and Zadar Airport.
  // With only ?pickup= the guest picks the destination themselves; with
  // ?to= as well the whole route is filled in and priced.
  const pickupKey = params.get('pickup');
  if(pickupKey && DESTINATION_NAMES[pickupKey]){
    document.getElementById('b-pickup').value = DESTINATION_NAMES[pickupKey];
    if(toKey && DESTINATION_NAMES[toKey]){
      document.getElementById('b-dropoff').value = DESTINATION_NAMES[toKey];
      gotEnough = true;
    }
  }
  // ?from= is the same route the other way round, for the "X to Split
  // Airport" pages: the place is the pickup and the airport the drop-off.
  const fromKey = params.get('from');
  if(!gotEnough && fromKey && DESTINATION_NAMES[fromKey]){
    document.getElementById('b-pickup').value = DESTINATION_NAMES[fromKey];
    document.getElementById('b-dropoff').value = 'Split Airport (SPU), Croatia';
    gotEnough = true;
  }
  if(params.get('date')) document.getElementById('b-date').value = params.get('date');
  if(params.get('time')) setTimeValue('b-time', params.get('time'));
  if(params.get('pax')) document.getElementById('b-pax').value = params.get('pax');
  if(params.get('vehicle')) currentVehicle = params.get('vehicle');
  if(params.get('trip') === 'return'){
    setTripType('return');
    if(params.get('return_date')) document.getElementById('b-return-date').value = params.get('return_date');
    if(params.get('return_time')) setTimeValue('b-return-time', params.get('return_time'));
  }
  onPaxChange();
  if(currentVehicle) {
    document.querySelectorAll('.vehicle-opt').forEach(el => el.classList.remove('active'));
    const el = document.getElementById('vopt-' + currentVehicle);
    if(el && !el.classList.contains('disabled')) el.classList.add('active');
  }
  updateSummary();

  if(gotEnough){
    if(window.loadGoogleMaps) window.loadGoogleMaps(); // no field interaction to trigger this otherwise
    maybeFetchDistance(); // resolve the real price for the pre-filled route too
  }

  if(gotEnough && params.get('date') && params.get('time')){
    showTripSummary();
  } else {
    showTripEdit();
  }

  // Re-validate on every keystroke, but look the distance up only once the
  // address is finished: a suggestion is chosen (handled where the suggestion
  // is picked), the field loses focus, or Enter is pressed. A lookup on every
  // pause used to price half-typed words ("dubro" matched a far-away place,
  // showed a huge price and opened the rest of the form mid-typing).
  ['b-pickup', 'b-dropoff'].forEach(id => {
    const field = document.getElementById(id);
    field.addEventListener('input', () => {
      clearTimeout(distanceFetchTimer); // drop a lookup queued for the previous text
      updateSummary();
    });
    field.addEventListener('blur', () => { maybeFetchDistance(); armStep2Fallback(); });
    field.addEventListener('keydown', e => {
      if(e.key === 'Enter'){
        const open = document.getElementById(id + '-suggest');
        if(open && !open.hidden && field.getAttribute('aria-activedescendant')) return; // Enter picks the highlighted suggestion
        maybeFetchDistance();
      }
    });
  });
  document.getElementById('b-pickup').addEventListener('change', armStep2Fallback);
  document.getElementById('b-dropoff').addEventListener('change', armStep2Fallback);
  if(gotEnough) armStep2Fallback(); // a prefilled route never fires 'change' 
}

// --- Lazy-load Google Maps (Places + Distance Matrix) ---------------------
// This is the single heaviest script on the page (300KB+ of mostly-unused
// JS for any visitor who never touches the address fields) — a blind
// setTimeout fallback used to force-load it a few seconds after every page
// load "just in case", but that meant it always fired for automated,
// non-interactive visits (Lighthouse/PageSpeed included), tanking Total
// Blocking Time for every single audit. Load only on genuine interaction
// with the address fields or first scroll; window.loadGoogleMaps is also
// exposed so the `?to=` deep-link prefill (above) can request it
// immediately for the one real case where a price is needed with no
// interaction at all.
let mapsRequested = false;
function loadGoogleMaps(){
  if(mapsRequested) return;
  mapsRequested = true;
  const s = document.createElement('script');
  s.src = 'https://maps.googleapis.com/maps/api/js?key=AIzaSyDgQJm5_D91Uds885A759nlnbZZbNzZ7jo&libraries=places&loading=async&callback=initPlacesAutocomplete';
  s.async = true;
  document.head.appendChild(s);
}
window.loadGoogleMaps = loadGoogleMaps;
// First scroll is a reasonable signal the visitor is engaging with the page.
// Safe to attach immediately — doesn't depend on the widget markup existing yet.
window.addEventListener('scroll', loadGoogleMaps, {once: true, passive: true});

/** Attaches the field-interaction Maps triggers — needs the widget markup to already be in the DOM. */
function attachLazyMapsTriggers(){
  ['focus', 'touchstart', 'mousedown'].forEach(function(evt){
    const pu = document.getElementById('b-pickup');
    const doff = document.getElementById('b-dropoff');
    if(pu) pu.addEventListener(evt, loadGoogleMaps, {once: true, passive: true});
    if(doff) doff.addEventListener(evt, loadGoogleMaps, {once: true, passive: true});
  });
}

/** Runs once the widget's real markup has just been injected into the mount point. */
function initBookingWidget(){
  runBookingPrefill();
  attachLazyMapsTriggers();
  const seePrice = document.getElementById('bw-see-price');
  const step2 = document.getElementById('bw-step2');
  if(seePrice){
    if(!step2 || step2.classList.contains('is-open')) seePrice.hidden = true;
    seePrice.addEventListener('click', onSeePriceClick);
  }
  syncDatePlaceholders();
  ['b-date', 'b-return-date'].forEach(id => {
    const el = document.getElementById(id);
    if(el) ['input', 'change', 'blur'].forEach(ev => el.addEventListener(ev, syncDatePlaceholders));
  });
}

// --- Load the shared widget markup into whichever page has a mount point ---
(function(){
  const mount = document.getElementById('booking-widget-mount');
  if(!mount) return;
  const partial = 'partials/booking-widget' + (BW_LANG === 'en' ? '' : '.' + BW_LANG) + '.html';
  // Resolve against this script's own URL (js/…), so pages in de/ and sv/
  // still find the partial at the site root.
  fetch(BW_SCRIPT_SRC ? new URL('../' + partial, BW_SCRIPT_SRC).href : partial)
    .then(function(response){ return response.text(); })
    .then(function(html){
      mount.innerHTML = html;
      // Release the CSS height reservation now that the real form occupies
      // the space it was holding open.
      mount.classList.add('is-loaded');
      initBookingWidget();
      // Enter in an address box (the phone keyboard's "Go" key) used to submit
      // the form while the required name/email/phone fields were still hidden,
      // so the browser blocked it with no message. Until step 2 is open Enter
      // just moves on: from pickup to drop-off, otherwise nothing happens.
      const bookingForm = document.getElementById('booking-form');
      if(bookingForm){
        bookingForm.addEventListener('keydown', function(e){
          if(e.key !== 'Enter' || !e.target || e.target.tagName !== 'INPUT') return;
          const step2 = document.getElementById('bw-step2');
          if(!step2 || step2.classList.contains('is-open')) return;
          e.preventDefault();
          if(e.target.id === 'b-pickup'){
            const dropoff = document.getElementById('b-dropoff');
            if(dropoff && !dropoff.value) setTimeout(function(){ dropoff.focus(); }, 0);
          }
        });
      }
    })
    .catch(function(err){
      console.error('Failed to load booking widget:', err);
    });
})();
