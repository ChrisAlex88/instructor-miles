// Builds fuel/prices.json: petrol stations near the teaching area with their latest pump prices.
// Data: UK Government Fuel Finder (every station must report by law), via the free mirror at
// fuelpricetoday.co.uk/data, refreshed every 3 hours. Open Government Licence v3.0.
// The official API blocks non-UK servers such as GitHub's, so we read the mirror instead.
import {gunzipSync} from "node:zlib";
import {mkdirSync, writeFileSync} from "node:fs";

const BASE = "https://fuelpricetoday.co.uk/data/";
const CENTRE = [52.0176, -1.3728];       // Bloxham
const RADIUS_MI = +(process.env.FUEL_RADIUS_MI || 30);
const OUT = process.argv[2] || "fuel/prices.json";

const mi = (a, b) => { const R = 3958.8, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

// Small CSV parser that handles quoted fields.
function parseCSV(text) {
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c }
    else if (c === '"') q = true; else if (c === ",") { row.push(f); f = "" }
    else if (c === "\n") { row.push(f); rows.push(row); row = []; f = "" } else if (c !== "\r") f += c }
  if (f || row.length) { row.push(f); rows.push(row) }
  const [head, ...body] = rows; return body.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h.trim(), r[i]])));
}
async function get(name) {
  const r = await fetch(BASE + name, {headers: {"user-agent": "instructor-miles fuel map (GitHub Actions)"}});
  if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  return name.endsWith(".gz") ? gunzipSync(buf).toString("utf8") : buf.toString("utf8");
}

const stations = parseCSV(await get("stations.csv"));
const near = new Map();
for (const s of stations) {
  const la = +s.latitude, lo = +s.longitude;
  if (!la || !lo || /^(1|true|yes)$/i.test(s.temporarily_closed || "")) continue;
  const d = mi(CENTRE, [la, lo]); if (d > RADIUS_MI) continue;
  near.set(s.node_id, {id: s.node_id, n: s.name, b: s.brand || s.brand_raw || "", a: s.address, t: s.town, pc: s.postcode,
    la: +la.toFixed(5), lo: +lo.toFixed(5), sm: /^(1|true|yes)$/i.test(s.supermarket || ""), p: {}, u: ""});
}

// Latest price per station and fuel: this month's file, plus last month's for anything not seen yet.
const now = new Date(), ym = d => d.toISOString().slice(0, 7);
const months = [ym(now), ym(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15)))];
const FUEL = {E10: "E10", E5: "E5", B7_STANDARD: "B7", B7: "B7", B7_PREMIUM: "SDV"};
let rowsRead = 0;
for (const m of months) {
  let text; try { text = await get(`history-${m}.csv.gz`) } catch (e) { console.log("skip", m, e.message); continue }
  for (const r of parseCSV(text)) { rowsRead++;
    const s = near.get(r.node_id), k = FUEL[r.fuel], p = +r.price_ppl; if (!s || !k || !(p > 50 && p < 400)) continue;
    const when = r.price_last_updated || r.date, cur = s.p[k];
    if (!cur || when > cur[1]) s.p[k] = [p, when] }
}
const out = [...near.values()].filter(s => Object.keys(s.p).length).map(s => {
  let u = ""; for (const k in s.p) { if (s.p[k][1] > u) u = s.p[k][1]; s.p[k] = s.p[k][0] } return {...s, u} });
if (out.length < 5) throw new Error(`Only ${out.length} stations with prices; not overwriting. Rows read: ${rowsRead}`);
mkdirSync(OUT.replace(/\/[^/]*$/, "") || ".", {recursive: true});
writeFileSync(OUT, JSON.stringify({updated: new Date().toISOString(), centre: CENTRE, radiusMi: RADIUS_MI,
  source: "UK Government Fuel Finder via fuelpricetoday.co.uk. Contains public sector information licensed under the Open Government Licence v3.0.",
  stations: out}));
console.log(`Wrote ${out.length} stations (of ${near.size} nearby, ${stations.length} UK) to ${OUT}`);
