/* Where in the world the store is opened, and where Muse can shop.
   One table, read by the page (web/src) and by Muse's tools (tools/check.mjs,
   muse.mjs). Plain JS so both can import it.

   COUNTRIES: what Muse shops. `budget` is the most one complete look may cost,
   in that currency (about AED 225, in each currency). Muse's tools use the owner's own number instead.
   CITIES: named places, found from the phone's position when the browser
   already shares it, else from its clock. `zones` are the IANA timezones a
   city answers for; a zone shared by several cities (America/Los_Angeles)
   names the region instead, in ZONE_LABEL. */

export const COUNTRIES = {
  AE: { name: "the UAE", currency: "AED", budget: 225 },
  IN: { name: "India", currency: "INR", budget: 5000 },
  US: { name: "the US", currency: "USD", budget: 65 },
  GB: { name: "the UK", currency: "GBP", budget: 50 },
  SG: { name: "Singapore", currency: "SGD", budget: 85 },
  SA: { name: "Saudi Arabia", currency: "SAR", budget: 230 },
  QA: { name: "Qatar", currency: "QAR", budget: 225 },
  FR: { name: "France", currency: "EUR", budget: 60 },
  DE: { name: "Germany", currency: "EUR", budget: 60 },
  NL: { name: "the Netherlands", currency: "EUR", budget: 60 },
  ES: { name: "Spain", currency: "EUR", budget: 60 },
  IT: { name: "Italy", currency: "EUR", budget: 60 },
  JP: { name: "Japan", currency: "JPY", budget: 9500 },
  AU: { name: "Australia", currency: "AUD", budget: 95 },
  CA: { name: "Canada", currency: "CAD", budget: 90 },
};

export const CITIES = [
  { city: "Dubai", country: "AE", at: [25.2, 55.27], zones: ["Asia/Dubai", "Asia/Muscat"] },
  { city: "Abu Dhabi", country: "AE", at: [24.45, 54.38] },
  { city: "Bangalore", country: "IN", at: [12.97, 77.59], zones: ["Asia/Kolkata", "Asia/Calcutta"] },
  { city: "Mumbai", country: "IN", at: [19.08, 72.88] },
  { city: "Delhi", country: "IN", at: [28.61, 77.21] },
  { city: "Hyderabad", country: "IN", at: [17.39, 78.49] },
  { city: "Chennai", country: "IN", at: [13.08, 80.27] },
  { city: "San Francisco", country: "US", at: [37.77, -122.42] },
  { city: "Los Angeles", country: "US", at: [34.05, -118.24] },
  { city: "Seattle", country: "US", at: [47.61, -122.33] },
  { city: "New York", country: "US", at: [40.71, -74.01] },
  { city: "Austin", country: "US", at: [30.27, -97.74] },
  { city: "Chicago", country: "US", at: [41.88, -87.63] },
  { city: "London", country: "GB", at: [51.51, -0.13], zones: ["Europe/London"] },
  { city: "Singapore", country: "SG", at: [1.35, 103.82], zones: ["Asia/Singapore"] },
  { city: "Riyadh", country: "SA", at: [24.71, 46.68], zones: ["Asia/Riyadh"] },
  { city: "Doha", country: "QA", at: [25.29, 51.53], zones: ["Asia/Qatar"] },
  { city: "Paris", country: "FR", at: [48.86, 2.35], zones: ["Europe/Paris"] },
  { city: "Berlin", country: "DE", at: [52.52, 13.41], zones: ["Europe/Berlin"] },
  { city: "Amsterdam", country: "NL", at: [52.37, 4.9], zones: ["Europe/Amsterdam"] },
  { city: "Madrid", country: "ES", at: [40.42, -3.7], zones: ["Europe/Madrid"] },
  { city: "Milan", country: "IT", at: [45.46, 9.19], zones: ["Europe/Rome"] },
  { city: "Tokyo", country: "JP", at: [35.68, 139.69], zones: ["Asia/Tokyo"] },
  { city: "Sydney", country: "AU", at: [-33.87, 151.21], zones: ["Australia/Sydney"] },
  { city: "Toronto", country: "CA", at: [43.65, -79.38], zones: ["America/Toronto"] },
];

/* zones that several cities share: the country and a region name */
export const ZONE_LABEL = {
  "America/Los_Angeles": ["US", "the West Coast"],
  "America/New_York": ["US", "the East Coast"],
  "America/Chicago": ["US", "the Midwest"],
  "America/Denver": ["US", "the Mountain West"],
  "America/Phoenix": ["US", "Arizona"],
  "America/Vancouver": ["CA", "Vancouver"],
};

export const currencyOf = (country) => COUNTRIES[country]?.currency ?? "";
export const countryOfCurrency = (currency) => Object.keys(COUNTRIES).find((k) => COUNTRIES[k].currency === currency) ?? "";

/* the clock alone: "Asia/Dubai" -> Dubai, AE. An unknown zone keeps its own
   city name ("Europe/Lisbon" -> Lisbon) and no country Muse shops. */
export function fromZone(tz) {
  const c = CITIES.find((x) => x.zones?.includes(tz));
  if (c) return { city: c.city, country: c.country, tz, how: "clock" };
  const z = ZONE_LABEL[tz];
  if (z) return { city: z[1], country: z[0], tz, how: "clock" };
  const tail = (tz.split("/").pop() || "").replace(/_/g, " ");
  return { city: tail || "somewhere new", country: "", tz, how: "clock" };
}

/* the phone's position: the nearest named city within 120 km, else the clock's answer */
export function fromPosition(lat, lon, tz) {
  const rad = Math.PI / 180;
  const km = ([a, b]) => 6371 * 2 * Math.asin(Math.sqrt(Math.sin(((a - lat) * rad) / 2) ** 2 + Math.cos(lat * rad) * Math.cos(a * rad) * Math.sin(((b - lon) * rad) / 2) ** 2));
  const best = CITIES.map((c) => ({ c, d: km(c.at) })).sort((x, y) => x.d - y.d)[0];
  return best && best.d < 120 ? { city: best.c.city, country: best.c.country, tz, how: "gps" } : fromZone(tz);
}
