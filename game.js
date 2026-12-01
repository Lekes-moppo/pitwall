'use strict';
/* =========================================================
   PITWALL – Rennstall-Manager
   ========================================================= */

const SAVE_KEY = 'pitwall-save-v1';
const VERSION = 55;   // gleich wie CACHE in sw.js – wird im Startbildschirm angezeigt
const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const M = 1e6;
const SPEEDS = [3, 6, 12, 24, 48];
const SPEED_LABELS = ['1×', '2×', '4×', '8×', '16×'];
const TRACK_L = 5000;     // Streckenlänge in Metern
const PIT_IN = 260;       // Boxeneinfahrt: Meter vor der Ziellinie
const PIT_OUT = 240;      // Boxenausfahrt: Meter nach der Ziellinie
const PIT_V = 22;         // Tempolimit Boxengasse (m/s ≈ 80 km/h)

/* ---------- Hilfsfunktionen ---------- */
const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const mod = (a, n) => ((a % n) + n) % n;
function randn() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const fmtNum = (v, d = 1) => v.toFixed(d).replace('.', ',');
const fmtSigned = (v, d = 1) => (v >= 0 ? '+' : '−') + fmtNum(Math.abs(v), d);
const fmtMoney = v => { const a = Math.abs(v), sg = v < 0 ? '−' : ''; if (a < 1e6) return sg + Math.round(a / 1000).toLocaleString('de-DE') + ' Tsd. €'; return sg + fmtNum(a / 1e6, a < 1e7 ? 2 : 1) + ' Mio. €'; };
const fmtMoneyS = v => fmtMoney(v).replace(' Mio. €', ' Mio.').replace(' Tsd. €', ' Tsd.');
function fmtLap(s) { if (s == null) return '–'; const m = Math.floor(s / 60); const r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(3); }
function fmtRaceTime(s) { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const r = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + (r < 10 ? '0' : '') + r.toFixed(3); }
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const lastName = n => n.split(' ').slice(1).join(' ') || n;
const shortName = n => lastName(n).normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
function mixColor(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',') + ')';
}

/* ---------- Spieldaten ---------- */
const TEAM_DATA = [
  { id: 'vanta', name: 'Vanta Motorsport', color: '#e53935', car: { aero: 84, engine: 86, chassis: 83, rel: 80 }, sponsor: 8.5 },
  { id: 'nordlicht', name: 'Nordlicht Racing', color: '#1e88e5', car: { aero: 86, engine: 83, chassis: 84, rel: 78 }, sponsor: 8.5 },
  { id: 'argent', name: 'Argent GP', color: '#b0bec5', car: { aero: 82, engine: 84, chassis: 81, rel: 85 }, sponsor: 8 },
  { id: 'orion', name: 'Orion Racing', color: '#fb8c00', car: { aero: 79, engine: 78, chassis: 80, rel: 75 }, sponsor: 7 },
  { id: 'viridian', name: 'Viridian Motorsport', color: '#2e9d4f', car: { aero: 76, engine: 79, chassis: 75, rel: 77 }, sponsor: 6.5 },
  { id: 'kestrel', name: 'Kestrel Racing', color: '#8e24aa', car: { aero: 75, engine: 74, chassis: 76, rel: 72 }, sponsor: 6 },
  { id: 'halcyon', name: 'Halcyon GP', color: '#00acc1', car: { aero: 72, engine: 75, chassis: 72, rel: 74 }, sponsor: 5.5 },
  { id: 'falcone', name: 'Falcone Corse', color: '#fdd835', car: { aero: 72, engine: 71, chassis: 73, rel: 70 }, sponsor: 5 },
  { id: 'brightwater', name: 'Brightwater Racing', color: '#ec407a', car: { aero: 69, engine: 71, chassis: 68, rel: 72 }, sponsor: 4.5 },
  { id: 'tundra', name: 'Tundra Motorsport', color: '#8d6e63', car: { aero: 66, engine: 68, chassis: 67, rel: 68 }, sponsor: 4 },
];
// Stammfahrer: Name, Nation, Team, Tempo, Konstanz, Reifenmanagement, Alter
const DRIVER_DATA = [
  ['Matteo Ricci', 'IT', 'vanta', 93, 86, 84, 27], ['Oscar Lindqvist', 'SE', 'vanta', 88, 90, 82, 31],
  ['Hugo Lefèvre', 'FR', 'nordlicht', 92, 89, 87, 26], ['Kenji Arata', 'JP', 'nordlicht', 87, 84, 86, 29],
  ['Lukas Brandt', 'DE', 'argent', 90, 92, 90, 33], ['Samuel Okafor', 'GB', 'argent', 86, 85, 83, 24],
  ['Diego Salvatierra', 'ES', 'orion', 89, 80, 78, 28], ['Liam Doyle', 'IE', 'orion', 82, 83, 85, 30],
  ['Elias Novak', 'CZ', 'viridian', 85, 86, 80, 25], ['Rafael Montero', 'MX', 'viridian', 81, 79, 84, 32],
  ['Theo Marchand', 'FR', 'kestrel', 84, 82, 81, 23], ['Arjun Mehta', 'IN', 'kestrel', 80, 85, 79, 27],
  ['Nils Halvorsen', 'NO', 'halcyon', 83, 78, 82, 29], ['Mateus Prado', 'BR', 'halcyon', 86, 76, 77, 22],
  ['Felix Auer', 'AT', 'falcone', 79, 84, 86, 34], ['Tomás Ibarra', 'AR', 'falcone', 82, 77, 75, 26],
  ['Callum Reid', 'AU', 'brightwater', 78, 83, 80, 31], ['Haruto Mori', 'JP', 'brightwater', 84, 74, 76, 21],
  ['Jonas Weller', 'DE', 'tundra', 77, 80, 81, 35], ['Viktor Aalto', 'FI', 'tundra', 80, 75, 78, 24],
];
// Ersatz-/Test-/Nachwuchsfahrer: … , Alter, Potenzial
const RESERVE_DATA = [
  ['Luca Ferrandi', 'IT', 'vanta', 79, 74, 76, 19, 93], ['Emil Varga', 'HU', 'nordlicht', 78, 76, 75, 20, 90],
  ['Noah Schuster', 'DE', 'argent', 77, 72, 74, 18, 94], ['Kai Lindholm', 'DK', 'orion', 76, 77, 78, 21, 86],
  ['Santiago Ruiz', 'CO', 'viridian', 75, 73, 74, 19, 89], ['Rhys Calloway', 'GB', 'kestrel', 76, 78, 77, 22, 84],
  ['Yuto Kanzaki', 'JP', 'halcyon', 74, 71, 73, 18, 92], ['Marco Bellini', 'IT', 'falcone', 77, 82, 80, 29, 79],
  ['Jack Thornton', 'NZ', 'brightwater', 73, 74, 75, 20, 87], ['Aleksi Virtanen', 'FI', 'tundra', 72, 70, 72, 19, 90],
];
// wP = Gewicht Motor, wA = Gewicht Aero, ovt = Überholfaktor, abr = Reifenverschleiß, rain = Regenrisiko
// Streckenlayout: Eckpunkte [x, y, Kurvenradius] auf einem 100×70-Raster (y nach unten).
// Kleiner Radius = langsame Kurve (Haarnadel), großer Radius = schnelle Kurve.
// sf = Index des Eckpunkts, nach dem die Start-/Zielgerade beginnt.
const TRACKS = [
  { id: 'costa', name: 'Costa Verde', country: 'Portugal', laps: 20, base: 84, wP: .35, wA: .35, ovt: 1.0, abr: 1.0, rain: .15, sf: 0,
    pts: [[15,12,6],[72,12,5],[84,24,10],[76,34,4],[90,48,8],[84,62,3],[58,58,14],[46,46,4],[34,56,4],[16,60,8],[8,44,10],[20,32,5],[8,22,6]] },
  { id: 'rimal', name: 'Al-Rimal', country: 'Arabische Halbinsel', laps: 20, base: 88, wP: .46, wA: .27, ovt: 1.25, abr: 1.25, rain: .02, sf: 0,
    pts: [[10,10,4],[90,10,4],[92,30,6],[60,32,3],[56,40,3],[92,44,4],[90,62,4],[30,62,4],[24,50,10],[8,40,4]] },
  { id: 'hochwald', name: 'Hochwald-Ring', country: 'Deutschland', laps: 18, base: 92, wP: .30, wA: .43, ovt: .9, abr: 1.05, rain: .45, sf: 0,
    pts: [[20,10,10],[60,8,20],[85,16,12],[90,32,18],[78,42,10],[88,56,14],[70,64,8],[52,54,10],[40,64,8],[20,62,14],[10,48,12],[22,36,10],[12,24,14]] },
  { id: 'lago', name: 'Lago Fiorito', country: 'Italien', laps: 22, base: 80, wP: .50, wA: .24, ovt: 1.3, abr: .9, rain: .2, sf: 11,
    pts: [[10,10,4],[50,10,2],[53,14,2],[90,14,8],[94,40,20],[80,46,3],[82,50,3],[94,58,14],[86,66,6],[30,66,4],[26,60,3],[10,56,25]] },
  { id: 'lumiere', name: 'Côte Lumière', country: 'Frankreich', laps: 24, base: 74, wP: .25, wA: .45, ovt: .5, abr: .8, rain: .1, sf: 0,
    pts: [[10,10,3],[50,10,3],[50,24,3],[70,24,3],[78,10,4],[94,14,3],[90,40,3],[70,44,2],[74,56,3],[94,62,3],[60,66,3],[52,54,2],[30,60,3],[10,64,3],[18,40,3],[8,28,3]] },
  { id: 'kiri', name: 'Kirishima', country: 'Japan', laps: 20, base: 89, wP: .30, wA: .45, ovt: .85, abr: 1.1, rain: .35, sf: 10,
    pts: [[10,30,6],[30,10,10],[42,20,8],[52,10,8],[64,20,8],[76,10,10],[92,20,12],[86,40,4],[60,36,3],[66,50,18],[90,62,6],[40,66,22],[22,54,4],[18,42,5]] },
  { id: 'mackenzie', name: 'Port Mackenzie', country: 'Kanada', laps: 22, base: 76, wP: .42, wA: .30, ovt: 1.1, abr: .85, rain: .25, sf: 3,
    pts: [[8,30,3],[20,22,4],[48,24,4],[54,18,4],[94,14,3],[96,24,3],[60,32,8],[30,36,4],[26,42,4],[10,44,3]] },
  { id: 'fjell', name: 'Fjellbakken', country: 'Norwegen', laps: 18, base: 94, wP: .30, wA: .40, ovt: .95, abr: 1.0, rain: .5, sf: 0,
    pts: [[14,10,8],[56,10,14],[76,22,6],[92,14,8],[94,34,16],[76,40,6],[80,56,10],[60,64,14],[44,52,6],[26,62,8],[8,52,12],[16,36,6],[6,24,8]] },
  { id: 'bayou', name: 'Bayou Park', country: 'USA', laps: 20, base: 86, wP: .38, wA: .35, ovt: 1.1, abr: 1.15, rain: .25, sf: 0,
    pts: [[10,10,5],[70,10,4],[80,20,4],[70,28,4],[82,36,4],[94,30,6],[94,62,5],[56,62,8],[50,50,3],[40,62,4],[10,62,6],[18,44,4],[30,40,4],[22,30,4],[8,26,5]] },
  { id: 'vale', name: 'Vale do Sol', country: 'Brasilien', laps: 22, base: 78, wP: .38, wA: .34, ovt: 1.2, abr: 1.1, rain: .4, sf: 0,
    pts: [[14,62,10],[78,62,8],[92,50,14],[82,38,4],[66,44,6],[56,30,5],[72,22,12],[90,10,6],[50,8,16],[24,14,4],[30,28,4],[12,36,8],[6,50,20]] },
];
const TYRE = {
  S: { name: 'Weich', delta: -1.3, wear: 0.1, dry: true },
  M: { name: 'Mittel', delta: 0, wear: 0.066, dry: true },
  H: { name: 'Hart', delta: 0.9, wear: 0.045, dry: true },
  I: { name: 'Intermediate', delta: 0, wear: 0.052, dry: false },
  W: { name: 'Regen', delta: 0, wear: 0.045, dry: false },
};
const isDry = t => TYRE[t].dry;
// Heimrennen: Fahrer aus dem Land der Strecke sind etwas schneller
const NAT_LAND = { DE: ['Deutschland'], AT: ['Österreich'], CH: ['Schweiz'], GB: ['England', 'Schottland', 'Wales', 'Nordirland'], IE: ['Irland'], IT: ['Italien'], FR: ['Frankreich'], ES: ['Spanien'],
  NL: ['Niederlande'], DK: ['Dänemark'], SE: ['Schweden'], PL: ['Polen'], BE: ['Belgien'], FI: ['Finnland'], NO: ['Norwegen'], PT: ['Portugal'], GR: ['Griechenland'], BR: ['Brasilien'],
  AR: ['Argentinien'], CO: ['Kolumbien'], CL: ['Chile'], MX: ['Mexiko'], UY: ['Uruguay'], PE: ['Peru'], JP: ['Japan'], KR: ['Südkorea'], IN: ['Indien'], CN: ['China'], TH: ['Thailand'],
  MY: ['Malaysia'], SG: ['Singapur'], VN: ['Vietnam'], AE: ['VAE', 'Arabische Halbinsel'], SA: ['Arabische Halbinsel'], US: ['USA'], CA: ['Kanada'], AU: ['Australien'], NZ: ['Neuseeland'],
  ZA: ['Südafrika'], MA: ['Marokko'], EG: ['Ägypten'], KE: ['Kenia'], TZ: ['Tansania'], DZ: ['Algerien'] };
const HOME_BONUS = 0.15;
// Heimstrecken: In internationalen Ligen zählt das Land. Hat das Land aber viele Strecken im Kalender
// (z. B. nationale Liga), bekommt jeder Fahrer daraus 1–2 feste Heimstrecken – sonst hätten zu viele Fahrer jedes Rennen den Bonus.
function homeTracks(d) {
  if (!d || !state || !state.calendar) return [];
  const lands = NAT_LAND[d.nat] || [], seen = new Set();
  const mine = state.calendar.map(c => TRACKS[c.track]).filter(tr => tr && lands.includes(tr.country) && !seen.has(tr.id) && seen.add(tr.id));
  if (mine.length <= 2) return mine;
  const r = seedRng(d.id + '|home'), n = r() < 0.25 ? 2 : 1, pool = mine.slice(), out = [];
  for (let i = 0; i < n; i++) out.push(pool.splice(Math.floor(r() * pool.length) % pool.length, 1)[0]);
  return out;
}
const isHome = (d, tr) => !!(d && tr && homeTracks(d).some(h => h.id === tr.id));
const MODES = { save: 'Schonen', normal: 'Normal', push: 'Attacke' };
const AREAS = {
  aero: ['Aerodynamik', 'Wichtig auf kurvigen Strecken'],
  engine: ['Motor', 'Wichtig auf schnellen Strecken'],
  chassis: ['Chassis', 'Allround-Leistung'],
  rel: ['Zuverlässigkeit', 'Weniger technische Ausfälle'],
};
const STATS = { pace: 'Tempo', cons: 'Konstanz', tyre: 'Reifenmanagement' };

function trackType(tr) {
  if (tr.ovt < 0.7) return 'Stadtkurs · Überholen schwer';
  if (tr.wP >= 0.45) return 'Power-Strecke';
  if (tr.wA >= 0.42) return 'Abtriebs-Strecke';
  return 'Ausgewogen';
}
/* ---------- Ligen ---------- */
const TIER_OFF = [0, -24, -18, -12, -6, 0];          // Leistungsniveau gegenüber der Weltliga
const TIER_ECO = [0, 0.25, 0.4, 0.6, 0.8, 1];        // Geldniveau (Budgets, Preise, Kosten)
const TIER_NAME = ['', 'National', 'Regional', 'Kontinental', 'Interkontinental', 'Weltliga'];
const TIER_COL = ['', '#8d6e63', '#26a69a', '#5c6bc0', '#ab47bc', '#fdd835'];
const PALETTE = ['#e53935', '#1e88e5', '#b0bec5', '#fb8c00', '#2e9d4f', '#8e24aa', '#00acc1', '#fdd835', '#ec407a', '#8d6e63', '#5c6bc0', '#26a69a'];
const MAKER_POOL = [['brennwerk', 'Brennwerk Motoren'], ['torque', 'Torque Dynamics'], ['hayashi', 'Hayashi Engines'], ['vulcano', 'Vulcano Motori'], ['apex', 'Apex Power'], ['nordstern', 'Nordstern Antriebe']];
const LOCAL_NAMES = {
  de: { nats: ['DE', 'DE', 'DE', 'AT', 'CH'], first: ['Lukas', 'Jonas', 'Felix', 'Leon', 'Paul', 'Finn', 'Max', 'Tim', 'Niklas', 'Moritz', 'Jannik', 'Tobias'], firstF: ['Lena', 'Anna', 'Laura', 'Lea', 'Sophie', 'Marie', 'Hannah', 'Julia', 'Clara', 'Emma', 'Mia', 'Jana'], last: ['Müller', 'Schmidt', 'Becker', 'Wagner', 'Hoffmann', 'Krüger', 'Neumann', 'Schröder', 'Zimmermann', 'Hartmann', 'Lange', 'Vogel'] },
  uk: { nats: ['GB', 'GB', 'GB', 'IE'], first: ['Oliver', 'Harry', 'George', 'Jack', 'Charlie', 'Thomas', 'James', 'Alfie', 'Callum', 'Ewan', 'Rhys', 'Connor'], firstF: ['Olivia', 'Amelia', 'Isla', 'Emily', 'Grace', 'Ellie', 'Freya', 'Chloe', 'Megan', 'Aoife', 'Niamh', 'Erin'], last: ['Smith', 'Taylor', 'Davies', 'Evans', 'Wilson', 'Thomson', 'Walsh', 'Hughes', 'Wright', 'Clarke', 'Fraser', 'Murray'] },
  it: { nats: ['IT', 'IT', 'IT', 'SM', 'CH'], first: ['Lorenzo', 'Matteo', 'Alessandro', 'Francesco', 'Leonardo', 'Riccardo', 'Tommaso', 'Gabriele', 'Andrea', 'Davide', 'Simone', 'Pietro'], firstF: ['Giulia', 'Sofia', 'Aurora', 'Alice', 'Ginevra', 'Chiara', 'Martina', 'Giorgia', 'Sara', 'Francesca', 'Elena', 'Bianca'], last: ['Rossi', 'Russo', 'Esposito', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Marino', 'Greco', 'Bruno', 'Gallo', 'Conti'] },
};
const TRACK_POOL = {
  de: [['Rheinauen-Ring', 'Deutschland'], ['Schwarzwald-Kurs', 'Deutschland'], ['Elbufer-Circuit', 'Deutschland'], ['Harzring', 'Deutschland'], ['Ostsee-Kurs', 'Deutschland'], ['Allgäu-Ring', 'Deutschland'], ['Spreewald-Kurs', 'Deutschland'], ['Moselschleife', 'Deutschland'], ['Teutoburger Ring', 'Deutschland'], ['Bodensee-Kurs', 'Deutschland']],
  uk: [['Pennine Park', 'England'], ['Severn Raceway', 'Wales'], ['Cotswold Circuit', 'England'], ['Moorfield', 'England'], ['Thames Reach', 'England'], ['Highland Loop', 'Schottland'], ['Kentmere', 'England'], ['Dales Speedway', 'England'], ['Ashcombe', 'England'], ['Antrim Coast Circuit', 'Nordirland']],
  it: [['Autodromo Collina', 'Italien'], ['Valle Serena', 'Italien'], ["Lago d'Oro", 'Italien'], ['Monte Ferro', 'Italien'], ['Riviera Blu', 'Italien'], ['Pista Toscana', 'Italien'], ['Circuito Etna', 'Italien'], ['Piana Verde', 'Italien'], ['Colli Alti', 'Italien'], ['Porto Sereno', 'Italien']],
  nord: [['Göta-Ring', 'Schweden'], ['Duinenkurs Noordzee', 'Niederlande'], ['Ardennen-Circuit', 'Belgien'], ['Mazury-Ring', 'Polen'], ['Jylland-Ring', 'Dänemark'], ['Saimaa Circuit', 'Finnland'], ['Fjordbane', 'Norwegen']],
  sued: [['Circuito Sierra Alta', 'Spanien'], ['Costa Brava Park', 'Spanien'], ['Autódromo do Douro', 'Portugal'], ['Circuit des Cévennes', 'Frankreich'], ['Provence-Ring', 'Frankreich'], ['Akropolis-Kurs', 'Griechenland'], ['Circuito Andaluz', 'Spanien']],
  na: [['Lone Star Raceway', 'USA'], ['Great Lakes Circuit', 'USA'], ['Sierra Nevada Park', 'USA'], ['Bluegrass Speedway', 'USA'], ['Pacific Coast Raceway', 'USA'], ['Rocky Ridge', 'USA'], ['Laurentides Circuit', 'Kanada'], ['Prairie Park', 'Kanada'], ['Autódromo Bajío', 'Mexiko'], ['Everglades Circuit', 'USA']],
  sa: [['Autódromo Pampa', 'Argentinien'], ['Circuito Andes', 'Chile'], ['Serra Verde', 'Brasilien'], ['Autódromo Llanos', 'Kolumbien'], ['Circuito Altiplano', 'Peru'], ['Autódromo Río de la Plata', 'Uruguay']],
  as: [['Kawaguchi Circuit', 'Japan'], ['Shonan Bay', 'Japan'], ['Han River Circuit', 'Südkorea'], ['Pearl Delta Circuit', 'China'], ['Gobi-Ring', 'China'], ['Lion City Circuit', 'Singapur'], ['Andaman Park', 'Thailand'], ['Kerala Circuit', 'Indien'], ['Outback Raceway', 'Australien'], ['Southern Alps Circuit', 'Neuseeland']],
  af: [['Kalahari-Ring', 'Südafrika'], ['Atlas Circuit', 'Marokko'], ['Nil-Kurs', 'Ägypten'], ['Wüstenstern', 'VAE'], ['Kilimandscharo Park', 'Kenia'], ['Serengeti-Kurs', 'Tansania']],
  de_b: [['Sauerland-Ring', 'Deutschland'], ['Lüneburger Heide', 'Deutschland'], ['Erzgebirgs-Kurs', 'Deutschland'], ['Pfalzring', 'Deutschland'], ['Altmühltal-Circuit', 'Deutschland'], ['Nordsee-Ring', 'Deutschland']],
  uk_b: [['Lakeland Circuit', 'England'], ['Brecon Park', 'Wales'], ['Fenland Raceway', 'England'], ['Kintyre Loop', 'Schottland'], ['Wessex Circuit', 'England'], ['Galway Bay Raceway', 'Irland']],
  it_b: [['Autodromo Dolomiti', 'Italien'], ['Circuito Langhe', 'Italien'], ['Pista Salento', 'Italien'], ['Autodromo Maremma', 'Italien'], ['Circuito Gargano', 'Italien'], ['Pista del Garda', 'Italien']],
  nord_b: [['Bornholm Circuit', 'Dänemark'], ['Gotland Ring', 'Schweden'], ['Lofoten Loop', 'Norwegen']],
  sued_b: [['Circuito Galicia', 'Spanien'], ['Circuit du Languedoc', 'Frankreich'], ['Algarve Coast Circuit', 'Portugal']],
  na_b: [['Mojave Raceway', 'USA'], ['Appalachian Circuit', 'USA'], ['Badlands Speedway', 'USA'], ['Okanagan Circuit', 'Kanada'], ['Baja Coast Raceway', 'Mexiko'], ['Cascade Park', 'USA']],
  sa_b: [['Autódromo Atacama', 'Chile'], ['Circuito Cartagena', 'Kolumbien']],
  as_b: [['Hokkaido Circuit', 'Japan'], ['Jeju Island Ring', 'Südkorea'], ['Mekong Delta Park', 'Vietnam'], ['Borneo Circuit', 'Malaysia'], ['Gold Coast Raceway', 'Australien'], ['Rajasthan Circuit', 'Indien']],
  af_b: [['Kapstadt Coast Circuit', 'Südafrika'], ['Sahara-Ring', 'Algerien']],
};
const LEAGUE_EXTRA = {   // 6 weitere Strecken je Liga (16 Rennen)
  de: ['de_b0', 'de_b1', 'de_b2', 'de_b3', 'de_b4', 'de_b5'],
  uk: ['uk_b0', 'uk_b1', 'uk_b2', 'uk_b3', 'uk_b4', 'uk_b5'],
  it: ['it_b0', 'it_b1', 'it_b2', 'it_b3', 'it_b4', 'it_b5'],
  neu: ['nord_b0', 'nord_b1', 'nord_b2', 'de_b5', 'uk_b3', 'de_b1'],
  seu: ['sued_b0', 'sued_b1', 'sued_b2', 'it_b2', 'it_b4', 'it_b0'],
  nam: ['na_b0', 'na_b1', 'na_b2', 'na_b3', 'na_b4', 'na_b5'],
  eur: ['nord5', 'sued5', 'de_b3', 'uk_b0', 'it_b1', 'sued_b2'],
  ame: ['sa4', 'na_b0', 'na_b3', 'sa_b0', 'sa_b1', 'na_b4'],
  apc: ['as_b0', 'as_b1', 'as_b2', 'as_b3', 'as_b4', 'as_b5'],
  atl: ['uk3', 'it5', 'na_b2', 'sa_b0', 'sued_b1', 'nord_b1'],
  ost: ['af4', 'as_b1', 'as_b3', 'af_b0', 'af_b1', 'as_b5'],
  world: ['uk4', 'it7', 'na5', 'sa3', 'as2', 'af4'],
};
const POOL_RAIN = { de: 0.38, uk: 0.5, it: 0.2, nord: 0.45, sued: 0.1, na: 0.22, sa: 0.35, as: 0.32, af: 0.04, de_b: 0.38, uk_b: 0.5, it_b: 0.2, nord_b: 0.45, sued_b: 0.12, na_b: 0.2, sa_b: 0.3, as_b: 0.32, af_b: 0.05 };
const LEAGUES = {
  de: { tier: 1, name: 'Deutschland-Tour', region: 'Deutschland', names: 'de', pool: ['de0', 'de1', 'de2', 'de3', 'de4', 'de5', 'de6', 'de7', 'de8', 'de9'],
    teams: ['Rheintal Racing', 'Elbflorenz Motorsport', 'Harzer Rennteam', 'Spreewald Racing', 'Allgäu Motorsport', 'Ostsee Racing', 'Taunus Rennsport', 'Eifel Motorsport', 'Ruhrpott Racing', 'Schwaben GP', 'Weserland Racing', 'Lausitz Rennteam'] },
  uk: { tier: 1, name: 'Britische Clubserie', region: 'Großbritannien & Irland', names: 'uk', pool: ['uk0', 'uk1', 'uk2', 'uk3', 'uk4', 'uk5', 'uk6', 'uk7', 'uk8', 'uk9'],
    teams: ['Pennine Racing', 'Thames Motorsport', 'Mersey GP', 'Clyde Racing', 'Kentish Motorsport', 'Cotswold Racing', 'Severn Autosport', 'Highland Racing', 'Tyneside GP', 'Solent Motorsport'] },
  it: { tier: 1, name: 'Trofeo Italia', region: 'Italien', names: 'it', pool: ['it0', 'it1', 'it2', 'it3', 'it4', 'it5', 'it6', 'it7', 'it8', 'it9'],
    teams: ['Scuderia Etna', 'Toscana Corse', 'Lombarda Racing', 'Adriatica Corse', 'Ligure Motorsport', 'Umbria Corse', 'Sabauda Racing', 'Veneta Corse', 'Partenope GP', 'Sarda Corse'] },
  neu: { tier: 2, name: 'Nordeuropa-Serie', region: 'Nordeuropa', regs: ['eu'], pool: ['nord0', 'nord1', 'nord2', 'nord3', 'nord4', 'nord5', 'nord6', 'de0', 'uk0', 'de5'],
    teams: ['Nordkap Racing', 'Skagerrak Motorsport', 'Baltic GP', 'Flandern Racing', 'Oranje Motorsport', 'Fjord Racing', 'Lapland GP', 'Hanse Racing', 'Kattegat Motorsport', 'Vistula Racing'] },
  seu: { tier: 2, name: 'Südeuropa-Serie', region: 'Südeuropa', regs: ['eu'], pool: ['sued0', 'sued1', 'sued2', 'sued3', 'sued4', 'sued5', 'sued6', 'it0', 'it4', 'it6'],
    teams: ['Iberia Racing', 'Andalucía Motorsport', 'Lusitania GP', 'Provence Racing', 'Hellas Motorsport', 'Catalunya Racing', 'Riviera Corse', 'Aragón GP', 'Algarve Racing', "Côte d'Azur Motorsport"] },
  nam: { tier: 2, name: 'Nordamerika-Serie', region: 'Nordamerika', regs: ['na'], pool: ['na0', 'na1', 'na2', 'na3', 'na4', 'na5', 'na6', 'na7', 'na8', 'na9'],
    teams: ['Lone Star Racing', 'Great Lakes Motorsport', 'Pacific Racing', 'Maple Leaf GP', 'Dixie Motorsport', 'Rocky Mountain Racing', 'Gulf Coast GP', 'Yukon Racing', 'Sonora Motorsport', 'Atlantic Racing'] },
  eur: { tier: 3, name: 'Europa-Meisterschaft', region: 'Europa', regs: ['eu'], pool: ['de1', 'uk2', 'it1', 'nord0', 'nord2', 'sued0', 'sued3', 'uk5', 'it3', 'de7'],
    teams: ['Alpenrose Racing', 'Kontinental Motorsport', 'Danubia GP', 'Baltica Racing', 'Iberia Corse', 'Rhein-Main Racing', 'Carpathia Motorsport', 'Brittany Racing', 'Bohemia GP', 'Pyrenäen Racing'] },
  ame: { tier: 3, name: 'Amerika-Meisterschaft', region: 'Nord- & Südamerika', regs: ['na', 'sa'], pool: ['na0', 'na2', 'na4', 'na6', 'na8', 'sa0', 'sa1', 'sa2', 'sa3', 'sa5'],
    teams: ['Andes Racing', 'Amazonas Motorsport', 'Pampas GP', 'Caribe Racing', 'Patagonia Motorsport', 'Liberty Racing', 'Copacabana GP', 'Sierra Racing', 'Maya Motorsport', 'Bluegrass Racing'] },
  apc: { tier: 3, name: 'Asien-Pazifik-Meisterschaft', region: 'Asien & Ozeanien', regs: ['as'], pool: ['as0', 'as1', 'as2', 'as3', 'as4', 'as5', 'as6', 'as7', 'as8', 'as9'],
    teams: ['Sakura Racing', 'Dragon Motorsport', 'Tasman GP', 'Monsoon Racing', 'Han River Motorsport', 'Mekong Racing', 'Outback GP', 'Kowloon Racing', 'Bengal Motorsport', 'Pacific Rim Racing'] },
  atl: { tier: 4, name: 'Atlantik-Liga', region: 'Europa & Amerika', regs: ['eu', 'na', 'sa'], pool: ['uk1', 'it2', 'sued1', 'nord4', 'de3', 'na1', 'na3', 'na9', 'sa2', 'sa4'],
    teams: ['Transatlantic Racing', 'Meridian Motorsport', 'Gulfstream GP', 'Azores Racing', 'Hudson Motorsport', 'Canary Racing', 'Rio Grande GP', 'Albion Racing', 'Bermuda Motorsport', 'Lusitano Racing'] },
  ost: { tier: 4, name: 'Ost-Liga', region: 'Asien, Afrika & Ozeanien', regs: ['as', 'eu'], pool: ['as1', 'as3', 'as5', 'as7', 'as8', 'af0', 'af1', 'af2', 'af3', 'af5'],
    teams: ['Sahara Racing', 'Kilimanjaro Motorsport', 'Sakura Corse', 'Silk Road GP', 'Nile Racing', 'Zambezi Motorsport', 'Himalaya Racing', 'Orient GP', 'Coral Sea Racing', 'Savanna Motorsport'] },
  world: { tier: 5, name: 'Weltliga', region: 'Weltweit', base: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
};
const LEAGUE_ORDER = ['de', 'uk', 'it', 'neu', 'seu', 'nam', 'eur', 'ame', 'apc', 'atl', 'ost', 'world'];
// Streckenpool: gespiegelte/gedrehte Varianten der Grundkurse – innerhalb einer Liga nie dasselbe Layout
const POOL_IDX = {};
(function buildPool() {
  const entries = [];
  Object.keys(TRACK_POOL).forEach(r => TRACK_POOL[r].forEach((e, i) => entries.push({ key: r + i, r, name: e[0], country: e[1] })));   // z. B. 'de3', 'de_b2'
  Object.keys(LEAGUE_EXTRA).forEach(id => { LEAGUES[id].pool = (LEAGUES[id].pool || []).concat(LEAGUE_EXTRA[id]); });
  const peers = {};
  Object.keys(LEAGUES).forEach(id => { const lg = LEAGUES[id]; lg.id = id; (lg.pool || []).forEach(k => { peers[k] = peers[k] || new Set(); lg.pool.forEach(o => peers[k].add(o)); }); });
  const layout = {}, usage = {};
  entries.forEach(e => {
    const taken = new Set([...(peers[e.key] || [])].map(k => layout[k]).filter(Boolean));
    let best = null;
    for (let t = 1; t <= 3; t++) for (let b = 0; b < 10; b++) { const id = b + ':' + t; if (!taken.has(id) && (!best || (usage[id] || 0) < (usage[best] || 0))) best = id; }
    layout[e.key] = best; usage[best] = (usage[best] || 0) + 1;
    const [b, t] = best.split(':').map(Number), src = TRACKS[b];
    POOL_IDX[e.key] = TRACKS.length;
    TRACKS.push(Object.assign({}, src, { id: 'p' + e.key, name: e.name, country: e.country, rain: POOL_RAIN[e.r], pts: src.pts.map(([x, y, rr]) => [t & 1 ? 100 - x : x, t & 2 ? 70 - y : y, rr]) }));
  });
  Object.keys(LEAGUES).forEach(id => { const lg = LEAGUES[id]; lg.tracks = (lg.base || []).concat((lg.pool || []).map(k => POOL_IDX[k])); });
  // Je tiefer die Liga, desto verrückter: sehr kurze oder lange Rennen und stark unterschiedlicher Reifenverschleiß (1 bis 3+ Stopps)
  const minTier = {};
  Object.keys(LEAGUES).forEach(id => LEAGUES[id].tracks.forEach(i => { minTier[i] = Math.min(minTier[i] || 9, LEAGUES[id].tier); }));
  const AMP = { 1: 1, 2: 0.75, 3: 0.5, 4: 0.2 }, worldT = new Set(LEAGUES.world ? LEAGUES.world.tracks.map(String) : []);
  Object.keys(minTier).forEach(i => {
    const tr = TRACKS[i], amp = AMP[minTier[i]] || 0;
    if (!amp || !String(tr.id).startsWith('p') || worldT.has(String(i))) return;   // Weltliga-Strecken bleiben unverändert
    const r = seedRng(tr.id + '|chaos'), fl = 1 + amp * (r() * 1.4 - 0.45), fa = 1 + amp * (r() * 1.8 - 0.45);
    tr.laps = Math.max(10, Math.round(tr.laps * fl)); tr.abr = Math.round(tr.abr * fa * 100) / 100;
  });
})();
const leaguesOfTier = t => LEAGUE_ORDER.map(id => LEAGUES[id]).filter(l => l.tier === t);
const calendarFor = id => LEAGUES[id].tracks.map(i => ({ track: i, result: null, winner: null }));
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const curTier = () => state && state.league ? state.league.tier : 5;
const eco = () => TIER_ECO[curTier()];
const lvlOff = () => TIER_OFF[curTier()];
const tierBase = () => 75 + lvlOff();
const Mx = v => Math.round(v * eco() * 10) / 10 * M;

const abrLabel = a => a >= 1.15 ? 'hoch' : a <= 0.9 ? 'niedrig' : 'mittel';
const ovr = c => (c.aero + c.engine + c.chassis) / 3;

/* ---------- Streckengeometrie ---------- */
const GEO = {};
// Rundet jeden Eckpunkt mit seinem Radius ab (Kreisbogen zwischen zwei Geraden).
function buildDense(pts) {
  const n = pts.length, ds = 0.15, out = [];
  const fil = pts.map((c, i) => {
    const p = pts[(i - 1 + n) % n], q = pts[(i + 1) % n];
    const l1 = Math.hypot(p[0] - c[0], p[1] - c[1]), l2 = Math.hypot(q[0] - c[0], q[1] - c[1]);
    const d1 = [(p[0] - c[0]) / l1, (p[1] - c[1]) / l1], d2 = [(q[0] - c[0]) / l2, (q[1] - c[1]) / l2];
    const th = Math.acos(clamp(d1[0] * d2[0] + d1[1] * d2[1], -1, 1)); // Innenwinkel
    const phi = Math.PI - th;                                            // Richtungsänderung
    let t = c[2] * Math.tan(phi / 2);
    t = Math.min(t, 0.48 * Math.min(l1, l2));
    const r = t / Math.tan(phi / 2 || 1e-9);
    const T1 = [c[0] + d1[0] * t, c[1] + d1[1] * t], T2 = [c[0] + d2[0] * t, c[1] + d2[1] * t];
    let bis = [d1[0] + d2[0], d1[1] + d2[1]]; const bl = Math.hypot(bis[0], bis[1]) || 1; bis = [bis[0] / bl, bis[1] / bl];
    const cd = r / Math.sin(th / 2 || 1e-9);
    const ctr = [c[0] + bis[0] * cd, c[1] + bis[1] * cd];
    return { T1, T2, r, ctr };
  });
  for (let i = 0; i < n; i++) {
    const f = fil[i];
    // Kreisbogen
    const a1 = Math.atan2(f.T1[1] - f.ctr[1], f.T1[0] - f.ctr[0]), a2 = Math.atan2(f.T2[1] - f.ctr[1], f.T2[0] - f.ctr[0]);
    let da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const na = Math.max(2, Math.ceil(Math.abs(da) * f.r / ds));
    for (let k = 0; k < na; k++) { const a = a1 + da * k / na; out.push([f.ctr[0] + Math.cos(a) * f.r, f.ctr[1] + Math.sin(a) * f.r, f.r, i]); }
    // Gerade zum nächsten Eckpunkt
    const g = fil[(i + 1) % n], L = Math.hypot(g.T1[0] - f.T2[0], g.T1[1] - f.T2[1]), ns = Math.max(1, Math.ceil(L / ds));
    for (let k = 0; k < ns; k++) out.push([f.T2[0] + (g.T1[0] - f.T2[0]) * k / ns, f.T2[1] + (g.T1[1] - f.T2[1]) * k / ns, Infinity, i, k / ns]);
  }
  return out;
}
function trackGeo(tr) {
  if (GEO[tr.id]) return GEO[tr.id];
  let area = 0;
  tr.pts.forEach((p, i) => { const q = tr.pts[(i + 1) % tr.pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const cw = area > 0; // y nach unten: positive Fläche = im Uhrzeigersinn
  const dense = buildDense(tr.pts);
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[cum.length - 1];
  // Start/Ziel liegt auf 45 % der Start-/Zielgeraden
  let s0 = 0;
  { const sf = tr.sf || 0; let i0 = -1, i1 = -1;
    dense.forEach((d, i) => { if (d[3] === sf && d[2] === Infinity) { if (i0 < 0) i0 = i; i1 = i; } });
    if (i0 >= 0) s0 = cum[i0] + (cum[i1] - cum[i0]) * 0.45; }
  const N = 720, pts = [], rad = [];
  let j = 0;
  for (let i = 0; i < N; i++) {
    let s = s0 + (i / N) * total;
    if (s >= total) s -= total;
    if (i === 0 || s < cum[j]) j = 0;
    while (cum[j + 1] < s) j++;
    const a = dense[j], b = dense[(j + 1) % dense.length];
    const u = (s - cum[j]) / ((cum[j + 1] - cum[j]) || 1);
    pts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
    rad.push(a[2]);
  }
  // Geschwindigkeitsprofil: Kurvenspeed aus Radius, dann Beschleunigen/Bremsen
  // Radien auf eine Standard-Streckenlänge normieren; Beschleunigen über ~10 %, Bremsen über ~2 % der Runde
  const rs = 300 / total, dsu = total / N, A = 0.91 / (0.2 * total), B = 0.91 / (0.045 * total);
  const vmax = rad.map(r => r === Infinity ? 1 : clamp(0.17 * Math.sqrt(r * rs), 0.26, 1));
  const v = vmax.slice();
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < N; i++) { const p = v[(i - 1 + N) % N]; v[i] = Math.min(vmax[i], Math.sqrt(p * p + 2 * A * dsu)); }
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let i = N - 1; i >= 0; i--) { const nx = v[(i + 1) % N]; v[i] = Math.min(v[i], Math.sqrt(nx * nx + 2 * B * dsu)); }
  }
  let inv = 0; const tcum = [0];
  for (let i = 0; i < N; i++) { inv += 1 / v[i]; tcum.push(inv); }
  for (let i = 0; i <= N; i++) tcum[i] /= inv;
  const meanInv = inv / N;
  const kerb = rad.map(r => r * rs <= 10);
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of pts) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  const corners = tr.pts.length;
  const straightFrac = rad.filter(r => r === Infinity).length / N;
  return (GEO[tr.id] = { pts, v, tcum, meanInv, kerb, cw, corners, straightFrac, minX, minY, w: maxX - minX, h: maxY - minY, theme: trackTheme(tr), seed: tr.id });
}
/* ---------- Streckenumgebung: Wasser, Gebäude, Bäume, Tribüne ---------- */
const DESERT_C = ['Arabische Halbinsel', 'VAE', 'Ägypten', 'Marokko', 'Algerien', 'Südafrika', 'Australien'];
const COAST_C = ['Portugal', 'Italien', 'Brasilien', 'Griechenland', 'Kanada', 'Neuseeland', 'Norwegen', 'Niederlande', 'Singapur', 'Dänemark', 'Uruguay', 'Irland', 'Nordirland', 'Japan', 'Finnland', 'Schweden'];
function trackTheme(tr) { if (tr.ovt < 0.7) return 'city'; if (DESERT_C.includes(tr.country)) return 'desert'; if (COAST_C.includes(tr.country)) return 'water'; return 'green'; }
function seedRng(str) {
  let h = 2166136261;
  for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6D2B79F5) | 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function decorItems(geo) {
  if (geo.decor) return geo.decor;
  const rnd = seedRng(geo.seed), P = geo.pts.filter((_, i) => i % 4 === 0), N = geo.pts.length;
  const pitP = geo.pts.filter((_, i) => i < N * 0.07 || i > N * 0.93);
  const dmin = (L, x, y) => { let m = 1e9; for (const q of L) { const d = (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y); if (d < m) m = d; } return Math.sqrt(m); };
  const x0 = geo.minX - 8, y0 = geo.minY - 8, W = geo.w + 16, H = geo.h + 16, th = geo.theme, items = [];
  // Tribüne an der Start-/Zielgeraden (außen)
  const a = geo.pts[0], b = geo.pts[Math.round(N * 0.02)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  const on = geo.cw ? [dy / l, -dx / l] : [-dy / l, dx / l];
  items.push({ t: 'stand', x: a[0] + on[0] * 4.2 - dx / l * 3, y: a[1] + on[1] * 4.2 - dy / l * 3, ux: dx / l, uy: dy / l, len: 12, r: 6 });
  const place = (n, clr, mk) => {
    for (let k = 0, tries = 0; k < n && tries < n * 40; tries++) {
      const x = x0 + rnd() * W, y = y0 + rnd() * H, it = mk(x, y);
      if (dmin(P, x, y) > clr + it.r && dmin(pitP, x, y) > 5.5 + it.r && !items.some(o => Math.hypot(o.x - x, o.y - y) < o.r + it.r + 0.5)) { items.push(it); k++; }
    }
  };
  const lakes = th === 'water' ? 2 : th === 'green' && rnd() < 0.55 ? 1 : th === 'city' && rnd() < 0.4 ? 1 : 0;
  place(lakes, 3.4, (x, y) => ({ t: 'lake', x, y, r: 3.5 + rnd() * (th === 'water' ? 7 : 4), e: 0.55 + rnd() * 0.5, rot: rnd() * Math.PI }));
  if (th === 'desert') place(18, 3, (x, y) => ({ t: 'sand', x, y, r: 2 + rnd() * 4.5 }));
  place(th === 'city' ? 18 : th === 'desert' ? 4 : 5, 3.3, (x, y) => ({ t: 'bld', x, y, r: 1.3 + rnd() * 1.9, h: 0.55 + rnd() * 0.9 }));
  place(th === 'desert' ? 9 : th === 'city' ? 12 : 45, 2.9, (x, y) => ({ t: th === 'desert' ? 'palm' : 'tree', x, y, r: 0.65 + rnd() * 0.75 }));
  return (geo.decor = items);
}
function buildDecor(geo, fit) {
  const P = { lake: new Path2D(), sand: new Path2D(), bld: new Path2D(), roof: new Path2D(), tree: new Path2D(), crown: new Path2D(), palm: new Path2D(), stand: new Path2D() };
  decorItems(geo).forEach(it => {
    const [x, y] = fit.map([it.x, it.y]), r = it.r * fit.s;
    if (it.t === 'lake') { P.lake.moveTo(x + r * Math.cos(it.rot), y + r * Math.sin(it.rot)); P.lake.ellipse(x, y, r, r * it.e, it.rot, 0, Math.PI * 2); }
    else if (it.t === 'sand') { P.sand.moveTo(x + r, y); P.sand.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2); }
    else if (it.t === 'bld') { const w = r * 1.6, h = r * 1.6 * it.h; P.bld.rect(x - w / 2, y - h / 2, w, h); P.roof.rect(x - w / 2 + 1.5, y - h / 2 + 1.5, Math.max(1, w - 3), Math.max(1, h * 0.45)); }
    else if (it.t === 'tree') { P.tree.moveTo(x + r, y); P.tree.arc(x, y, r, 0, Math.PI * 2); P.crown.moveTo(x + r * 0.45 - r * 0.25, y - r * 0.25); P.crown.arc(x - r * 0.25, y - r * 0.25, r * 0.45, 0, Math.PI * 2); }
    else if (it.t === 'palm') { P.palm.moveTo(x + r, y); P.palm.arc(x, y, r, 0, Math.PI * 2); }
    else if (it.t === 'stand') {   // Ecken in Streckenkoordinaten → funktioniert auch gedreht
      const ux = it.ux, uy = it.uy, L = it.len, T = 1.7;
      const c = [[it.x, it.y], [it.x + ux * L, it.y + uy * L], [it.x + ux * L - uy * T, it.y + uy * L + ux * T], [it.x - uy * T, it.y + ux * T]].map(fit.map);
      P.stand.moveTo(c[0][0], c[0][1]); c.slice(1).forEach(q => P.stand.lineTo(q[0], q[1])); P.stand.closePath();
    }
  });
  return P;
}
function drawDecor(ctx, D) {
  ctx.fillStyle = '#3a3226'; ctx.globalAlpha = 0.55; ctx.fill(D.sand); ctx.globalAlpha = 1;
  ctx.fillStyle = '#16304a'; ctx.fill(D.lake); ctx.strokeStyle = '#25507a'; ctx.lineWidth = 1.5; ctx.stroke(D.lake);
  ctx.fillStyle = '#2c313b'; ctx.fill(D.bld); ctx.fillStyle = '#3b414d'; ctx.fill(D.roof);
  ctx.fillStyle = '#1d3a24'; ctx.fill(D.tree); ctx.fillStyle = '#28502f'; ctx.fill(D.crown);
  ctx.fillStyle = '#3b6b3f'; ctx.fill(D.palm);
  ctx.fillStyle = '#3a404c'; ctx.fill(D.stand); ctx.strokeStyle = '#8e2626'; ctx.lineWidth = 1; ctx.stroke(D.stand);
}
// Ideallinie: −1 = links, +1 = rechts (in Fahrtrichtung). Außen anbremsen, innen am Scheitelpunkt, außen raus.
function racingLine(G) {
  if (G.line) return G.line;
  const P = G.pts, N = P.length, k = new Array(N);
  for (let i = 0; i < N; i++) {
    const a = P[(i - 3 + N) % N], b = P[i], c = P[(i + 3) % N];
    const ax = b[0] - a[0], ay = b[1] - a[1], bx = c[0] - b[0], by = c[1] - b[1];
    k[i] = (ax * by - ay * bx) / (Math.hypot(ax, ay) * Math.hypot(bx, by) + 1e-9);   // > 0: Rechtskurve
  }
  const sm = (arr, w) => arr.map((_, i) => { let t = 0; for (let j = -w; j <= w; j++) t += arr[(i + j + N) % N]; return t / (2 * w + 1); });
  const near = sm(k, 5), wide = sm(k, 28);
  const raw = near.map((v, i) => v - 0.6 * wide[i]);   // Scheitelpunkt innen, Ein- und Ausgang außen
  const sc = raw.map(Math.abs).sort((a, b) => a - b)[Math.floor(N * 0.93)] || 1;
  return (G.line = sm(raw.map(v => clamp(v / sc, -1, 1)), 10));
}
// relative Geschwindigkeit an einer Streckenposition (Durchschnitt = 1)
function profAt(geo, frac) { return geo.v[Math.floor(mod(frac, 1) * geo.v.length) % geo.v.length] * geo.meanInv; }
// Zeitanteil einer Runde bis zu dieser Position (0..1)
function timeFrac(geo, frac) {
  const N = geo.v.length, f = mod(frac, 1) * N, i = Math.floor(f) % N, u = f - Math.floor(f);
  return geo.tcum[i] + (geo.tcum[i + 1] - geo.tcum[i]) * u;
}
function fitGeo(geo, W, H, pad) {
  const s = Math.min((W - 2 * pad) / geo.w, (H - 2 * pad) / geo.h);
  const ox = (W - geo.w * s) / 2 - geo.minX * s, oy = (H - geo.h * s) / 2 - geo.minY * s;
  return { s, map: p => [ox + p[0] * s, oy + p[1] * s] };
}
function geoPoint(geo, frac) {
  const N = geo.pts.length, f = mod(frac, 1) * N, i = Math.floor(f), u = f - i;
  const a = geo.pts[i % N], b = geo.pts[(i + 1) % N];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
}
function trackPath(geo, fit) {
  const path = new Path2D();
  geo.pts.forEach((p, i) => { const q = fit.map(p); if (i) path.lineTo(q[0], q[1]); else path.moveTo(q[0], q[1]); });
  path.closePath();
  return path;
}
function kerbPath(geo, fit) {
  const path = new Path2D(), N = geo.pts.length;
  let open = false;
  for (let k = 0; k <= N; k++) {
    const i = k % N;
    if (geo.kerb[i]) {
      const q = fit.map(geo.pts[i]);
      if (!open) { path.moveTo(q[0], q[1]); open = true; } else path.lineTo(q[0], q[1]);
    } else open = false;
  }
  return path;
}
// Innen-Normale an einem Streckenpunkt (zeigt zur Streckenmitte hin)
function innerNormal(geo, fit, i) {
  const N = geo.pts.length;
  const a = fit.map(geo.pts[(i - 2 + N) % N]), b = fit.map(geo.pts[(i + 2) % N]);
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return geo.cw ? [-dy / l, dx / l] : [dy / l, -dx / l];
}
function buildTrackGfx(geo, fit, wide) {
  const N = geo.pts.length, n = innerNormal(geo, fit, 0), off = wide ? 13 : 7;
  const pit = new Path2D(), k0 = Math.round(-PIT_IN / TRACK_L * N), k1 = Math.round(PIT_OUT / TRACK_L * N);
  for (let k = k0; k <= k1; k++) {
    const i = mod(k, N), q = fit.map(geo.pts[i]), m = k / N * TRACK_L, nn = innerNormal(geo, fit, i);
    const o = off * clamp(Math.min((m + PIT_IN) / 60, (PIT_OUT - m) / 60), 0, 1);
    if (k === k0) pit.moveTo(q[0] + nn[0] * o, q[1] + nn[1] * o); else pit.lineTo(q[0] + nn[0] * o, q[1] + nn[1] * o);
  }
  return { path: trackPath(geo, fit), kerbs: kerbPath(geo, fit), pit, n, decor: buildDecor(geo, fit) };
}
function drawTrackBase(ctx, geo, fit, gfx, wet, wide) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.setLineDash([]);
  if (gfx.decor) drawDecor(ctx, gfx.decor);
  // Boxengasse
  ctx.strokeStyle = '#07080b'; ctx.lineWidth = wide ? 7 : 4; ctx.stroke(gfx.pit);
  ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = wide ? 4 : 2; ctx.stroke(gfx.pit);
  ctx.strokeStyle = '#07080b'; ctx.lineWidth = wide ? 17 : 10; ctx.stroke(gfx.path);
  // Randsteine
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#f2f2f2'; ctx.lineWidth = wide ? 14 : 8; ctx.stroke(gfx.kerbs);
  ctx.setLineDash(wide ? [4, 4] : [3, 3]); ctx.strokeStyle = '#d32f2f'; ctx.stroke(gfx.kerbs);
  ctx.setLineDash([]); ctx.lineCap = 'round';
  ctx.strokeStyle = mixColor('#4b515d', '#34557a', clamp(wet, 0, 1)); ctx.lineWidth = wide ? 10 : 5.5; ctx.stroke(gfx.path);
  // Start/Ziel (Schachbrett-Linie)
  const a = fit.map(geo.pts[0]), n = gfx.n, k = wide ? 6 : 3.5;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = wide ? 3 : 2;
  ctx.beginPath(); ctx.moveTo(a[0] + n[0] * k, a[1] + n[1] * k); ctx.lineTo(a[0] - n[0] * k, a[1] - n[1] * k); ctx.stroke();
}
function drawMini(id, tr) {
  const cv = document.getElementById(id); if (!cv) return;
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const geo = trackGeo(tr), fit = fitGeo(geo, W, H, 12);
  drawTrackBase(ctx, geo, fit, buildTrackGfx(geo, fit, false), 0, false);
}

/* ---------- Kalender, Personal, Entwicklung ---------- */
// Rennwochen einer Saison (26 Wochen)
const CAL_WEEKS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32];
const SEASON_WEEKS = 34;
const RACES = 16;
const RF = 10 / RACES;
const BASE_SP = 0.6;     // Anteil des Budgets, den der Hauptsponsor fest zahlt
const TV_SH = 0.15;      // TV-Gelder: für alle Teams einer Liga gleich (Anteil am Ø-Budget)
const PRIZE_PT = 0.2;    // Preisgeld pro WM-Punkt (Mio., Weltliga, vor Umrechnung)
// Platzierungsgeld für Fahrer außerhalb der Punkte (P11 am meisten, Letzter am wenigsten) – damit sich auch Plätze im Mittelfeld auszahlen
const placeMoney = (pos, n) => pos > POINTS.length && pos <= n ? (0.3 + 0.02 * (n + 1 - pos)) * M * eco() * RF : 0;
const tvMoney = () => round01(state.teams.reduce((a, t) => a + t.sponsor, 0) / state.teams.length * TV_SH);   // Beträge pro Rennen so, dass eine Saison finanziell gleich bleibt
const REGIONS = {
  eu: { name: 'Europa', nats: ['DE', 'FR', 'IT', 'ES', 'NL', 'GB', 'DK', 'SE', 'PL', 'AT', 'BE', 'CH', 'FI', 'NO'],
    first: ['Lukas', 'Felix', 'Jonas', 'Matteo', 'Luca', 'Hugo', 'Louis', 'Emil', 'Oskar', 'Nils', 'Tom', 'Jan', 'Marco', 'Pierre', 'Leon', 'Finn', 'Mats', 'Elia', 'Nico', 'Anton'],
    firstF: ['Lena', 'Emma', 'Clara', 'Sofia', 'Léa', 'Chloé', 'Ingrid', 'Astrid', 'Maja', 'Zoe', 'Elena', 'Nina', 'Julia', 'Amélie', 'Saga', 'Freja', 'Marta', 'Ida'],
    last: ['Becker', 'Hoffmann', 'Rossi', 'Moreau', 'Laurent', 'Nielsen', 'Berg', 'Kowalski', 'Novák', 'Fischer', 'Romano', 'Dubois', 'Larsen', 'Weber', 'Kraus', 'Vidal', 'Costa', 'Janssen', 'Horvat', 'Lindgren'] },
  sa: { name: 'Südamerika', nats: ['BR', 'AR', 'CO', 'CL', 'MX', 'UY'],
    first: ['Mateo', 'Santiago', 'Thiago', 'Gabriel', 'Joaquín', 'Benjamín', 'Lucas', 'Rafael', 'Bruno', 'Diego', 'Felipe', 'Tomás'],
    firstF: ['Valentina', 'Camila', 'Sofía', 'Isabella', 'Mariana', 'Lucía', 'Gabriela', 'Daniela', 'Victoria', 'Renata', 'Paula', 'Ana'],
    last: ['Silva', 'Oliveira', 'González', 'Fernández', 'Pereira', 'Rojas', 'Castro', 'Mendes', 'Herrera', 'Alves', 'Navarro', 'Duarte'] },
  as: { name: 'Asien', nats: ['JP', 'KR', 'IN', 'CN', 'TH', 'MY'],
    first: ['Haruki', 'Ren', 'Sota', 'Min-jun', 'Ji-ho', 'Arjun', 'Rohan', 'Wei', 'Kenta', 'Daichi', 'Aarav', 'Hao'],
    firstF: ['Yui', 'Hana', 'Sakura', 'Ji-woo', 'Seo-yeon', 'Ananya', 'Priya', 'Mei', 'Xin', 'Aiko', 'Isha', 'Lan'],
    last: ['Tanaka', 'Sato', 'Kim', 'Park', 'Sharma', 'Kapoor', 'Chen', 'Lin', 'Watanabe', 'Nakamura', 'Iyer', 'Zhou'] },
  na: { name: 'Nordamerika & Ozeanien', nats: ['US', 'CA', 'AU', 'NZ'],
    first: ['Jack', 'Liam', 'Noah', 'Ethan', 'Mason', 'Logan', 'Oliver', 'Cooper', 'Riley', 'Hudson', 'Owen', 'Caleb'],
    firstF: ['Olivia', 'Ava', 'Charlotte', 'Harper', 'Ella', 'Ruby', 'Madison', 'Lily', 'Mia', 'Scarlett', 'Hazel', 'Nora'],
    last: ['Miller', 'Walker', 'Brooks', 'Hayes', 'Turner', 'Mitchell', 'Carter', 'Reed', 'Murphy', 'Hughes', 'Bennett', 'Foster'] },
};
const STAFF_ROLES = {
  eng: { name: 'Renningenieur', fname: 'Renningenieurin', icon: '🎧', desc: 'Holt mehr aus seinem Fahrer heraus: schnellere Runden und weniger Fahrfehler.' },
  td: { name: 'Technischer Direktor', fname: 'Technische Direktorin', icon: '📐', desc: 'Mehr Leistung pro Upgrade und kürzere Bauzeiten in der Fabrik.' },
  pit: { name: 'Chef der Boxencrew', fname: 'Chefin der Boxencrew', icon: '🔧', desc: 'Schnellere und zuverlässigere Boxenstopps.' },
  scout: { name: 'Chefscout', fname: 'Chefscoutin', icon: '🔭', desc: 'Findet mehr Nachwuchstalente und schätzt ihr Potenzial genauer ein.' },
};
// Bauteile: [id, Name, Kosten (Mio.), Leistungsgewinn, Bauzeit (Wochen)]
// Ein Upgrade-Paket pro Hauptbereich
const PARTS = {
  aero: [['aero', 'Aerodynamik-Upgrade', 2.8, 2.1, 5]],
  engine: [['engine', 'Motor-Upgrade', 3.2, 2.2, 6]],
  chassis: [['chassis', 'Chassis-Upgrade', 2.2, 1.7, 4]],
  rel: [['rel', 'Zuverlässigkeits-Upgrade', 1.3, 2.2, 3]],
};
// Infrastruktur: 5 Stufen, teuer, mit Bauzeit und Unterhalt
const FAC_MAX = 5;
const FAC = {
  factory: { name: 'Produktionshalle', icon: '🏭', base: 9, desc: 'Mehr Maschinen und Schichten: kürzere Bauzeiten, ab Stufe 3 und 5 je ein zusätzlicher Projektplatz.' },
  lab: { name: 'Fertigungstechnik', icon: '🧪', base: 8, desc: 'Eigene CNC- und Carbon-Fertigung statt teurer Zulieferer: Bauteile werden günstiger.' },
  wind: { name: 'Windkanal & Simulator', icon: '🌬️', base: 11, desc: 'Präzisere Entwicklung: jedes Bauteil bringt mehr Leistung.' },
  academy: { name: 'Jugendakademie', icon: '🌱', base: 7, desc: 'Mehr Plätze für Talente und schnellere Entwicklung.' },
};
const FAC_WEEKS = [6, 4, 6, 9, 13];                         // Bauzeit für den Ausbau von Stufe l auf l+1 (0 → 1: Neubau)
const facCost = (k, l) => round01(FAC[k].base * M * eco() * (l === 0 ? 0.8 : Math.pow(1.8, l - 1)));
const TEAM_FAC = {
  vanta: [4, 3, 4, 3], nordlicht: [3, 4, 4, 3], argent: [3, 3, 3, 4], orion: [3, 2, 3, 2], viridian: [2, 3, 2, 2],
  kestrel: [2, 2, 2, 1], halcyon: [2, 1, 2, 1], falcone: [1, 2, 1, 0], brightwater: [1, 1, 1, 0], tundra: [1, 1, 1, 0],
};
const facOf = t => { const f = TEAM_FAC[t.id] || (t.start && t.start.fac) || [1, 1, 1, 1]; return { factory: f[0], lab: f[1], wind: f[2], academy: f[3] }; };
const teamFac = id => { const f = TEAM_FAC[id] || [1, 1, 1, 1]; return { factory: f[0], lab: f[1], wind: f[2], academy: f[3] }; };
const ACAD_CAP = [0, 2, 3, 3, 4, 5];
const academyCap = lvl => ACAD_CAP[Math.min(FAC_MAX, lvl)];
const facLvl = k => k === 'academy' ? state.academy.level : state.fac[k];
const factorySlots = () => 3 + (facLvl('factory') >= 3 ? 1 : 0) + (facLvl('factory') >= 5 ? 1 : 0);
const facUpkeep = () => round01(Object.keys(FAC).reduce((a, k) => a + Math.max(0, facLvl(k) - 1), 0) * 0.06 * M * eco() * RF);
function facEffect(k, l) {
  if (k === 'factory') return (l > 1 ? 'Bauzeit −' + 8 * (l - 1) + ' %' : 'normale Bauzeit') + ' · ' + (3 + (l >= 3 ? 1 : 0) + (l >= 5 ? 1 : 0)) + ' Projektplätze';
  if (k === 'lab') return l > 1 ? 'Bauteilkosten −' + 6 * (l - 1) + ' %' : 'normale Bauteilkosten';
  if (k === 'wind') return l > 1 ? 'Upgrade-Leistung +' + 5 * (l - 1) + ' %' : 'normale Upgrade-Leistung';
  if (l === 0) return 'nicht vorhanden – keine Talente möglich';
  return academyCap(l) + ' Talentplätze · Entwicklung ×' + fmtNum(academySpeed(l) / academySpeed(1), 2);
}

/* ---------- Spielstand ---------- */
let state = null;
const ui = {
  screen: 'start', tab: 'home', stand: 'drivers', result: null, installEvt: null,
  tower: true, towerMode: 'lead', follow: -1, sheet: null, pitDraft: null, pitPrevPaused: false,
  mkt: 'drivers', mktFree: false, deal: null, preview: null, wkStep: null, ownColor: '#00acc1',
};

function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* ignorieren */ } }
// Sicherung: Spielstand als Datei oder Code exportieren und auf jedem Gerät wieder laden
function backupJSON() { return JSON.stringify({ app: 'pitwall', v: VERSION, date: new Date().toISOString(), save: JSON.parse(localStorage.getItem(SAVE_KEY) || 'null') }); }
const toCode = txt => btoa(unescape(encodeURIComponent(txt)));
function parseBackup(txt) {
  txt = String(txt || '').trim();
  let o = null;
  try { o = JSON.parse(txt); } catch (e) { try { o = JSON.parse(decodeURIComponent(escape(atob(txt.replace(/\s+/g, ''))))); } catch (e2) { o = null; } }
  if (o && !o.save && o.teams && o.drivers) o = { save: o };   // nackter Spielstand geht auch
  return o && o.save && o.save.teams && o.save.drivers ? o.save : null;
}
function importBackup(txt) {
  const sv = parseBackup(txt);
  if (!sv) { toast('❌ Das ist kein gültiger Pitwall-Spielstand'); return; }
  const tn = (sv.teams.find(t => t.id === sv.teamId) || {}).name || 'unbekannt';
  askConfirm('📂 Spielstand laden?', `Gefunden: <b>${esc(tn)}</b> · Saison ${sv.season || 1}, Rennen ${(sv.round || 0) + 1}.<br><br>${load() ? 'Dein aktueller Spielstand wird dabei <b>überschrieben</b>.' : ''}`, '📂 Laden', () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(sv));
    state = load();
    if (!state) { toast('❌ Laden fehlgeschlagen'); show('start'); return; }
    ensureMgmt(); save(); toast('✅ Spielstand geladen'); route();
  });
}
function load() { try { const s = localStorage.getItem(SAVE_KEY); return s ? migrate(JSON.parse(s)) : null; } catch (e) { return null; } }

let uidN = 0;
const uid = p => p + Date.now().toString(36).slice(-4) + (uidN++).toString(36) + Math.floor(Math.random() * 1e5).toString(36);
// Frauen und Männer fahren in denselben Ligen – gleiche Stärke, gleiche Chancen
const FEM_SHARE = 0.5;
const pickFirst = R => (R.firstF && Math.random() < FEM_SHARE ? pick(R.firstF) : pick(R.first));
function genName(reg) { const R = REGIONS[reg || pick(Object.keys(REGIONS))]; return { name: pickFirst(R) + ' ' + pick(R.last), nat: pick(R.nats) }; }
let FEM_SET = null;
const isFem = x => { if (!FEM_SET) { FEM_SET = new Set(); Object.values(REGIONS).concat(Object.values(LOCAL_NAMES)).forEach(R => (R.firstF || []).forEach(n => FEM_SET.add(n))); } return !!x && FEM_SET.has(String(x.name).split(' ')[0]); };
const fm = (x, m, f) => isFem(x) ? f : m;   // passende Form: fm(d, 'er', 'sie')
const isStaff = x => x.kind === 'staff';
const drvOvr = d => d.pace * 0.6 + d.cons * 0.25 + d.tyre * 0.15;
const ratingOf = x => Math.round(isStaff(x) ? x.rating : drvOvr(x));
const round01 = v => Math.round(v / 1e4) * 1e4;   // auf 10.000 € genau
const drvSalary = (d, tier) => { const tr = tier || curTier(); return round01((0.3 + Math.pow(Math.max(0, drvOvr(d) - 68 - TIER_OFF[tr]), 2) * 0.035 + Math.max(0, (d.pot || 0) - d.pace) * 0.05) * M * TIER_ECO[tr]); };
const staffSalary = (r, tier) => { const tr = tier || curTier(); return round01(Math.max(0.2, Math.pow(Math.max(0, r - 40 - TIER_OFF[tr] * 0.6), 1.6) * 0.012) * M * TIER_ECO[tr]); };
const fairSalary = x => isStaff(x) ? staffSalary(x.rating) : drvSalary(x);
const potFor = (pace, age) => Math.round(clamp(pace + Math.max(0, 26 - age) * 1.6, pace, 97));

function mkDriver(src, id, role) {
  const [name, nat, teamId, pace, cons, tyre, age, pot] = src;
  const d = { id, name, nat, teamId, role, pace, cons, tyre, age, pot: pot || potFor(pace, age), pts: 0, wins: 0, podiums: 0, starts: 0, trained: '', injured: 0, short: shortName(name), contract: 0, salary: 0 };
  d.salary = drvSalary(d);
  return d;
}
function mkFreeDriver(off) {
  if (off == null) off = lvlOff();
  const n = state && state.league ? leagueName(LEAGUES[state.league.id]) : genName(), young = Math.random() < 0.5;
  const age = young ? randi(19, 23) : randi(27, 35);
  const pace = (young ? randi(72, 80) : randi(75, 84)) + off;
  const d = mkDriver([n.name, n.nat, null, pace, randi(70, 86) + off, randi(70, 86) + off, age, young ? Math.min(96, pace + randi(4, 14)) : pace], uid('f'), 'free');
  return d;
}
function staffPot(r, age) {
  const up = age < 38 ? rand(4, 16) : age < 46 ? rand(1, 8) : age < 53 ? rand(0, 3) : 0;
  return Math.round(clamp(r + up, r, 97));
}
function addStaffDev(x) {
  if (x.pot == null) x.pot = staffPot(x.rating, x.age);
  if (x.exp == null) x.exp = Math.max(0, Math.round((x.age - 26) * rand(5, 9)));
  if (x.r0 == null) x.r0 = x.rating;
  return x;
}
function mkStaff(role, rating, teamId, slot) {
  const n = genName(), r = Math.round(clamp(rating, 30, 97));
  return addStaffDev({ id: uid('s'), kind: 'staff', name: n.name, nat: n.nat, age: randi(31, 60), role, rating: r, teamId: teamId || null, slot: slot || 0, salary: staffSalary(r), contract: 0 });
}
// Lernen durch Arbeit: nach jedem Rennen. Jung + Potenzial + gutes Umfeld = schneller
function staffRaceDev(x, perf) {
  x.exp = (x.exp || 0) + 1;
  const room = x.pot - x.rating;
  if (room > 0) {
    const ageF = x.age < 38 ? 1 : x.age < 46 ? 0.6 : x.age < 53 ? 0.3 : 0.1;
    const rookie = 1 + 25 / (x.exp + 25);                 // wenig Erfahrung → steile Lernkurve
    const pr = (0.09 * ageF * rookie * Math.min(1, room / 6 + 0.3) + 0.06 * perf) * RF;
    if (Math.random() < pr) { x.rating++; return 1; }
  }
  if (x.age >= 56 && Math.random() < 0.03 + (x.age - 56) * 0.01) { x.rating = Math.max(30, x.rating - 1); return -1; }
  return 0;
}
// Saisonwechsel: Alterskurve, Arbeitslose verlieren den Anschluss
function staffSeasonDev(x) {
  const old = x.rating;
  if (!x.teamId) x.rating -= Math.round(rand(0, 1.6));
  else if (x.age < 40 && x.rating < x.pot) x.rating += Math.round(rand(0, 2));
  else if (x.age >= 58) x.rating -= Math.round(rand(0.3, 2.4));
  else if (x.age >= 52) x.rating -= Math.round(rand(0, 1.3));
  else if (Math.random() < 0.25) x.rating += Math.random() < 0.5 ? 1 : -1;
  x.rating = Math.round(clamp(x.rating, 30, 97));
  if (x.age >= 52) x.pot = Math.min(x.pot, Math.max(x.rating, old));   // Zenit überschritten
  return x.rating - old;
}
const staffTrend = x => x.age >= 55 ? ['📉', 'lässt langsam nach'] : x.pot - x.rating >= 6 ? ['🚀', 'aufstrebend'] : x.pot - x.rating >= 2 ? ['📈', 'entwickelt sich noch'] : ['⏸️', 'am Zenit'];
// Personal der Teams, freie Fahrer/Mitarbeiter und Cockpits einer Liga erzeugen (skipId: dein Team bleibt wie es ist)
function popLeague(s, skipId) {
  const tier = s.league ? s.league.tier : 5, off = TIER_OFF[tier], ec = TIER_ECO[tier];
  s.staff = (s.staff || []).filter(x => skipId && x.teamId === skipId);
  s.teams.forEach(t => {
    if (t.id === skipId) return;
    const base = 52 + off * 0.6 + (t.sponsor / (M * ec * RF) - 4) * 5.5;
    const add = (role, slot) => { const x = mkStaff(role, base + randn() * 6, t.id, slot); x.contract = s.season + randi(0, 2); x.salary = staffSalary(x.rating, tier); s.staff.push(x); };
    add('eng', 0); add('eng', 1); add('td'); add('pit'); add('scout');
  });
  [['eng', 5], ['td', 3], ['pit', 3], ['scout', 3]].forEach(([role, n]) => { for (let i = 0; i < n; i++) { const x = mkStaff(role, rand(45, 86) + off * 0.6); x.salary = staffSalary(x.rating, tier); s.staff.push(x); } });
  for (let i = 0; i < 7; i++) s.drivers.push(mkFreeDriver(off));
  const seat = {};
  s.drivers.forEach(d => {
    if (skipId && d.teamId === skipId) return;
    if (d.teamId) { d.contract = d.contract || s.season + randi(0, 2); d.salary = d.salary || drvSalary(d, tier); }
    if (d.role === 'race') { seat[d.teamId] = seat[d.teamId] || 0; d.seat = seat[d.teamId]++; }
  });
  s.drivers.forEach(d => { if (d.role === 'free') d.salary = drvSalary(d, tier); });
}

// Namen passend zur Liga
function leagueName(lg) {
  const L = lg && LOCAL_NAMES[lg.names];
  if (L && Math.random() < 0.8) return { name: pickFirst(L) + ' ' + pick(L.last), nat: pick(L.nats) };
  return genName(lg && lg.regs ? pick(lg.regs) : null);
}
// Neue Liga mit 10 Teams (stark → schwach), Fahrern und Motorherstellern
function genLeague(lgId, fresh) {
  const lg = LEAGUES[lgId], tier = lg.tier, off = TIER_OFF[tier], ec = TIER_ECO[tier];
  if (lgId === 'world') {
    const id = (p, i) => fresh ? p + i : uid(p);
    const W = { id: lgId, makers: null,
      teams: TEAM_DATA.map(t => ({ id: t.id, name: t.name, color: t.color, car: Object.assign({}, t.car), sponsor: round01(t.sponsor * M * RF), pts: 0 })),
      drivers: DRIVER_DATA.map((d, i) => mkDriver(d, id('d', i), 'race')).concat(RESERVE_DATA.map((r, i) => mkDriver(r, id('r', i), 'reserve'))) };
    W.drivers.forEach(d => { d.salary = drvSalary(d, 5); });
    return W;
  }
  const names = shuffle(lg.teams).slice(0, 10), cols = shuffle(PALETTE), mk = shuffle(MAKER_POOL).slice(0, 3), makers = {};
  mk.forEach((m, i) => { makers[m[0]] = { name: m[1], eng: Math.round(76 + off + [8, 5, 2][i]), rep: [60, 55, 40][i] }; });
  const LEGS = ['oldstar', 'strike', 'unrel', null], teams = [], drivers = [];
  const used = new Set(), uname = () => { let n; for (let i = 0; i < 40; i++) { n = leagueName(lg); if (!used.has(n.name)) break; } used.add(n.name); return n; };
  names.forEach((nm, r) => {
    // Gruppen: Spitze, Mittelfeld, Ende – ähnlich starke Teams kämpfen gegeneinander
    const q = [5.6, 4.6, 3.6, 1.2, 0.4, -0.4, -1.2, -3.8, -4.8, -5.8][r], c = v => Math.round(v + randn() * 1.3), id = lgId + r;
    const sup = mk[r < 3 ? 0 : r < 6 ? 1 : 2][0];
    const car = { aero: c(76 + off + q * 2), engine: c(76 + off + q * 2), chassis: c(76 + off + q * 2), rel: c(75 + off * 0.5 + q * 1.2) };
    car.engine = Math.min(car.engine, makers[sup].eng - 2);
    const fl = v => clamp(Math.round(v + randn() * 0.4), 1, 4), fb = 2.4 - r * 0.22 + (tier - 3) * 0.45;
    const fac = [fl(fb), fl(fb), fl(fb), r >= (tier <= 2 ? 5 : 7) ? 0 : fl(fb)];
    const start = { sup, rep: Math.round(clamp(84 - r * 5.6 + randn() * 2, 15, 92)), debt: r >= 4 ? Math.round((r - 3) * 3.5 * ec * 10) / 10 : 0, leg: LEGS[(r + lgId.length) % 4], fac };
    teams.push({ id, name: nm, color: cols[r], car, sponsor: round01((8.5 - r * 0.5) * ec * M * RF), pts: 0, start });
    const clear = Math.random() < 0.55, gapP = clear ? rand(2.5, 4.5) : 0;   // klare Nummer 1 & 2 – oder zwei gleich starke
    for (let k = 0; k < 2; k++) {
      const n = uname();
      drivers.push(mkDriver([n.name, n.nat, id, Math.round(clamp(84 + off + q * 1.0 + (k ? -gapP / 2 : gapP / 2) + randn() * (clear ? 1 : 0.7), 40, 97)), Math.round(clamp(82 + off + randn() * 4, 40, 97)), Math.round(clamp(81 + off + randn() * 4, 40, 97)), randi(19, 35)], uid('d'), 'race'));
    }
    const n = uname(), pace = Math.round(75 + off + q * 0.8 + randn() * 2);
    drivers.push(mkDriver([n.name, n.nat, id, pace, pace - randi(0, 4), pace - randi(0, 4), randi(17, 21), Math.min(97, pace + randi(6, 16))], uid('r'), 'reserve'));
  });
  drivers.forEach(d => { d.salary = drvSalary(d, tier); });
  uniqShorts(drivers);
  return { id: lgId, teams, drivers, makers };
}
// eindeutige Fahrer-Kürzel (wichtig in Ligen mit vielen gleichen Nachnamen)
function uniqShorts(list) {
  const used = new Set(), clean = t => t.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase();
  list.filter(d => d.teamId && d.role !== 'junior').forEach(d => {
    const f = clean(d.name.split(' ')[0]), l = clean(lastName(d.name));
    const cands = [l.slice(0, 3), f[0] + l.slice(0, 2), l[0] + l.slice(-2), f.slice(0, 1) + l[0] + l.slice(-1), l.slice(0, 2) + f[0]];
    let c = cands.find(x => x.length === 3 && !used.has(x));
    for (let i = 2; !c; i++) if (!used.has(l.slice(0, 2) + i)) c = l.slice(0, 2) + i;
    d.short = c; used.add(c);
  });
}
// Die Farbe deines Teams gibt es in der ganzen Karriere nur einmal – Doppelungen werden umgefärbt
function uniqueColors() {
  if (!state || !state.teams) return;
  const me = playerTeam(), used = new Set(me ? [me.color] : []);
  state.teams.forEach(t => {
    if (t === me) return;
    if (used.has(t.color)) t.color = PALETTE.find(c => !used.has(c) && !state.teams.some(o => o !== t && o.color === c)) || PALETTE.find(c => !used.has(c)) || t.color;
    used.add(t.color);
  });
}
const avgCar = ts => { const o = {}; ['aero', 'engine', 'chassis', 'rel'].forEach(a => { o[a] = ts.reduce((s, t) => s + t.car[a], 0) / ts.length; }); return o; };
// Auf-/Abstieg: Dein Team (mit Fahrern, Personal, Talenten, Anlagen, Geld) wechselt in eine andere Liga
function joinLeague(lgId, dir) {
  const pT = playerTeam(), lg = LEAGUES[lgId];
  const oldAvg = avgCar(state.teams.filter(t => t.id !== pT.id));
  state.drivers.forEach(d => { if (d.loan && (d.loan.from || state.teamId) === pT.id) { d.teamId = pT.id; d.role = 'junior'; d.seat = undefined; d.contract = 0; d.salary = 0; delete d.loan; } });
  const myDrv = state.drivers.filter(d => d.teamId === pT.id), myStaff = state.staff.filter(x => x.teamId === pT.id);
  myDrv.forEach(d => { d.sellOn = null; d.listed = null; d.unhappy = 0; });
  state.league = { id: lgId, tier: lg.tier };
  const L = genLeague(lgId, false), names = new Set(myDrv.map(d => d.name));
  const myRank = oldAvg ? state.teams.slice().sort((a, b) => ovr(b.car) - ovr(a.car)).indexOf(pT) : 9;
  const out = L.teams.find(t => t.id === pT.id) || (dir > 0 ? L.teams[L.teams.length - 1] : dir < 0 ? L.teams[0] : L.teams[clamp(myRank, 0, 9)]);
  const newAvg = avgCar(L.teams.filter(t => t !== out));
  ['aero', 'engine', 'chassis', 'rel'].forEach(a => { pT.car[a] = clamp(newAvg[a] + (pT.car[a] - oldAvg[a]) * (dir ? 0.5 : 1) + (dir > 0 ? -3 : dir < 0 ? 3 : 0), 30, 99); });
  const sp = L.teams.filter(t => t !== out).map(t => t.sponsor).sort((a, b) => a - b);
  if (dir) pT.sponsor = round01(dir > 0 ? sp[0] * 1.1 : sp[Math.floor(sp.length / 2)]);
  pT.rep = dir > 0 ? 42 : dir < 0 ? 60 : Math.max(20, pT.rep - 8); pT.pts = 0;
  L.teams[L.teams.indexOf(out)] = pT;
  state.teams = L.teams; state.makers = L.makers;
  L.drivers.forEach(d => { for (let i = 0; i < 40 && names.has(d.name); i++) { const n = leagueName(lg); d.name = n.name; d.nat = n.nat; d.short = shortName(n.name); } names.add(d.name); });
  state.drivers = L.drivers.filter(d => d.teamId !== out.id).concat(myDrv);
  uniqShorts(state.drivers);
  state.staff = myStaff;
  popLeague(state, pT.id);
  state.teams.forEach(t => { if (t !== pT) t.fac = facOf(t); });
  initTeamsMgmt();
  if (!isWorks(pT)) {
    const sup = makerIds().slice().sort((a, b) => makerRep(a) - makerRep(b))[0];
    pT.eng = { sup, partner: false }; pT.car.engine = Math.min(pT.car.engine, engCap(pT));
  }
  state.calendar = calendarFor(lgId);
  state.offers = []; state.inv.offer = null; state.engNext = null;
  state.inv.deals = state.inv.deals.filter(d => d.t === 'share');
  state.sponsors = [mkSponsor('easy'), mkSponsor('normal')]; refreshSpOffers();
  uniqueColors();
}
function leagueCard(lg, sel, act) {
  const ctry = [...new Set(lg.tracks.map(i => TRACKS[i].country))], off = TIER_OFF[lg.tier];
  return `<button class="teamcard lgcard${sel ? ' sel' : ''}" data-act="${act}" data-id="${lg.id}" style="--tc:${TIER_COL[lg.tier]}">
    <div class="tc-top"><b>${sel ? '✅ ' : ''}${esc(lg.name)}</b><span class="lgtier">Stufe ${lg.tier} · ${TIER_NAME[lg.tier]}</span></div>
    <div class="tc-mid"><span>📍 ${esc(lg.region)}</span><span>Niveau: Autos ~${76 + off} · Fahrer ~${84 + off}</span></div>
    <div class="tc-bot">${ctry.map(esc).join(' · ')}</div></button>`;
}
function leagueInfoCard() {
  const lg = LEAGUES[state.league.id];
  return `<section class="card"><div class="cap">🏁 Liga</div>
    <div class="fin"><span><b>${esc(lg.name)}</b></span><b>Stufe ${lg.tier}/5 · ${TIER_NAME[lg.tier]}</b></div>
    <p class="muted small">${lg.tier < 5 ? '🏆 Der Meister darf in eine Liga der nächsten Stufe aufsteigen. ' : '🌍 Die höchste Liga der Welt. '}${lg.tier > 1 ? '⬇️ Der Letzte steigt ab.' : 'Absteigen kann man hier nicht.'}</p></section>`;
}

function genWorld(s) {
  popLeague(s);
  s.academy = { level: 1 };
  s.scouting = { region: 'eu', reports: [] };
  s.projects = [];
  s.news = [];
}
// ältere Spielstände auf das neue Format bringen
function migrate(s) {
  if (!s) return null;
  if (!s.v || s.v < 2) {
    s.drivers.forEach(d => {
      const src = DRIVER_DATA.find(x => x[0] === d.name);
      d.role = 'race'; d.age = src ? src[6] : 27; d.pot = potFor(d.pace, d.age); d.injured = 0; d.starts = d.starts || 0;
    });
    RESERVE_DATA.forEach((r, i) => s.drivers.push(mkDriver(r, 'r' + i, 'reserve')));
    s.weekend = null; s.v = 2;
  }
  if (s.v < 3) {
    genWorld(s);
    s.week = s.round > 0 ? CAL_WEEKS[Math.min(s.round, CAL_WEEKS.length) - 1] : 0;
    s.v = 3;
  }
  if (s.v < 4) { s.staff.forEach(addStaffDev); s.v = 4; }
  if (s.v < 5) { s.fac = { factory: 1, lab: 1, wind: 1 }; s.build = null; s.v = 5; }
  if (s.v < 6) { s.offers = []; s.v = 6; }
  if (s.v < 7) { s.teams.forEach(t => { t.fac = facOf(t); }); s.v = 7; }   // eigene Anlagen bleiben wie sie sind
  if (s.v < 8) s.v = 8;                                                          // Teamführung: ensureMgmt() nach dem Laden
  if (s.v < 9) { s.league = s.league || { id: 'world', tier: 5 }; s.makers = s.makers || null; s.v = 9; }
  if (s.v < 10) {   // Gehälter waren in den unteren Ligen auf Weltliga-Niveau
    if (s.league.tier < 5) {
      const tr = s.league.tier;
      s.drivers.forEach(d => { if (d.teamId && d.role !== 'junior' && !d.protege) d.salary = drvSalary(d, tr); });
      s.staff.forEach(x => { if (x.teamId) x.salary = staffSalary(x.rating, tr); });
    }
    s.v = 10;
  }
  if (s.v < 11) {
    const lg = LEAGUES[s.league.id];
    if (s.calendar.length < lg.tracks.length) s.calendar = s.calendar.concat(lg.tracks.slice(s.calendar.length).map(i => ({ track: i, result: null, winner: null })));
    s.teams.forEach(t => { t.sponsor = round01(t.sponsor * RF); });
    (s.sponsors || []).concat(s.spOffers || []).forEach(sp => { sp.base = round01(sp.base * RF); if (sp.g.t !== 'season') sp.bonus = round01(sp.bonus * RF); });
    if (s.inv) s.inv.deals.forEach(d => { if (d.t === 'pts') d.races = Math.max(d.races, 6); });
    s.weekend = null;
    s.v = 11;
  }
  if (s.v < 12) { if (s.weekend && !s.weekend.setup) s.weekend = null; s.v = 12; }
  if (s.v < 13) { if (s.league.tier < 5) uniqShorts(s.drivers); s.v = 13; }
  return s;
}

const team = id => state.teams.find(t => t.id === id);
const drv = id => state.drivers.find(d => d.id === id);
const person = id => drv(id) || state.staff.find(x => x.id === id);
const playerTeam = () => team(state.teamId);
const teamIdx = id => state.teams.findIndex(t => t.id === id);
const curTrack = () => TRACKS[state.calendar[state.round].track];
const raceSeats = teamId => state.drivers.filter(d => d.teamId === teamId && d.role === 'race').sort((a, b) => (a.seat || 0) - (b.seat || 0));
const reserveOf = teamId => state.drivers.find(d => d.teamId === teamId && d.role === 'reserve');
const staffOf = (teamId, role, slot) => state.staff.find(x => x.teamId === teamId && x.role === role && (role !== 'eng' || x.slot === (slot || 0)));
const staffR = (teamId, role, slot) => { const x = staffOf(teamId, role, slot); return x ? x.rating - moodPenStaff(x) : 45; };
const freeSeat = () => { const s = raceSeats(state.teamId); const f = [0, 1].find(n => !s.some(d => (d.seat || 0) === n)); return f == null ? null : f; };
const juniors = () => state.drivers.filter(d => d.teamId === state.teamId && d.role === 'junior');
// Wer fährt am Wochenende? Verletzte Stammfahrer werden vom Ersatzfahrer vertreten.
function lineup(teamId) {
  const res = reserveOf(teamId);
  let resUsed = false;
  return raceSeats(teamId).map(d => {
    if (d.injured > 0 && res && !res.injured && !resUsed) { resUsed = true; return res; }
    return d;
  });
}
const playerDrivers = () => state.weekend ? state.weekend.lineup.map(drv).filter(d => d.teamId === state.teamId) : lineup(state.teamId);
const driverStandings = () => state.drivers.filter(d => (d.role === 'race' && d.teamId) || d.pts > 0).sort((a, b) => (b.pts - a.pts) || (b.wins - a.wins) || (b.pace - a.pace));
const teamStandings = () => state.teams.slice().sort((a, b) => (b.pts - a.pts) || (ovr(b.car) - ovr(a.car)));
const roundKey = () => state.season + '-' + state.round;
// Sterne relativ zur Liga: Aufrufer ziehen lvlOff() ab, damit auch in Liga 1 die Besten 5 Sterne haben
const stars = (v, lo, step) => { const n = Math.round(clamp((v - lo) / step, 0, 5)); return '★'.repeat(n) + '☆'.repeat(5 - n); };
const payroll = () => state.drivers.filter(d => d.teamId === state.teamId && (d.role === 'race' || d.role === 'reserve')).reduce((s, d) => s + d.salary, 0)
  + state.staff.filter(x => x.teamId === state.teamId).reduce((s, x) => s + x.salary, 0);

function newGame(teamId, lgId) {
  lgId = lgId || 'world';
  const P = ui.preview && ui.preview.id === lgId ? ui.preview : genLeague(lgId, true);
  ui.preview = null;
  state = {
    v: 13, league: { id: lgId, tier: LEAGUES[lgId].tier }, makers: P.makers, offers: [], fac: { factory: 1, lab: 1, wind: 1 }, build: null, teamId, season: 1, round: 0, week: 0, money: 0, weekend: null, lastReport: null, history: [],
    teams: P.teams, drivers: P.drivers, calendar: calendarFor(lgId),
  };
  genWorld(state);
  const sf = facOf(playerTeam());
  state.fac = { factory: sf.factory, lab: sf.lab, wind: sf.wind }; state.academy.level = sf.academy;
  state.teams.forEach(t => { t.fac = facOf(t); });
  initTeamsMgmt(); initPlayerMgmt(true);
  state.money = round01((23 - playerTeam().sponsor / (M * eco() * RF)) * eco() * M);
  for (let i = 0; i < 3; i++) state.scouting.reports.push(mkProspect('eu', staffR(teamId, 'scout')));
  save();
}

/* ---------- Personal & Verträge ---------- */
function attractiveness(teamId) {
  if (!teamId) return 62;
  const t = team(teamId), pos = teamStandings().indexOf(t);
  return ovr(t.car) + (10 - pos) * 0.6 + ((t.rep != null ? t.rep : 60) - 60) * 0.2;
}
function demandOf(x, renew) {
  const base = fairSalary(x);
  if (x.ext && !renew) return round01(base * x.ext.mult);
  if (renew) return round01(base * 1.05);
  return round01(base * clamp(1 + (attractiveness(x.teamId) - attractiveness(state.teamId)) * 0.025, 0.85, 1.7));
}
const yearsLeft = x => Math.max(0, (x.contract || 0) - state.season) + Math.max(0, 1 - state.round / 10);
function feeOf(x) {
  if (x.ext) return x.ext.fee;
  if (!x.teamId || x.teamId === state.teamId) return 0;
  return round01(fairSalary(x) * (0.6 + yearsLeft(x) * 0.9) * (isStaff(x) ? 0.6 : 1.2));
}
const severance = x => round01((x.salary || 0) * yearsLeft(x) * 0.5);
// Wie sieht die Person dein Team? top / mid / weak (nach Attraktivität aller Teams)
function teamTier(teamId) {
  const order = state.teams.map(t => ({ id: t.id, a: attractiveness(t.id) })).sort((a, b) => b.a - a.a);
  const i = order.findIndex(o => o.id === teamId);
  return i < 3 ? 'top' : i >= 6 ? 'weak' : 'mid';
}
// Wunsch-Laufzeit einer Person: bevorzugte Jahre, wie wichtig es ihr ist, und warum
function contractPref(x) {
  const tier = teamTier(state.teamId), r = ratingOf(x), age = x.age;
  if (isStaff(x)) {
    if (age >= 56) return { pref: 1, w: 0.09, why: 'denkt langsam an den Ruhestand und will sich nicht lange binden.' };
    if (r >= 82 && tier === 'weak') return { pref: 1, w: 0.1, why: 'gehört zu den Besten im Fahrerlager und will sich den Weg zu einem Topteam offenhalten.' };
    if (age <= 40 && tier === 'top') return { pref: 3, w: 0.08, why: 'will bei einem Topteam langfristig Karriere machen.' };
    if (age <= 40 && tier === 'weak') return { pref: 1, w: 0.07, why: 'sieht euer Team als Sprungbrett – lieber kurz.' };
    return { pref: 3, w: 0.06, why: 'schätzt Planungssicherheit – ein langer Vertrag gefällt.' };
  }
  const rising = age <= 24 && x.pot - x.pace >= 4;
  if (age >= 35) return { pref: 1, w: 0.14, why: 'steht im Herbst der Karriere und entscheidet nur noch Saison für Saison.' };
  if (age >= 32) return { pref: 1, w: 0.09, why: 'Routinier – möchte flexibel bleiben und sich nicht zu lange binden.' };
  if (rising && tier === 'top') return { pref: 3, w: 0.12, why: 'aufstrebendes Talent – ein langer Vertrag bei einem Topteam wäre ein Traum.' };
  if (rising && tier === 'weak') return { pref: 1, w: 0.14, why: 'aufstrebendes Talent – will sich auf keinen Fall lange an ein schwächeres Team binden.' };
  if (rising) return { pref: 2, w: 0.08, why: 'junges Talent – offen für ein mittelfristiges Projekt, aber nicht für die Ewigkeit.' };
  if (r >= 86 && tier !== 'top') return { pref: 1, w: 0.12, why: 'Starfahrer – hält sich die Tür zu den Topteams offen.' };
  if (r >= 86) return { pref: 3, w: 0.07, why: 'Starfahrer – fühlt sich bei einem Topteam angekommen und will bleiben.' };
  if (age >= 28 && r < 80) return { pref: 3, w: 0.1, why: 'sucht Planungssicherheit – jeder lange Vertrag ist Gold wert.' };
  return { pref: 2, w: 0.05, why: 'bevorzugt eine mittlere Laufzeit.' };
}
function prefDelta(x, years) {
  const c = contractPref(x), dd = Math.abs(years - c.pref);
  return dd === 0 ? c.w : dd === 1 ? -c.w * 0.8 : -c.w * 2.2;
}
// Personen in einem anderen Team: gute Stimmung → wollen bleiben (ab „Euphorisch“ gar nicht), schlechte → leichter zu holen
const wantsToStay = x => !!(x && x.teamId && x.teamId !== state.teamId && !x.ext && moodOf(x) >= 80);
function chanceOf(x, ratio, years, renew) {
  let p = 0.55 + (ratio - 1) * 2.2;
  if (renew) p += 0.2;
  else if (x.teamId && x.teamId !== state.teamId) { const m = moodOf(x); p += m >= 60 ? -(m - 60) * 0.012 : (60 - m) * 0.008; }
  else if (x.teamId) p -= Math.max(0, attractiveness(x.teamId) - attractiveness(state.teamId)) * 0.02;
  p += prefDelta(x, years);
  return clamp(p, 0.03, 0.97);
}
function releasePerson(p) {
  p.teamId = null; p.contract = 0; p.seat = undefined;
  if (!isStaff(p)) p.role = 'free';
}
// Person einem Team zuordnen (role bei Fahrern: race/reserve; slot = Cockpit bzw. Ingenieur-Platz)
function assignTo(p, teamId, role, slot, contract, salary) {
  p.teamId = teamId; p.contract = contract; p.salary = salary != null ? salary : fairSalary(p);
  if (teamId === state.teamId) { p.sellOn = null; p.listed = null; }
  if (isStaff(p)) p.slot = slot || 0;
  else { p.role = role; p.seat = role === 'race' ? slot : undefined; }
}
const freeDrivers = () => state.drivers.filter(d => d.role === 'free' && !d.teamId);
const freeStaff = role => state.staff.filter(x => !x.teamId && x.role === role && !x.retired);
// KI-Teams und Notfälle: leere Plätze besetzen
function fillVacancies(teamId, notes) {
  const isPlayer = teamId === state.teamId, ctr = state.season + randi(0, 1);
  for (let s = 0; s < 2; s++) {
    if (raceSeats(teamId).some(d => d.seat === s)) continue;
    const res = reserveOf(teamId);
    if (res) { res.role = 'race'; res.seat = s; if (notes) notes.push('⬆️ ' + res.name + ' rückt ins Stammcockpit auf.'); continue; }
    const pool = freeDrivers().sort((a, b) => isPlayer ? a.salary - b.salary : drvOvr(b) - drvOvr(a));
    const f = pool[0] || mkFreeDriver();
    if (!pool.length) state.drivers.push(f);
    assignTo(f, teamId, 'race', s, ctr);
    if (notes) notes.push('✍️ Notlösung: ' + f.name + ' wurde für ein Cockpit verpflichtet (' + fmtMoney(f.salary) + '/Jahr).');
  }
  if (isPlayer) return;
  if (!reserveOf(teamId)) {
    const pool = freeDrivers().sort((a, b) => (b.pot - a.pot));
    const f = pool[0] || mkFreeDriver(); if (!pool.length) state.drivers.push(f);
    assignTo(f, teamId, 'reserve', 0, ctr);
  }
  [['eng', 0], ['eng', 1], ['td', 0], ['pit', 0], ['scout', 0]].forEach(([role, slot]) => {
    if (staffOf(teamId, role, slot)) return;
    const pool = freeStaff(role).sort((a, b) => b.rating - a.rating);
    const x = pool[0] || mkStaff(role, rand(50, 75) + lvlOff() * 0.6); if (!pool.length) state.staff.push(x);
    assignTo(x, teamId, role, slot, ctr);
  });
}
function topUpFreeAgents() {
  while (freeDrivers().length < 8) state.drivers.push(mkFreeDriver());
  Object.keys(STAFF_ROLES).forEach(role => { while (freeStaff(role).length < 4) state.staff.push(mkStaff(role, rand(45, 86) + lvlOff() * 0.6)); });
}

/* ---------- Transfers: Angebote, Verkauf, Leihe, Weiterverkauf ---------- */
const SELL_ON = 0.15;
const aiTeams = () => state.teams.filter(t => t.id !== state.teamId);
const youthF = d => clamp((27 - d.age) / 8, 0.15, 1);
// Marktwert: Potenzial (je jünger, desto mehr zählt es) + aktuelle Stärke; bei Vertragsfahrern mindestens die Vertragsablöse
function valueOf(d, pot) {
  const pt = pot != null ? pot : d.pot, o = drvOvr(d);
  let v = (0.2 + Math.pow(Math.max(0, pt - 75), 1.6) * 0.09 * youthF(d) + Math.pow(Math.max(0, o - 66), 2) * 0.03) * M;
  if ((d.role === 'race' || d.role === 'reserve') && d.teamId) v = Math.max(v, fairSalary(d) * (0.6 + yearsLeft(d) * 0.9) * 1.2);
  return round01(v * Math.sqrt(eco()));
}
const estPot = d => d.est ? (d.est.lo + d.est.hi) / 2 : d.pot;
const myValue = d => valueOf(d, d.role === 'junior' ? estPot(d) : d.pot);   // du kennst nur die Schätzung
const sellable = () => state.drivers.filter(d => d.teamId === state.teamId && ['junior', 'reserve', 'race'].includes(d.role) && !d.loan);
const loaned = () => state.drivers.filter(d => d.loan);
const myLoans = () => loaned().filter(d => (d.loan.from || state.teamId) === state.teamId);
const roleName = d => d.role === 'junior' ? 'Akademie' : d.role === 'reserve' ? fm(d, 'Ersatzfahrer', 'Ersatzfahrerin') : fm(d, 'Stammfahrer', 'Stammfahrerin');
const staffTitle = x => isFem(x) ? STAFF_ROLES[x.role].fname : STAFF_ROLES[x.role].name;
// Fahrer aus anderen Ligen (Nachbarstufen). Die Auswahl wechselt alle 4 Rennen.
const otherLeagues = t => Object.keys(LEAGUES).filter(id => LEAGUES[id].tier === t && id !== state.league.id);
function ensureExtMarket() {
  const key = state.season + '-' + Math.floor(state.round / 4);
  if (state.extKey === key && state.drivers.some(d => d.role === 'ext')) return;
  state.extKey = key;
  state.drivers = state.drivers.filter(d => d.role !== 'ext');
  const tier = curTier(), names = new Set(state.drivers.map(d => d.name));
  const tiers = [tier - 1, tier + 1, tier, tier + 1, tier - 1, tier, tier + 1, tier].filter(t => t >= 1 && t <= 5 && otherLeagues(t).length);
  tiers.slice(0, 8).forEach(t => {
    const lg = LEAGUES[pick(otherLeagues(t))], off = TIER_OFF[t], young = Math.random() < 0.5;
    let n = leagueName(lg); for (let i = 0; i < 20 && names.has(n.name); i++) n = leagueName(lg); names.add(n.name);
    const age = young ? randi(19, 24) : randi(25, 33), pace = Math.round(clamp(80 + off + randn() * 3.5 + (young ? -2 : 1), 40, 97));
    const d = mkDriver([n.name, n.nat, null, pace, Math.round(clamp(79 + off + randn() * 4, 40, 97)), Math.round(clamp(79 + off + randn() * 4, 40, 97)), age, young ? Math.min(97, pace + randi(3, 12)) : pace], uid('x'), 'ext');
    const up = t > tier, down = t < tier;
    d.ext = { lg: lg.name, tier: t, team: pick(lg.teams), color: pick(PALETTE), mult: up ? 1.35 : down ? 0.95 : 1.1 };
    d.salary = drvSalary(d); d.contract = state.season + randi(0, 2);
    d.ext.fee = round01(Math.max(valueOf(d), fairSalary(d) * 1.4) * (up ? 1.4 : down ? 0.8 : 1.1));
    state.drivers.push(d);
  });
}
// Angebot eines Teams aus einer höheren Liga
function mkExtOffer(d) {
  const t = Math.min(5, curTier() + 1), ids = otherLeagues(t); if (!ids.length) return null;
  const lg = LEAGUES[pick(ids)];
  const o = { id: uid('o'), pid: d.id, kind: 'buy', team: null, ext: { lg: lg.name, team: pick(lg.teams), color: pick(PALETTE.filter(c => c !== playerTeam().color)) }, r: state.round, haggled: false };
  o.fee = round01(valueOf(d) * rand(1.25, 1.6)); o.sellOn = false;
  state.offers.push(o);
  return o;
}
const offerTeam = o => o.ext ? { name: o.ext.team + ' (' + o.ext.lg + ')', color: o.ext.color, id: null } : team(o.team);
function pickBuyer(d) {
  const ts = aiTeams().sort((a, b) => attractiveness(b.id) - attractiveness(a.id));
  const top = d.role === 'race' || d.pot >= 88 || drvOvr(d) >= 80;
  return pick(top ? ts.slice(0, 5) : ts).id;
}
const loanTeams = () => aiTeams().sort((a, b) => attractiveness(a.id) - attractiveness(b.id)).slice(0, 4);
function mkOffer(d, kind, teamId, f) {
  const o = { id: uid('o'), pid: d.id, kind, team: teamId, r: state.round, haggled: false };
  if (kind === 'buy') { o.fee = round01(valueOf(d) * (f || rand(0.8, 1.12))); o.sellOn = d.age <= 23; }
  else { o.fee = round01(rand(0.1, 0.35) * M); o.seat = drvOvr(d) >= 66; o.until = state.week > SEASON_WEEKS / 2 ? state.season + 1 : state.season; }
  state.offers.push(o);
  return o;
}
// jede Woche: Angebote verfallen, Gebote auf Transferliste, spontane Anfragen
function offerWeek(wk) {
  state.offers = state.offers.filter(o => { const d = drv(o.pid); return d && d.teamId === state.teamId && !d.loan && state.round - o.r < 2; });
  sellable().forEach(d => {
    if (d.listed == null || wk < d.listed) return;
    d.listed = null;
    const n = randi(1, 3), ts = aiTeams().sort(() => Math.random() - 0.5).slice(0, n);
    ts.forEach(t => mkOffer(d, 'buy', t.id, rand(0.8, 1.2)));
    pushNews('💰 Transferliste: ' + n + (n === 1 ? ' Gebot' : ' Gebote') + ' für ' + d.name + ' eingegangen.', wk);
  });
  sellable().forEach(d => {
    if (state.offers.some(o => o.pid === d.id) || d.listed != null) return;
    const p = (d.role === 'junior' ? 0.012 + Math.max(0, d.pot - 82) * 0.004
      : 0.004 + Math.max(0, drvOvr(d) - 80 - lvlOff()) * 0.0015 + (d.age <= 24 ? Math.max(0, d.pot - 85) * 0.002 : 0)) * 26 / SEASON_WEEKS;
    const rel = drvOvr(d) - lvlOff(), pExt = curTier() < 5 ? (d.role === 'junior' ? (d.pot >= 88 ? 0.004 : 0) : rel >= 80 ? 0.004 + (rel - 80) * 0.0015 : 0) * 26 / SEASON_WEEKS : 0;
    if (Math.random() < pExt) { const o = mkExtOffer(d); if (o) pushNews('📨 ' + offerTeam(o).name + ' aus der höheren Liga bietet ' + fmtMoney(o.fee) + ' für ' + d.name + '!', wk); }
    else if (Math.random() < p) { const o = mkOffer(d, 'buy', pickBuyer(d)); pushNews('📨 ' + team(o.team).name + ' bietet ' + fmtMoney(o.fee) + ' für ' + d.name + '.', wk); }
    else if (d.role === 'junior' && d.age >= 16 && Math.random() < 0.02 * 26 / SEASON_WEEKS) { const o = mkOffer(d, 'loan', pick(loanTeams()).id); pushNews('🔁 ' + team(o.team).name + ' möchte ' + d.name + ' ausleihen.', wk); }
  });
}
// Fahrer wechselt zu einem KI-Team. Wer dort verdrängt wird, geht (swapBack) zum alten Team oder wird frei.
function aiSign(d, teamId, swapBack) {
  const fromTeam = d.teamId, fromRole = d.role, fromSeat = d.seat;
  d.listed = null;
  if (d.role === 'junior') { d.teamId = teamId; d.seat = undefined; return; }
  const seats = raceSeats(teamId).filter(x => !x.loan).sort((a, b) => drvOvr(a) - drvOvr(b));
  const res = reserveOf(teamId);
  let out = null;
  if (seats[0] && drvOvr(d) > drvOvr(seats[0])) { out = seats[0]; d.role = 'race'; d.seat = out.seat; }
  else { out = res && !res.loan ? res : null; d.role = 'reserve'; d.seat = undefined; }
  d.teamId = teamId; d.contract = state.season + randi(1, 3); d.salary = drvSalary(d);
  if (out) {
    if (swapBack && fromTeam && fromTeam !== state.teamId && (fromRole === 'race' || fromRole === 'reserve')) {
      out.teamId = fromTeam; out.role = fromRole; out.seat = fromRole === 'race' ? fromSeat : undefined;
    } else releasePerson(out);
  }
}
function acceptOffer(o) {
  const d = drv(o.pid), t = offerTeam(o);
  if (!d || d.teamId !== state.teamId || d.loan) return;
  state.offers = state.offers.filter(x => x.pid !== d.id);
  state.money += o.fee;
  if (o.ext) {   // Wechsel in eine andere Liga: der Fahrer verlässt deine Liga
    const wasSeat = d.role === 'race' || d.role === 'reserve';
    state.drivers = state.drivers.filter(x => x !== d);
    const notes = []; fillVacancies(state.teamId, notes); notes.forEach(n => pushNews(n));
    pushNews('🌍 ' + d.name + ' wechselt für ' + fmtMoney(o.fee) + ' zu ' + t.name + '.');
    toast('🌍 Verkauft: ' + d.name + ' → ' + o.ext.team + ' · +' + fmtMoney(o.fee));
    if (wasSeat) invalidateWeekend();
    save(); ui.flash = 'offers'; refreshHQ(); return;
  }
  const wasSeat = d.role === 'race' || d.role === 'reserve';
  if (o.kind === 'buy') {
    d.sellOn = o.sellOn ? { team: state.teamId, pct: SELL_ON, fee: o.fee } : null;
    d.unhappy = 0;
    aiSign(d, o.team, false);
    const notes = []; fillVacancies(state.teamId, notes); notes.forEach(n => pushNews(n));
    pushNews('💰 ' + d.name + ' wechselt für ' + fmtMoney(o.fee) + ' zu ' + t.name + (d.sellOn ? ' (15 % Weiterverkaufsbeteiligung).' : '.'));
    toast('💰 Verkauft: ' + d.name + ' → ' + t.name + ' · +' + fmtMoney(o.fee));
  } else {
    const res = reserveOf(o.team);
    d.loan = { team: o.team, until: o.until, fee: o.fee, pace0: d.pace, starts0: d.starts || 0, from: state.teamId };
    if (res && !res.loan) releasePerson(res);
    const w = o.seat && raceSeats(o.team).filter(x => !x.loan).sort((a, b) => drvOvr(a) - drvOvr(b))[0];
    if (w) { d.role = 'race'; d.seat = w.seat; w.role = 'reserve'; w.seat = undefined; }
    else { d.role = 'reserve'; d.seat = undefined; }
    d.teamId = o.team; d.contract = o.until; d.listed = null;
    pushNews('🔁 ' + d.name + ' wird bis Ende Saison ' + o.until + ' an ' + t.name + ' verliehen' + (w ? ' – als Stammfahrer!' : ' (Testfahrer).'));
    toast('🔁 Leihe: ' + d.name + ' → ' + t.name + ' · +' + fmtMoney(o.fee));
  }
  if (wasSeat || o.kind === 'loan') invalidateWeekend();
  save(); ui.flash = 'offers'; refreshHQ();
}

/* ---------- Teamführung: Motoren, Finanzen, Sponsoren, Ruf, Altlasten, Vorstand ---------- */
const MAKERS = { vanta: 'Vanta Power', nordlicht: 'Nordlicht Antriebe', argent: 'Argent Motori' };
const MAKER_REP = { vanta: 60, nordlicht: 55, argent: 40 };        // Mindest-Ruf, um Kunde zu werden
const TEAM_START = {   // Motorlieferant, Ruf, Kredit (Mio.), Altlast
  vanta: { sup: 'vanta', rep: 86, debt: 0, leg: 'oldstar' },
  nordlicht: { sup: 'nordlicht', rep: 83, debt: 0, leg: 'strike' },
  argent: { sup: 'argent', rep: 78, debt: 0, leg: 'strike' },
  orion: { sup: 'vanta', rep: 66, debt: 0, leg: 'unrel' },
  viridian: { sup: 'nordlicht', rep: 60, debt: 4, leg: 'oldstar' },
  kestrel: { sup: 'argent', rep: 54, debt: 6, leg: 'unrel' },
  halcyon: { sup: 'nordlicht', rep: 50, debt: 8, leg: 'strike' },
  falcone: { sup: 'argent', rep: 42, debt: 14, leg: 'oldstar' },
  brightwater: { sup: 'vanta', rep: 36, debt: 18, leg: 'unrel' },
  tundra: { sup: 'argent', rep: 30, debt: 24, leg: null },
};
const LEGACY = {
  oldstar: { icon: '👴', name: 'Teurer Altstar', desc: 'Dein ältester Stammfahrer hat einen langen, überteuerten Vertrag (Gehalt ×1,6). Ihn loszuwerden kostet eine hohe Abfindung.' },
  unrel: { icon: '🔩', name: 'Unzuverlässige Technik', desc: 'Dein Auto fällt deutlich öfter aus (+60 % Defektrisiko), bis ein Zuverlässigkeits-Bauteil fertig ist.' },
  strike: { icon: '😤', name: 'Streit mit der Boxencrew', desc: 'Die Crew arbeitet Dienst nach Vorschrift: langsamere und fehleranfälligere Boxenstopps – bis du eine Prämie zahlst oder 8 Rennen vergangen sind.' },
};
const EXP_PTS = [36, 26, 20, 15, 11, 7, 4, 2, 0.8, 0.3];           // erwartete Punkte pro Rennen nach Auto-Rang
const SPONSOR_NAMES = ['Nordwind Energie', 'Helix Telekom', 'Aurum Privatbank', 'Vela Uhren', 'Pyro Drinks', 'Cobalt Logistik', 'Lumen Software', 'Sigma Versicherung', 'Polar Sportswear', 'Quanta Chips', 'Ferro Stahlwerke', 'Zephyr Airlines', 'Orca Mobile', 'Atlas Baustoffe', 'Kiwa Kaffee', 'Merid Reisen'];
const INVESTORS = ['Aurelius Capital', 'Kessler Holding', 'Monarch Ventures', 'Sterling Fonds', 'Nakamura Group', 'Valdés Inversiones', 'Brandt & Söhne'];
const DIFF = { easy: 'leicht', normal: 'mittel', hard: 'schwer' };

const startOf = t => TEAM_START[t.id] || t.start || { sup: makerIds()[2], rep: 50, debt: 0, leg: null };
const makerIds = () => state && state.makers ? Object.keys(state.makers) : Object.keys(MAKERS);
const makerName = id => state && state.makers && state.makers[id] ? state.makers[id].name : MAKERS[id] || (team(id) ? team(id).name : id);
const makerEng = id => team(id) ? team(id).car.engine : state.makers && state.makers[id] ? state.makers[id].eng : tierBase() + 2;
const makerRep = id => state && state.makers && state.makers[id] ? state.makers[id].rep : MAKER_REP[id] || 50;
const carRank = id => state.teams.slice().sort((a, b) => ovr(b.car) - ovr(a.car)).findIndex(t => t.id === id) + 1;
const isWorks = t => !t.eng || t.eng.sup === t.id;
const engCap = t => isWorks(t) ? 99 : makerEng(t.eng.sup) - (t.eng.partner ? 0 : 2);
const engFee = t => isWorks(t) ? 0 : t.eng.partner ? round01(Mx(0.15) * RF) : round01((0.2 + Math.max(0, makerEng(t.eng.sup) - tierBase() - 3) * 0.03) * M * eco() * RF);
const customersOf = id => state.teams.filter(t => t.id !== id && t.eng && t.eng.sup === id);
const repOf = id => { const t = team(id); return t && t.rep != null ? t.rep : 60; };
const repLabel = r => r >= 80 ? 'Weltruf' : r >= 65 ? 'Topadresse' : r >= 50 ? 'Respektiert' : r >= 35 ? 'Aufstrebend' : 'Unbekannt';
const creditLimit = () => round01((10 + repOf(state.teamId) * 0.4) * M * eco());
const myPos = () => teamStandings().findIndex(t => t.id === state.teamId) + 1;
const goalText = g => g === 1 ? 'Konstrukteurs-Titel' : g <= 3 ? 'Top ' + g : g >= 9 ? 'Nicht Letzter werden (mind. P9)' : 'Mindestens P' + g;
const boardGoal = () => Math.min(9, carRank(state.teamId));
const pctBar = (v, col) => `<div class="bar"><i style="width:${clamp(v, 2, 100)}%;background:${col}"></i></div>`;

function initTeamsMgmt() {
  state.teams.forEach(t => {
    const st = startOf(t);
    if (t.rep == null) t.rep = st.rep;
    if (!t.eng) t.eng = { sup: st.sup, partner: false };
  });
}
function initPlayerMgmt(fresh) {
  const st = startOf(playerTeam());
  state.debt = fresh ? (st.debt || 0) * M : (state.debt || 0);
  state.inv = { offer: null, deals: [] };
  state.legacy = fresh && st.leg ? { k: st.leg, races: 0 } : null;
  state.board = { conf: 65, goal: boardGoal(), season: state.season };
  if (state.mgr == null) state.mgr = 50;
  state.engNext = null; state.engProj = null; state.review = null;
  state.sponsors = [mkSponsor('easy'), mkSponsor('normal')];
  refreshSpOffers();
  if (state.legacy) applyLegacy();
}
function ensureMgmt() {
  if (!state) return;
  uniqueColors();
  if (!state.league) state.league = { id: 'world', tier: 5 };
  if (state.makers === undefined) state.makers = null;
  initTeamsMgmt();
  if (!state.board) initPlayerMgmt(false);
}
function applyLegacy() {
  const L = state.legacy, pT = playerTeam();
  if (L.k === 'oldstar') {
    const d = raceSeats(state.teamId).slice().sort((a, b) => b.age - a.age)[0];
    if (d) { d.contract = state.season + 2; d.salary = round01(drvSalary(d) * 1.6); L.pid = d.id; } else state.legacy = null;
  }
  if (L.k === 'unrel') pT.car.rel = Math.max(55, pT.car.rel - 8);
}

// ----- Sponsoren -----
function mkSponsor(diff) {
  const e = carRank(state.teamId), pT = playerTeam();
  const S = pT.sponsor * (0.7 + repOf(state.teamId) / 100 * 0.6);
  const used = (state.sponsors || []).concat(state.spOffers || []).map(x => x.name);
  const types = ['top', 'fin', 'season'];
  if (e >= 5) types.push('pts');
  if (e >= 2) types.push('beat');
  if (e <= 4) types.push('podium');
  let t = pick(types);
  if (t === 'podium' || t === 'fin') diff = t === 'podium' ? 'hard' : 'easy';
  const g = { t }, dN = diff === 'easy' ? 3 : diff === 'hard' ? -2 : 0;
  if (t === 'top') { g.n = clamp(e + 1 + dN, 1, 10); }
  if (t === 'beat') {
    const order = state.teams.slice().sort((a, b) => ovr(b.car) - ovr(a.car));
    const tgt = order[clamp(e - 1 + (diff === 'easy' ? 1 : diff === 'hard' ? -2 : -1), 0, 9)];
    if (!tgt || tgt.id === state.teamId) { g.t = 'top'; g.n = clamp(e + 1 + dN, 1, 10); } else g.team = tgt.id;
  }
  if (t === 'season') g.n = clamp(boardGoal() + (diff === 'easy' ? 1 : diff === 'hard' ? -1 : 0), 1, 10);
  const base = S * (diff === 'easy' ? 0.07 : diff === 'hard' ? 0.05 : 0.06);
  const bonus = g.t === 'season' ? S / RF * (diff === 'easy' ? 1.2 : diff === 'hard' ? 3.5 : 2.2) : S * (diff === 'easy' ? 0.06 : diff === 'hard' ? 0.2 : 0.11);
  return { id: uid('sp'), name: pick(SPONSOR_NAMES.filter(n => !used.includes(n))) || pick(SPONSOR_NAMES), diff, g, base: round01(base), bonus: round01(bonus), ends: state.season + randi(0, 1), hits: 0, last: null };
}
function refreshSpOffers() { state.spOffers = ['easy', 'normal', 'hard', pick(['normal', 'hard'])].map(mkSponsor); }
function spGoal(g) {
  if (g.t === 'top') return g.n === 1 ? 'Rennsieg' : 'Ein Auto in den Top ' + g.n;
  if (g.t === 'pts') return 'Mindestens ein Auto in den Punkten';
  if (g.t === 'podium') return 'Podestplatz';
  if (g.t === 'fin') return 'Beide Autos im Ziel';
  if (g.t === 'beat') return 'Bestes Auto vor ' + (team(g.team) ? team(g.team).name : '?');
  return 'Saisonende: Konstrukteurswertung mind. P' + g.n;
}
function raceGoalMet(g, cls) {
  const all = cls.map((c, i) => ({ c, p: i + 1 }));
  const mine = all.filter(o => o.c.team.id === state.teamId && !o.c.dnf);
  const best = mine.length ? Math.min(...mine.map(o => o.p)) : 99;
  if (g.t === 'top') return best <= g.n;
  if (g.t === 'pts') return best <= 10;
  if (g.t === 'podium') return best <= 3;
  if (g.t === 'fin') return mine.length >= 2;
  if (g.t === 'beat') { const r = all.filter(o => o.c.team.id === g.team && !o.c.dnf); return best < (r.length ? Math.min(...r.map(o => o.p)) : 99); }
  return false;
}
// Einnahmen/Ausgaben der Teamführung pro Rennen
function raceFinance(cls) {
  const pT = playerTeam(), lines = [['Grundsponsoring', round01(pT.sponsor * BASE_SP)], ['TV-Gelder', tvMoney()]];
  state.sponsors.forEach(sp => {
    lines.push(['💼 ' + sp.name, sp.base]);
    if (sp.g.t === 'season') return;
    sp.last = raceGoalMet(sp.g, cls);
    if (sp.last) { sp.hits++; lines.push(['🎯 Bonus ' + sp.name, sp.bonus]); }
  });
  const fee = engFee(pT); if (fee) lines.push(['Motor (' + makerName(pT.eng.sup) + ')', -fee]);
  const cu = customersOf(pT.id); if (cu.length) lines.push(['Motorkunden (' + cu.length + ')', round01(cu.reduce((a, t) => a + engFee(t), 0) * 0.5)]);
  if (state.debt > 0) lines.push(['Kreditzinsen', -round01(state.debt * 0.012 * RF)]);
  const sh = state.inv.deals.filter(d => d.t === 'share').length; if (sh) lines.push(['Investor-Anteil', -round01(pT.sponsor * 0.06 * sh)]);
  return lines;
}

// ----- Investoren -----
function maybeInvestor(notes) {
  const I = state.inv;
  I.offer = null;
  if (I.deals.length >= 2) return;
  const p = (0.1 + (state.debt > 0 ? 0.06 : 0) + (repOf(state.teamId) < 50 ? 0.05 : 0)) * RF;
  if (Math.random() >= p) return;
  const types = ['pts', 'share'].concat(state.round < 9 ? ['pos', 'drv'] : []).filter(x => !I.deals.some(d => d.t === x));
  const t = pick(types); if (!t) return;
  const e = carRank(state.teamId), o = { t, name: pick(INVESTORS) };
  if (t === 'pts') { o.amt = round01(rand(6, 12) * M * eco()); o.n = Math.max(1, Math.round(EXP_PTS[e - 1] * 6)); o.races = 6; o.pen = 1.3; }
  if (t === 'pos') { o.amt = round01(rand(10, 20) * M * eco()); o.n = clamp(e - 1, 1, 9); o.pen = 1.4; }
  if (t === 'share') { o.amt = round01(rand(8, 14) * M * eco()); o.until = state.season + 1; }
  if (t === 'drv') {
    o.amt = round01(rand(8, 14) * M * eco()); o.pen = 1.5;
    const f = mkFreeDriver(); f.pace = randi(70, 76) + lvlOff(); f.cons = randi(64, 76) + lvlOff(); f.tyre = randi(64, 76) + lvlOff(); f.age = randi(20, 26); f.pot = f.pace + randi(0, 3); f.salary = 0;
    o.drv = f; o.dname = f.name;
  }
  I.offer = o;
  notes.push('🤝 Investor ' + o.name + ' bietet ' + fmtMoney(o.amt) + ' – Details im Büro.');
}
function invText(d) {
  if (d.t === 'pts') return `Mindestens <b>${d.n} Punkte in ${d.races} Rennen</b> – sonst Rückzahlung ${Math.round(d.pen * 100)} %`;
  if (d.t === 'pos') return `Saisonende <b>mind. P${d.n}</b> in der Konstrukteurswertung – sonst Rückzahlung ${Math.round(d.pen * 100)} %`;
  if (d.t === 'share') return `Kein Risiko, aber <b>6 % deiner Sponsoreinnahmen</b> (${fmtMoney(round01(playerTeam().sponsor * 0.06))} pro Rennen) bis Ende Saison ${d.until}`;
  return `Sein Schützling <b>${esc(d.dname)}</b> fährt bis Saisonende in deinem Stammcockpit (Gehalt zahlt der Investor) – setzt du ihn ab: Rückzahlung ${Math.round(d.pen * 100)} %`;
}
function failDeal(d, notes) {
  const pay = round01(d.amt * d.pen);
  state.money -= pay;
  state.board.conf = clamp(state.board.conf - 10, 0, 100);
  playerTeam().rep = clamp(playerTeam().rep - 2, 5, 99);
  notes.push('💥 Vereinbarung mit ' + d.name + ' geplatzt – Rückzahlung ' + fmtMoney(pay) + '!');
}
function evalDeals(notes) {
  const pT = playerTeam(), doneRaces = state.round + 1;
  state.inv.deals = state.inv.deals.filter(d => {
    if (d.t === 'pts') {
      const got = pT.pts - d.pts0;
      if (got >= d.n) { notes.push('🤝 Investor-Ziel erreicht (' + got + ' Punkte) – ' + d.name + ' ist zufrieden.'); state.board.conf = clamp(state.board.conf + 4, 0, 100); return false; }
      if (doneRaces - d.r0 >= d.races) { failDeal(d, notes); return false; }
    }
    if (d.t === 'drv') { const f = drv(d.pid); if (!f || f.teamId !== state.teamId || f.role !== 'race') { failDeal(d, notes); return false; } }
    return true;
  });
}

// ----- Ruf & Vorstand nach jedem Rennen -----
function mgmtAfterRace(cls, notes) {
  const ptsOf = {}; cls.forEach(c => { ptsOf[c.team.id] = (ptsOf[c.team.id] || 0) + (c.ptsWon || 0); });
  state.teams.forEach(t => {
    const d = (ptsOf[t.id] || 0) - EXP_PTS[carRank(t.id) - 1];
    t.rep = clamp(t.rep + (clamp(d * 0.06, -1.2, 1.5) + (cls[0].team.id === t.id && !cls[0].dnf ? 0.6 : 0)) * RF, 5, 99);
  });
  const B = state.board, pos = myPos();
  if (state.round + 1 >= 4) B.conf += clamp((B.goal - pos) * 0.7, -2.5, 2) * RF;
  if (state.money < 0) B.conf -= 1;
  B.conf = clamp(B.conf, 0, 100);
  evalDeals(notes);
  const L = state.legacy;
  if (L && L.k === 'strike' && ++L.races >= 8) { state.legacy = null; notes.push('🤝 Der Streit mit der Boxencrew ist beigelegt – die Stopps laufen wieder normal.'); }
  if (L && L.k === 'oldstar') { const d = drv(L.pid); if (!d || d.teamId !== state.teamId) state.legacy = null; }
  if (state.sponsors.length < 3 && !state.spOffers.length && (state.round + 1) % 3 === 0) refreshSpOffers();
  maybeInvestor(notes);
}

// ----- Saisonende: Urteil des Vorstands -----
function seasonReview() {
  if (state.review && state.review.season === state.season) return state.review;
  const pos = myPos(), B = state.board, diff = B.goal - pos;
  let dc = diff >= 0 ? 12 + diff * 4 : diff * 13;
  if (state.money < 0) dc -= 10;
  const startDebt = (startOf(playerTeam()).debt || 0) * M;
  if (state.debt > startDebt + Mx(10)) dc -= 6;
  const conf = clamp(B.conf + dc, 0, 100), fired = conf < 25;
  const mgr = clamp(state.mgr + diff * 3 - (fired ? 8 : 0), 10, 99);
  const cands = state.teams.filter(t => t.id !== state.teamId);
  let offers = [];
  if (fired) {
    offers = cands.filter(t => t.rep <= mgr + 5).sort((a, b) => b.rep - a.rep).slice(0, 3);
    if (!offers.length) offers = cands.slice().sort((a, b) => a.rep - b.rep).slice(0, 2);
  } else if (diff >= 2 && Math.random() < 0.6) {
    offers = cands.filter(t => t.rep > repOf(state.teamId) && t.rep <= mgr + 25).sort(() => Math.random() - 0.5).slice(0, 2);
  }
  const tier = curTier(), promo = !fired && pos === 1 && tier < 5, releg = !fired && pos === state.teams.length && tier > 1;   // ansonsten: Wechsel innerhalb der Stufe möglich
  state.review = { season: state.season, pos, goal: B.goal, conf0: B.conf, conf, fired, mgr, offers: offers.map(t => t.id), take: null, promo, releg, leagueTo: null };
  save();
  return state.review;
}
function seasonEndMgmt(ts) {
  const pos = ts.findIndex(t => t.id === state.teamId) + 1, notes = [];
  state.sponsors.forEach(sp => {
    if (sp.g.t !== 'season') return;
    if (pos <= sp.g.n) { state.money += sp.bonus; notes.push('🎯 ' + sp.name + ': Saisonziel erreicht – Bonus ' + fmtMoney(sp.bonus) + '!'); }
    else notes.push('❌ ' + sp.name + ': Saisonziel P' + sp.g.n + ' verfehlt – kein Bonus.');
  });
  state.inv.deals = state.inv.deals.filter(d => {
    if (d.t === 'pos') { if (pos <= d.n) notes.push('🤝 ' + d.name + ' ist zufrieden: P' + pos + ' erreicht.'); else failDeal(d, notes); return false; }
    if (d.t === 'pts') { if (playerTeam().pts - d.pts0 >= d.n) notes.push('🤝 Investor-Ziel erreicht.'); else failDeal(d, notes); return false; }
    if (d.t === 'drv') { notes.push('🤝 Vereinbarung mit ' + d.name + ' erfüllt – sein Schützling verlässt das Team.'); return false; }
    if (d.t === 'share') return d.until > state.season;
    return true;
  });
  state.inv.offer = null;
  ts.forEach((t, i) => { t.rep = clamp(t.rep + ((90 - i * 6.5) - t.rep) * 0.15, 5, 99); });
  return notes;
}
function switchTeam(id) {
  const old = playerTeam(), nt = team(id);
  old.fac = { factory: state.fac.factory, lab: state.fac.lab, wind: state.fac.wind, academy: state.academy.level };
  const f = nt.fac || facOf(nt);
  state.teamId = id;
  state.fac = { factory: f.factory, lab: f.lab, wind: f.wind }; state.academy = { level: f.academy };
  state.money = Mx(14) + Math.max(0, Mx(9) - nt.sponsor / RF);
  state.debt = round01((startOf(nt).debt || 0) * M * 0.5);
  state.projects = []; state.build = null; state.engProj = null; state.engNext = null; state.offers = [];
  state.inv = { offer: null, deals: [] }; state.legacy = null;
  state.sponsors = []; state.spOffers = [];
  state.sponsors = [mkSponsor('easy'), mkSponsor('normal')]; refreshSpOffers();
  state.scouting.reports = []; state.scouting.arrive = 0;
  state.drivers.forEach(d => { d.listed = null; d.unhappy = 0; });
  pushNews('🧳 Neuer Job: Du bist jetzt Teamchef von ' + nt.name + '!');
}

// ----- UI-Bausteine -----
function engineCard() {
  const t = playerTeam(), P = state.engProj;
  let h = `<section class="card" data-flash="eng"><div class="cap">🔧 Motor</div>`;
  if (isWorks(t)) {
    const cu = customersOf(t.id);
    h += `<div class="fin"><span><b>Werksteam</b> – eigener Motor</span><b>${Math.round(t.car.engine)}</b></div>
      <p class="muted small">Keine Obergrenze, keine Liefergebühr. ${cu.length ? 'Du belieferst ' + cu.map(c => esc(c.name)).join(', ') + ' und kassierst ' + fmtMoney(round01(cu.reduce((a, c) => a + engFee(c), 0) * 0.5)) + ' pro Rennen. Jede Motor-Verbesserung hebt aber auch deren Obergrenze!' : 'Derzeit keine Kundenteams.'}</p>`;
    return h + '</section>';
  }
  const cap = engCap(t), sup = { name: makerName(t.eng.sup), car: { engine: makerEng(t.eng.sup) } };
  h += `<div class="fin"><span><b>${t.eng.partner ? 'Werkspartner' : 'Kundenteam'}</b> · ${makerName(t.eng.sup)}</span><b>${Math.round(t.car.engine)} / max ${Math.round(cap)}</b></div>
    <div class="fin"><span>Liefergebühr pro Rennen</span><b>${fmtMoney(engFee(t))}</b></div>
    <p class="muted small">${t.eng.partner ? 'Als Werkspartner bekommst du die volle Spezifikation und automatisch die Hälfte jeder Weiterentwicklung des Herstellers.' : `Kundenmotoren sind günstig, aber gedeckelt: Mehr als ${Math.round(cap)} (Hersteller ${Math.round(sup.car.engine)} − 2) geht nicht, egal wie viel du investierst. Entwickelt ${esc(sup.name)} weiter, steigt die Grenze mit.`}</p>`;
  if (!t.eng.partner) { const ok = t.rep >= 60; h += `<button class="btn wide" data-act="engpartner" ${ok && state.money >= Mx(12) ? '' : 'disabled'}>🤝 Werkspartnerschaft mit ${makerName(t.eng.sup).split(' ')[0]} · ${fmtMoney(Mx(12))}${ok ? '' : ' · ab Ruf 60'}</button>`; }
  h += `<div class="subcap">Lieferant ab nächster Saison</div>
    <div class="seg">${makerIds().map(k => { const cur = (state.engNext || t.eng.sup) === k, ok = k === t.eng.sup || t.rep >= makerRep(k); return `<button data-act="engnext" data-v="${k}" class="${cur ? 'on' : ''}" ${ok ? '' : 'disabled'}>${makerName(k).split(' ')[0]} ${Math.round(makerEng(k))}${ok ? '' : ' 🔒'}</button>`; }).join('')}</div>
    <p class="muted small">Mindest-Ruf: ${makerIds().map(k => makerName(k).split(' ')[0] + ' ' + makerRep(k)).join(' · ')}. Neue Kunden starten mit einer älteren Spezifikation (Hersteller − 4).</p>`;
  if (P) {
    const prog = clamp((state.week - P.start) / Math.max(1, P.done - P.start), 0, 1);
    h += `<div class="proj"><div class="pt"><b>🏭 Eigener Motor in Entwicklung</b><small>fertig in Woche ${P.done} · ${readyLabel(P.done)}</small></div>${pctBar(prog * 100, '#8e24aa')}</div>`;
  } else {
    const okF = facLvl('factory') >= 3;
    h += `<button class="btn wide" data-act="engown" ${okF && state.money >= Mx(45) ? '' : 'disabled'}>🏭 Eigenen Motor entwickeln · ${fmtMoney(Mx(45))} · 22 Wochen${okF ? '' : ' · braucht Produktionshalle Stufe 3'}</button>`;
  }
  return h + '</section>';
}
function legacyCard() {
  const L = state.legacy; if (!L) return '';
  const D = LEGACY[L.k];
  let extra = '';
  if (L.k === 'oldstar') { const d = drv(L.pid); extra = d ? `${esc(d.name)} (${d.age} J.) kostet ${fmtMoney(d.salary)} pro Jahr bis Ende Saison ${d.contract}. Entlassung: Abfindung ${fmtMoney(severance(d))}.` : ''; }
  if (L.k === 'unrel') extra = 'Gib im Reiter Technik ein Zuverlässigkeits-Bauteil in Auftrag, um das Grundproblem zu beheben.';
  if (L.k === 'strike') extra = `Noch ${8 - L.races} Rennen, bis sich die Lage von selbst beruhigt.`;
  return `<section class="card warn" data-flash="legacy"><div class="cap">⚠️ Altlast · ${D.icon} ${D.name}</div><p class="small">${D.desc}</p><p class="small muted">${extra}</p>${L.k === 'strike' ? `<button class="btn sm" data-act="legpay" ${state.money < Mx(1.5) ? 'disabled' : ''}>💶 Prämie zahlen · ${fmtMoney(Mx(1.5))}</button>` : ''}</section>`;
}
function investorCard() {
  const I = state.inv, o = I.offer, pT = playerTeam();
  if (!o && !I.deals.length) return '';
  return `<section class="card ${o ? 'offers' : ''}" data-flash="inv"><div class="cap">🤝 Investoren</div>
    ${o ? `<div class="offer"><div class="pt"><b>${esc(o.name)} bietet ${fmtMoney(o.amt)}</b><small>${invText(o)}</small><small class="neg">⏳ Gilt nur bis zum nächsten Rennen</small></div>
      <div class="pbtns"><button class="btn sm primary" data-act="invyes">✅ Annehmen</button><button class="btn sm danger" data-act="invno">✖ Ablehnen</button></div></div>` : ''}
    ${I.deals.map(d => `<div class="offer"><div class="pt"><b>📄 ${esc(d.name)} · ${fmtMoney(d.amt)} erhalten</b><small>${invText(d)}</small>${d.t === 'pts' ? `<small>Stand: ${pT.pts - d.pts0}/${d.n} Punkte · noch ${d.races - (state.round - d.r0)} Rennen</small>` : d.t === 'pos' ? `<small>Stand: P${myPos()}</small>` : ''}</div></div>`).join('')}
  </section>`;
}
function spRow(sp, offer) {
  return `<div class="offer"><div class="pt"><b>${esc(sp.name)} <span class="dtag ${sp.diff}">${DIFF[sp.diff]}</span></b><small>🎯 ${spGoal(sp.g)}</small>
    <small>${fmtMoney(sp.base)} pro Rennen fix + ${sp.g.t === 'season' ? fmtMoney(sp.bonus) + ' Bonus am Saisonende' : fmtMoney(sp.bonus) + ' Bonus pro erfülltem Rennen'} · bis Ende S${sp.ends}</small>
    ${!offer && sp.g.t !== 'season' ? `<small>Erfüllt: ${sp.hits}×${sp.last == null ? '' : sp.last ? ' · zuletzt ✅' : ' · zuletzt ❌'}</small>` : ''}</div>
    ${offer ? `<div class="pbtns"><button class="btn sm primary" data-act="spsign" data-id="${sp.id}">✍️ Unterschreiben</button></div>` : ''}</div>`;
}
function boardCard(compact) {
  const B = state.board, pos = myPos(), col = B.conf < 30 ? '#e53935' : B.conf < 45 ? '#fb8c00' : '#43a047';
  const mood = B.conf < 30 ? '🔥 Der Vorstand verliert die Geduld – verfehlst du das Ziel, bist du am Saisonende deinen Job los.' : B.conf < 45 ? '⚠️ Der Vorstand ist unzufrieden.' : 'Der Vorstand steht hinter dir.';
  if (compact) return B.conf < 45 ? `<section class="card warn"><div class="cap">🏛️ Vorstand · Vertrauen ${Math.round(B.conf)} %</div><p class="small">${mood} Ziel: <b>${goalText(B.goal)}</b> · aktuell P${pos}.</p></section>` : '';
  return `<section class="card"><div class="cap">🏛️ Vorstand</div>
    <div class="fin"><span>Saisonziel</span><b>${goalText(B.goal)}</b></div>
    <div class="fin"><span>Aktuell</span><b class="${pos <= B.goal ? 'pos' : 'neg'}">P${pos}</b></div>
    <div class="fin"><span>Vertrauen</span><b>${Math.round(B.conf)} %</b></div>${pctBar(B.conf, col)}
    <p class="muted small">${mood} Liegt das Vertrauen am Saisonende unter 25 %, wirst du entlassen. Schulden, rote Zahlen und geplatzte Investoren-Deals kosten zusätzlich Vertrauen.</p>
    <div class="fin"><span>Dein Ruf als Teamchef</span><b>${Math.round(state.mgr)}</b></div></section>`;
}
function repCard() {
  const r = repOf(state.teamId);
  const top = state.teams.slice().sort((a, b) => b.rep - a.rep);
  return `<section class="card"><div class="cap">⭐ Ruf des Teams</div>
    <div class="fin"><span>${repLabel(r)}</span><b>${Math.round(r)} / 100</b></div>${pctBar(r, '#fdd835')}
    <p class="muted small">Steigt mit Ergebnissen über den Erwartungen, fällt bei Pleiten. Bestimmt Gehaltsforderungen und Wechselbereitschaft von Fahrern und Personal, ob Top-Talente zu dir wollen, wie viel Sponsoren zahlen und welche Motorhersteller dich beliefern.</p>
    <p class="muted small">Rang ${top.findIndex(t => t.id === state.teamId) + 1}/10 · Spitze: ${top.slice(0, 3).map(t => esc(t.name) + ' ' + Math.round(t.rep)).join(' · ')}</p></section>`;
}
// erwarteter Saldo pro Rennen (ohne Sonderposten)
function forecastNet() {
  const pT = playerTeam(), e = carRank(state.teamId);
  let v = round01(pT.sponsor * BASE_SP) + tvMoney() + state.sponsors.reduce((a, sp) => a + sp.base + (sp.g.t === 'season' ? 0 : sp.bonus * 0.4), 0);
  v -= engFee(pT); v += round01(customersOf(pT.id).reduce((a, t) => a + engFee(t), 0) * 0.5);
  v -= round01(state.debt * 0.012 * RF); v -= state.inv.deals.filter(d => d.t === 'share').length * round01(pT.sponsor * 0.06);
  v -= payroll() / RACES; v -= Mx(0.6) * RF; v -= facUpkeep(); v -= juniors().length * Mx(0.1) * RF;
  v += EXP_PTS[e - 1] * PRIZE_PT * M * eco() * RF;
  const nC = state.teams.length * 2; v += placeMoney(Math.min(nC, 2 * e - 1), nC) + placeMoney(Math.min(nC, 2 * e), nC);
  return round01(v);
}
function minusCard() {
  if (state.money >= 0) return '';
  const f = forecastNet();
  return `<section class="card warn"><div class="cap">🔴 Du bist im Minus: ${fmtMoney(state.money)}</div>
    <p class="small">Prognose pro Rennen: <b class="${f < 0 ? 'neg' : 'pos'}">${f < 0 ? '' : '+'}${fmtMoney(f)}</b>. Rote Zahlen kosten Vertrauen beim Vorstand. So kommst du raus:</p>
    <p class="small">• Einen <b>Sponsor</b> unterschreiben, falls noch ein Platz frei ist (Büro)<br>• <b>Kredit</b> aufnehmen, um Zeit zu gewinnen (Büro)<br>• Teure <b>Fahrer oder Personal</b> durch günstigere ersetzen oder <b>Talente verkaufen</b><br>• Keine neuen Bauteile oder Ausbauten, bis du wieder im Plus bist</p>
    <div class="pbtns"><button class="btn sm primary" data-act="tab" data-tab="office">🏢 Zum Büro</button><button class="btn sm" data-act="tab" data-tab="team">👥 Zum Team</button></div></section>`;
}
function financeCard() {
  const lim = creditLimit();
  return `<section class="card" data-flash="fin"><div class="cap">🏦 Finanzen</div>
    <div class="fin"><span>Kontostand</span><b class="${state.money < 0 ? 'neg' : ''}">${fmtMoney(state.money)}</b></div>
    <div class="fin"><span>Prognose pro Rennen</span><b class="${forecastNet() < 0 ? 'neg' : 'pos'}">${forecastNet() < 0 ? '' : '+'}${fmtMoney(forecastNet())}</b></div>
    <div class="fin"><span>Kredit</span><b class="${state.debt > 0 ? 'neg' : ''}">${fmtMoney(state.debt)}</b></div>
    <div class="fin"><span>Zinsen pro Rennen (${fmtNum(1.2 * RF, 2)} %)</span><b>${fmtMoney(round01(state.debt * 0.012 * RF))}</b></div>
    <div class="pbtns"><button class="btn sm" data-act="repay" data-v="5" ${state.debt > 0 && state.money >= Math.min(Mx(5), state.debt) ? '' : 'disabled'}>Tilgen ${fmtMoney(Mx(5))}</button><button class="btn sm" data-act="repay" data-v="all" ${state.debt > 0 && state.money >= state.debt ? '' : 'disabled'}>Alles tilgen</button><button class="btn sm" data-act="borrow" ${state.debt + Mx(10) <= lim ? '' : 'disabled'}>Kredit +${fmtMoney(Mx(10))}</button></div>
    <p class="muted small">Kreditrahmen ${fmtMoney(lim)} (wächst mit dem Ruf). Jeder neue Kredit kostet Vertrauen beim Vorstand.</p></section>`;
}
function sponsorCard() {
  const pT = playerTeam();
  return `<section class="card" data-flash="sp"><div class="cap">💼 Sponsoren · ${state.sponsors.length}/3 Verträge</div>
    <div class="fin"><span>Grundsponsoring pro Rennen</span><b>${fmtMoney(round01(pT.sponsor * BASE_SP))}</b></div>
    <div class="fin"><span>TV-Gelder pro Rennen (für alle gleich)</span><b>${fmtMoney(tvMoney())}</b></div>
    ${state.sponsors.map(sp => spRow(sp, false)).join('')}
    ${state.sponsors.length < 3 ? `<div class="subcap">Angebote für den freien Platz</div>${state.spOffers.map(sp => spRow(sp, true)).join('') || '<p class="muted small">Gerade keine Angebote – neue kommen in Kürze.</p>'}` : ''}
    <p class="muted small">Höhe der Angebote hängt von Budget und Ruf ab. Schwere Ziele zahlen deutlich mehr Bonus.</p></section>`;
}

/* ---------- Scouting & Akademie ---------- */
function estRange(pot, scoutR, width) {
  const w = width != null ? width : (100 - scoutR) / 2 + 6;
  const c = pot + randn() * w / 4;
  return { lo: Math.round(Math.min(pot, c - w / 2)), hi: Math.round(Math.max(pot, Math.min(99, c + w / 2))), w };
}
function mkProspect(region, scoutR) {
  const n = genName(region);
  // je besser Chefscout und Akademie, desto häufiger echte Juwelen – sonst sind Top-Talente selten
  const acad = state && state.academy ? state.academy.level : 0;
  const k = clamp(3.2 - ((scoutR || 45) - 50) / 30 - acad * 0.15, 1.2, 3.5);
  // Startwerte passend zur Liga (in Liga 1 also deutlich niedriger) – das Potenzial bleibt auf Weltniveau: Talente können bis ganz nach oben wachsen
  const off = state && state.league ? Math.round(lvlOff() * 0.75) : 0;
  const pace = randi(58, 70) + off;
  const pot = Math.round(clamp(60 + Math.pow(Math.random(), k) * 37, pace + 3, 97));
  const p = { id: uid('p'), name: n.name, nat: n.nat, region, age: randi(15, 17), pace, cons: randi(55, 70) + off, tyre: randi(55, 70) + off, pot, watched: '' };
  p.est = estRange(pot, scoutR);
  p.fee = round01((0.2 + Math.max(0, (p.est.lo + p.est.hi) / 2 - 75) * 0.04) * M * eco());
  return p;
}
// Der Scout sucht Woche für Woche. Nach einem Regionswechsel braucht er erst Anreise und Einarbeitung.
function scoutWeek(wk) {
  const sc = state.scouting, arrive = sc.arrive || 0;
  if (wk < arrive) return;
  const r = staffR(state.teamId, 'scout');
  let n = wk === arrive && arrive > 0 ? 1 : 0;
  if (Math.random() < 0.3 + (r >= 70 ? 0.2 : 0) + (r >= 85 ? 0.2 : 0)) n++;
  if (!n) return;
  for (let i = 0; i < n; i++) { const pr = mkProspect(sc.region, r); pr.found = wk; sc.reports.unshift(pr); }
  while (sc.reports.length > 8) {
    const idx = sc.reports.map(p => !!p.watched).lastIndexOf(false);
    sc.reports.splice(idx >= 0 ? idx : sc.reports.length - 1, 1);
  }
  pushNews('🔭 Scout-Bericht aus ' + REGIONS[sc.region].name + ': ' + n + (n === 1 ? ' neues Talent' : ' neue Talente') + ' entdeckt.', wk);
}
const academySpeed = lvl => 0.025 + lvl * 0.009;
function academyTick() {
  const lvl = state.academy.level;
  juniors().forEach(j => {
    // Entwicklung pro Rennen gedeckelt – sonst würde ein Talent mit großem Abstand zum Potenzial in einer Saison durchstarten
    j.pace = Math.min(j.pot, j.pace + (Math.min(1, Math.max(0, j.pot - j.pace) * academySpeed(lvl)) * (j.unhappy >= 3 ? 0.5 : 1) + rand(0, 0.3)) * RF);
    j.cons = Math.min(95, j.cons + rand(0.1, 0.6) + lvl * 0.15);
    j.tyre = Math.min(95, j.tyre + rand(0.1, 0.5) + lvl * 0.1);
    if (j.est && j.est.w > 3) j.est = estRange(j.pot, 0, j.est.w * 0.85);
  });
}

/* ---------- Fahrzeugentwicklung ---------- */
const engCapped = () => { const t = playerTeam(); return !isWorks(t) && t.car.engine >= engCap(t) - 0.05; };
const tdFactor = () => 0.75 + staffR(state.teamId, 'td') / 200;
function partSpec(area, part, express) {
  const lvl = playerTeam().car[area], td = staffR(state.teamId, 'td');
  let cost = part[2] * M * eco() * (1 + Math.max(0, lvl - 70 - lvlOff()) * 0.04) * (1 - 0.06 * (facLvl('lab') - 1));
  let weeks = Math.max(1, Math.round(part[4] * (1.25 - td / 200) * (1 - 0.08 * (facLvl('factory') - 1))));
  const gain = part[3] * clamp(1.15 - (lvl - 60) / 45, 0.3, 1) * tdFactor() * (1 + 0.05 * (facLvl('wind') - 1));
  if (express) { cost *= 1.5; weeks = Math.max(1, Math.ceil(weeks * 0.55)); }
  return { cost: round01(cost), weeks, gain };
}
function readyLabel(doneWeek) {
  for (let r = state.round; r < CAL_WEEKS.length; r++) if (CAL_WEEKS[r] >= doneWeek) return 'bereit für Rennen ' + (r + 1) + ' · ' + TRACKS[state.calendar[r].track].name;
  return 'bereit zur nächsten Saison';
}
function advanceWeek(w) {
  if (w <= state.week) return;
  const from = state.week;
  state.week = w;
  for (let wk = Math.floor(from) + 1; wk <= w; wk++) { scoutWeek(wk); offerWeek(wk); }
  const b = state.build;
  if (b && b.done <= w) {
    if (b.k === 'academy') state.academy.level = b.to; else state.fac[b.k] = b.to;
    state.build = null;
    pushNews('🏗️ Ausbau fertig: ' + FAC[b.k].name + ' jetzt auf Stufe ' + b.to + ' – ' + facEffect(b.k, b.to) + '.', b.done);
  }
  const EP = state.engProj;
  if (EP && EP.done <= w) {
    const t = playerTeam();
    t.eng = { sup: t.id, partner: false }; t.car.engine = Math.max(66, t.car.engine - 5); t.car.rel = Math.max(50, t.car.rel - 5);
    state.engProj = null; state.engNext = null;
    pushNews('🔧 Eigener Motor fertig! Du bist jetzt Werksteam – noch etwas schwächer und anfälliger, aber ohne Obergrenze und ohne Liefergebühr.', EP.done);
  }
  const done = state.projects.filter(p => p.done <= w);
  state.projects = state.projects.filter(p => p.done > w);
  done.forEach(p => {
    const t = playerTeam(), f = rand(0.75, 1.25), prev = t.car[p.area];
    t.car[p.area] = Math.min(99, prev + p.gain * f);
    if (p.area === 'engine' && !isWorks(t)) t.car.engine = Math.max(prev, Math.min(t.car.engine, engCap(t)));
    const g = t.car[p.area] - prev;
    if (p.area === 'rel' && state.legacy && state.legacy.k === 'unrel') { state.legacy = null; pushNews('🔩 Grundproblem behoben: Die Zuverlässigkeit ist wieder im Griff!', p.done); }
    pushNews('📦 ' + p.name + ' ist fertig: ' + AREAS[p.area][0] + ' +' + fmtNum(g, 1) + (f > 1.12 ? ' – besser als erwartet!' : f < 0.85 ? ' – leider unter den Erwartungen.' : ''));
  });
}
function pushNews(txt, w) { state.news.unshift({ txt, s: state.season, w: w != null ? w : state.week }); state.news = state.news.slice(0, 8); }

/* ---------- Wetter ---------- */
function makeWeather(tr) {
  const ev = [];
  if (Math.random() < tr.rain) {
    const s = Math.random() < 0.2 ? 0 : randi(2, tr.laps - 4);
    const e = s + randi(4, 11);
    ev.push({ s, e, i: rand(0.35, 1) });
    if (Math.random() < tr.rain * 0.5 && e + 3 < tr.laps) {
      const s2 = e + randi(2, 5);
      ev.push({ s: s2, e: s2 + randi(3, 7), i: rand(0.3, 0.9) });
    }
  }
  return ev;
}
function rainAt(plan, lap) { for (const e of plan) if (lap >= e.s && lap < e.e) return e.i; return 0; }
function forecastText(plan, tr) {
  if (!plan.length) return tr.rain > 0.3 ? 'Wolkig, aber trocken erwartet' : 'Trocken und sonnig erwartet';
  const e = plan[0];
  if (e.s === 0) return 'Regen zum Start' + (e.e < tr.laps ? ', abtrocknend ab ca. Runde ' + Math.max(2, e.e + randi(-1, 2)) : '');
  return 'Regen erwartet ab ca. Runde ' + Math.max(1, e.s + randi(-2, 2));
}
const wetLabel = w => w < 0.12 ? 'Trocken' : w < 0.3 ? 'Feucht' : w < 0.7 ? 'Nass' : 'Sehr nass';
function weatherPen(t, w) {
  if (isDry(t)) return w * w * 22 + w * 4;
  if (t === 'I') return 1.6 + (w < 0.3 ? (0.3 - w) * 10 : 0) + (w > 0.7 ? (w - 0.7) * 14 : 0);
  return 3.2 + (w < 0.6 ? (0.6 - w) * 12 : 0);
}
const idealFor = w => w >= 0.75 ? 'W' : w >= 0.27 ? 'I' : 'D';

/* ---------- Rundenzeit-Modell ---------- */
const ENGINE = { save: 'Sparen', std: 'Standard', power: 'Power' };
const ENGINE_DESC = {
  save: '+0,35 s/Runde · 10 % weniger Spritverbrauch · schont den Motor',
  std: 'Ausgewogene Leistung und Verbrauch',
  power: '−0,3 s/Runde · 10 % mehr Verbrauch · höheres Risiko für Motorschäden',
};
const STYLE = { def: 'Defensiv', normal: 'Normal', agg: 'Aggressiv' };
const STYLE_DESC = {
  def: 'Schwer zu überholen, greift selbst nur vorsichtig an.',
  normal: 'Ausgewogene Zweikämpfe.',
  agg: 'Überholt deutlich öfter – aber höheres Risiko für Kontakt und Schäden.',
};
const STYLE_ATT = { def: 0.75, normal: 1, agg: 1.35 };
const STYLE_DEF = { def: 0.7, normal: 1, agg: 1.1 };

// optimaler Frontflügel: + = mehr Abtrieb (Kurven, Regen), − = mehr Topspeed
const wingOpt = (tr, wet) => clamp((tr.wA - tr.wP) * 10 + wet * 2.5, -3, 3);
const wingRec = (tr, wet) => clamp(Math.round(wingOpt(tr, wet)), -3, 3);

// Zeitverlust durch Reifenabnutzung: gleichmäßig bis ~60 %, danach bricht der Grip ein ("Klippe")
const TYRE_CLIFF = 0.6;
const tyreLoss = w => 2.2 * w + (w > TYRE_CLIFF ? Math.pow(w - TYRE_CLIFF, 2) * 90 : 0);
const MODE_T = { push: -0.8, normal: 0, save: 0.8 }, MODE_W = { push: 1.6, normal: 1, save: 0.6 };
function lapTimeRaw(tr, tm, d, o) {
  const car = tm.car;
  const perf = car.aero * tr.wA + car.engine * tr.wP + car.chassis * (1 - tr.wA - tr.wP);
  let t = tr.base + (82 - perf) * 0.06 + (85 - d.pace) * 0.035;
  if (isDry(o.tyre)) t += TYRE[o.tyre].delta;
  const w = o.wear || 0;
  t += tyreLoss(w);
  t += weatherPen(o.tyre, o.wet) + o.wet * 6;
  t += 0.065 * (o.fuel || 0);
  t += MODE_T[o.mode] || 0;
  if (o.engine === 'power') t -= 0.3; else if (o.engine === 'save') t += 0.35;
  if (o.wing != null || o.susp != null) t += setupPen(tr, o.wing || 0, o.susp || 0, o.wet, o.off);
  t += (o.dmg || 0) * 1.2;
  return t;
}
const tyreFactor = (tr, d) => tr.abr * (1.25 - (d.tyre - lvlOff()) * 0.005);
function stintLaps(tr, d, t) { return Math.floor((TYRE_CLIFF + 0.08) / (TYRE[t].wear * tyreFactor(tr, d))); }

// Wochenend-Form: wie gut passt das Setup zur Strecke? Sorgt für Abwechslung.
function makeForm() {
  const tf = {}, f = {};
  state.teams.forEach(t => { tf[t.id] = randn() * 0.28; });
  state.drivers.forEach(d => { f[d.id] = tf[d.teamId] + randn() * 0.15; });
  return f;
}
function runQuali(tr, wet, form, ids, setup, off) {
  const ty = wet >= 0.75 ? 'W' : wet >= 0.27 ? 'I' : 'S', cnt = {};
  return ids.map(id => {
    const d = drv(id), slot = cnt[d.teamId] = (cnt[d.teamId] === undefined ? 0 : cnt[d.teamId] + 1);
    const eng = (70 - staffR(d.teamId, 'eng', slot) + lvlOff() * 0.6) * 0.008;
    return { id, time: lapTimeRaw(tr, team(d.teamId), d, { tyre: ty, mode: 'push', wet, wing: setup[id].a, susp: setup[id].s, off }) + eng + form[id] + randn() * (0.08 + (100 - (d.cons - lvlOff())) * 0.008) };
  }).sort((a, b) => a.time - b.time);
}


/* ---------- Setup & Qualifying ---------- */
// Abtrieb: −1 Kurven (viel Abtrieb) · 0 Neutral · +1 Geraden (Topspeed)
// Fahrwerk: −1 Weich (langsame Ecken, Randsteine) · 0 Neutral · +1 Hart (schnelle Kurven)
const AERO_N = { '-1': 'Kurven', '0': 'Neutral', '1': 'Geraden' };
const SUSP_N = { '-1': 'Weich', '0': 'Neutral', '1': 'Hart' };
const QUALI_RUNS = 3;   // KI-Läufe
// Live-Qualifying: Alle Autos starten in der Box und werden einzeln rausgeschickt. Die Sessionuhr läuft in Sekunden.
// Ablauf eines Laufs: Aufwärmrunde → schnelle Runde → Runde zurück an die Box. Ein Setup-Umbau dauert, die Uhr läuft weiter.
const Q_SESSION = 18 * 60, Q_OUTS = 100, Q_INS = 95, Q_CHGS = 45, Q_EVO = 0.3, AI_QT = [3, 8.5, 14.2];
const fmtSec = t => { t = Math.max(0, Math.round(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const fmtMin = m => fmtSec(m * 60);
const SEC_CACHE = {};
function trackSectors(tr) {
  if (SEC_CACHE[tr.id]) return SEC_CACHE[tr.id];
  const G = trackGeo(tr), n = G.v.length, out = [];
  for (let k = 0; k < 3; k++) {
    const a = Math.floor(k * n / 3), b = Math.floor((k + 1) * n / 3), m = b - a;
    let t = 0, sv = 0, slow = 0, fast = 0;
    // Profil ist auf die Höchstgeschwindigkeit normiert (Gerade = 1, Haarnadel ≈ 0,3)
    for (let i = a; i < b; i++) { const v = G.v[i]; t += 1 / v; sv += v; if (v < 0.5) slow++; else if (v < 0.85) fast++; }
    const mean = sv / m;
    out.push({ w: t, mean, slow: slow / m, fast: fast / m,
      aI: clamp((mean - 0.63) * 7 + (tr.wP - tr.wA) * 3, -1, 1),
      sI: clamp((fast - slow) / Math.max(m * 0.15, fast + slow) * 1.4 - 0.3, -1, 1) });
  }
  const W = out.reduce((s, x) => s + x.w, 0); out.forEach(x => { x.w /= W; });
  return (SEC_CACHE[tr.id] = out);
}
const secKind = x => (x.aI > 0.35 ? 'schnell' : x.aI < -0.35 ? 'kurvig' : 'gemischt') + (x.sI < -0.3 ? ', langsame Ecken' : x.sI > 0.3 ? ', schnelle Kurven' : '');
function setupPens(tr, a, su, wet, off) {
  off = off || { a: 0, s: 0 }; wet = wet || 0;
  return trackSectors(tr).map(x => {
    const ia = clamp(x.aI - 0.8 * wet + off.a, -1.4, 1.4), is = clamp(x.sI - 0.6 * wet + off.s, -1.4, 1.4);
    return x.w * (0.55 * Math.pow(a - ia, 2) + 0.4 * Math.pow(su - is, 2));
  });
}
const setupPen = (tr, a, su, wet, off) => setupPens(tr, a, su, wet, off).reduce((p, v) => p + v, 0);
function setupRange(tr, wet, off) {
  let b = null, w = 0;
  for (const a of [-1, 0, 1]) for (const su of [-1, 0, 1]) { const p = setupPen(tr, a, su, wet, off); if (!b || p < b.p) b = { a, s: su, p }; w = Math.max(w, p); }
  b.worst = w; return b;
}
const bestSetup = (tr, wet, off) => setupRange(tr, wet, off);
function setupMatch(tr, a, su, wet, off) { const r = setupRange(tr, wet, off); return clamp(Math.round(100 - (setupPen(tr, a, su, wet, off) - r.p) / Math.max(0.01, r.worst - r.p) * 100), 0, 100); }
const engSlotOf = d => Math.max(0, lineup(d.teamId).findIndex(x => x.id === d.id));
function aiSetup(tr, wet, off, d, run) {
  const b = bestSetup(tr, wet, off), eng = staffR(d.teamId, 'eng', engSlotOf(d)) - lvlOff() * 0.6;
  const acc = clamp(0.35 + (eng - 50) / 80 + run * 0.18, 0.2, 0.97);
  const j = v => Math.random() < acc ? v : clamp(v + pick([-1, 1]), -1, 1);
  return { a: j(b.a), s: j(b.s) };
}
function qualiLap(id, run, tmin) {
  const wk = state.weekend, tr = curTrack(), d = drv(id), su = wk.setup[id], wet = wk.initWet, off = lvlOff();
  const ty = wet >= 0.75 ? 'W' : wet >= 0.27 ? 'I' : 'S';
  const base = lapTimeRaw(tr, team(d.teamId), d, { tyre: ty, mode: 'push', wet }) + (70 - staffR(d.teamId, 'eng', engSlotOf(d)) + off * 0.6) * 0.008 + (wk.form[id] || 0) - (isHome(d, tr) ? HOME_BONUS : 0) - (traitOf(d) === 'quali' ? 0.12 : 0) - Q_EVO * clamp((tmin == null ? 9 : tmin) * 60 / Q_SESSION, 0, 1);   // Strecke wird schneller
  const pens = setupPens(tr, su.a, su.s, wet, wk.setOff), S = trackSectors(tr);
  const traffic = Math.random() < 0.07 ? randi(0, 2) : -1, sd = 0.025 + (100 - (d.cons - off)) * 0.0035;
  const sec = S.map((x, k) => base * x.w + pens[k] + randn() * sd + (k === traffic ? rand(0.3, 0.8) : 0));
  return { sec, lap: sec.reduce((a, b) => a + b, 0), a: su.a, s: su.s, traffic, run, t: tmin };
}
const bestRun = id => { const r = state.weekend.quali.runs[id] || []; return r.length ? r.reduce((b, x) => x.lap < b.lap ? x : b) : null; };
// Zustand je Auto: box · chg (Umbau) · out (Aufwärmrunde) · fly (schnelle Runde) · in (zurück zur Box)
function qInit() {
  const wk = state.weekend, Q = wk.quali;
  if (Q.live) return Q;
  Q.live = true;
  Q.t = Math.min(Q_SESSION, (Q.t || 0) * 60);   // ältere Spielstände hatten die Uhr in Minuten
  Q.cars = {}; Q.plan = {};
  wk.lineup.forEach(id => {
    Q.runs[id] = Q.runs[id] || [];
    Q.cars[id] = { st: 'box', t0: Q.t, fit: Object.assign({}, wk.setup[id]) };
    if (drv(id).teamId !== state.teamId) Q.plan[id] = AI_QT.slice(Q.runs[id].length).map(m => Math.max(Q.t, m * 60 - Q_OUTS + rand(-50, 50)));
  });
  return Q;
}
const qCar = id => qInit().cars[id];
const qChangeN = id => { const c = qCar(id), su = state.weekend.setup[id]; return (c.fit.a !== su.a ? 1 : 0) + (c.fit.s !== su.s ? 1 : 0); };
const qCanGo = id => { const Q = qInit(), c = Q.cars[id]; return !Q.done && c.st === 'box' && Q.t + Q_OUTS <= Q_SESSION; };
// Dauer der Fahrt zur Boxeneinfahrt (normal eine ganze langsame Runde, nach einem Abbruch nur der Rest)
const qInDur = c => (c.inDur != null ? c.inDur : Q_INS - Q_LANE);
// Runde abbrechen: von der aktuellen Position direkt zur Boxeneinfahrt und in die Garage – die Runde zählt nicht
function qAbort(id) {
  const Q = qInit(), c = Q.cars[id]; if (Q.done || (c.st !== 'out' && c.st !== 'fly')) return false;
  const geo = trackGeo(curTrack()), e = Q.t - c.t0, pe = timeFrac(geo, 1 - PIT_IN / TRACK_L);
  if (c.st === 'out' && e < Q_LANE) { c.st = 'in'; c.inFrom = pe; c.inDur = 0; c.t0 = Q.t - Q_LANE * (1 - e / Q_LANE); c.aborted = true; c.run = null; return true; }   // noch in der Gasse: direkt zurück
  let tf;
  if (c.st === 'out') { const po = timeFrac(geo, PIT_OUT / TRACK_L); tf = po + (1 - po) * clamp((e - Q_LANE) / (Q_OUTS - Q_LANE), 0, 0.999); }
  else tf = timeFrac(geo, qCarFrac(geo, c, Q.t));
  tf = mod(tf, 1); if (tf > pe) tf -= 1;   // schon an der Boxeneinfahrt vorbei: noch eine Runde bis dorthin
  c.st = 'in'; c.inFrom = tf; c.inDur = Math.max(4, (pe - tf) / pe * (Q_INS - Q_LANE)); c.t0 = Q.t; c.run = null; c.aborted = true;
  return true;
}
function qGo(id) {
  const Q = qInit(), c = Q.cars[id];
  if (!qCanGo(id)) return false;
  const d = drv(id);
  if (d.teamId !== state.teamId) { state.weekend.setup[id] = aiSetup(curTrack(), state.weekend.initWet, state.weekend.setOff, d, Q.runs[id].length); c.fit = Object.assign({}, state.weekend.setup[id]); }
  c.st = 'out'; c.t0 = Q.t; c.run = null;
  return true;
}
// Setup ändern geht nur in der Box – der Umbau dauert, die Uhr läuft weiter
function qSetChanged(id) {
  const Q = qInit(), c = Q.cars[id], n = qChangeN(id);
  if (c.st !== 'box' && c.st !== 'chg') return;
  if (!n) { c.st = 'box'; c.until = null; return; }
  c.st = 'chg'; c.until = Q.t + n * Q_CHGS;
}
function qTick(dt) {
  const wk = state.weekend, Q = qInit();
  if (Q.done) return;
  const tEnd = Q.t + dt;
  while (Q.t < tEnd - 1e-9) {
    Q.t = Math.min(tEnd, Q.t + 1);
    for (const id of wk.lineup) {
      const c = Q.cars[id];
      if (c.st === 'chg' && Q.t >= c.until) { c.fit = Object.assign({}, wk.setup[id]); c.st = 'box'; c.until = null; }
      else if (c.st === 'box' && Q.plan[id] && Q.plan[id].length && Q.t >= Q.plan[id][0]) { Q.plan[id].shift(); qGo(id); }
      else if (c.st === 'out' && Q.t >= c.t0 + Q_OUTS) {
        const ts = c.t0 + Q_OUTS;
        if (ts <= Q_SESSION) { c.run = qualiLap(id, Q.runs[id].length, ts / 60); c.st = 'fly'; c.t0 = ts; }
        else { c.st = 'in'; c.t0 = ts; }
      } else if (c.st === 'fly' && Q.t >= c.t0 + c.run.lap) { Q.runs[id].push(c.run); c.last = c.run; c.t0 += c.run.lap; c.run = null; c.st = 'in'; }
      else if (c.st === 'in' && Q.t >= c.t0 + qInDur(c) + Q_LANE) { c.st = 'box'; c.t0 += qInDur(c) + Q_LANE; c.inFrom = null; c.inDur = null; c.aborted = false; }
    }
    if (Q.t >= Q_SESSION && wk.lineup.every(id => Q.cars[id].st === 'box' || Q.cars[id].st === 'chg')) { qFinalize(); return; }
  }
}
function qFinalize() {
  const wk = state.weekend, Q = wk.quali;
  // wer gar keine Zeit gesetzt hat, bekommt eine Notlösung – sonst gäbe es keinen Startplatz
  wk.lineup.forEach(id => { if (!Q.runs[id].length) Q.runs[id].push(Object.assign(qualiLap(id, 0, 9), { noTime: true })); });
  wk.grid = wk.lineup.map(id => ({ id, time: bestRun(id).lap + (bestRun(id).noTime ? 3 : 0) })).sort((a, b) => a.time - b.time);
  Q.done = true;
}
// Rest der Session durchrechnen. Deine Fahrer ohne Zeit fahren dabei automatisch noch raus.
function finishQuali() {
  const Q = qInit();
  if (Q.done) return;
  playerDrivers().forEach(d => {
    if (Q.runs[d.id].length || Q.cars[d.id].st === 'out' || Q.cars[d.id].st === 'fly') return;
    if (Q.cars[d.id].st === 'chg') { Q.cars[d.id].fit = Object.assign({}, state.weekend.setup[d.id]); Q.cars[d.id].st = 'box'; }
    Q.plan[d.id] = AI_QT.map(m => m * 60 - Q_OUTS).filter(t => t >= Q.t);
    if (!Q.plan[d.id].length) Q.plan[d.id] = [Q.t];
  });
  let g = 0;
  while (!Q.done && g++ < 2000) qTick(5);
  if (!Q.done) qFinalize();
}
// Strecken-Ansicht im Qualifying
let qView = null;
function invTime(geo, tf) {   // Zeitanteil → Streckenanteil
  const T = geo.tcum, n = T.length - 1; tf = mod(tf, 1);
  let lo = 0, hi = n;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= tf) lo = m; else hi = m; }
  return (lo + (tf - T[lo]) / Math.max(1e-9, T[lo + 1] - T[lo])) / n;
}
// Position eines Autos auf der Strecke (Anteil der Runde) – null = in der Box
function qCarFrac(geo, c, t) {
  const e = t - c.t0;
  if (c.st === 'out') { const po = timeFrac(geo, PIT_OUT / TRACK_L); return invTime(geo, po + (1 - po) * clamp(e / Q_OUTS, 0, 0.999)); }
  if (c.st === 'fly') {
    const r = c.run, tl = clamp(e / r.lap, 0, 0.999), c1 = r.sec[0] / r.lap, c2 = (r.sec[0] + r.sec[1]) / r.lap;
    const k = tl < c1 ? 0 : tl < c2 ? 1 : 2, s0 = [0, c1, c2][k], s1 = [c1, c2, 1][k], u = (tl - s0) / (s1 - s0);
    const g0 = timeFrac(geo, k / 3), g1 = k === 2 ? 1 : timeFrac(geo, (k + 1) / 3);
    return invTime(geo, g0 + (g1 - g0) * u);
  }
  if (c.st === 'in') return invTime(geo, clamp(e / Q_INS, 0, 0.999));
  return null;
}
// Bildschirmposition eines Autos – inklusive Weg durch die Boxengasse zur eigenen Garage (null = steht in der Box)
const Q_LANE = 14;   // Sekunden in der Boxengasse (Tempolimit)
function qLanePt(m) {   // m = Meter relativ zur Ziellinie (negativ = davor)
  const { geo, fit } = qView, N = geo.pts.length, f = mod(m, TRACK_L) / TRACK_L;
  const p = fit.map(geoPoint(geo, f)), n = innerNormal(geo, fit, Math.floor(f * N) % N), o = 7 * clamp(Math.min((m + PIT_IN) / 60, (PIT_OUT - m) / 60), 0, 1);
  return [p[0] + n[0] * o, p[1] + n[1] * o];
}
const lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
function qCarPos(id, c, t) {
  const { geo, fit } = qView, e = t - c.t0, d = drv(id), slot = Math.max(0, lineup(d.teamId).findIndex(x => x.id === id));
  const bm = relPos(boxPos(d.teamId)), box = qBoxPoint(d.teamId, slot), trackPt = tf => fit.map(geoPoint(geo, invTime(geo, tf)));
  if (c.st === 'out') {
    if (e < Q_LANE) { const u = e / Q_LANE, lane = qLanePt(bm + (PIT_OUT - bm) * u); return u < 0.12 ? lerp2(box, lane, u / 0.12) : lane; }
    const po = timeFrac(geo, PIT_OUT / TRACK_L);
    return trackPt(po + (1 - po) * clamp((e - Q_LANE) / (Q_OUTS - Q_LANE), 0, 0.999));
  }
  if (c.st === 'fly') return fit.map(geoPoint(geo, qCarFrac(geo, c, t)));
  if (c.st === 'in') {
    const pe = timeFrac(geo, 1 - PIT_IN / TRACK_L), tt = qInDur(c), from = c.inFrom != null ? c.inFrom : 0;
    if (e < tt) return trackPt(from + (pe - from) * clamp(e / tt, 0, 1));
    const u = clamp((e - tt) / Q_LANE, 0, 1), lane = qLanePt(-PIT_IN + (bm + PIT_IN) * u);
    return u > 0.88 ? lerp2(lane, box, (u - 0.88) / 0.12) : lane;
  }
  return null;
}
// wie viele Sektoren der laufenden schnellen Runde schon fertig sind
function qRevealed(id) {
  const Q = state.weekend.quali, c = Q.cars[id];
  if (!c || c.st !== 'fly') return -1;
  const r = c.run, e = Q.t - c.t0;
  return [r.sec[0], r.sec[0] + r.sec[1], r.lap].filter(x => e >= x).length;
}
// Boxenplatz eines Teams auf dem Bildschirm (slot 0/1 = die beiden Autos nebeneinander)
function qBoxPoint(teamId, slot) {
  const { geo, fit } = qView, N = geo.pts.length, i = Math.floor(mod(boxPos(teamId), TRACK_L) / TRACK_L * N) % N;
  const q = fit.map(geo.pts[i]), q2 = fit.map(geo.pts[(i + 1) % N]), n = innerNormal(geo, fit, i);
  const dx = q2[0] - q[0], dy = q2[1] - q[1], l = Math.hypot(dx, dy) || 1, o = (slot - 0.5) * 5;
  return [q[0] + n[0] * 15 + dx / l * o, q[1] + n[1] * 15 + dy / l * o];
}
/* ---------- Qualifying-Bildschirm: aufgebaut wie das Rennen ---------- */
function qualiScreenHTML() {
  const tr = curTrack(), wk = state.weekend, wet = wk.initWet;
  const icon = wet > 0.6 ? '🌧️' : wet > 0.25 ? '🌦️' : wk.plan.length ? '☁️' : '☀️';
  return `<div class="race qscreen">
    <div class="rbar">
      <button class="iconbtn qback" data-act="qback" aria-label="Zurück">‹</button>
      <div class="lapc"><small class="trn">${esc(tr.name)}</small><b><span class="rl">Quali</span> <span id="qClockT"></span></b></div>
      <div class="weather qwx" title="${esc(wetLabel(wet) + ' · ' + wk.forecast)}"><span class="wi">${icon}</span>${wk.plan.length ? '<small>Regen<br>erwartet</small>' : ''}</div>
      <div class="spd"><button id="qPauseBtn" data-act="qpause">⏸</button>${SPEED_LABELS.map((l, i) => `<button data-act="qspeed" data-v="${i}">${l}</button>`).join('')}</div>
    </div>
    <div class="trackwrap">
      <canvas id="qCv"></canvas>
      <div id="qTower" class="tower${ui.qTower === false ? ' hidden' : ''}"></div>
      <div class="tools">
        <button data-act="qtower" title="Zeitenturm">📋</button>
        <button data-act="qcamcycle" id="qCamBtn" title="Kamera">🎥</button>
        <button data-act="qend" title="Rest der Session vorspulen">⏭</button>
      </div>
      <div id="qTicker" class="ticker"></div>
    </div>
    <div id="qCtrl" class="ctrl">${qCtrlHTML()}</div>
  </div>`;
}
function qCtrlHTML() {
  const seg = (d, k, names) => `<div class="seg qsu">${[-1, 0, 1].map(v => `<button data-act="qset" data-id="${d.id}" data-k="${k}" data-v="${v}">${names[v]}</button>`).join('')}</div>`;
  return `<div class="dpanels">${playerDrivers().map((d, i) => `
    <div class="dp" id="qcard${i}" style="--tc:${playerTeam().color}">
      <div class="dp-h"><span class="dpos" id="qpos${i}">P–</span><span class="dname">${esc(lastName(d.name))}</span><button class="fo" data-act="qfollow" data-i="${i}" id="qfo${i}" title="Kamera folgt">🎥</button></div>
      <div class="dp-g" id="qbest${i}"></div>
      <div class="dp-sec" id="qsec${i}"></div>
      <div class="qruns" id="qruns${i}"></div>
      <div class="qsul">🪽 Abtrieb</div>${seg(d, 'a', AERO_N)}
      <div class="qsul">🔩 Fahrwerk</div>${seg(d, 's', SUSP_N)}
      <div class="dp-b"><button data-act="qout" data-id="${d.id}" id="qgo${i}" class="qgo">🏁 Raus</button></div>
      <div class="dp-st" id="qst${i}"></div>
    </div>`).join('')}</div>
    <div id="qDone" class="donebox hidden"></div>`;
}
function setupQualiView() {
  const cv = $('#qCv'); if (!cv) { qView = null; return; }
  if (qView && qView.raf) cancelAnimationFrame(qView.raf);
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const tw = ui.qTower === false ? 0 : Math.min(142, Math.round(W * 0.37));
  const tr = curTrack(), geo = trackGeo(tr), fit = fitRect(geo, tw, 0, W - tw, H - 38, 12);
  qInit();
  if (!cv.dataset.cam) { cv.dataset.cam = '1'; attachCamGestures(cv); }
  qView = { cv, ctx: cv.getContext('2d'), dpr, W, H, tw, geo, fit, gfx: buildTrackGfx(geo, fit, false), tr, last: performance.now(), uiT: 1, saveT: 0, cam: null, log: [] };
  const tk = $('#qTicker'); if (tk) tk.style.left = tw + 'px';
  updateQualiScreen();
  qLoop();
}
function qLoop() {
  const v = qView; if (!v || !v.cv.isConnected || !state.weekend) { qView = null; return; }
  const now = performance.now(), rd = Math.min(0.1, (now - v.last) / 1000); v.last = now;
  const Q = state.weekend.quali;
  if (!Q.done && !ui.qPause) { const n0 = qDoneLaps(); qTick(rd * SPEEDS[ui.qSpeed == null ? 1 : ui.qSpeed]); if (qDoneLaps() !== n0) qLogLaps(); }
  drawQuali();
  v.uiT += rd; v.saveT += rd;
  if (v.uiT > 0.2) { v.uiT = 0; updateQualiScreen(); }
  if (v.saveT > 4) { v.saveT = 0; save(); }
  v.raf = requestAnimationFrame(qLoop);
}
const qDoneLaps = () => state.weekend.lineup.reduce((a, id) => a + state.weekend.quali.runs[id].length, 0);
// kurze Meldungen im Ticker: neue Bestzeiten und die Runden deiner Fahrer
function qLogLaps() {
  const v = qView, Q = state.weekend.quali, board = qBoard(), mine = new Set(playerDrivers().map(d => d.id));
  v.seen = v.seen || {};
  state.weekend.lineup.forEach(id => {
    const n = Q.runs[id].length; if ((v.seen[id] || 0) >= n) return; v.seen[id] = n;
    const r = Q.runs[id][n - 1], pos = board.findIndex(x => x.id === id) + 1, d = drv(id), best = bestRun(id) === r;
    if (mine.has(id)) v.log.push({ cls: 'me', text: '⏱️ ' + lastName(d.name) + ': ' + fmtLap(r.lap) + (best ? ' → P' + pos : ' (keine Verbesserung)') });
    else if (pos === 1 && best) v.log.push({ cls: 'good', text: '🟣 Neue Bestzeit: ' + lastName(d.name) + ' ' + fmtLap(r.lap) });
  });
  if (v.log.length > 20) v.log.splice(0, v.log.length - 20);
}
function updateQualiScreen() {
  const v = qView, wk = state.weekend; if (!v || !wk) return;
  const Q = wk.quali, board = qBoard(), lead = board.length ? board[0].b.lap : 0, mine = new Set(playerDrivers().map(d => d.id));
  const left = Math.max(0, Q_SESSION - Q.t);
  const ck = $('#qClockT'); if (ck) ck.textContent = Q.done ? 'Ende' : fmtSec(left);
  document.querySelectorAll('[data-act="qspeed"]').forEach(b => b.classList.toggle('on', +b.dataset.v === (ui.qSpeed == null ? 1 : ui.qSpeed) && !ui.qPause && !Q.done));
  const pb = $('#qPauseBtn'); if (pb) { pb.textContent = ui.qPause ? '▶' : '⏸'; pb.classList.toggle('on', !!ui.qPause); }
  const cb = $('#qCamBtn'); if (cb) cb.classList.toggle('on', ((ui.qFollow == null ? -1 : ui.qFollow)) >= 0);
  // Zeitenturm: Bestzeiten, ohne Zeit hinten; ⏱ = gerade auf schneller Runde
  const tw = $('#qTower');
  if (tw && ui.qTower !== false) {
    const noTime = wk.lineup.filter(id => !board.some(x => x.id === id));
    const rows = board.map((x, i) => [x.id, i === 0 ? fmtLap(lead).slice(0, -2) : '+' + fmtNum(x.b.lap - lead, 3)]).concat(noTime.map(id => [id, '–']));
    tw.innerHTML = `<div class="tw-h">Quali · Bestzeit</div>` + rows.map(([id, g], i) => {
      const d = drv(id), c = Q.cars[id], st = c.st === 'fly' ? '⏱' : c.st === 'out' || c.st === 'in' ? '•' : '';
      return `<div class="tw-r${mine.has(id) ? ' me' : ''}"><span class="p">${g === '–' ? '' : i + 1}</span><i style="background:${team(d.teamId).color}"></i><span class="n">${d.short}</span><span class="g">${g}</span><span class="sto">${st}</span></div>`;
    }).join('');
  }
  // Ticker
  const tk = $('#qTicker');
  if (tk) { const msgs = v.log.slice(-2).reverse(); if (!msgs.length) msgs.push({ cls: '', text: Q.done ? '🏁 Qualifying beendet' : '🅿️ Schick deine Fahrer mit „🏁 Raus“ auf die Strecke' }); tk.innerHTML = msgs.map(m => `<div class="${m.cls}">${esc(m.text)}</div>`).join(''); }
  // Fahrer-Panels
  const secBest = [0, 1, 2].map(k => Math.min(1e9, ...wk.lineup.flatMap(id => Q.runs[id].map(r => r.sec[k]))));
  playerDrivers().forEach((d, i) => {
    const c = Q.cars[d.id], runs = Q.runs[d.id], pos = board.findIndex(x => x.id === d.id), su = wk.setup[d.id];
    const set = (sel, txt) => { const el = $(sel); if (el && el.innerHTML !== txt) el.innerHTML = txt; };
    set('#qpos' + i, pos >= 0 ? 'P' + (pos + 1) : 'P–');
    const b = bestRun(d.id);
    set('#qbest' + i, b && !b.noTime ? 'Beste ' + fmtLap(b.lap) + (pos > 0 ? ' · +' + fmtNum(b.lap - lead, 3) : ' · Spitze') + ' · ' + runs.length + ' Läufe' : 'Noch keine Zeit');
    const pbk = [0, 1, 2].map(k => Math.min(1e9, ...runs.map(r => r.sec[k])));
    let sec;
    if (c.st === 'fly') { const n = qRevealed(d.id); sec = [0, 1, 2].map(k => k < n ? `<span class="sec sy">${fmtNum(c.run.sec[k], 1)}</span>` : `<span class="sec sx">S${k + 1}</span>`).join(''); }
    else { const r = c.last || runs[runs.length - 1]; sec = [0, 1, 2].map(k => r ? `<span class="sec ${r.sec[k] <= secBest[k] + 1e-9 ? 'sp' : r.sec[k] <= pbk[k] + 1e-9 ? 'sg' : 'sy'}">${fmtNum(r.sec[k], 1)}</span>` : `<span class="sec sx">S${k + 1}</span>`).join(''); }
    set('#qsec' + i, sec);
    set('#qruns' + i, runs.length ? runs.map((r, k) => [r, k]).reverse().map(([r, k]) => `<div class="${r === b ? 'best' : ''}">L${k + 1} ${AERO_N[r.a]}/${SUSP_N[r.s]} <b>${fmtLap(r.lap)}</b>${r === b ? ' ★' : ''}</div>`).join('') : '<div class="muted">Noch kein Lauf</div>');
    const canSet = !Q.done && (c.st === 'box' || c.st === 'chg');
    document.querySelectorAll(`#qcard${i} [data-act="qset"]`).forEach(btn => { btn.classList.toggle('on', su[btn.dataset.k] === +btn.dataset.v); btn.disabled = !canSet; });
    const go = $('#qgo' + i);
    if (go) {
      const can = qCanGo(d.id), stop = !Q.done && (c.st === 'out' || c.st === 'fly');
      const txt = Q.done ? '🏁 Fertig' : c.st === 'chg' ? '🔧 Umbau …' : c.st === 'box' ? (can ? '🏁 Raus' : '⏰ Keine Zeit') : stop ? '↩️ Abbrechen' : '↩️ Kommt rein';
      if (go.textContent !== txt) go.textContent = txt; go.disabled = !can && !stop; go.classList.toggle('armed', can); go.classList.toggle('abort', stop);
    }
    const st = $('#qst' + i); if (st) { const t = qStatusText(d.id); if (st.textContent !== t) st.textContent = t; }
    const fo = $('#qfo' + i); if (fo) fo.classList.toggle('on', ui.qFollow === i);
  });
  // Ende der Session
  const dn = $('#qDone');
  if (dn) {
    dn.classList.toggle('hidden', !Q.done);
    if (Q.done && !dn.dataset.ok) {
      dn.dataset.ok = '1';
      const p = playerDrivers().map(d => wk.grid.findIndex(g => g.id === d.id) + 1).sort((a, b) => a - b);
      dn.innerHTML = `<button class="btn primary big" data-act="qtogrid">🏁 Startplätze ${p.map(x => 'P' + x).join(' & ')} · Weiter zum Start ›</button>`;
      save();
    }
  }
}
// Kamera wie im Rennen: Übersicht oder einem Fahrer folgen (steht er in der Box, schwebt sie über der Box)
function qCamTarget() {
  const v = qView, Q = state.weekend.quali, f = (ui.qFollow == null ? -1 : ui.qFollow), pds = playerDrivers();
  const cx = v.tw + (v.W - v.tw) / 2, cy = (v.H - 38) / 2;
  if (f < 0 || !pds[f]) return { x: cx, y: cy, z: 1, cx, cy };
  const id = pds[f].id, c = Q.cars[id], p = qCarPos(id, c, Q.t);
  if (p) return { x: p[0], y: p[1], z: 2.2, id, cx, cy };
  const b = qBoxPoint(state.teamId, Math.max(0, lineup(state.teamId).findIndex(x => x.id === id)));
  return { x: b[0], y: b[1], z: 3, cx, cy };
}

function drawQuali() {
  const v = qView, { ctx, dpr, W, H, geo, fit, gfx } = v, wk = state.weekend, Q = wk.quali, N = geo.pts.length;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  // Kamera weich nachführen (Position und Zoom)
  const tg = qCamTarget();
  if (!v.cam) v.cam = { x: tg.x, y: tg.y, z: tg.z };
  const k = tg.id && v.camId === tg.id ? 0.25 : 0.08;
  v.cam.x += (tg.x - v.cam.x) * k; v.cam.y += (tg.y - v.cam.y) * k; v.cam.z += (tg.z - v.cam.z) * 0.08;
  if (Math.hypot(tg.x - v.cam.x, tg.y - v.cam.y) < 3) v.camId = tg.id;
  if (!tg.id) v.camId = null;
  const G = camFree(), ze = v.cam.z * G.zm;
  Object.assign(CAMV, { z: ze, hw: (W - v.tw) / 2, hh: (H - 38) / 2, follow: !!tg.id || tg.z > 1, rot0: 0 });
  if (tg.id) { const c = Q.cars[tg.id], p2 = qCarPos(tg.id, c, Q.t + 0.6); if (p2) camChase(Math.atan2(p2[1] - tg.y, p2[0] - tg.x)); }
  camApply(ctx, tg.cx, tg.cy, ze, v.cam.x + G.dx, v.cam.y + G.dy);
  drawTrackBase(ctx, geo, fit, gfx, wk.initWet, false);
  // Boxen der Teams
  state.teams.forEach(t => {
    const i = Math.floor(mod(boxPos(t.id), TRACK_L) / TRACK_L * N) % N, q = fit.map(geo.pts[i]), n = innerNormal(geo, fit, i);
    ctx.fillStyle = t.color; ctx.globalAlpha = t.id === state.teamId ? 1 : 0.5;
    ctx.fillRect(q[0] + n[0] * 20 - 2.5, q[1] + n[1] * 20 - 2.5, 5, 5);
  });
  ctx.globalAlpha = 1;
  [1 / 3, 2 / 3].forEach(f => {
    const a = fit.map(geoPoint(geo, f)), b = fit.map(geoPoint(geo, f + 0.004)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a[0] - dy / l * 7, a[1] + dx / l * 7); ctx.lineTo(a[0] + dy / l * 7, a[1] - dx / l * 7); ctx.stroke();
  });
  ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center';
  [1 / 6, 1 / 2, 5 / 6].forEach((f, k) => {
    const a = fit.map(geoPoint(geo, f)), n = innerNormal(geo, fit, Math.floor(f * geo.pts.length));
    ctx.fillStyle = 'rgba(255,213,79,.85)'; ctx.fillText('S' + (k + 1), a[0] + n[0] * 16, a[1] + n[1] * 16 + 3);
  });
  ctx.textAlign = 'left';
  const mine = [], others = [];
  wk.lineup.forEach(id => { const c = Q.cars[id], p = c ? qCarPos(id, c, Q.t) : null; if (!p) return; (drv(id).teamId === state.teamId ? mine : others).push([id, p, c]); });
  const dot = (p, col, me, label, fly) => {
    ctx.beginPath(); ctx.arc(p[0], p[1], me ? 4.6 : 3.1, 0, Math.PI * 2); ctx.fillStyle = col; ctx.globalAlpha = me || fly ? 1 : 0.7; ctx.fill(); ctx.globalAlpha = 1;
    ctx.lineWidth = me ? 1.8 : 1; ctx.strokeStyle = me ? '#fff' : 'rgba(0,0,0,.9)'; ctx.stroke();
    if (label) { const sp = ctx.getTransform().transformPoint(new DOMPoint(p[0], p[1])); if (sp.x / dpr > v.tw && sp.x / dpr < W - 40) uprightText(ctx, dpr, label, p[0], p[1], 7, -6, 11, '#fff'); }
  };
  // Autos in der Box (geparkt bzw. im Umbau)
  wk.lineup.forEach(id => {
    const c = Q.cars[id]; if (!c || (c.st !== 'box' && c.st !== 'chg')) return;
    const d = drv(id), me = d.teamId === state.teamId, slot = lineup(d.teamId).findIndex(x => x.id === id), p = qBoxPoint(d.teamId, Math.max(0, slot));
    ctx.beginPath(); ctx.arc(p[0], p[1], me ? 2.6 : 1.9, 0, Math.PI * 2); ctx.fillStyle = team(d.teamId).color; ctx.globalAlpha = me ? 1 : 0.65; ctx.fill(); ctx.globalAlpha = 1;
    ctx.lineWidth = 0.7; ctx.strokeStyle = me ? '#fff' : 'rgba(0,0,0,.8)'; ctx.stroke();
    if (me && c.st === 'chg') { ctx.font = '700 4px system-ui, sans-serif'; ctx.fillStyle = '#ffd54f'; ctx.fillText('🔧', p[0] + 3, p[1] - 2); }
    if (me && v.cam.z > 1.6) uprightText(ctx, dpr, d.short, p[0], p[1], 0, slot === 0 ? -8 : 14, 10, '#fff', 'center');
  });
  others.forEach(([id, f, c]) => dot(f, team(drv(id).teamId).color, false, null, c.st === 'fly'));
  mine.forEach(([id, f, c]) => dot(f, playerTeam().color, true, drv(id).short + (c.st === 'fly' ? ' ⏱' : ''), true));
  const onTrack = mine.length + others.length;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = '700 11px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.8)';

}
function qStatusText(id) {
  const Q = state.weekend.quali, c = Q.cars[id], e = Q.t - c.t0;
  if (c.st === 'chg') return '🔧 Umbau läuft · noch ' + fmtSec(c.until - Q.t);
  if (c.st === 'out') return '🔄 Aufwärmrunde · noch ' + fmtSec(Q_OUTS - e);
  if (c.st === 'fly') return '⏱️ Schnelle Runde · ' + fmtLap(e).replace(/^0:/, '');
  if (c.st === 'in') return (c.aborted ? '↩️ Abgebrochen – zurück zur Box · noch ' : '↩️ Zurück zur Box · noch ') + fmtSec(qInDur(c) + Q_LANE - e);
  if (Q.done) return '🏁 Fertig';
  if (Q.t + Q_OUTS > Q_SESSION) return '🅿️ In der Box – keine Zeit mehr für eine Runde';
  return '🅿️ In der Box – bereit';
}
// Setup fürs Rennen: vorausgewählt ist das Setup der besten Quali-Runde – vor dem Start änderbar
function raceSetupOf(id) {
  const wk = state.weekend; wk.raceSetup = wk.raceSetup || {};
  if (!wk.raceSetup[id]) {
    const b = wk.quali && wk.quali.runs && wk.quali.runs[id] ? bestRun(id) : null;
    wk.raceSetup[id] = b && !b.noTime ? { a: b.a, s: b.s } : Object.assign({ a: 0, s: 0 }, wk.setup[id] || {});
  }
  return wk.raceSetup[id];
}
function qBoard() {
  const wk = state.weekend, Q = wk.quali;
  return wk.lineup.map(id => ({ id, b: bestRun(id) })).filter(x => x.b && !x.b.noTime).sort((a, b) => a.b.lap - b.b.lap);
}
function setupWkView() {
  if (ui.wkStep === 'info') drawMini('wkCv', curTrack());
  if (ui.wkStep === 'quali') setupQualiView();
}
function wkStepper(Q) {
  const st = [['info', '① Vorschau'], ['quali', '② Qualifying'], ['grid', '③ Start']];
  return `<div class="steps">${st.map(x => `<button data-act="wkstep" data-v="${x[0]}" class="${ui.wkStep === x[0] ? 'on' : ''}${x[0] === 'grid' && !Q.done ? ' dim' : ''}">${x[1]}</button>`).join('')}</div>`;
}
/* =========================================================
   RENNSIMULATION
   ========================================================= */
let race = null;

const relPos = d => mod(d + TRACK_L / 2, TRACK_L) - TRACK_L / 2;  // Position relativ zur Ziellinie
const boxPos = teamId => -PIT_IN + 70 + teamIdx(teamId) * ((PIT_IN + PIT_OUT - 140) / 9);
const pcs = () => race.cars.filter(c => c.isP);
const tpos = c => Math.floor(c.dist / race.L) + timeFrac(race.geo, c.dist / race.L);
const tgap = (a, b) => Math.max(0, tpos(a) - tpos(b)) * race.tr.base;
const running = c => !c.dnf && !c.finished;

function aiStartTyre(w) {
  const id = idealFor(w);
  return id === 'D' ? pick(['S', 'S', 'M', 'M', 'M', 'H']) : id;
}
function initRace() {
  const tr = curTrack(), wk = state.weekend;
  race = {
    tr, geo: trackGeo(tr), setOff: wk.setOff || { a: 0, s: 0 }, L: TRACK_L, total: tr.laps, time: 0, cars: [], sc: { active: false, endLap: 0 }, vsc: { active: false, until: 0, ending: false },
    wet: wk.initWet, plan: wk.plan, wasWet: wk.initWet > 0.25, raining: rainAt(wk.plan, 0) > 0,
    chequered: false, done: false, log: [], speedIdx: 1, paused: false, heat: !!(state.calendar[state.round] || {}).heat, lights: { t: 0, out: 4.2 + rand(0.3, 1.6) }, fastest: { time: 1e9, car: null }, sb: [1e9, 1e9, 1e9],
    overtakes: 0, order: { type: 'free', yielder: null }, notes: [],
  };
  wk.grid.forEach((g, i) => {
    const d = drv(g.id), t = team(d.teamId), isP = t.id === state.teamId;
    const slot = Math.max(0, wk.lineup.filter(id => drv(id).teamId === t.id).indexOf(d.id));
    const tyre = isP ? (wk.startTyres[d.id] || 'M') : aiStartTyre(wk.initWet);
    race.cars.push({
      d, team: t, isP, dist: -i * 12, lap: 0, lat: i % 2 ? 0.55 : -0.55, visOff: 0, passT: 0, passSide: 0, tyre, wear: 0, used: new Set([tyre]), stintStart: 0, stints: [],
      mode: 'normal', engine: 'std', style: !isP && d.cons < 80 && Math.random() < 0.4 ? 'agg' : 'normal',
      wing: raceSetupOf(d.id).a, susp: raceSetupOf(d.id).s, dmg: 0, fuel: tr.laps + 0.3,
      plan: null, pit: null, tow: false, lift: false, gapT: 99, slip: 0, dirty: 0,
      stall: rand(0, 0.4) + (Math.random() < 0.08 ? rand(0.4, 1.4) : 0),
      cd: 0, v: 0, pace: 0, lapStart: 0, last: null, best: null, dnf: null, finished: false, finishTime: 0,
      stops: 0, home: isHome(d, tr), trait: traitOf(d), penPend: 0, dtPen: false, secN: 0, secAt: 0, cur: [null, null, null], curC: [], prev: null, prevC: [], sbest: [1e9, 1e9, 1e9], pitSec: false,
      pen: 0, noise: 0, auto: false, wearLimit: rand(0.58, 0.74), wetBias: rand(-0.06, 0.06),
      mandLap: randi(5, 9), crashed: false, injury: 0, grid: i + 1, ptsWon: 0, form: (wk.form && wk.form[d.id]) || 0,
      engR: staffR(t.id, 'eng', slot), pitR: staffR(t.id, 'pit') - (t.id === state.teamId && state.legacy && state.legacy.k === 'strike' ? 18 : 0) - (t.id === state.teamId && state.evStrike ? 15 : 0),
    });
  });
  race.cars.forEach(c => { c.noise = lapNoise(c); });
  log('🚦 Lights out – los geht’s!');
}
function log(text, cls) {
  race.log.push({ text, cls: cls || '' });
  if (race.log.length > 60) race.log.shift();
}
const lapNoise = c => randn() * (0.1 + (100 - (c.d.cons - lvlOff())) * 0.012);
function lapTime(c) {
  const R = race;
  return lapTimeRaw(R.tr, c.team, c.d, { tyre: c.tyre, wear: c.wear, mode: c.mode, engine: c.engine, fuel: c.fuel, wet: R.wet, wing: c.wing, susp: c.susp, off: R.setOff, dmg: c.dmg })
    + c.noise + c.form + moodPenDrv(c.d) + (c.trait === 'rain' ? -0.7 * R.wet : 0) + (c.trait === 'hot' ? -0.1 : 0) + (c.trait === 'stamina' && c.lap >= R.total / 2 ? -0.12 : 0) + (c.home ? -HOME_BONUS : 0) + (c.tow ? (c.trait === 'team' ? -0.4 : -0.25) : 0) + (c.lift ? 0.9 : 0) + (70 - c.engR + lvlOff() * 0.6) * 0.008;
}
function wearRate(c) {
  const R = race;
  let r = TYRE[c.tyre].wear * tyreFactor(R.tr, c.d);
  r *= MODE_W[c.mode] || 1;
  if (c.style === 'agg') r *= 1.05;
  if (c.tyre === 'I' && R.wet < 0.2) r *= 2.5;
  if (c.tyre === 'W' && R.wet < 0.45) r *= 3;
  if (isDry(c.tyre) && R.wet > 0.3) r *= 0.6;
  if (R.sc.active) r *= 0.3; else if (R.vsc.active) r *= 0.45;
  if (c.block && c.chased) r *= 1.15;
  if (c.trait === 'tyre') r *= 0.9;
  if (R.heat) r *= c.trait === 'wet0' ? 1.06 : 1.2;
  if (c.dirty) r *= 1 + 0.2 * c.dirty;   // Rutschen in verwirbelter Luft
  return r;
}
function fuelRate(c) {
  let r = c.engine === 'power' ? 1.1 : c.engine === 'save' ? 0.9 : 1;
  if (c.mode === 'push') r *= 1.04; else if (c.mode === 'save') r *= 0.97;
  if (race.sc.active) r *= 0.55; else if (race.vsc.active) r *= 0.65;
  if (c.lift) r *= 0.85;
  if (c.trait === 'fuel') r *= 0.94;
  return r;
}
const fuelMargin = c => c.fuel - Math.max(0, race.total - c.dist / race.L);
const dryUsed = c => Array.from(c.used).filter(isDry).length;
const leaderLap = () => { let l = 0; for (const c of race.cars) if (!c.dnf) l = Math.max(l, c.lap); return l; };

function raceOrder() {
  return race.cars.slice().sort((a, b) => {
    if (!!a.dnf !== !!b.dnf) return a.dnf ? 1 : -1;
    return (b.dist - a.dist) || (a.finishTime - b.finishTime);
  });
}

function step(dt) {
  const R = race, L = R.L, G = R.geo;
  R.time += dt;
  const active = R.cars.filter(running);
  if (!active.length) { R.done = true; return; }

  // Wetter
  const rain = rainAt(R.plan, leaderLap());
  const tau = rain > R.wet ? 80 : 240;
  R.wet = clamp(R.wet + (rain - R.wet) * Math.min(1, dt / tau), 0, 1);
  if (R.wet > 0.25) R.wasWet = true;
  if (rain > 0 && !R.raining) { R.raining = true; log('🌧️ Es regnet!', 'rain'); }
  else if (rain === 0 && R.raining) { R.raining = false; log('🌤️ Regen vorbei – Strecke trocknet', 'rain'); }

  teamOrders();
  vscTick();

  // Geschwindigkeiten: Grundtempo × Streckenprofil
  const onTrack = [];
  for (const c of active) {
    c.lift = fuelMargin(c) < 0.04;
    if (c.pit || c.stall > 0) { c.v = c.pit && (c.pit.ph === 'in' || c.pit.ph === 'out') ? PIT_V : 0; c.gapT = 99; c.slip = 0; c.dirty = 0; continue; }
    c.pace = L / lapTime(c);
    let v = c.pace * profAt(G, c.dist / L);
    if (R.time < 5) v *= (0.35 + R.time * 0.13) * (c.trait === 'start' ? 1.07 : 1);
    if (c.yielding) { v *= 0.82; c.pace *= 0.82; }
    if (c.block && c.chased && !neutral()) v *= 0.988;   // fährt bewusst langsamer und bremst den Verfolger ein
    // Windschatten: je näher am Vordermann (< 1 s), desto stärker
    const tow = !neutral() && c.gapT < 1 ? clamp((1 - c.gapT) / 0.7, 0, 1) : 0;
    const gv = G.v[Math.floor(mod(c.dist, L) / L * G.v.length) % G.v.length];
    c.slip = 0; c.dirty = 0;
    if (tow > 0 && gv >= 0.8) { c.slip = tow; v *= 1 + 0.03 * tow * (R.wet > 0.4 ? 0.7 : 1); }   // weniger Luftwiderstand
    else if (!neutral() && c.gapT < 1.5 && gv < 0.75) { c.dirty = clamp((1.5 - c.gapT) / 1.0, 0, 1); v *= 1 - 0.025 * c.dirty; }   // verwirbelte Luft kostet Grip
    if (R.vsc.active) v *= 0.62;
    if (c.launch != null) {   // nach der Boxenausfahrt beschleunigen
      const lim = PIT_V + (R.time - c.launch) * 20;
      if (lim >= v) c.launch = null; else v = lim;
    }
    c.v = v;
    onTrack.push(c);
  }
  onTrack.sort((a, b) => b.dist - a.dist);
  onTrack.forEach(c => { c.chased = false; });
  if (R.sc.active && onTrack.length) {
    const scPace = L / (R.tr.base * 1.45);
    onTrack.forEach((c, i) => { c.v = i === 0 ? Math.min(c.v, scPace * profAt(G, c.dist / L)) : c.v * 0.9; });
  }

  // Seitenlage: Ideallinie, im Windschatten dahinter bleiben, zum Angriff ausscheren, nebeneinander beim Überholen
  const line = racingLine(G), NL = line.length;
  for (const c of active) {
    if (c.visOff) { c.visOff *= Math.exp(-dt * 1.25); if (Math.abs(c.visOff) < 0.3) c.visOff = 0; }
    if (c.pit || c.stall > 0) { c.lat += clamp(-c.lat, -dt, dt); continue; }
    const i = Math.floor(mod(c.dist, L) / L * NL) % NL, a = c._ahead, g = c._gap;
    let tgt = line[(i + 6) % NL] * 0.8;
    if (c.passT > 0) { c.passT -= dt; tgt = c.passSide * 0.9; }
    else if (a && !a.pit && g < 48 && R.time > 4) {
      const attack = !neutral() && g < 32 && (c.pace > a.pace * 1.001 || c.slip > 0.3);
      if (attack) tgt = a.lat > 0.12 ? -0.85 : a.lat < -0.12 ? 0.85 : (line[(i + 25) % NL] >= 0 ? 0.85 : -0.85);   // Innenbahn der nächsten Kurve
      else tgt = a.lat * 0.85 + tgt * 0.15;   // im Windschatten auf derselben Linie
    }
    c.lat += clamp(tgt - c.lat, -0.85 * dt, 0.85 * dt);
  }

  // Zweikämpfe
  for (const c of onTrack) {
    const pc = mod(c.dist, L);
    let ahead = null, gap = 1e9;
    for (const o of onTrack) {
      if (o === c) continue;
      let g = mod(o.dist, L) - pc; if (g < 0) g += L;
      if (g < gap) { gap = g; ahead = o; }
    }
    if (ahead && gap < c.v * 1.2) ahead.chased = true;   // jemand sitzt ihm im Nacken
    c.gapT = ahead && c.dist - ahead.dist < L * 0.5 && ahead.dist - c.dist < L * 0.5 ? gap / Math.max(c.v, 10) : 99;
    c._ahead = ahead; c._gap = gap;
    // Mindestabstand: im Rennen ≈ 0,55 s (mind. 10 m), hinter Safety-Car/VSC rund 50 m wie im echten Rennen
    const minGap = neutral() ? 50 : Math.max(10, c.v * 0.55);
    if (!ahead || gap > minGap || c.v <= ahead.v) continue;
    if (neutral()) { c.v = ahead.v * (gap < minGap * 0.7 ? 0.85 : 1); continue; }
    if (c.isP && ahead.isP) {
      const o = R.order;
      if (o.type === 'swap' && ahead.d.id === o.yielder) {
        passVisual(c, ahead, gap); c.dist += gap + 2; ahead.yielding = false; o.type = 'hold';
        log('🔄 ' + lastName(ahead.d.name) + ' lässt ' + lastName(c.d.name) + ' vorbei', 'me');
        continue;
      }
      if (o.type !== 'free') { c.v = ahead.v * 0.999; continue; }
    }
    const lapping = c.dist - ahead.dist > L * 0.5;
    const zone = G.v[Math.floor(pc / L * G.v.length) % G.v.length] >= 0.75;
    // Windschatten macht auch gleich schnelle Autos zu Angreifern
    const effPace = c.pace * (1 + 0.002 * (c.slip || 0));
    if (c.cd > 0 || effPace <= ahead.pace || (!zone && !lapping)) { c.v = ahead.v * 0.999; continue; }
    let p = lapping ? 0.92 : clamp(0.02 + ((effPace - ahead.pace) / ahead.pace) * 7 * R.tr.ovt + 0.015 * (c.slip || 0), 0.015, 0.35);
    if (!lapping) p *= STYLE_ATT[c.style] * STYLE_DEF[ahead.style] * (c.trait === 'attack' ? 1.35 : c.trait === 'late' ? 1.2 : 1) * (ahead.trait === 'defend' ? 0.7 : 1);
    const blocking = ahead.block && !lapping;
    if (blocking) p *= 0.3;
    if (Math.random() < p) {
      passVisual(c, ahead, gap); c.dist += gap + 2;
      ahead.cd = Math.max(ahead.cd, 1.5);
      if (blocking && ahead.isP) log('⚠️ ' + lastName(c.d.name) + ' trotz Blockade vorbei', 'bad');
      else if (!lapping) onOvertake(c, ahead);
      if (!lapping) contact(c, ahead, false);
    } else {
      c.cd = lapping ? 2.5 : 4;
      c.v = ahead.v * 0.999;
      if (blocking) defendBlock(ahead, c);
      if (!lapping) contact(c, ahead, true);
    }
  }

  // Bewegung
  for (const c of active) {
    if (c.cd > 0) c.cd -= dt;
    if (c.pit) { pitMove(c, dt); continue; }
    if (c.stall > 0) { c.stall -= dt; continue; }
    const prevRel = relPos(c.dist);
    c.dist += c.v * dt;
    const frac = c.v * dt / L;
    c.wear = Math.min(1, c.wear + wearRate(c) * frac);
    c.fuel -= fuelRate(c) * frac;
    if (c.fuel <= 0) { c.fuel = 0; retire(c, 'Kein Sprit mehr'); continue; }
    const rel = relPos(c.dist);
    if (prevRel < -PIT_IN - 200 && rel >= -PIT_IN - 200) onDecision(c);
    if (c.plan && prevRel < -PIT_IN && rel >= -PIT_IN) {
      if (R.chequered || c.lap >= R.total - 1) c.plan = null; else enterPitLane(c);
    }
    secTick(c);
    if (c.dist >= (c.lap + 1) * L) crossLine(c);
  }
  if (R.cars.every(c => !running(c))) { R.done = true; log('🏁 Alle im Ziel', 'win'); }
}

// Teamorder: Windschatten und „vorbeilassen“
function teamOrders() {
  const R = race, o = R.order, p = pcs();
  p.forEach(c => { c.tow = false; c.yielding = false; });
  if (p.length < 2) return;
  const [a, b] = p;
  if (!running(a) || !running(b) || a.pit || b.pit) return;
  const front = a.dist > b.dist ? a : b, back = front === a ? b : a;
  if (front.dist - back.dist > R.L / 2) return;
  const gap = tgap(front, back);
  if (o.type === 'tow' && gap < 1.2) back.tow = true;
  if (o.type === 'swap') {
    if (back.d.id === o.yielder) { o.type = 'hold'; return; }   // ist schon hinten
    if (gap < 3 && !R.sc.active) front.yielding = true;
  }
}

// Ein Angriff wurde durch Blockieren abgewehrt – mit Risiko einer Strafe
function defendBlock(b, a) {
  b.blocks = (b.blocks || 0) + 1;
  if (b.isP && (b.blocks === 1 || b.blocks % 4 === 0)) log('🛡️ ' + lastName(b.d.name) + ' hält ' + lastName(a.d.name) + ' auf', 'good');
  if ((b.timePen || 0) < 10 && Math.random() < 0.02) {
    b.timePen = (b.timePen || 0) + 5;
    log('🚩 5 s Strafe: ' + lastName(b.d.name) + ' (Blockieren)', b.isP ? 'bad' : '');
  }
}
// Strafe für den Verursacher: 5 s / 10 s (beim nächsten Stopp oder am Ende) oder selten eine Durchfahrtsstrafe
function penalize(c, big) {
  if (!c || c.dnf || c.finished || race.chequered) return;
  if (Math.random() >= (big ? 0.5 : 0.2)) return;
  if (big && Math.random() < 0.35 && !c.dtPen) { c.dtPen = true; log('🚩 Durchfahrtsstrafe: ' + lastName(c.d.name), c.isP ? 'bad' : ''); return; }
  const sec = Math.random() < (big ? 0.6 : 0.25) ? 10 : 5;
  c.penPend = (c.penPend || 0) + sec;
  log('🚩 ' + sec + ' s Strafe: ' + lastName(c.d.name), c.isP ? 'bad' : '');
}
function contact(a, b, failed) {
  const R = race;
  let risk = 0.006 + (a.style === 'agg' ? 0.025 : 0) + (b.style === 'def' ? 0.015 : 0) + (b.style === 'agg' ? 0.01 : 0) + (failed ? 0.004 : 0) + (b.block ? 0.012 : 0);
  if (R.wet > 0.3) risk *= 1.5;
  if (Math.random() >= risk) return;
  const victim = Math.random() < 0.5 ? a : b;
  if (Math.random() < 0.06) {
    log('💥 Crash: ' + lastName(a.d.name) + ' / ' + lastName(b.d.name), a.isP || b.isP ? 'bad' : '');
    victim.crashed = true; victim.injury = Math.random() < 0.15 ? randi(1, 2) : 0;
    retire(victim, 'Kollision');
    penalize(Math.random() < 0.75 ? a : b, true);
    neutralize(0.6, 0.15);
    return;
  }
  const dmg = rand(0.2, 0.7);
  victim.dmg = Math.min(1.5, victim.dmg + dmg);
  penalize(Math.random() < 0.75 ? a : b, false);
  log('💥 Kontakt – Flügel bei ' + lastName(victim.d.name) + ' kaputt', a.isP || b.isP ? 'bad' : '');
  if (Math.random() < 0.15) {
    victim.stall += 8; victim.wear = Math.max(victim.wear, 0.95);
    if (!victim.plan) victim.plan = makePlan(victim, autoTyre(victim));
    log('💥 Reifenschaden: ' + lastName(victim.d.name), victim.isP ? 'bad' : '');
  }
}

function onOvertake(c, o) {
  race.overtakes++;
  if (c.isP) log('⬆️ ' + lastName(c.d.name) + ' überholt ' + lastName(o.d.name), 'good');
  else if (o.isP) log('⬇️ ' + lastName(c.d.name) + ' überholt ' + lastName(o.d.name), 'bad');
}
const neutral = () => race.sc.active || race.vsc.active;   // SC oder VSC: kein Überholen
function isLeader(c) { return !race.cars.some(o => o !== c && !o.dnf && o.dist > c.dist); }

// Überholen wird sichtbar: der Angreifer zieht seitlich vorbei, der Überholte weicht zur anderen Seite
function passVisual(c, ahead, gap) {
  c.visOff = (c.visOff || 0) - (gap + 2);
  c.passSide = Math.abs(c.lat) > 0.25 ? Math.sign(c.lat) : (ahead.lat >= 0 ? -1 : 1);
  c.passT = 2.2; ahead.passSide = -c.passSide; ahead.passT = 1.4;
}
/* ---------- Boxengasse ---------- */
function makePlan(c, tyre) { return { tyre, wing: c.wing, repair: c.dmg > 0.15 }; }
function autoTyre(c) { const id = idealFor(race.wet); return id === 'D' ? chooseDry(c, race.total - c.lap) : id; }
function enterPitLane(c) {
  c.pit = { ph: 'in', box: boxPos(c.team.id), t: 0, total: 0, v0: Math.max(PIT_V, c.v) }; c.pitSec = true;
  if (c.isP) log('🔧 ' + lastName(c.d.name) + ' kommt an die Box', 'me');
}
const boxBusy = c => race.cars.some(o => o !== c && o.team === c.team && o.pit && o.pit.ph === 'stop');
function pitMove(c, dt) {
  const p = c.pit, R = race;
  if (p.ph === 'in' || p.ph === 'out') {
    // sanft auf Tempolimit abbremsen (erste 90 m der Boxengasse)
    const r0 = relPos(c.dist) + PIT_IN;
    c.v = p.ph === 'in' && r0 < 90 ? Math.max(PIT_V, p.v0 - (r0 / 90) * (p.v0 - PIT_V)) : PIT_V;
    c.dist += c.v * dt;
    c.fuel -= fuelRate(c) * (PIT_V * dt / R.L) * 0.5;
    const rel = relPos(c.dist);
    if (p.ph === 'in' && rel >= p.box - (boxBusy(c) ? 12 : 0)) {
      if (boxBusy(c)) {
        p.ph = 'queue';
        if (c.isP) log('⏳ ' + lastName(c.d.name) + ' wartet – Box belegt', 'bad');
      } else { c.dist -= rel - p.box; startStop(c); }
    } else if (p.ph === 'out' && rel >= PIT_OUT) { c.pit = null; c.cd = 1; c.launch = race.time; }
  } else if (p.ph === 'queue') {
    c.v = 0;
    if (!boxBusy(c)) p.ph = 'in';
  } else {
    c.v = 0; p.t -= dt;
    if (p.t <= 0) { applyPlan(c); p.ph = 'out'; }
  }
  secTick(c);
  if (c.dist >= (c.lap + 1) * R.L) crossLine(c);
}
function startStop(c) {
  const pl = c.plan || { tyre: null, wing: c.wing, repair: false };
  let t = 2.45 + (70 - c.pitR + lvlOff() * 0.6) * 0.012 + rand(-0.35, 0.35);
  if (pl.wing !== c.wing) t += 0.6;
  if (pl.repair && c.dmg > 0) t += rand(5, 7.5);
  if (Math.random() < 0.1 - (c.pitR - lvlOff() * 0.6) * 0.0006) { t += rand(2.5, 7); if (c.isP) log('⚠️ Langsamer Stopp: ' + lastName(c.d.name), 'bad'); }
  if (c.penPend) { t += c.penPend; if (c.isP) log('⏱️ ' + lastName(c.d.name) + ' sitzt ' + c.penPend + ' s ab', 'bad'); c.penPend = 0; }
  c.pit.ph = 'stop'; c.pit.t = t; c.pit.total = t; c.stops++;
}
function applyPlan(c) {
  const pl = c.plan;
  if (pl) {
    if (pl.tyre) { (c.stints = c.stints || []).push({ t: c.tyre, n: c.lap - c.stintStart }); c.tyre = pl.tyre; c.wear = 0; c.used.add(pl.tyre); c.stintStart = c.lap; }
    c.wing = pl.wing;
    if (pl.repair) c.dmg = 0;
  }
  if (c.isP) log('✅ ' + lastName(c.d.name) + ': ' + fmtNum(c.pit.total, 1) + ' s' + (pl && pl.tyre ? ' – ' + TYRE[pl.tyre].name : ''), 'good');
  c.plan = null;
}
// geschätzter Zeitverlust für einen Stopp
function pitLossEst(c, pl) {
  const R = race, G = R.geo;
  const lane = (PIT_IN + PIT_OUT) / PIT_V;
  let seg = timeFrac(G, PIT_OUT / R.L) - timeFrac(G, -PIT_IN / R.L); if (seg < 0) seg += 1;
  let stop = 2.45 + (70 - c.pitR + lvlOff() * 0.6) * 0.012 + (pl.wing !== c.wing ? 0.6 : 0) + (pl.repair && c.dmg > 0 ? 6.2 : 0);
  let loss = lane - seg * R.tr.base + stop;
  if (R.sc.active) loss *= 0.55; else if (R.vsc.active) loss *= 0.65;
  return loss;
}
function rejoinEst(c, loss) {
  const my = tpos(c) - loss / race.tr.base;
  let p = 1, ahead = null, best = 1e9;
  for (const o of race.cars) {
    if (o === c || o.dnf) continue;
    const t = tpos(o);
    if (t > my) { p++; if (t - my < best) { best = t - my; ahead = o; } }
  }
  return { p, ahead };
}

// Sektorzeiten: lila = schnellste aller Fahrer, grün = persönliche Bestzeit, gelb = langsamer, grau = Boxenstopp/Startrunde
function secTick(c) {
  const R = race, L = R.L;
  for (let n = 0; n < 2; n++) {
    const k = c.secN || 0, rel = c.dist - c.lap * L;
    if (k >= 2 || rel < (k + 1) * L / 3) return;
    const tx = R.time - (c.v > 0 ? (rel - (k + 1) * L / 3) / c.v : 0);
    recSec(c, k, tx - (k ? c.secAt : c.lapStart), tx);
  }
}
function recSec(c, k, t, tx) {
  const R = race, dirty = c.pitSec || !!c.pit || neutral() || (c.lap === 0 && k === 0);
  if (!c.pit) c.pitSec = false;
  let cl = 'sx';
  if (!dirty) {
    if (t < c.sbest[k]) c.sbest[k] = t;
    if (t < R.sb[k]) R.sb[k] = t;
    cl = t <= R.sb[k] + 1e-9 ? 'sp' : t <= c.sbest[k] + 1e-9 ? 'sg' : 'sy';
  }
  c.cur[k] = t; c.curC[k] = cl; c.secAt = tx; c.secN = k + 1;
}
function crossLine(c) {
  const R = race;
  c.lap++;
  const tx = R.time - (c.v > 0 ? (c.dist - c.lap * R.L) / c.v : 0);
  const lt = tx - c.lapStart;
  if (c.secN === 2) recSec(c, 2, tx - c.secAt, tx);
  c.prev = c.cur; c.prevC = c.curC; c.cur = [null, null, null]; c.curC = []; c.secN = 0;
  c.lapStart = tx; c.last = lt;
  if (c.lap > 1 && (!c.best || lt < c.best)) c.best = lt;
  if (c.lap > 1 && !neutral() && !c.pit && lt < R.fastest.time) R.fastest = { time: lt, car: c };
  if (R.chequered || c.lap >= R.total) {
    if (!R.chequered) { R.chequered = true; log('🏁 ' + lastName(c.d.name) + ' gewinnt!', 'win'); }
    c.finished = true; c.finishTime = tx; c.dist = c.lap * R.L; c.v = 0; c.pit = null;
    return;
  }
  if (!neutral() && isLeader(c) && c.lap > 1 && Math.random() < 0.003) deployVSC('Trümmerteile auf der Strecke');
  if (R.sc.active && c.lap >= R.sc.endLap && isLeader(c)) { R.sc.active = false; log('🟢 Safety-Car rein – Rennen frei!', 'sc'); }
  if (c.dtPen && !c.pit && !neutral()) { c.dtPen = false; c.stall += rand(15, 18); log('🚩 ' + lastName(c.d.name) + ': Durchfahrt abgesessen', c.isP ? 'bad' : ''); }
  lapEvents(c);
  if (c.dnf) return;
  if (!c.isP || c.auto) { c.mode = aiMode(c); c.engine = aiEngine(c); }
  if (c.isP && c.lift && !c.liftWarned) { c.liftWarned = true; log('⛽ ' + lastName(c.d.name) + ': Sprit knapp – spart', 'bad'); }
  c.noise = lapNoise(c);
}
function onDecision(c) {
  if (c.isP && !c.auto) return;
  const R = race, remain = R.total - c.lap;
  const t = aiDecide(c);
  if (t) c.plan = makePlan(c, t);
  else if (c.dmg > 0.6 && remain >= 3 && !c.plan) c.plan = makePlan(c, isDry(c.tyre) ? chooseDry(c, remain) : c.tyre);
}

function lapEvents(c) {
  const R = race, w = R.wet, dry = isDry(c.tyre);
  if (!neutral() && !c.pit) {
    const off = lvlOff();   // Fehlerrisiko relativ zum Niveau der Liga
    let pErr = (0.003 + (100 - (c.d.cons - off)) * 0.0004) * (1.25 - (c.engR - off * 0.6) / 200);
    if (c.mode === 'push') pErr *= 1.15 + 0.6 * c.wear; else if (c.mode === 'save') pErr *= 0.6;
    if (c.trait === 'calm') pErr *= 0.6; else if (c.trait === 'hot') pErr *= 1.5; else if (c.trait === 'cool' && c.chased) pErr *= 0.4;
    pErr += dry ? w * w * 0.35 : w * 0.02;
    const worn = Math.max(0, c.wear - TYRE_CLIFF);   // je weiter über der Klippe, desto gefährlicher
    pErr += worn * worn * 0.7;
    // kleiner Rutscher: kostet etwas Zeit
    if (c.wear > 0.45 && Math.random() < (c.wear - 0.45) * 0.35 * (c.mode === 'push' ? 1.5 : 1)) {
      const sl = rand(0.4, 1.3); c.stall += sl;
      if (c.isP) log('〰️ ' + lastName(c.d.name) + ' rutscht (−' + fmtNum(sl, 1) + ' s)', 'bad');
    }
    if (Math.random() < pErr) {
      const crashP = (dry && w > 0.3 ? 0.3 : 0.1) + worn * 0.5;
      if (Math.random() < crashP) {
        c.crashed = true; c.injury = Math.random() < 0.2 ? randi(1, 2) : 0;
        retire(c, 'Unfall');
        neutralize(0.45, 0.15);
        return;
      }
      const loss = rand(2, 7);
      c.stall += loss; c.wear = Math.min(1, c.wear + 0.03);
      let txt = '🌀 ' + lastName(c.d.name) + ' Dreher (−' + fmtNum(loss, 1) + ' s)';
      if (Math.random() < 0.25) { c.dmg = Math.min(1.5, c.dmg + rand(0.15, 0.5)); txt += ' · Flügel kaputt'; }
      log(txt, c.isP ? 'bad' : '');
    }
  }
  if (isDry(c.tyre) && c.wear > 0.7 && !neutral() && Math.random() < (c.wear - 0.7) * 0.55) {
    if (Math.random() < 0.18) {   // Reifen platzt, Auto schwer beschädigt
      log('💥 Reifenplatzer: ' + lastName(c.d.name), c.isP ? 'bad' : '');
      retire(c, 'Reifenplatzer'); neutralize(0.15, 0.35); return;
    }
    c.stall += rand(9, 14); c.wear = 1; c.dmg = Math.min(1.5, c.dmg + rand(0.05, 0.3));
    if (!c.plan) c.plan = makePlan(c, autoTyre(c));
    log('💥 Reifenschaden: ' + lastName(c.d.name), c.isP ? 'bad' : '');
  }
  let pM = 0.0008 + (100 - (c.team.car.rel - lvlOff() * 0.5)) * 0.00005;
  if (c.isP && state.legacy && state.legacy.k === 'unrel') pM *= 1.6;
  if (c.engine === 'power') pM *= 1.7; else if (c.engine === 'save') pM *= 0.7;
  if (c.mode === 'push') pM *= 1.2;
  if (Math.random() < pM) {
    retire(c, pick(['Motorschaden', 'Getriebeschaden', 'Hydraulik', 'Elektrik', 'Überhitzung']));
    neutralize(0.03, 0.1);   // liegengebliebenes Auto: manchmal VSC
  }
}
function retire(c, why) {
  c.dnf = why; c.v = 0; c.pit = null; c.plan = null;
  log('❌ ' + lastName(c.d.name) + ' raus: ' + why, c.isP ? 'bad' : '');
}
function deploySC() {
  const R = race;
  if (R.sc.active || R.chequered) return;
  if (R.vsc.active) { R.vsc.active = false; }
  R.sc.active = true; R.sc.endLap = leaderLap() + randi(2, 3);
  log('🟡 SAFETY-CAR – Box-Chance!', 'sc');
}
function deployVSC(reason) {
  const R = race;
  if (R.sc.active || R.vsc.active || R.chequered) return;
  R.vsc.active = true; R.vsc.ending = false; R.vsc.until = R.time + rand(55, 130);
  log('🟨 VSC – Box-Chance!', 'sc');
}
// Nach einem Zwischenfall: Safety-Car (pSC), Virtual Safety Car (pVSC) oder weiterfahren
function neutralize(pSC, pVSC) {
  const r = Math.random();
  if (r < pSC) deploySC();
  else if (r < pSC + pVSC) deployVSC();
}
function vscTick() {
  const R = race;
  if (R.vsc.active) {
    if (!R.vsc.ending && R.time > R.vsc.until - 12) { R.vsc.ending = true; log('🟨 VSC endet gleich', 'sc'); }
    if (R.time > R.vsc.until) { R.vsc.active = false; log('🟢 VSC vorbei – Rennen frei!', 'sc'); }
  }
}

/* ---------- KI-Strategie ---------- */
function chooseDry(c, remain) {
  const base = tyreFactor(race.tr, c.d);
  const usedD = Array.from(c.used).filter(isDry);
  const needNew = !race.wasWet && usedD.length === 1;
  for (const k of ['S', 'M', 'H']) {
    if (needNew && usedD[0] === k) continue;
    if (TYRE[k].wear * base * remain <= TYRE_CLIFF + 0.1) return k;
  }
  return needNew && usedD[0] === 'H' ? 'M' : 'H';
}
function aiDecide(c) {
  const R = race, remain = R.total - c.lap - 1, w = R.wet + c.wetBias;
  if (remain < 1 || c.plan) return null;
  const dry = isDry(c.tyre), ideal = idealFor(w);
  if (ideal !== 'D' && dry) return (remain >= 2 || w > 0.45) ? ideal : null;
  if (ideal === 'W' && c.tyre === 'I' && remain >= 3) return 'W';
  if (ideal === 'I' && c.tyre === 'W' && w < 0.62 && remain >= 3) return 'I';
  if (ideal === 'D' && !dry && w < 0.2 && remain >= 2) return chooseDry(c, remain);
  if (dry) {
    if (c.wear >= c.wearLimit && remain >= 2) return chooseDry(c, remain);
    if (neutral() && c.wear > 0.4 && remain >= 5) return chooseDry(c, remain);
    if (!R.wasWet && dryUsed(c) < 2 && remain <= c.mandLap && remain >= 2) return chooseDry(c, remain);
  } else if (c.wear > 0.85 && remain >= 3) return c.tyre;
  return null;
}
function aiMode(c) {
  const remain = race.total - c.lap;
  if (neutral()) return 'normal';
  if (remain <= 4 && c.wear + remain * 0.1 < 0.75) return 'push';
  if (c.wear > c.wearLimit - 0.1 && remain > 3) return 'save';
  return 'normal';
}
function aiEngine(c) {
  const m = fuelMargin(c), remain = race.total - c.lap;
  if (m < -0.05) return 'save';
  if (m > 0.3 && remain <= 4) return 'power';
  return 'std';
}

function classify() {
  const fin = race.cars.filter(c => c.finished).sort((a, b) => (b.lap - a.lap) || ((a.finishTime + a.pen) - (b.finishTime + b.pen)));
  // (pen enthält Pflichtmischungs- und Zeitstrafen)
  const out = race.cars.filter(c => !c.finished).sort((a, b) => b.dist - a.dist);
  return fin.concat(out);
}

// Seltene, unvorhergesehene Ereignisse (im Schnitt etwa 2 pro Saison)
function randomEvent(notes) {
  if (window.__PITWALL_TEST) return;   // automatische Tests: keine Zufallsereignisse (Rennabsagen würden die Testabläufe stören)
  if (Math.random() >= 0.11) return;
  const pT = playerTeam(), nxt = state.calendar[state.round + 1], last = state.round + 1 >= state.calendar.length - 1;
  const myRace = raceSeats(state.teamId).filter(d => !d.injured);
  const EV = [
    [12, () => nxt && !last && !nxt.cancel, () => {
      const why = pick(['Unwetterwarnung – Sturm und Überschwemmungen', 'ein Erdbeben in der Region', 'Waldbrände in der Nähe der Strecke', 'eine Hitzewelle mit Stromausfällen', 'Streit um die Streckenlizenz']);
      nxt.cancel = why; return '⛈️ Das nächste Rennen in ' + TRACKS[nxt.track].name + ' wird abgesagt: ' + why + '.'; }],
    [22, () => myRace.length > 0 && reserveOf(state.teamId), () => { const d = pick(myRace); d.injured = 1; return '🤒 ' + d.name + ' ist krank und fällt fürs nächste Rennen aus – der Ersatz springt ein.'; }],
    [8, () => myRace.length > 0 && reserveOf(state.teamId), () => { const d = pick(myRace); d.injured = 2; return '🚑 ' + d.name + ' hat sich beim Training verletzt und fehlt zwei Rennen.'; }],
    [8, () => state.sponsors.length > 1, () => { const sp = pick(state.sponsors); state.sponsors = state.sponsors.filter(x => x !== sp); refreshSpOffers(); return '📉 Sponsor ' + sp.name + ' ist pleite – die Zahlungen fallen weg. Such dir im Büro Ersatz.'; }],
    [12, () => true, () => {
      if (state.projects.length) { const pr = pick(state.projects), w = randi(2, 3); pr.done += w; return '🔥 Brand in der Fabrik! ' + pr.name + ' verzögert sich um ' + w + ' Wochen.'; }
      const c = round01(Mx(0.4)); state.money -= c; return '🔥 Kleiner Brand in der Fabrik – Reparaturkosten ' + fmtMoney(c) + '.'; }],
    [10, () => true, () => { state.evStrike = true; return '✊ Die Boxencrew streikt teilweise – beim nächsten Rennen sind die Stopps langsamer.'; }],
    [12, () => nxt && !nxt.cancel, () => { nxt.heat = true; return '🌡️ Hitzewelle angekündigt: Beim nächsten Rennen verschleißen die Reifen deutlich schneller.'; }],
    [10, () => true, () => { const g = round01(Mx(rand(0.6, 1.5))); state.money += g; return '🎁 Ein reicher Fan spendet deinem Team ' + fmtMoney(g) + '!'; }],
    [7, () => true, () => { pT.rep = clamp(pT.rep - 3, 5, 99); state.board.conf = clamp(state.board.conf - 8, 0, 100); return '📰 Skandal-Schlagzeilen über dein Team – Ruf und Vertrauen des Vorstands leiden.'; }],
    [9, () => true, () => {
      const p = mkProspect(state.scouting.region, 90); p.pot = randi(92, 97); p.est = estRange(p.pot, 90); p.found = state.week; state.scouting.reports.unshift(p);
      return '💡 Ein ehemaliger Fahrer gibt dir einen Tipp: ' + p.name + ' (' + p.age + ') soll ein Ausnahmetalent sein – sieh dir die Scouting-Berichte an.'; }],
    [9, () => true, () => { const up = Math.random() < 0.5, v = round01(Mx(rand(0.2, 0.6))); state.money += up ? v : -v; return up ? '🧾 Steuerrückerstattung: +' + fmtMoney(v) + '.' : '🧾 Steuernachzahlung: −' + fmtMoney(v) + '.'; }],
    [6, () => !isWorks(pT), () => { const sup = pT.eng.sup; state.teams.forEach(t => { if (t.eng && t.eng.sup === sup && !isWorks(t)) t.car.engine = Math.max(30, t.car.engine - 1.5); }); return '🔧 Rückruf bei ' + makerName(sup) + ': ein Bauteil muss entschärft werden – alle Kundenmotoren verlieren etwas Leistung.'; }],
  ].filter(e => e[1]());
  if (!EV.length) return;
  let r = Math.random() * EV.reduce((a, e) => a + e[0], 0), ev = EV[0];
  for (const e of EV) { r -= e[0]; if (r <= 0) { ev = e; break; } }
  const txt = ev[2]();
  notes.push(txt); pushNews(txt);
}
function finishRace() {
  const R = race, tr = R.tr, pT = playerTeam();
  R.cars.forEach(c => { c.pen = ((!R.wasWet && c.finished && dryUsed(c) < 2) ? 20 : 0) + (c.timePen || 0) + (c.penPend || 0) + (c.dtPen ? 20 : 0); });
  const cls = classify();
  let teamPts = 0;
  cls.forEach((c, i) => {
    const p = (!c.dnf && i < POINTS.length) ? POINTS[i] : 0;
    c.ptsWon = p; c.d.pts += p; c.team.pts += p; c.d.starts = (c.d.starts || 0) + 1;
    if (i === 0 && !c.dnf) c.d.wins++;
    if (i < 3 && !c.dnf) c.d.podiums = (c.d.podiums || 0) + 1;
    if (c.team.id === pT.id) teamPts += p;
  });
  const crashes = R.cars.filter(c => c.isP && c.crashed).length;
  const dmgCost = R.cars.filter(c => c.isP && !c.crashed && c.dmg > 0).length;
  const lines = [...raceFinance(cls), ['Preisgeld (' + teamPts + ' Pkt.)', round01(teamPts * PRIZE_PT * M * eco() * RF)]];
  const plc = cls.map((c, i) => c.team.id === pT.id && !c.dnf ? i + 1 : 0).filter(p => p > POINTS.length);
  if (plc.length) lines.push(['Platzierungsgeld (' + plc.map(p => 'P' + p).join(', ') + ')', round01(plc.reduce((a, p) => a + placeMoney(p, cls.length), 0))]);
  lines.push(['Gehälter', -round01(payroll() / RACES)], ['Betriebskosten', -round01(Mx(0.6) * RF)]);
  if (facUpkeep()) lines.push(['Unterhalt Infrastruktur', -facUpkeep()]);
  if (juniors().length) lines.push(['Jugendakademie', -round01(juniors().length * Mx(0.1) * RF)]);
  if (crashes) lines.push(['Unfallreparaturen', -crashes * Mx(0.5)]);
  if (dmgCost) lines.push(['Ersatzteile', -dmgCost * Mx(0.15)]);
  const net = lines.reduce((s, l) => s + l[1], 0);
  state.money += net;

  // Verletzungen, Erfahrung
  const notes = [];
  const raced = new Set(R.cars.map(c => c.d.id));
  state.drivers.forEach(d => {
    if (d.injured > 0) d.injured--;
    if (d.role === 'reserve' && !raced.has(d.id) && d.pace < d.pot) d.pace = Math.min(d.pot, d.pace + 0.2 * RF);
    else if (raced.has(d.id) && d.age <= 24 && d.pace < d.pot) d.pace = Math.min(d.pot, d.pace + 0.12 * RF);
  });
  R.cars.forEach(c => {
    if (c.injury > 0) {
      c.d.injured = c.injury;
      if (c.team.id === pT.id) notes.push('🚑 ' + c.d.name + ' hat sich verletzt und fällt ' + (c.injury === 1 ? 'ein Rennen' : c.injury + ' Rennen') + ' aus. Der Ersatzfahrer springt ein.');
    }
    if (c.isP && c.d.role === 'reserve') notes.push('🎓 Ersatzfahrer ' + c.d.name + ' hat wertvolle Rennerfahrung gesammelt.');
  });

  academyTick();
  loaned().forEach(d => {
    const ran = raced.has(d.id), k = (ran ? 0.06 : 0.04) * RF;
    d.pace = Math.min(d.pot, d.pace + Math.max(0, d.pot - d.pace) * k + rand(0, 0.3));
    d.cons = Math.min(95, d.cons + rand(0.2, ran ? 0.9 : 0.5)); d.tyre = Math.min(95, d.tyre + rand(0.2, ran ? 0.7 : 0.4));
    const c = ran && R.cars.find(c => c.d.id === d.id);
    if (c && c.ptsWon) notes.push('🔁 Leihfahrer ' + d.name + ' holt ' + c.ptsWon + (c.ptsWon === 1 ? ' Punkt' : ' Punkte') + ' für ' + c.team.name + '!');
  });
  state.drivers.filter(d => d.role === 'junior' && d.teamId && d.teamId !== pT.id).forEach(j => {
    j.pace = Math.min(j.pot, j.pace + Math.max(0, j.pot - j.pace) * academySpeed(3) * RF);
    j.cons = Math.min(95, j.cons + rand(0.1, 0.6)); j.tyre = Math.min(95, j.tyre + rand(0.1, 0.5));
  });

  updateMood(cls);
  // Leute anderer Teams: Stimmung schwankt mit den Ergebnissen ihres Teams
  const exp2 = id => 2 * carRank(id) - 0.5;
  state.drivers.concat(state.staff).forEach(x => {
    if (!x.teamId || x.teamId === state.teamId || x.retired || (x.role !== 'race' && x.role !== 'reserve' && !isStaff(x))) return;
    const mine = cls.filter(c => c.team.id === x.teamId), sc = mine.length ? mine.reduce((a, c) => a + (c.dnf ? -0.4 : clamp((exp2(x.teamId) - (cls.indexOf(c) + 1)) / 6, -1, 1)), 0) / mine.length : 0;
    x.mood = clamp(moodOf(x) + sc * 4 + rand(-3, 3) + (60 - moodOf(x)) * 0.05, 0, 100);
  });
  // Mitarbeiter sammeln Erfahrung
  const ptsOf = {}; cls.forEach(c => { ptsOf[c.team.id] = (ptsOf[c.team.id] || 0) + (c.ptsWon || 0); });
  const up = [], down = [];
  state.staff.filter(x => x.teamId && !x.retired).forEach(x => {
    let perf = Math.min(1, (ptsOf[x.teamId] || 0) / 25);
    if (x.role === 'eng') { const d = raceSeats(x.teamId).find(d => (d.seat || 0) === (x.slot || 0)); const c = d && R.cars.find(c => c.d.id === d.id); if (c) perf = Math.min(1, (c.ptsWon || 0) / 15); }
    const ch = staffRaceDev(x, perf);
    if (x.teamId === pT.id && ch) (ch > 0 ? up : down).push(x);
  });
  up.forEach(x => notes.push('📈 ' + staffTitle(x) + ' ' + x.name + ' hat dazugelernt – Rating jetzt ' + x.rating + '.'));
  down.forEach(x => notes.push('📉 ' + staffTitle(x) + ' ' + x.name + ' (' + x.age + ') baut ab – Rating jetzt ' + x.rating + '.'));

  // KI-Teams entwickeln ihre Autos weiter
  const engGain = {};
  if (state.makers) Object.keys(state.makers).forEach(k => { const m = state.makers[k], b = m.eng; m.eng = Math.min(99, m.eng + rand(0, 1.3) * 0.5); engGain[k] = m.eng - b; });
  state.teams.slice().sort((a, b) => (isWorks(b) ? 1 : 0) - (isWorks(a) ? 1 : 0)).forEach(t => {
    if (t.id === pT.id) return;
    // KI-Entwicklung im Rahmen des Budgets: reiche Teams schneller, arme langsamer (≈ +3 bis +7 pro Bereich und Saison)
    const fc = t.fac || facOf(t), f = 0.6 * Math.pow(t.sponsor / (7 * M * eco() * RF), 1.3) * (0.85 + 0.05 * (fc.factory + fc.wind) / 2);
    ['aero', 'engine', 'chassis'].forEach(a => {
      const before = t.car[a];
      t.car[a] = Math.min(99, before + rand(0, 1.3) * f);
      if (a === 'engine') { if (isWorks(t)) engGain[t.id] = t.car.engine - before; else t.car.engine = Math.max(before, Math.min(t.car.engine, engCap(t))); }
    });
    t.car.rel = Math.min(99, t.car.rel + rand(0, 0.8));
  });
  if (!isWorks(pT) && pT.eng.partner && engGain[pT.eng.sup]) pT.car.engine = Math.max(pT.car.engine, Math.min(engCap(pT), pT.car.engine + engGain[pT.eng.sup] * 0.5));
  mgmtAfterRace(cls, notes);
  state.evStrike = false;
  randomEvent(notes);

  const win = cls[0];
  const rows = cls.map((c, i) => {
    let gap;
    if (c.dnf) gap = 'DNF · ' + c.dnf;
    else if (i === 0) gap = fmtRaceTime(c.finishTime + c.pen);
    else if (c.lap < win.lap) gap = '+' + (win.lap - c.lap) + (win.lap - c.lap === 1 ? ' Runde' : ' Runden');
    else gap = '+' + fmtNum((c.finishTime + c.pen) - (win.finishTime + win.pen), 3) + ' s';
    return { id: c.d.id, pos: i + 1, gap, pts: c.ptsWon, pen: c.pen, tyres: Array.from(c.used).join(' '), stops: c.stops, isP: c.isP, grid: c.grid };
  });
  const cal = state.calendar[state.round];
  cal.result = rows.map(r => r.id); cal.winner = win.dnf ? null : win.d.id;
  const fl = R.fastest.car ? { id: R.fastest.car.d.id, time: R.fastest.time } : null;
  state.lastReport = { track: tr.name, round: state.round + 1, rows: rows.filter(r => r.pos <= 3 || r.isP), net };
  state.round++;
  state.weekend = null;
  save();
  ui.result = { track: tr.name, rows, lines, net, fastest: fl, wasWet: R.wasWet, notes };
  stopRace();
  show('result');
}

/* =========================================================
   RENN-ANSICHT
   ========================================================= */
let raceView = null;

function fitRect(geo, x0, y0, w, h, pad) {
  // Hochformat-Bildschirm, breite Strecke? Dann um 90° drehen – die Strecke wird deutlich größer
  const sr = Math.min((w - 2 * pad) / geo.h, (h - 2 * pad) / geo.w);
  if (sr > Math.min((w - 2 * pad) / geo.w, (h - 2 * pad) / geo.h) * 1.12) {
    const cx = geo.minX + geo.w / 2, cy = geo.minY + geo.h / 2, X = x0 + w / 2, Y = y0 + h / 2;
    return { s: sr, rot: true, map: p => [X - (p[1] - cy) * sr, Y + (p[0] - cx) * sr] };
  }
  const s = Math.min((w - 2 * pad) / geo.w, (h - 2 * pad) / geo.h);
  const ox = x0 + (w - geo.w * s) / 2 - geo.minX * s, oy = y0 + (h - geo.h * s) / 2 - geo.minY * s;
  return { s, map: p => [ox + p[0] * s, oy + p[1] * s] };
}
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
// Freie Kamera: mit dem Finger verschieben, mit zwei Fingern (oder ＋/－) zoomen, doppelt tippen = zurücksetzen.
// Beim Verfolgen bleibt der Fahrer im Bild – man schaut nur aus einem anderen Winkel.
const CAMV = { z: 1, hw: 200, hh: 150, follow: false };
const camFree = () => (ui.camFree = ui.camFree || { dx: 0, dy: 0, zm: 1 });
function camClamp() {
  const G = camFree();
  G.zm = clamp(G.zm, 0.7, 4);
  if (CAMV.follow) {   // beim Verfolgen: der Fahrer bleibt im Bild
    const r = Math.min(CAMV.hw, CAMV.hh) * 0.8 / Math.max(0.5, CAMV.z), d = Math.hypot(G.dx, G.dy);
    if (d > r) { G.dx *= r / d; G.dy *= r / d; }
  } else {
    const lim = f => f * 1.2 / Math.max(0.5, CAMV.z);
    G.dx = clamp(G.dx, -lim(CAMV.hw), lim(CAMV.hw)); G.dy = clamp(G.dy, -lim(CAMV.hh), lim(CAMV.hh));
  }
}
// ⟲ setzt alles zurück; beim Fahrerwechsel bleiben Neigung, Drehung und Verfolger-Modus erhalten
function camReset(keepView) { const o = camFree(); ui.camFree = keepView ? { dx: 0, dy: 0, zm: 1, tilt: o.tilt || 0, rot: o.rot || 0, chase: !!o.chase } : { dx: 0, dy: 0, zm: 1, tilt: 0, rot: 0, chase: false }; }
const TILTS = [0, 0.6, 0.95];   // senkrecht · schräg · flach (Bogenmaß)
const wrapAng = a => Math.atan2(Math.sin(a), Math.cos(a));
// Kamera anwenden: Mittelpunkt, Neigung (Strecke wird gestaucht), Drehung, Zoom, Blickpunkt
function camApply(ctx, cx, cy, z, x, y) {
  const G = camFree(), t = G.tilt || 0, r = G.rot || 0;
  ctx.translate(cx, cy + (t ? CAMV.hh * 0.15 * Math.sin(t) : 0));
  if (t) ctx.scale(1, Math.cos(t));
  if (r) ctx.rotate(r);
  ctx.scale(z, z); ctx.translate(-x, -y);
}
// Verfolger-Modus: Kamera dreht sich so, dass der Fahrer immer nach oben fährt
function camChase(heading) {
  const G = camFree(); if (!G.chase || heading == null) return;
  G.rot = (G.rot || 0) + wrapAng(-Math.PI / 2 - heading - (G.rot || 0)) * 0.06;
}
// Text aufrecht in Bildschirm-Koordinaten (bleibt lesbar, egal wie die Kamera gedreht oder gekippt ist)
function uprightText(ctx, dpr, txt, x, y, dx, dy, px, fill, align) {
  const pt = ctx.getTransform().transformPoint(new DOMPoint(x, y));
  ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = '700 ' + px + 'px system-ui, sans-serif'; ctx.textAlign = align || 'left';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(txt, pt.x / dpr + dx, pt.y / dpr + dy);
  ctx.fillStyle = fill || '#fff'; ctx.fillText(txt, pt.x / dpr + dx, pt.y / dpr + dy);
  ctx.restore();
  return [pt.x / dpr, pt.y / dpr];
}
function camBtns() { const G = camFree(); document.querySelectorAll('[data-act="camtilt"]').forEach(b => b.classList.toggle('on', !!G.tilt)); document.querySelectorAll('[data-act="camchase"]').forEach(b => b.classList.toggle('on', !!G.chase)); }
// Kamera nur per Finger bzw. Maus:
//  1 Finger / linke Maustaste ziehen  → um den Punkt kreisen (links/rechts) und kippen (hoch/runter)
//  2 Finger ziehen / rechte Maustaste → verschieben ·  2 Finger auseinander/zusammen, Mausrad → zoomen
//  doppelt tippen → zurück zur Standardansicht
function attachCamGestures(cv) {
  const pts = new Map(); let lastDist = 0, lastAng = 0, lastMid = null, moved = 0, lastTap = 0;
  const two = () => { const a = [...pts.values()]; return { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), ang: Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x), mx: (a[0].x + a[1].x) / 2, my: (a[0].y + a[1].y) / 2 }; };
  const pan = (G, mx, my) => {   // Bildschirm-Verschiebung in Strecken-Koordinaten umrechnen (Drehung und Neigung beachten)
    const r = -((G.rot || 0) + (CAMV.rot0 || 0)), sy = my / Math.cos(G.tilt || 0);
    G.dx -= (mx * Math.cos(r) - sy * Math.sin(r)) / CAMV.z; G.dy -= (mx * Math.sin(r) + sy * Math.cos(r)) / CAMV.z;
  };
  cv.style.touchAction = 'none';
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    try { cv.setPointerCapture(e.pointerId); } catch (er) { /* egal */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, btn: e.button, mouse: e.pointerType === 'mouse' }); moved = 0;
    if (pts.size === 2) { const t = two(); lastDist = t.d; lastAng = t.ang; lastMid = [t.mx, t.my]; }
  });
  cv.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const G = camFree(), mx = e.clientX - p.x, my = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) {
      moved += Math.abs(mx) + Math.abs(my);
      if (p.mouse && (p.btn === 2 || p.btn === 1 || e.shiftKey)) pan(G, mx, my);
      else { G.rot = (G.rot || 0) + mx * 0.008; G.tilt = clamp((G.tilt || 0) - my * 0.006, 0, 1.0); G.chase = false; }
    } else if (pts.size === 2) {
      const t = two();
      if (lastDist) {
        G.zm *= t.d / lastDist;
        const da = wrapAng(t.ang - lastAng); if (Math.abs(da) > 0.002) G.rot = (G.rot || 0) + da;
        if (lastMid) pan(G, t.mx - lastMid[0], t.my - lastMid[1]);
      }
      lastDist = t.d; lastAng = t.ang; lastMid = [t.mx, t.my]; moved = 99;
    }
    camClamp();
  });
  const up = e => {
    pts.delete(e.pointerId); lastDist = 0; lastMid = null;
    if (e.type === 'pointerup' && moved < 6) { const now = performance.now(); if (now - lastTap < 320) camReset(); lastTap = now; }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); camFree().zm *= e.deltaY < 0 ? 1.12 : 0.89; camClamp(); }, { passive: false });
}
function setupRaceView() {
  const cv = $('#trackCv');
  raceView = { cv, ctx: cv.getContext('2d'), geo: trackGeo(race.tr), raf: 0, lastT: performance.now(), uiT: 1, cam: null };
  if (!cv.dataset.cam) { cv.dataset.cam = '1'; attachCamGestures(cv); }
  raceView.cv3 = $('#track3d');
  if (use3D() && raceView.cv3) { const v = raceView; loadThree().then(() => { if (raceView === v && !v.r3) { try { build3D(v); } catch (e) { ui.view3d = false; v.cv3.classList.add('hidden'); } } }).catch(() => { ui.view3d = false; if (v.cv3) v.cv3.classList.add('hidden'); }); }
  resizeRace();
  buildCtrl();
  updateRaceUI();
  raceView.raf = requestAnimationFrame(frame);
}
/* =========================================================
   3D-ANSICHT (three.js) – nur Darstellung, die Simulation bleibt gleich
   ========================================================= */
let THREE_LOADING = null;
// nur EINMAL prüfen – jede Prüfung öffnet eine Grafik-Verbindung, und Browser erlauben nur etwa 16 gleichzeitig
let HAS3D = null;
const has3D = () => {
  if (HAS3D !== null) return HAS3D;
  try { const c = document.createElement('canvas'), gl = window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')); HAS3D = !!gl; const ext = gl && gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) { HAS3D = false; }
  return HAS3D;
};
function loadThree() {
  if (window.THREE) return Promise.resolve();
  if (THREE_LOADING) return THREE_LOADING;
  THREE_LOADING = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'lib/three.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  return THREE_LOADING;
}
const use3D = () => ui.view3d !== false && has3D();
const R3W = { track: 1.7, edge: 2.35, kerb: 0.55, pitOff: 5, pitW: 0.7, lat: 1.0 };   // Maße in Strecken-Einheiten
// Innen-Normale in Strecken-Koordinaten
function geoNormal(geo, i) {
  const N = geo.pts.length, a = geo.pts[(i - 2 + N) % N], b = geo.pts[(i + 2) % N], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return geo.cw ? [-dy / l, dx / l] : [dy / l, -dx / l];
}
// Band entlang einer Punktfolge (offA..offB = seitlicher Abstand zur Mittellinie), optional mit Farben je Abschnitt
function ribbonGeo(pts, norms, offA, offB, y, colors, uvLen) {
  const pos = [], col = [], uv = [], n = pts.length;
  let dist = 0;
  for (let k = 0; k < n - 1; k++) {
    const seg = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]), v0 = dist / (uvLen || 1), v1 = (dist + seg) / (uvLen || 1); dist += seg;
    if (uvLen) uv.push(0, v0, 1, v0, 0, v1, 1, v0, 1, v1, 0, v1);
    const p = pts[k], q = pts[k + 1], np = norms[k], nq = norms[k + 1];
    const a1 = [p[0] + np[0] * offA, p[1] + np[1] * offA], b1 = [p[0] + np[0] * offB, p[1] + np[1] * offB];
    const a2 = [q[0] + nq[0] * offA, q[1] + nq[1] * offA], b2 = [q[0] + nq[0] * offB, q[1] + nq[1] * offB];
    pos.push(a1[0], y, a1[1], b1[0], y, b1[1], a2[0], y, a2[1], b1[0], y, b1[1], b2[0], y, b2[1], a2[0], y, a2[1]);
    if (colors) { const c = colors(k); for (let t = 0; t < 6; t++) col.push(c[0], c[1], c[2]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (uvLen) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// Viele Einzelteile zu EINER Geometrie mit Farben pro Ecke zusammenfügen – ein Zeichenbefehl statt vieler
function mergeGeos(parts) {
  const pos = [], nor = [], col = [];
  parts.forEach(([g, c]) => {
    const ng = g.index ? g.toNonIndexed() : g, p = ng.attributes.position.array, n = ng.attributes.normal ? ng.attributes.normal.array : null, cc = ng.attributes.color ? ng.attributes.color.array : null;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n ? n[i] : (i % 3 === 1 ? 1 : 0)); }
    if (cc) for (let i = 0; i < cc.length; i++) col.push(cc[i]);
    else { const k = new THREE.Color(c); for (let i = 0; i < p.length / 3; i++) col.push(k.r, k.g, k.b); }
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
const VCOL_MAT = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
// Autos als Punkte (runde Scheiben in Teamfarbe) – eigene Autos mit weißem Ring
function mkCarMesh(color, big) {
  const parts = [], r = big ? 0.5 : 0.42;
  const disc = (rad, h, y, c) => { const g = new THREE.CylinderGeometry(rad, rad, h, 24); g.translate(0, y, 0); parts.push([g, c]); };
  const sh = new THREE.CircleGeometry(r * 1.15, 20); sh.rotateX(-Math.PI / 2); sh.translate(0.08, 0.13, 0.08); parts.push([sh, 0x16181c]);   // Schatten
  if (big) disc(r + 0.13, 0.2, 0.24, 0xffffff);          // weißer Ring
  else disc(r + 0.06, 0.2, 0.24, 0x101114);              // dunkler Rand
  disc(r, 0.24, 0.27, color);                            // Scheibe in Teamfarbe
  const top = new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.02, 20); top.translate(0, 0.4, 0); parts.push([top, new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35)]);   // heller Glanzpunkt
  return new THREE.Mesh(mergeGeos(parts), VCOL_MAT());
}
// Kleine selbst gemalte Texturen (kein Bild-Download nötig)
function canvasTex(w, h, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); t.anisotropy = 4;
  return t;
}
function noiseFill(g, w, h, base, cols, n, size) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; const s = size * (0.5 + Math.random()); g.fillRect(Math.random() * w, Math.random() * h, s, s); }
}
// Senkrechte Wand entlang einer Linie (Reifenstapel/Leitplanke), Farben je Abschnitt
function wallGeo(pts, norms, off, h, colors) {
  const pos = [], col = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const p = pts[k], q = pts[k + 1], a = [p[0] + norms[k][0] * off, p[1] + norms[k][1] * off], b = [q[0] + norms[k + 1][0] * off, q[1] + norms[k + 1][1] * off];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 4) continue;   // Sprünge (Lücken) auslassen
    pos.push(a[0], 0, a[1], b[0], 0, b[1], a[0], h, a[1], b[0], 0, b[1], b[0], h, b[1], a[0], h, a[1]);
    const c = colors(k); for (let t = 0; t < 6; t++) col.push(c[0], c[1], c[2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
// Ebenen-Höhen: klar getrennt, damit nichts flimmert
const Y3 = { edge: 0.02, gravel: 0.035, pit: 0.05, asphalt: 0.06, line: 0.085, kerb: 0.09, start: 0.1 };
function build3D(v) {
  const geo = v.geo, N = geo.pts.length, th = geo.theme;
  const dpr = window.devicePixelRatio || 1;
  const renderer = new THREE.WebGLRenderer({ canvas: v.cv3, antialias: dpr < 2, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(1.5, dpr));
  // Geht die Verbindung zur Grafikkarte verloren: sofort 2D zeigen, 3D später neu aufbauen
  if (!v.cv3.dataset.lostHook) {
    v.cv3.dataset.lostHook = '1';
    v.cv3.addEventListener('webglcontextlost', e => { e.preventDefault(); if (raceView && raceView.cv3 === v.cv3) { raceView.r3 = null; raceView.cv3.classList.add('hidden'); } });
    v.cv3.addEventListener('webglcontextrestored', () => { if (raceView && raceView.cv3 === v.cv3 && use3D() && !raceView.r3) { try { build3D(raceView); raceView.cv3.classList.remove('hidden'); } catch (e) { /* bleibt 2D */ } } });
  }
  const rnd = seedRng(geo.seed + '|3d');
  const scene = new THREE.Scene();
  // Himmel mit Verlauf, Nebel in Horizontfarbe
  const horizon = th === 'desert' ? '#e8d9b8' : '#cfe3f2', top = th === 'desert' ? '#6fa6d6' : '#4f8fd0';
  scene.background = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.75, horizon); gr.addColorStop(1, horizon); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.background.wrapS = scene.background.wrapT = THREE.ClampToEdgeWrapping;
  scene.fog = new THREE.Fog(horizon, 160, 420);
  scene.add(new THREE.HemisphereLight(0xdff0ff, th === 'desert' ? 0x8a7350 : 0x40632f, 0.95));
  const sun = new THREE.DirectionalLight(0xfff0d8, 0.85); sun.position.set(60, 90, 30); scene.add(sun);
  const cx = geo.minX + geo.w / 2, cz = geo.minY + geo.h / 2;
  // Boden: gemähter Rasen / Wüstensand / Stadt
  const groundTex = th === 'desert'
    ? canvasTex(256, 256, (g, w, h) => noiseFill(g, w, h, '#c9ab74', ['#bd9d64', '#d4b884', '#c2a26a'], 900, 4), 70, 70)
    : th === 'city'
      ? canvasTex(256, 256, (g, w, h) => { noiseFill(g, w, h, '#53794a', ['#4b7043', '#5b8350', '#476a40'], 700, 3); }, 70, 70)
      : canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#4f8a43' : '#47803d'; g.fillRect(0, i * h / 8, w, h / 8); } for (let i = 0; i < 1400; i++) { g.fillStyle = ['#3f7436', '#5a9a4c', '#44803a'][i % 3]; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 45, 45);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ map: groundTex }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(cx, 0, cz); scene.add(ground);
  // Strecke: dunkler Rand, Asphalt mit Körnung, weiße Begrenzungslinien
  const pts = geo.pts.concat([geo.pts[0]]), norms = pts.map((_, k) => geoNormal(geo, k % N));
  scene.add(new THREE.Mesh(ribbonGeo(pts, norms, -R3W.edge - 0.25, R3W.edge + 0.25, Y3.edge), new THREE.MeshLambertMaterial({ color: 0x3a3d44 })));
  const asphaltTex = canvasTex(128, 128, (g, w, h) => noiseFill(g, w, h, '#5a5f69', ['#50555e', '#666b75', '#4b5059', '#6d727c'], 2600, 2));
  const asphalt = new THREE.MeshLambertMaterial({ map: asphaltTex, color: 0xffffff });
  scene.add(new THREE.Mesh(ribbonGeo(pts, norms, -R3W.track, R3W.track, Y3.asphalt, null, 3), asphalt));
  const lineMat = new THREE.MeshLambertMaterial({ color: 0xf2f2f2 });
  scene.add(new THREE.Mesh(ribbonGeo(pts, norms, -R3W.track + 0.05, -R3W.track + 0.2, Y3.line), lineMat));
  scene.add(new THREE.Mesh(ribbonGeo(pts, norms, R3W.track - 0.2, R3W.track - 0.05, Y3.line), lineMat));
  // Randsteine rot/weiß + Kiesbett außen in den Kurven
  const kerbCol = k => (k % 2 ? [0.86, 0.13, 0.13] : [0.96, 0.96, 0.96]);
  let run = []; const kerbParts = [], gravelParts = [];
  const flush = () => {
    if (run.length > 1) {
      const p2 = run.map(i => geo.pts[i % N]), n2 = run.map(i => geoNormal(geo, i % N));
      [[-R3W.edge, -R3W.track], [R3W.track, R3W.edge]].forEach(([a, b]) => kerbParts.push([ribbonGeo(p2, n2, a, b, Y3.kerb, kerbCol), 0xffffff]));
      [[-R3W.edge - 2.6, -R3W.edge - 0.25], [R3W.edge + 0.25, R3W.edge + 2.6]].forEach(([a, b]) => gravelParts.push([ribbonGeo(p2, n2, a, b, Y3.gravel), 0xd8c49a]));
    }
    run = [];
  };
  for (let k = 0; k <= N; k++) { if (geo.kerb[k % N]) run.push(k); else flush(); }
  flush();
  if (kerbParts.length) scene.add(new THREE.Mesh(mergeGeos(kerbParts), VCOL_MAT()));
  if (gravelParts.length) scene.add(new THREE.Mesh(mergeGeos(gravelParts), VCOL_MAT()));
  // Start/Ziel: Schachbrett
  const chk = canvasTex(64, 16, (g, w, h) => { for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 8, y * 8, 8, 8); } });
  scene.add(new THREE.Mesh(ribbonGeo([geo.pts[0], geoPoint(geo, 0.004)], [geoNormal(geo, 0), geoNormal(geo, 0)], -R3W.track, R3W.track, Y3.start, null, 100), new THREE.MeshLambertMaterial({ map: chk })));
  // Boxengasse
  const k0 = Math.round(-PIT_IN / TRACK_L * N), k1 = Math.round(PIT_OUT / TRACK_L * N), pp = [], pn = [], pitIdx = new Set();
  for (let k = k0; k <= k1; k++) {
    const i = mod(k, N), m = k / N * TRACK_L, nn = geoNormal(geo, i), o = R3W.pitOff * clamp(Math.min((m + PIT_IN) / 60, (PIT_OUT - m) / 60), 0, 1);
    pp.push([geo.pts[i][0] + nn[0] * o, geo.pts[i][1] + nn[1] * o]); pn.push(nn); pitIdx.add(i);
  }
  scene.add(new THREE.Mesh(ribbonGeo(pp, pn, -R3W.pitW, R3W.pitW, Y3.pit, null, 3), new THREE.MeshLambertMaterial({ map: asphaltTex, color: 0xcfd3da })));
  // Begrenzung: rot-weiße Reifenstapel/Leitplanken entlang der Strecke (innen an der Boxengasse offen)
  const barrierCol = k => (Math.floor(k / 2) % 2 ? [0.82, 0.16, 0.16] : [0.93, 0.93, 0.93]);
  const wallIdx = [...Array(N + 1).keys()], startGap = Math.round(N * 0.05), outerIdx = wallIdx.filter(k => k > startGap && k < N - startGap);   // an Start/Ziel steht die Tribüne
  scene.add(new THREE.Mesh(wallGeo(outerIdx.map(k => geo.pts[k % N]), outerIdx.map(k => geoNormal(geo, k % N)), -(R3W.edge + 3.2), 0.45, barrierCol), VCOL_MAT()));
  const innerRun = wallIdx.filter(k => !pitIdx.has(k % N) && !pitIdx.has((k + 3) % N) && !pitIdx.has((k - 3 + N) % N));
  const segs = []; let cur = [];
  innerRun.forEach((k, j) => { if (j && k !== innerRun[j - 1] + 1) { segs.push(cur); cur = []; } cur.push(k); }); segs.push(cur);
  segs.filter(sg => sg.length > 2).forEach(sg => scene.add(new THREE.Mesh(wallGeo(sg.map(k => geo.pts[k % N]), sg.map(k => geoNormal(geo, k % N)), R3W.edge + 3.2, 0.45, barrierCol), VCOL_MAT())));
  // Boxen: offene Garagen (Boden, Rück- und Seitenwände, Dach, Team-Schild), Haltefelder auf der Gasse, Boxenmauer
  const garParts = [];
  const part = (w, h, d, lx, ly, lz, ang, ox, oz, col) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(lx, ly, lz); g.rotateY(ang); g.translate(ox, 0, oz); garParts.push([g, col]); };
  state.teams.forEach(t => {
    const i = Math.floor(mod(boxPos(t.id), TRACK_L) / TRACK_L * N) % N, nn = geoNormal(geo, i), p = geo.pts[i], ang = -Math.atan2(nn[1], nn[0]);
    const tc = new THREE.Color(t.color), mine = t.id === state.teamId;
    const gx = p[0] + nn[0] * (R3W.pitOff + 1.75), gz = p[1] + nn[1] * (R3W.pitOff + 1.75);   // lokale x-Achse zeigt von der Gasse weg
    part(2.0, 0.06, 1.8, 0, 0.03, 0, ang, gx, gz, 0x2a2d33);            // Boden
    part(0.12, 1.35, 1.8, 0.95, 0.675, 0, ang, gx, gz, 0xe4e6ea);       // Rückwand
    part(0.03, 0.7, 1.3, 0.88, 0.75, 0, ang, gx, gz, tc);               // Team-Wand innen
    part(2.0, 1.35, 0.1, 0, 0.675, 0.88, ang, gx, gz, 0xd2d5da);        // Seitenwände
    part(2.0, 1.35, 0.1, 0, 0.675, -0.88, ang, gx, gz, 0xd2d5da);
    part(2.15, 0.14, 1.95, 0, 1.42, 0, ang, gx, gz, 0xbfc3ca);          // Dach
    part(0.12, 0.34, 1.95, -1.02, 1.22, 0, ang, gx, gz, tc);            // Team-Schild über der Einfahrt
    part(0.5, 0.5, 0.35, 0.55, 0.25, 0.55, ang, gx, gz, mine ? 0x444b55 : 0x3a3f47);   // Werkzeugwagen
    part(0.5, 0.35, 0.35, 0.55, 0.18, -0.55, ang, gx, gz, 0x111318);    // Reifenstapel
    // Haltefeld auf der Boxengasse in Teamfarbe mit weißem Rand
    const bx = p[0] + nn[0] * R3W.pitOff, bz = p[1] + nn[1] * R3W.pitOff;
    part(1.25, 0.012, 1.8, 0, Y3.pit + 0.012, 0, ang, bx, bz, 0xf0f0f0);
    part(1.05, 0.014, 1.6, 0, Y3.pit + 0.016, 0, ang, bx, bz, tc.clone().multiplyScalar(0.8));
  });
  // Boxengebäude dahinter (eine lange Front mit Glasband)
  const pbIdx = [];
  for (let k = k0; k <= k1; k++) { const m = k / N * TRACK_L; if (m > -PIT_IN + 70 && m < PIT_OUT - 70) pbIdx.push(mod(k, N)); }
  if (pbIdx.length > 2) {
    const ptsB = pbIdx.map(i => geo.pts[i]), nB = pbIdx.map(i => geoNormal(geo, i));
    const off = R3W.pitOff + 2.75 + 0.9;
    for (let k = 0; k < ptsB.length - 1; k += 2) {
      const a = ptsB[k], b = ptsB[Math.min(k + 2, ptsB.length - 1)], na = nB[k], len = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.05, ang = -Math.atan2(na[1], na[0]);
      const mx = (a[0] + b[0]) / 2 + na[0] * off, mz = (a[1] + b[1]) / 2 + na[1] * off;
      part(1.8, 2.6, len, 0, 1.3, 0, ang, mx, mz, 0xd9dce1);
      part(1.82, 0.5, len, 0, 2.05, 0, ang, mx, mz, 0x2f4f6c);
    }
  }
  scene.add(new THREE.Mesh(mergeGeos(garParts), VCOL_MAT()));
  // Boxenmauer zwischen Strecke und Gasse + weiße Linie am Rand der Gasse
  const pwIdx = [];
  for (let k = k0; k <= k1; k++) { const m = k / N * TRACK_L; if (m > -PIT_IN + 55 && m < PIT_OUT - 55) pwIdx.push(mod(k, N)); }
  if (pwIdx.length > 2) {
    scene.add(new THREE.Mesh(wallGeo(pwIdx.map(i => geo.pts[i]), pwIdx.map(i => geoNormal(geo, i)), R3W.pitOff - R3W.pitW - 0.35, 0.55, k => [0.82, 0.83, 0.86]), VCOL_MAT()));
    scene.add(new THREE.Mesh(ribbonGeo(pwIdx.map(i => geo.pts[i]), pwIdx.map(i => geoNormal(geo, i)), R3W.pitOff - R3W.pitW, R3W.pitOff - R3W.pitW + 0.08, Y3.pit + 0.02), new THREE.MeshLambertMaterial({ color: 0xf2f2f2 })));
  }
  // Umgebung
  const trees = [], palms = [], bldParts = [], lakeParts = [], shoreParts = [], sandParts = [], standParts = [];
  const BLD = [0xd9d4c7, 0xbfc6cf, 0xc9a98a, 0x9aa7b3, 0xe3dccd, 0xa89f94];
  decorItems(geo).forEach(it => {
    if (it.t === 'lake') {
      const g = new THREE.CircleGeometry(it.r, 28); g.rotateX(-Math.PI / 2); g.scale(1, 1, it.e); g.rotateY(-it.rot); g.translate(it.x, 0.03, it.y); lakeParts.push([g, 0x2f78ad]);
      const s = new THREE.CircleGeometry(it.r + 0.7, 28); s.rotateX(-Math.PI / 2); s.scale(1, 1, (it.r * it.e + 0.7) / (it.r + 0.7)); s.rotateY(-it.rot); s.translate(it.x, 0.015, it.y); shoreParts.push([s, 0xd9c79c]);
    } else if (it.t === 'sand') { const g = new THREE.CircleGeometry(it.r, 20); g.rotateX(-Math.PI / 2); g.scale(1, 1, 0.55); g.translate(it.x, 0.02, it.y); sandParts.push([g, 0xd8bd88]); }
    else if (it.t === 'bld') {
      const w = it.r * 1.6, d = w * it.h + 0.6, h = 1.4 + it.r * it.h * 2.4, c = BLD[Math.floor(rnd() * BLD.length)];
      const g = new THREE.BoxGeometry(w, h, d); g.translate(it.x, h / 2, it.y); bldParts.push([g, c]);
      const r = new THREE.BoxGeometry(w + 0.2, 0.18, d + 0.2); r.translate(it.x, h + 0.09, it.y); bldParts.push([r, 0x5b4d45]);
      for (let f = 0; f < Math.floor(h / 1.1); f++) { const win = new THREE.BoxGeometry(w + 0.02, 0.22, d + 0.02); win.translate(it.x, 0.75 + f * 1.1, it.y); bldParts.push([win, 0x3c5670]); }
    } else if (it.t === 'tree') trees.push(it);
    else if (it.t === 'palm') palms.push(it);
    else if (it.t === 'stand') {
      // Tribüne: Stufen mit buntem Publikum und Dach
      const ang = -Math.atan2(it.uy, it.ux), bx = it.x + it.ux * it.len / 2, bz = it.y + it.uy * it.len / 2, nx = -it.uy, nz = it.ux;
      for (let st = 0; st < 4; st++) {
        const g = new THREE.BoxGeometry(it.len, 0.45 + st * 0.45, 0.6); g.rotateY(ang); g.translate(bx + nx * (st * 0.6 - 0.9), (0.45 + st * 0.45) / 2, bz + nz * (st * 0.6 - 0.9)); standParts.push([g, 0x9aa1ab]);
        for (let p = 0; p < it.len * 3; p++) { const fan = new THREE.BoxGeometry(0.22, 0.25, 0.22), along = (p / (it.len * 3) - 0.5) * it.len * 0.95; fan.translate(bx + it.ux * along + nx * (st * 0.6 - 0.9), 0.45 + st * 0.45 + 0.12, bz + it.uy * along + nz * (st * 0.6 - 0.9)); standParts.push([fan, ['#e53935', '#fdd835', '#1e88e5', '#ffffff', '#43a047', '#fb8c00'][Math.floor(rnd() * 6)]]); }
      }
      const roof = new THREE.BoxGeometry(it.len + 0.4, 0.12, 2.8); roof.rotateY(ang); roof.translate(bx + nx * 0.1, 2.9, bz + nz * 0.1); standParts.push([roof, 0xeeeeee]);
    }
  });
  [[lakeParts, 0], [shoreParts, 0], [sandParts, 0], [bldParts, 0], [standParts, 0]].forEach(([l]) => { if (l.length) scene.add(new THREE.Mesh(mergeGeos(l), VCOL_MAT())); });
  // Bäume in verschiedenen Grüntönen
  const inst = (list, geom, mat, sy, yOff, colors) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geom, mat, list.length), M = new THREE.Matrix4(), C = new THREE.Color();
    list.forEach((it, k) => { const s = it.r * 0.75; M.makeScale(s, s * sy, s); M.setPosition(it.x, yOff * s * sy, it.y); im.setMatrixAt(k, M); if (colors) { C.set(colors[Math.floor(rnd() * colors.length)]); im.setColorAt(k, C); } });
    scene.add(im);
  };
  inst(trees, new THREE.ConeGeometry(1, 2.4, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }), 1, 1.45, ['#2d6a34', '#3b7d3a', '#255c2d', '#4a8a3c', '#2f7040']);
  inst(trees, new THREE.CylinderGeometry(0.16, 0.22, 1.0, 6), new THREE.MeshLambertMaterial({ color: 0x6b4a2b }), 1, 0.5);
  inst(palms, new THREE.SphereGeometry(1, 9, 6), new THREE.MeshLambertMaterial({ color: 0xffffff }), 0.5, 4.4, ['#3f8045', '#4e9150', '#367a3d']);
  inst(palms, new THREE.CylinderGeometry(0.11, 0.16, 2.2, 6), new THREE.MeshLambertMaterial({ color: 0x8a6a3e }), 1, 1.1);
  // Autos
  const cars = new Map();
  race.cars.forEach(c => { const m = mkCarMesh(c.team.color, c.isP); scene.add(m); cars.set(c, m); });
  const sc = mkCarMesh('#ffb300', false); sc.visible = false; scene.add(sc);
  scene.traverse(o => { if (o.isMesh && o.material) o.material.side = THREE.DoubleSide; });
  const camera = new THREE.PerspectiveCamera(45, 1, 0.3, 900);
  const portrait = v.cv3.clientHeight > v.cv3.clientWidth - (v.tw || 0);
  let perim = 0; for (let k = 0; k < N; k++) { const a = geo.pts[k], b = geo.pts[(k + 1) % N]; perim += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  v.r3 = { renderer, scene, camera, cars, sc, asphalt, uPerM: perim / TRACK_L, center: [cx, cz], size: Math.max(geo.w, geo.h), tgt: null, rot0: portrait && geo.w > geo.h * 1.1 ? Math.PI / 2 : 0 };
  resize3D(v);
}
function resize3D(v) {
  if (!v.r3) return;
  const W = v.cv3.clientWidth, H = v.cv3.clientHeight;
  v.r3.renderer.setSize(W, H, false); v.r3.camera.aspect = W / Math.max(1, H);
  // Bildmitte in den freien Bereich rechts vom Zeitenturm schieben
  const tw = v.tw || 0; if (tw) v.r3.camera.setViewOffset(W, H, -tw / 2, 0, W, H); else v.r3.camera.clearViewOffset();
  v.r3.camera.updateProjectionMatrix();
}
function dispose3D(v) { if (v && v.r3) { const r = v.r3.renderer; v.r3 = null; try { r.dispose(); r.forceContextLoss(); } catch (e) { /* egal */ } } }
// Position eines Autos in Strecken-Koordinaten (inkl. seitlicher Lage und Boxengasse)
function carPose3D(c, extra) {
  const geo = raceView.geo, L = race.L, N = geo.pts.length, d = c.dist + (c.visOff || 0) + (extra || 0), f = mod(d, L) / L;
  const p = geoPoint(geo, f), q = geoPoint(geo, f + 0.0015), nn = geoNormal(geo, Math.floor(f * N) % N);
  let off = c.pit ? 0 : -(c.lat || 0) * R3W.lat;
  if (c.pit) { const rel = relPos(d); off = R3W.pitOff * clamp(Math.min((rel + PIT_IN) / 60, (PIT_OUT - rel) / 60), 0, 1); }
  return { x: p[0] + nn[0] * off, z: p[1] + nn[1] * off, a: Math.atan2(q[1] - p[1], q[0] - p[0]) };
}
function render3D() {
  const v = raceView, R3 = v.r3, R = race, { camera } = R3, G = camFree();
  R3.asphalt.color.set(mixColor('#ffffff', '#7d93b5', clamp(R.wet, 0, 1)));
  const fc = ui.follow >= 0 ? pcs()[ui.follow] : null;
  // Nur fürs Bild: berührt ein Auto seinen Vordermann in derselben Spur, wird es weich ein Stück zurückgesetzt
  const carLenM = 1.05 / R3.uPerM, carW = 0.85;   // Durchmesser eines Punkts im Bild + kleiner Abstand
  const list = R.cars.filter(c => !c.dnf && !c.pit).map(c => ({ c, s: mod(c.dist + (c.visOff || 0), R.L), lat: -(c.lat || 0) * R3W.lat })).sort((a, b) => b.s - a.s);
  for (let i = 1; i < list.length; i++) {
    const b = list[i];
    for (let j = i - 1; j >= 0 && list[j].s - b.s < carLenM * 1.2; j--) {
      const a = list[j];
      if (Math.abs(a.lat - b.lat) < carW && a.s - b.s < carLenM) b.s = a.s - carLenM;
    }
  }
  const want = new Map(list.map(x => [x.c, x.s - mod(x.c.dist + (x.c.visOff || 0), R.L)]));
  for (const [c, m] of R3.cars) {
    const tgt = want.get(c) || 0;
    c._sep = (c._sep || 0) + (tgt - (c._sep || 0)) * 0.25;
    if (Math.abs(c._sep) < 0.01) c._sep = 0;
    const ps = carPose3D(c, c._sep); m.position.set(ps.x, 0, ps.z); m.rotation.y = -ps.a; m.visible = !c.dnf || c.isP;
  }
  if (R.sc.active) { let lead = null; for (const c of R.cars) if (running(c) && !c.pit && (!lead || c.dist > lead.dist)) lead = c; if (lead) { const ps = carPose3D(Object.assign({}, lead, { dist: lead.dist + 80, lat: 0, visOff: 0 })); R3.sc.position.set(ps.x, 0, ps.z); R3.sc.rotation.y = -ps.a; R3.sc.visible = true; } } else R3.sc.visible = false;
  // Kamera: Übersicht oder Fahrer folgen · 1 Finger kreist/kippt, 2 Finger verschieben/zoomen
  let tx, tz, dist;
  if (fc && running(fc)) { const ps = carPose3D(fc); tx = ps.x; tz = ps.z; dist = 16 / G.zm; }
  else {
    // ganze Strecke in den freien Bereich einpassen (breite Strecken im Hochformat um 90° gedreht – wie in 2D)
    const geo = v.geo, visW = Math.max(60, v.cv3.clientWidth - v.tw), visH = Math.max(60, v.cv3.clientHeight - 38);
    const ex = R3.rot0 ? geo.h : geo.w, ey = R3.rot0 ? geo.w : geo.h, t2 = 2 * Math.tan(camera.fov * Math.PI / 360);
    tx = R3.center[0]; tz = R3.center[1]; dist = Math.max(ex * visH / visW, ey) / t2 * 1.12 / G.zm;
  }
  tx += G.dx; tz += G.dy;
  if (!R3.tgt) R3.tgt = { x: tx, z: tz }; else { R3.tgt.x += (tx - R3.tgt.x) * 0.25; R3.tgt.z += (tz - R3.tgt.z) * 0.25; }
  const polar = 0.06 + (G.tilt || 0) * 1.2, az = (G.rot || 0) + R3.rot0;
  camera.position.set(R3.tgt.x + Math.sin(polar) * Math.sin(az) * dist, Math.cos(polar) * dist, R3.tgt.z + Math.sin(polar) * Math.cos(az) * dist);
  camera.up.set(-Math.sin(az), 0, -Math.cos(az)).normalize().lerp(new THREE.Vector3(0, 1, 0), polar > 0.25 ? 1 : polar / 0.25);
  camera.lookAt(R3.tgt.x, 0, R3.tgt.z);
  const near = clamp(dist * 0.03, 0.25, 6), far = dist * 4 + 420;
  if (Math.abs(camera.near - near) > 0.01 || Math.abs(camera.far - far) > 1) { camera.near = near; camera.far = far; camera.updateProjectionMatrix(); }
  // Pixel pro Strecken-Einheit am Zielpunkt – fürs Verschieben mit den Fingern
  const H = v.cv3.clientHeight || 300;
  Object.assign(CAMV, { z: H / (2 * dist * Math.tan(camera.fov * Math.PI / 360)), hw: v.cv3.clientWidth / 2, hh: H / 2, follow: !!(fc && running(fc)), rot0: R3.rot0 });
  R3.renderer.render(R3.scene, camera);
}
// Namen über den Autos (aufrecht, auf der 2D-Ebene darüber)
function draw3DLabels() {
  const v = raceView, { ctx, dpr, W, H } = v, R3 = v.r3, cam = R3.camera, labels = [];
  const zoomed = CAMV.z > 6;
  let pIdx = 0;
  for (const [c, m] of R3.cars) {
    if (!running(c) && !c.isP) continue;
    if (!c.isP && !zoomed) continue;
    const p = new THREE.Vector3(m.position.x, 1.1, m.position.z).project(cam);
    if (p.z > 1) continue;
    const sx = (p.x + 1) / 2 * W, sy = (1 - p.y) / 2 * (v.cv3.clientHeight || H);
    if (sx < v.tw + 4 || sx > W - 40 || sy < 0 || sy > H) continue;
    if (!c.isP && labels.some(q => Math.abs(q[0] - sx) < 24 && Math.abs(q[1] - sy) < 11)) continue;
    labels.push([sx, sy]);
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = '700 ' + (c.isP ? 11 : 9) + 'px system-ui, sans-serif'; ctx.textAlign = 'center';
    const yy = sy - (c.isP ? (pIdx++ === 0 ? 8 : 20) : 6);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(c.d.short, sx, yy);
    ctx.fillStyle = c.isP ? '#fff' : '#cfd3db'; ctx.fillText(c.d.short, sx, yy);
    ctx.restore();
  }
}

function drawRain(ctx, dpr, W, H, R) {
  // Regen: Tropfen je nach Stärke, Strecke dunkler
  const rainNow = rainAt(R.plan || [], Math.max(0, leaderLap()));
  if (rainNow > 0.02 || R.wet > 0.25) {
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = 'rgba(12,22,40,' + (0.08 + 0.2 * Math.max(rainNow, R.wet * 0.5)) + ')'; ctx.fillRect(0, 0, W, H);
    if (rainNow > 0.02) {
      const n = Math.round(30 + 260 * rainNow);
      ctx.strokeStyle = 'rgba(175,205,255,' + (0.25 + 0.35 * rainNow) + ')'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < n; i++) { const x = Math.random() * (W + 20), y = Math.random() * H, l = 5 + rainNow * 7; ctx.moveTo(x, y); ctx.lineTo(x - l * 0.35, y + l); }
      ctx.stroke();
    }
    ctx.restore();
  }
}
function stopRace() {
  if (raceView) { cancelAnimationFrame(raceView.raf); dispose3D(raceView); }
  raceView = null;
  closeSheet(true);
}
function resizeRace() {
  if (!raceView) return;
  const { cv, geo } = raceView, dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth, H = cv.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const tw = ui.tower ? Math.min(142, Math.round(W * 0.37)) : 0;   // gleich wie .tower im CSS
  Object.assign(raceView, { dpr, W, H, tw });
  raceView.fit = fitRect(geo, tw, 0, W - tw, H - 38, 12);
  raceView.gfx = buildTrackGfx(geo, raceView.fit, true);
  const tower = $('#tower'); if (tower) tower.classList.toggle('hidden', !ui.tower);
  const tk = $('#ticker'); if (tk) tk.style.left = tw + 'px';
  resize3D(raceView);   // nach der Turmbreite – die 3D-Bildmitte hängt davon ab
}
window.addEventListener('resize', () => { resizeRace(); if (ui.screen === 'quali') setupQualiView(); if (ui.screen === 'hq' && ui.tab === 'home' && state) drawMini('miniCv', curTrack()); });

function updateLights() {
  const el = $('#lights'); if (!el) return;
  const Lt = race.lights;
  if (!Lt) { el.classList.add('hidden'); return; }
  const on = Lt.t >= Lt.out ? 0 : Math.min(5, Math.floor(Lt.t / 0.8));
  el.classList.remove('hidden'); el.classList.toggle('go', Lt.t >= Lt.out);
  if (raceView) el.style.left = (raceView.tw + (raceView.W - raceView.tw) / 2) + 'px';   // mittig über der Strecke, nicht über dem Zeitenturm
  el.querySelectorAll('i').forEach((x, k) => x.classList.toggle('on', k < on));
}
function frame(t) {
  if (!raceView || ui.screen !== 'race') return;
  const realDt = Math.min(0.1, Math.max(0, (t - raceView.lastT) / 1000));
  raceView.lastT = t;
  const Lt = race.lights;
  if (Lt && !race.paused) {   // Startampel: 5 rote Lichter, dann "Lights out"
    Lt.t += realDt; updateLights();
    if (Lt.t >= Lt.out + 0.9) { race.lights = null; updateLights(); }
  }
  if (!race.paused && !race.done && !(Lt && Lt.t < Lt.out)) {
    let simDt = realDt * SPEEDS[race.speedIdx];
    while (simDt > 1e-6 && !race.done) { const h = Math.min(0.1, simDt); step(h); simDt -= h; }
  }
  drawRace();
  raceView.uiT += realDt;
  if (raceView.uiT > 0.2) { raceView.uiT = 0; updateRaceUI(); }
  raceView.raf = requestAnimationFrame(frame);
}

// Position + Fahrtrichtung eines Autos auf dem Bildschirm (inkl. Boxengasse)
function poseAt(dist, inPit) {
  const { geo, fit } = raceView, L = race.L, N = geo.pts.length;
  const f = mod(dist, L) / L;
  const p = fit.map(geoPoint(geo, f)), q = fit.map(geoPoint(geo, f + 0.0015));
  let x = p[0], y = p[1];
  if (inPit) {
    const rel = relPos(dist);
    const off = 13 * clamp(Math.min((rel + PIT_IN) / 60, (PIT_OUT - rel) / 60), 0, 1);
    const n = innerNormal(geo, fit, Math.floor(f * N) % N);
    x += n[0] * off; y += n[1] * off;
  }
  return { x, y, a: Math.atan2(q[1] - p[1], q[0] - p[0]) };
}

function drawRace() {
  const v = raceView, { ctx, dpr, W, H, fit, gfx, geo } = v, R = race, N = geo.pts.length;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (v.r3 && use3D()) { render3D(); draw3DLabels(); drawRain(ctx, dpr, W, H, R); return; }

  // Kamera (Fahrer verfolgen)
  let z = 1;
  const fc = ui.follow >= 0 ? pcs()[ui.follow] : null;
  if (fc && running(fc)) {
    const pose = poseAt(fc.dist + (fc.visOff || 0), !!fc.pit);
    if (!v.cam) v.cam = { x: pose.x, y: pose.y };
    v.cam.x += (pose.x - v.cam.x) * 0.3; v.cam.y += (pose.y - v.cam.y) * 0.3;
    const G = camFree(); z = 2.2 * G.zm;
    Object.assign(CAMV, { z, hw: (W - v.tw) / 2, hh: (H - 38) / 2, follow: true, rot0: 0 });
    camChase(pose.a);
    camApply(ctx, v.tw + (W - v.tw) / 2, (H - 38) / 2, z, v.cam.x + G.dx, v.cam.y + G.dy);
  } else {
    v.cam = null;
    const G = camFree(), cx = v.tw + (W - v.tw) / 2, cy = (H - 38) / 2; z = G.zm;
    Object.assign(CAMV, { z, hw: (W - v.tw) / 2, hh: (H - 38) / 2, follow: false, rot0: 0 });
    if (z !== 1 || G.dx || G.dy || G.tilt || G.rot) camApply(ctx, cx, cy, z, cx + G.dx, cy + G.dy);
  }

  drawTrackBase(ctx, geo, fit, gfx, R.wet, true);

  // Boxen der Teams
  state.teams.forEach(t => {
    const i = Math.floor(mod(boxPos(t.id), R.L) / R.L * N) % N;
    const q = fit.map(geo.pts[i]), n = innerNormal(geo, fit, i);
    ctx.fillStyle = t.color; ctx.globalAlpha = t.id === state.teamId ? 1 : 0.5;
    ctx.fillRect(q[0] + n[0] * 20 - 2.5, q[1] + n[1] * 20 - 2.5, 5, 5);
  });
  ctx.globalAlpha = 1;

  // Autos – dicht hintereinander fahrende Autos leicht versetzt (wie im Zweikampf)
  const cars = R.cars.filter(running), LATW = 3.6, wetSpray = R.wet > 0.3, labels = [];
  let pIdx = 0;
  cars.filter(c => c.isP).forEach(c => { const ps = poseAt(c.dist + (c.visOff || 0), !!c.pit); labels.push([ps.x + 8 / (z > 1 ? z : 1), ps.y]); });
  for (const pass of [false, true]) {
    for (const c of cars) {
      if (c.isP !== pass) continue;
      const ps = poseAt(c.dist + (c.visOff || 0), !!c.pit), s = c.isP ? 1.3 : 1, lo = c.pit ? 0 : (c.lat || 0) * LATW;
      if (lo) { ps.x += -Math.sin(ps.a) * lo; ps.y += Math.cos(ps.a) * lo; }
      if (wetSpray && !c.pit && c.v > 20) {   // Gischt bei Nässe
        const l = (5 + R.wet * 9) * Math.min(1, c.v / 60);
        ctx.strokeStyle = 'rgba(210,225,245,' + (0.12 + 0.22 * R.wet) + ')'; ctx.lineWidth = 3.2 * s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ps.x - Math.cos(ps.a) * 3, ps.y - Math.sin(ps.a) * 3); ctx.lineTo(ps.x - Math.cos(ps.a) * (3 + l), ps.y - Math.sin(ps.a) * (3 + l)); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(ps.x + 0.7, ps.y + 1.1, 3.3 * s, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill();   // Schatten
      if (c.isP) { ctx.beginPath(); ctx.arc(ps.x, ps.y, 3.3 * s + 2.6, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill(); }
      if (c.slip > 0.15) {
        ctx.save(); ctx.translate(ps.x, ps.y); ctx.rotate(ps.a);
        ctx.strokeStyle = 'rgba(200,230,255,' + (0.25 + 0.45 * c.slip) + ')'; ctx.lineWidth = 1;
        ctx.beginPath();
        for (const o of [-2, 2]) { ctx.moveTo(-5 * s, o * s); ctx.lineTo((-5 - 9 * c.slip) * s, o * s); }
        ctx.stroke(); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(ps.x, ps.y, 3.3 * s, 0, Math.PI * 2);
      ctx.fillStyle = c.team.color; ctx.fill();
      ctx.lineWidth = c.isP ? 1.8 : 1; ctx.strokeStyle = c.isP ? '#fff' : 'rgba(0,0,0,.9)'; ctx.stroke();
      // Namen aufrecht in Bildschirm-Koordinaten – auch bei gedrehter oder gekippter Kamera lesbar
      const sp = ctx.getTransform().transformPoint(new DOMPoint(ps.x, ps.y)), lx = sp.x / dpr + 8, ly = sp.y / dpr + (c.isP ? 0 : -6);
      const free = c.isP || !labels.some(q => Math.abs(q[0] - lx) < 24 && Math.abs(q[1] - ly) < 11);
      if ((c.isP || z > 1) && free && lx - 8 > v.tw && lx < W - 40) {
        labels.push([lx, ly]);
        uprightText(ctx, dpr, c.d.short, ps.x, ps.y, 8, c.isP ? (pIdx++ === 0 ? -9 : 18) : -6, c.isP ? 11 : 9, c.isP ? '#fff' : '#cfd3db');
      }
    }
  }
  drawRain(ctx, dpr, W, H, R);
  // Safety-Car
  if (R.sc.active) {
    let lead = null;
    for (const c of cars) if (!c.pit && (!lead || c.dist > lead.dist)) lead = c;
    if (lead) {
      const ps = poseAt(lead.dist + 80, false);
      ctx.save(); ctx.translate(ps.x, ps.y); ctx.rotate(ps.a);
      roundRectPath(ctx, -6, -3, 12, 6, 2); ctx.fillStyle = '#ffb300'; ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    }
  }
}

function liveForecast() {
  const lead = leaderLap();
  for (const e of race.plan) {
    if (lead < e.s && e.s - lead <= 4) return 'Regen in ~' + (e.s - lead) + ' Rd.';
    if (lead >= e.s && lead < e.e && e.e - lead <= 2) return 'Regen lässt nach';
  }
  return '';
}
function orderText() {
  const o = race.order;
  if (o.type === 'hold') return 'Positionen halten';
  if (o.type === 'tow') return 'Zusammenarbeit';
  if (o.type === 'swap') return lastName(drv(o.yielder).name) + ' lässt vorbei';
  return 'Freies Rennen';
}
function statusText(c) {
  const R = race;
  if (c.dnf) return '❌ ' + c.dnf;
  if (c.finished) return '🏁 Im Ziel';
  if (c.pit) {
    if (c.pit.ph === 'stop') return '🔧 Stopp … ' + fmtNum(Math.max(0, c.pit.t), 1) + ' s';
    if (c.pit.ph === 'queue') return '⏳ Wartet auf die Box';
    return '🚧 Boxengasse · 80 km/h';
  }
  if (c.plan) {
    const rel = relPos(c.dist), passed = rel > -PIT_IN && rel < PIT_OUT;
    return '🔧 Box ' + (passed ? 'nächste Runde' : 'in ' + fmtNum(mod(-PIT_IN - rel, R.L) / 1000, 1) + ' km') + (c.plan.tyre ? ' → ' + TYRE[c.plan.tyre].name : '');
  }
  if (c.mode === 'push' && c.wear > 0.75) return '⚠️ Attacke auf alten Reifen!';
  if (isDry(c.tyre) && c.wear > TYRE_CLIFF + 0.03 && !neutral()) return '🔻 Reifen am Ende: −' + fmtNum(tyreLoss(c.wear) - tyreLoss(TYRE_CLIFF), 1) + ' s/Rd';
  if (c.lift) return '⛽ Sprit knapp – spart';
  if (c.yielding) return '🔄 Lässt Teamkollegen vorbei';
  if (c.tow) return '🌀 Windschatten vom Kollegen';
  if (c.slip > 0.3) return '💨 Im Windschatten';
  if (c.dirty > 0.4) return '🌪️ Verwirbelte Luft';
  if (c.block) return c.chased ? '🛡️ Hält Hintermann auf' + (c.timePen ? ' · ' + c.timePen + ' s Strafe' : '') : '🛡️ Blockade – niemand dahinter';
  if (c.dtPen) return '🚩 Durchfahrtsstrafe – nächste Runde';
  if (c.penPend) return '🚩 ' + c.penPend + ' s Strafe offen';
  if (c.timePen) return '🚩 ' + c.timePen + ' s Zeitstrafe';
  if (c.auto) return '🤖 KI-Strategie aktiv';
  if (!neutral() && c.gapT > 2.5) return '🟢 Freie Fahrt – volles Tempo';
  const parts = [];
  if (c.engine !== 'std') parts.push('Motor: ' + ENGINE[c.engine]);
  if (c.style !== 'normal') parts.push(STYLE[c.style]);
  return parts.join(' · ');
}

function buildCtrl() {
  const el = $('#ctrl'), p = pcs();
  el.innerHTML = `<button class="orderbtn" data-act="orders">📻 Teamorder: <b id="ordTxt"></b> ▾</button>
  <div class="dpanels">${p.map((c, i) => `
    <div class="dp" id="card${i}" style="--tc:${c.team.color}">
      <div class="dp-h"><span class="dpos" id="cp${i}">P–</span><span class="dname">${esc(lastName(c.d.name))}</span><button class="fo" data-act="follow" data-i="${i}" id="cfo${i}" title="Kamera folgt">🎥</button></div>
      <div class="dp-g" id="cg${i}"></div>
      <div class="dp-sec" id="csec${i}"></div>
      <div class="dp-t"><span class="tyre sm" id="ct${i}"></span><div class="wbar"><i id="cw${i}"></i></div><span class="wtxt" id="cwt${i}"></span></div>
      <div class="dp-stint" id="cst${i}"></div>
      <div class="dp-s"><span id="cf${i}"></span><span id="ck${i}"></span></div>
      <div class="seg modes">${Object.keys(MODES).map(m => `<button data-act="mode" data-i="${i}" data-m="${m}" id="cm${i}${m}">${MODES[m]}</button>`).join('')}</div>
      <div class="dp-b"><button data-act="radio" data-i="${i}">📻 Funk</button><button data-act="pitmenu" data-i="${i}" id="cb${i}" class="pitb">🔧 Box</button></div>
      <div class="dp-st" id="cs${i}"></div>
    </div>`).join('')}</div>
  <div id="doneBox" class="donebox hidden"><button class="btn primary big" data-act="finish">🏁 Ergebnis ansehen</button></div>`;
}

const TYRE_COL = { S: '#e53935', M: '#fdd835', H: '#f5f5f5', I: '#43a047', W: '#1e88e5' };
const tyreRing = c => `<span class="tring" style="--p:${Math.round((1 - c.wear) * 100)}%;--c:${TYRE_COL[c.tyre]}"><b>${c.tyre}</b></span>`;
function updateTower(order) {
  const el = $('#tower'); if (!el || !ui.tower) return;
  const R = race, lead = order[0];
  let h = `<div class="tw-h" data-act="towermode">${ui.towerMode === 'lead' ? 'Abstand' : 'Intervall'} ⇄<span class="tw-k">Stopps</span></div>`;
  order.forEach((c, i) => {
    let g, cls = '';
    if (c.dnf) g = 'DNF';
    else if (c.pit) { g = c.pit.ph === 'in' || c.pit.ph === 'out' ? 'BOX' : 'STOPP'; cls = 'pit'; }
    else if (i === 0) g = c.finished ? '🏁' : '0,0';
    else {
      const ref = ui.towerMode === 'lead' ? lead : order[i - 1];
      if (c.finished && ref.finished) g = c.lap < ref.lap ? '+' + (ref.lap - c.lap) + ' Rd' : '+' + (c.finishTime - ref.finishTime >= 99.95 ? Math.round(c.finishTime - ref.finishTime) : fmtNum(c.finishTime - ref.finishTime, 1));
      else if (ref.dnf) g = '';
      else { const dd = ref.dist - c.dist, tg = tgap(ref, c); g = dd >= R.L ? '+' + Math.floor(dd / R.L) + ' Rd' : '+' + (tg >= 99.95 ? Math.round(tg) : fmtNum(tg, 1)); }
    }
    h += `<div class="tw-r${c.isP ? ' me' : ''}${c.dnf ? ' out' : ''}"><span class="p">${i + 1}</span><i style="background:${c.team.color}"></i><span class="n">${c.d.short}</span><span class="g ${cls}">${g}</span>${tyreRing(c)}<span class="sto">${c.stops}</span></div>`;
  });
  el.innerHTML = h;
}

function updateRaceUI() {
  const R = race, order = raceOrder();
  $('#rLap').textContent = Math.min(R.total, leaderLap() + (R.chequered ? 0 : 1)) + '/' + R.total;
  const icon = R.raining ? (R.wet > 0.6 ? '🌧️' : '🌦️') : (R.wet > 0.12 ? '☁️' : '☀️');
  const fc = liveForecast();
  $('#rWeather').innerHTML = `<span class="wi">${icon}</span><span><b>${wetLabel(R.wet)}</b>${fc ? '<small>' + fc + '</small>' : ''}</span>`;
  const scb = $('#scBanner');
  scb.classList.toggle('hidden', !neutral());
  scb.classList.toggle('vsc', R.vsc.active);
  scb.textContent = R.sc.active ? 'SAFETY-CAR' : R.vsc.active ? (R.vsc.ending ? 'VSC ENDET' : 'VIRTUAL SAFETY CAR') : '';
  document.querySelectorAll('[data-act="speed"]').forEach(b => b.classList.toggle('on', +b.dataset.v === R.speedIdx && !R.paused));
  $('#pauseBtn').textContent = R.paused ? '▶' : '⏸';
  $('#pauseBtn').classList.toggle('on', R.paused);
  updateTower(order);
  $('#ticker').innerHTML = R.log.slice(-2).reverse().map(m => `<div class="${m.cls}">${esc(m.text)}</div>`).join('');
  $('#ordTxt').textContent = orderText();
  $('#camBtn').classList.toggle('on', ui.follow >= 0);

  pcs().forEach((c, i) => {
    const pos = order.indexOf(c) + 1;
    $('#cp' + i).textContent = c.dnf ? 'DNF' : 'P' + pos;
    const ahead = order[pos - 2], behind = order[pos], parts = [];
    if (running(c) && !c.pit) {
      if (ahead && running(ahead) && !ahead.pit) parts.push('↑ ' + fmtNum(tgap(ahead, c), 1));
      if (behind && running(behind) && !behind.pit && behind.dist > c.dist - R.L) parts.push('↓ ' + fmtNum(tgap(c, behind), 1));
    }
    $('#cg' + i).textContent = parts.join('   ') || (c.last ? 'Letzte: ' + fmtLap(c.last) : '');
    const ct = $('#ct' + i); ct.className = 'tyre sm ' + c.tyre; ct.textContent = c.tyre;
    const sx = $('#csec' + i);
    if (sx) sx.innerHTML = [0, 1, 2].map(k => { const now = k < (c.secN || 0), t = now ? c.cur[k] : c.prev && c.prev[k], cl = now ? c.curC[k] : c.prevC[k];
      return `<span class="sec ${t == null ? 'sx' : cl}${now ? '' : ' old'}" title="Sektor ${k + 1}">${t == null ? 'S' + (k + 1) : fmtNum(t, 1)}</span>`; }).join('') + `<span class="stp" title="Boxenstopps">🔧${c.stops}</span>`;
    const cond = 1 - c.wear, wb = $('#cw' + i);
    wb.style.width = (cond * 100) + '%';
    wb.style.background = c.wear < TYRE_CLIFF - 0.15 ? '#43a047' : c.wear < TYRE_CLIFF ? '#fdd835' : '#e53935';
    $('#cwt' + i).textContent = Math.round(cond * 100) + '% · ' + (c.lap - c.stintStart) + ' Rd';
    const st = $('#cst' + i);
    if (st) st.innerHTML = 'Bisher: ' + ((c.stints || []).some(x => x.n > 0) ? c.stints.filter(x => x.n > 0).map(x => `<span class="tyre xs ${x.t}">${x.t}</span> ${x.n} Rd`).join(' › ') : '–');
    const fm = fuelMargin(c), cf = $('#cf' + i);
    cf.textContent = '⛽ ' + fmtSigned(fm, 1) + ' Rd'; cf.className = fm < 0 ? 'neg' : '';
    const ck = $('#ck' + i);
    if (c.dmg > 0.04) { ck.textContent = '🔧 Schaden −' + fmtNum(c.dmg * 1.2, 1) + ' s'; ck.className = 'neg'; }
    else { ck.textContent = running(c) ? Math.round(c.v * 3.6) + ' km/h' : ''; ck.className = ''; }
    Object.keys(MODES).forEach(m => $('#cm' + i + m).classList.toggle('on', c.mode === m));
    const pb = $('#cb' + i);
    pb.textContent = c.pit ? '🔧 In der Box' : c.plan ? '🔧 Box ✓ ' + (c.plan.tyre || '') : '🔧 Box';
    pb.classList.toggle('armed', !!(c.plan || c.pit));
    $('#cs' + i).textContent = statusText(c);
    $('#card' + i).classList.toggle('off', !running(c));
    $('#cfo' + i).classList.toggle('on', ui.follow === i);
  });
  $('#doneBox').classList.toggle('hidden', !R.done);
}

/* ---------- Menüs (Bottom-Sheets) ---------- */
function openSheet(kind, i) { ui.sheet = { kind, i }; renderSheet(); }
function renderSheet() {
  let el = document.getElementById('sheet');
  if (!ui.sheet) { if (el) el.remove(); return; }
  const html = SHEETS[ui.sheet.kind](ui.sheet.i);
  const sh = el && el.querySelector('.sheet');
  if (sh) {   // nur den Inhalt austauschen – keine neue Einblend-Animation, Scrollposition bleibt
    const st = sh.scrollTop; sh.innerHTML = html; sh.scrollTop = st;
    return;
  }
  if (!el) { el = document.createElement('div'); el.id = 'sheet'; el.className = 'sheet-bg'; document.body.appendChild(el); }
  el.innerHTML = '<div class="sheet">' + html + '</div>';
}
function closeSheet(silent) {
  if (ui.sheet && ui.sheet.kind === 'pit' && race) race.paused = ui.pitPrevPaused;
  ui.sheet = null; ui.pitDraft = null;
  const el = document.getElementById('sheet'); if (el) el.remove();
  if (!silent && raceView) updateRaceUI();
}
function askConfirm(title, html, okLabel, fn) { ui.confirm = { title, html, okLabel, fn }; openSheet('confirm'); }
const sheetHead = (title) => `<div class="sh-h"><b>${title}</b><button class="iconbtn" data-act="closesheet" aria-label="Schließen">✕</button></div>`;
const segBtns = (obj, cur, act, i) => `<div class="seg">${Object.keys(obj).map(k => `<button data-act="${act}" data-i="${i}" data-v="${k}" class="${cur === k ? 'on' : ''}">${obj[k]}</button>`).join('')}</div>`;

const SHEETS = {
  backup() {
    const has = !!localStorage.getItem(SAVE_KEY);
    return sheetHead('💾 Spielstand sichern & laden') + `
      <p class="muted small">Dein Spielstand liegt nur im Speicher dieses Browsers. Sichere ihn ab und zu – dann ist nichts verloren, wenn das Handy aufräumt oder du das Gerät wechselst.</p>
      ${has ? `<div class="cap">Sichern</div>
      <button class="btn primary wide" data-act="bkfile">📥 Als Datei speichern</button>
      <button class="btn wide" data-act="bkcopy" style="margin-top:6px">📋 Code kopieren</button>` : ''}
      <div class="cap">Laden</div>
      <label class="btn wide filebtn">📤 Aus Datei laden<input type="file" id="bkFile" accept=".json,.txt,application/json,text/plain" hidden></label>
      <textarea id="bkCode" class="inp bkcode" placeholder="… oder kopierten Code hier einfügen"></textarea>
      <button class="btn wide" data-act="bkpaste">📂 Code laden</button>
      <button class="btn wide" data-act="closesheet" style="margin-top:8px">Schließen</button>`;
  },
  radio(i) {
    const c = pcs()[i];
    return sheetHead('📻 Funk an ' + esc(c.d.name)) + `
      <div class="cap">Motor-Modus</div>${segBtns(ENGINE, c.engine, 'engine', i)}
      <p class="muted small">${ENGINE_DESC[c.engine]}</p>
      <div class="cap">Zweikampf-Verhalten</div>${segBtns(STYLE, c.style, 'style', i)}
      <p class="muted small">${STYLE_DESC[c.style]}</p>
      <div class="cap">Spezialauftrag</div>
      <button class="opt ${c.block ? 'on' : ''}" data-act="block" data-i="${i}"><b>🛡️ Hintermann aufhalten${c.block ? ' · AKTIV' : ''}</b><small>Fährt bewusst langsamer und macht die Tür zu – z. B. damit der Teamkollege vorne Abstand gewinnt. Gegner kommen deutlich schwerer vorbei. Aber: kostet eigene Zeit und Reifen, mehr Kontaktgefahr, Strafen-Risiko – und ein viel schnellerer Gegner kommt trotzdem durch.</small></button>
      <div class="sh-info">⛽ Sprit-Reserve: <b class="${fuelMargin(c) < 0 ? 'neg' : 'pos'}">${fmtSigned(fuelMargin(c), 2)} Runden</b> · 🪽 ${AERO_N[c.wing]} · 🔩 ${SUSP_N[c.susp]}${c.dmg > 0.04 ? ' · <span class="neg">Schaden −' + fmtNum(c.dmg * 1.2, 1) + ' s/Rd</span>' : ''}</div>
      <div class="cap">Strategie</div>
      <button class="btn wide ${c.auto ? 'primary' : ''}" data-act="auto" data-i="${i}">${c.auto ? '🤖 KI-Strategie aktiv – tippen zum Ausschalten' : '🤖 KI übernimmt Reifen, Stopps & Modi'}</button>
      <button class="btn wide" data-act="closesheet">Fertig</button>`;
  },
  orders() {
    const p = pcs(), [a, b] = p, o = race.order;
    const both = p.length === 2 && running(a) && running(b);
    const aAhead = both && a.dist > b.dist;
    const opts = [
      ['free', '🏁 Freies Rennen', 'Beide dürfen gegeneinander kämpfen.', true],
      ['hold', '🤝 Positionen halten', 'Kein Überholen untereinander – sicher, keine Kollisionen im Team.', both],
      ['tow', '🌀 Zusammenarbeiten', 'Der hintere Fahrer nutzt den Windschatten (−0,25 s/Runde, wenn < 1,2 s dahinter). Keine Duelle untereinander.', both],
    ];
    if (both) {
      const front = aAhead ? a : b, back = aAhead ? b : a;
      opts.push(['swap', '🔄 ' + esc(lastName(front.d.name)) + ' lässt ' + esc(lastName(back.d.name)) + ' vorbei', 'Der vordere Fahrer geht vom Gas, sobald sein Teamkollege weniger als 3 s hinter ihm ist.', true]);
    }
    const cur = o.type;
    return sheetHead('📻 Teamorder') + opts.map(x => `<button class="opt ${cur === x[0] ? 'on' : ''}" data-act="order" data-v="${x[0]}" ${x[3] ? '' : 'disabled'}><b>${x[1]}</b><small>${x[2]}</small></button>`).join('')
      + (both ? '' : '<p class="muted small">Nur einer deiner Fahrer ist noch im Rennen.</p>');
  },
  pit(i) {
    const R = race, c = pcs()[i], d = ui.pitDraft, tr = R.tr;
    if (!running(c) || c.pit) return sheetHead('🔧 Boxenstopp') + `<p class="muted">${c.pit ? esc(lastName(c.d.name)) + ' ist gerade in der Boxengasse.' : 'Fahrer ist nicht mehr im Rennen.'}</p><button class="btn wide" data-act="closesheet">Schließen</button>`;
    const base = { tyre: c.tyre, wear: c.wear, mode: c.mode, engine: c.engine, fuel: c.fuel, wet: R.wet, wing: c.wing, susp: c.susp, off: R.setOff, dmg: c.dmg };
    const curT = lapTimeRaw(tr, c.team, c.d, base);
    const ideal = idealFor(R.wet), rec = bestSetup(tr, R.wet, R.setOff).a;
    const remain = R.total - c.lap;
    const cards = [null].concat(Object.keys(TYRE)).map(t => {
      if (t === null) return `<button class="tcard ${d.tyre === null ? 'on' : ''}" data-act="pdt" data-t=""><span class="tyre ${c.tyre}">${c.tyre}</span><b>Behalten</b><small>${Math.round((1 - c.wear) * 100)} % übrig</small><small>&nbsp;</small></button>`;
      const nt = lapTimeRaw(tr, c.team, c.d, Object.assign({}, base, { tyre: t, wear: 0, wing: d.wing, dmg: d.repair ? 0 : c.dmg }));
      const delta = nt - curT, good = ideal === 'D' ? isDry(t) : ideal === t;
      return `<button class="tcard ${d.tyre === t ? 'on' : ''}" data-act="pdt" data-t="${t}"><span class="tyre ${t}">${t}</span><b>${TYRE[t].name}${good ? ' ✓' : ''}</b><small class="${delta < 0 ? 'pos' : 'neg'}">${fmtSigned(delta, 1)} s/Rd</small></button>`;
    }).join('');
    const pl = { tyre: d.tyre, wing: d.wing, repair: d.repair };
    const loss = pitLossEst(c, pl), rj = rejoinEst(c, loss);
    const rel = relPos(c.dist), passed = rel > -PIT_IN && rel < PIT_OUT;
    const ruleHint = !R.wasWet && dryUsed(c) < 2 ? '<p class="rule small">📋 Pflicht: Im Trockenen muss noch eine zweite Trockenmischung gefahren werden.</p>' : '';
    return sheetHead('🔧 Boxenstopp · ' + esc(c.d.name)) + `
      <div class="muted small">Aktuell: ${TYRE[c.tyre].name} · ${Math.round((1 - c.wear) * 100)} % · ${c.lap - c.stintStart} Runden alt · noch ${remain} Runden · Rennen pausiert ⏸</div>
      <div class="cap">Reifen</div><div class="tgrid">${cards}</div>${ruleHint}
      <div class="cap">Reparatur</div>
      ${c.dmg > 0.04 ? `<button class="opt ${d.repair ? 'on' : ''}" data-act="pdr"><b>🔧 Frontflügel tauschen (+5–7 s)</b><small>Der Schaden kostet aktuell ${fmtNum(c.dmg * 1.2, 1)} s pro Runde.</small></button>` : '<p class="muted small">✅ Kein Schaden am Auto.</p>'}
      <div class="pitsum">⏱ Zeitverlust ≈ <b>${fmtNum(loss, 1)} s</b>${R.sc.active ? ' (Safety-Car!)' : ''} · Wiedereinstieg ≈ <b>P${rj.p}</b>${rj.ahead ? ' hinter ' + esc(lastName(rj.ahead.d.name)) : ''}<br><small>${passed ? 'Einfahrt verpasst – Stopp in der nächsten Runde' : 'Boxeneinfahrt in ' + fmtNum(mod(-PIT_IN - rel, R.L) / 1000, 1) + ' km'}</small></div>
      <div class="sh-btns">
        ${c.plan ? '<button class="btn danger" data-act="pdcancel">Stopp absagen</button>' : '<button class="btn" data-act="closesheet">Abbrechen</button>'}
        <button class="btn primary" data-act="pdconfirm">${c.plan ? '✅ Plan ändern' : '✅ Box, Box!'}</button>
      </div>`;
  },
};

/* =========================================================
   BILDSCHIRME
   ========================================================= */
function hqHeader() {
  const t = playerTeam();
  return `<header class="hqhead" style="--tc:${t.color}">
    <div class="hrow">${ui.tab !== 'home' ? '<button class="iconbtn back" data-act="tohq" aria-label="Zurück zur Zentrale">‹</button>' : ''}<div class="tname"><span class="dot"></span>${esc(t.name)}</div><button class="iconbtn" data-act="menu" aria-label="Hauptmenü">☰</button></div>
    <div class="hrow"><div class="sub">${esc(LEAGUES[state.league.id].name)} · S${state.season} · Woche ${state.week} · Rennen ${Math.min(state.round + 1, state.calendar.length)}/${state.calendar.length}</div><div class="money${state.money < 0 ? ' neg' : ''}">${fmtMoney(state.money)}</div></div>
  </header>`;
}

const R_SCREENS = {
  quali() { return qualiScreenHTML(); },
  start() {
    const has = !!load();
    return `<div class="start">
      <div class="logo"><div class="logo-p">PIT<span>WALL</span></div><div class="logo-sub">Rennstall-Manager</div></div>
      <div class="startbtns">
        ${has ? '<button class="btn primary big" data-act="continue">Weiterspielen</button>' : ''}
        <button class="btn ${has ? '' : 'primary'} big" data-act="newgame">Neues Spiel</button>
        <button class="btn" data-act="backup">💾 Spielstand sichern / laden</button>
        ${ui.installEvt ? '<button class="btn big" data-act="install">📲 Als App installieren</button>' : ''}
      </div>
      <p class="hint">Installieren: Im Browser-Menü <b>„App installieren“</b> bzw. <b>„Zum Startbildschirm hinzufügen“</b> wählen.</p>
      <p class="hint ver">Version ${VERSION}</p>
    </div>`;
  },

  leagues() {
    return `<header class="plainhead"><button class="iconbtn" data-act="tostart">‹</button><h1>Wähle deine Liga</h1></header>
    <main class="list">
      <p class="muted small" style="margin:0 4px 12px">Deine Karriere beginnt auf <b>Stufe 1</b>. Als Meister steigst du auf und wählst eine Liga der nächsten Stufe – bis in die <b>Weltliga</b>. Als Letzter steigst du ab. Fahrer, Personal und Anlagen nimmst du immer mit.</p>
      ${leaguesOfTier(1).map(lg => leagueCard(lg, false, 'leaguenew')).join('')}
      <div class="sect">Der Weg nach oben</div>
      ${[2, 3, 4, 5].map(t => `<div class="ladder"><span class="lgtier" style="--tc:${TIER_COL[t]}">Stufe ${t} · ${TIER_NAME[t]}</span><small>${leaguesOfTier(t).map(l => esc(l.name)).join(' · ')}</small></div>`).join('')}
    </main>`;
  },

  teams() {
    const P = ui.preview; if (!P) return R_SCREENS.leagues();
    const lg = LEAGUES[P.id], off = TIER_OFF[lg.tier], ec = TIER_ECO[lg.tier];
    const sorted = P.teams.slice().sort((a, b) => ovr(b.car) - ovr(a.car)), weakest = sorted[sorted.length - 1];
    const mkName = id => { if (P.makers && P.makers[id]) return P.makers[id].name; return MAKERS[id] || id; };
    return `<header class="plainhead"><button class="iconbtn" data-act="newgame">‹</button><h1>${esc(lg.name)}</h1></header>
    <main class="list">
      <p class="muted small" style="margin:0 4px 12px">Wähle einen Rennstall – oder gründe ganz unten dein eigenes Team.</p>
      ${sorted.map((t, i) => {
        const dr = P.drivers.filter(d => d.teamId === t.id), ds = dr.filter(d => d.role === 'race').map(d => d.name).join(' · '), rs = dr.find(d => d.role === 'reserve');
        const diff = i < 3 ? 'Leicht' : i < 7 ? 'Mittel' : 'Schwer';
        const st = clamp(Math.round((ovr(t.car) - 60 - off) / 5), 0, 5), f = facOf(t), s0 = TEAM_START[t.id] || t.start;
        return `<button class="teamcard" data-act="pickteam" data-id="${t.id}" style="--tc:${t.color}">
          <div class="tc-top"><b>${esc(t.name)}</b><span class="diff ${diff}">${diff}</span></div>
          <div class="tc-mid"><span>Auto ${'★'.repeat(st)}${'☆'.repeat(5 - st)}</span><span>Budget ${fmtMoneyS(t.sponsor)}/Rennen</span></div>
          <div class="tc-fac">${['factory', 'lab', 'wind', 'academy'].map(k => `<span title="${FAC[k].name}">${FAC[k].icon} ${f[k] || '<b class="neg">–</b>'}</span>`).join('')}${f.academy ? '' : '<small class="neg">kein Jugendzentrum</small>'}</div>
          <div class="tc-fac"><span>🔧 ${s0.sup === t.id ? '<b>Werksteam</b>' : 'Kunde: ' + esc(mkName(s0.sup).split(' ')[0])}</span><span>⭐ Ruf ${s0.rep}</span>${s0.debt ? `<span class="neg">🏦 Kredit ${fmtMoneyS(s0.debt * M)}</span>` : ''}</div>${s0.leg ? `<div class="tc-fac"><span>⚠️ Altlast: ${LEGACY[s0.leg].icon} ${LEGACY[s0.leg].name}</span></div>` : ''}
          <div class="tc-bot">${esc(ds)}${rs ? '<br>Ersatz: ' + esc(rs.name) + ' (' + rs.age + ')' : ''}</div>
        </button>`;
      }).join('')}
      ${lg.tier === 1 ? `<div class="teamcard owncard" style="--tc:${ui.ownColor}">
        <div class="tc-top"><b>➕ Eigenes Team gründen</b><span class="diff Schwer">Schwer</span></div>
        <p class="muted small">Du übernimmst den Startplatz von <b>${esc(weakest.name)}</b> und startest als Neuling: keine Altlasten und kein Kredit – aber kaum Ruf, einfache Anlagen und noch kein Jugendzentrum.</p>
        <input id="ownName" class="inp" maxlength="24" placeholder="Name deines Rennstalls" autocomplete="off">
        <div class="swatches">${PALETTE.map(c => `<button class="sw${c === ui.ownColor ? ' on' : ''}" data-act="owncolor" data-v="${c}" style="background:${c}" aria-label="Farbe"></button>`).join('')}</div>
        <button class="btn primary wide" data-act="owncreate">🏁 Team gründen</button>
      </div>` : ''}
    </main>`;
  },

  hq() {
    const tabs = [['home', '🏠', 'Zentrale'], ['team', '👥', 'Team'], ['talent', '🌱', 'Talente'], ['dev', '🏭', 'Technik'], ['office', '🏢', 'Büro']];
    if (!HQ_TABS[ui.tab]) ui.tab = 'home';
    // Unterreiter: Team = Mein Team | Markt, Büro = Büro | Wertung
    const SUBS = { team: [['team', '👥 Mein Team'], ['market', '🔄 Markt']], office: [['office', '🏢 Büro'], ['stand', '🏆 Wertung']] };
    const group = { market: 'team', stand: 'office', news: 'home' }[ui.tab] || ui.tab;
    const sub = SUBS[group] ? `<div class="subtabs">${SUBS[group].map(t => `<button data-act="tab" data-tab="${t[0]}" class="${ui.tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>` : '';
    return hqHeader() + `<main class="hqmain">${sub}${HQ_TABS[ui.tab]()}</main>
    <nav class="tabs">${tabs.map(t => `<button data-act="tab" data-tab="${t[0]}" class="${group === t[0] ? 'on' : ''}"><span>${t[1]}</span>${t[2]}</button>`).join('')}</nav>`;
  },

  weekend() {
    const tr = curTrack(), wk = state.weekend, Q = wk.quali || { runs: {}, done: true };
    if (!ui.wkStep) ui.wkStep = Q.done ? 'grid' : Object.keys(Q.runs).length ? 'quali' : 'info';
    const best = wk.grid[0].time, pds = playerDrivers(), S = trackSectors(tr);
    const subs = pds.filter(d => d.role === 'reserve');
    const homeMine = pds.filter(d => isHome(d, tr));
    const notes = (wk.notes || []).concat(subs.map(d => '🚑 Ersatzfahrer ' + d.name + ' (' + d.age + ') fährt an diesem Wochenende.'))
      .concat(homeMine.map(d => '🏠 Heimrennen für ' + d.name + '! Die Fans geben Extra-Schub – etwas schneller als sonst.'))
      .concat((state.calendar[state.round] || {}).heat ? ['🌡️ Hitzewelle: Die Reifen verschleißen um 20 % schneller.'] : [])
      .concat(state.evStrike ? ['✊ Teilstreik der Boxencrew: Deine Stopps dauern länger.'] : []);
    let body = '';
    if (ui.wkStep === 'info') {
      body = `${notes.length ? `<section class="card warn">${notes.map(esc).join('<br>')}</section>` : ''}
      <section class="card">
        <div class="cap">Strecke · ${esc(tr.country)}</div>
        <canvas id="wkCv" class="mini"></canvas>
        <div class="chips"><span>${tr.laps} Runden</span><span>${trackType(tr)}</span><span>Verschleiß ${abrLabel(tr.abr)}</span></div>
        <div class="qsecs">${S.map((x, i) => `<span><b>S${i + 1}</b> ${secKind(x)}</span>`).join('')}</div>
      </section>
      <section class="card">
        <div class="cap">Wetterbericht</div>
        <div class="fc">${wk.plan.length ? '🌧️' : '☀️'} ${esc(wk.forecast)}</div>
        ${pds.filter(d => traitOf(d) === 'rain' && wk.plan.length).map(d => `<p class="small pos">🌧️ ${esc(d.name)} ist ${fm(d, 'Regenspezialist', 'Regenspezialistin')} – Regen kommt gelegen!</p>`).join('')}
        <p class="small muted">Bei Regen brauchen die Autos mehr Abtrieb und ein weicheres Fahrwerk.</p>
      </section>
      ${trackFitCard(tr)}
      <button class="btn primary big wide" data-act="wkstep" data-v="quali">Weiter zum Qualifying ›</button>`;
    } else if (ui.wkStep === 'quali') {
      body = '';   // das Qualifying hat einen eigenen Vollbild-Screen
    } else {
      body = !Q.done ? `<section class="card"><p>Erst nach dem Qualifying steht die Startaufstellung fest.</p>
        <button class="btn primary wide" data-act="wkstep" data-v="quali">Zum Qualifying</button>
        <button class="btn wide" data-act="qend" style="margin-top:8px">Qualifying automatisch abschließen</button></section>`
      : `<section class="card">
        <div class="cap">Renn-Setup</div>
        ${pds.map(d => {
          const gp = wk.grid.findIndex(g => g.id === d.id) + 1, su = raceSetupOf(d.id), b = bestRun(d.id);
          return `<div class="stsel"><div><b>P${gp} · ${esc(d.name)}</b></div>
            <div class="small muted" style="margin-top:6px">🪽 Abtrieb fürs Rennen</div>
            <div class="seg">${[-1, 0, 1].map(v => `<button data-act="rset" data-id="${d.id}" data-k="a" data-v="${v}" class="${su.a === v ? 'on' : ''}">${AERO_N[v]}</button>`).join('')}</div>
            <div class="small muted" style="margin-top:6px">🔩 Fahrwerk fürs Rennen</div>
            <div class="seg">${[-1, 0, 1].map(v => `<button data-act="rset" data-id="${d.id}" data-k="s" data-v="${v}" class="${su.s === v ? 'on' : ''}">${SUSP_N[v]}</button>`).join('')}</div>
            ${b && !b.noTime ? `<div class="small muted" style="margin-top:4px">Beste Quali-Runde: ${AERO_N[b.a]}/${SUSP_N[b.s]} · ${fmtLap(b.lap)}${b.a !== su.a || b.s !== su.s ? ' · <span class="neg">du fährst ein anderes Setup</span>' : ''}</div>` : ''}
            <div class="small muted" style="margin-top:6px">Startreifen</div>
            <div class="seg">${Object.keys(TYRE).map(t => `<button data-act="styre" data-id="${d.id}" data-t="${t}" class="${wk.startTyres[d.id] === t ? 'on' : ''}"><span class="tyre ${t}">${t}</span></button>`).join('')}</div></div>`;
        }).join('')}
        <div class="tips">
          <div><span class="tyre S">S</span> 1,3 s/Rd schneller als <span class="tyre M">M</span> · <span class="tyre H">H</span> 0,9 s/Rd langsamer. Ab ca. 60 % Abnutzung (Balken rot) bricht der Reifen ein – bis zu 5–10 s pro Runde, und Rutscher, Dreher und Reifenplatzer werden immer wahrscheinlicher. Überholen ist schwer: Streckenposition zählt!</div>
          <div>🔥 Attacke −0,8 s/Rd, aber 60 % mehr Reifenverschleiß · 🧊 Schonen +0,8 s/Rd, 40 % weniger Verschleiß.</div>
          <div><span class="tyre I">I</span> feuchte Strecke · <span class="tyre W">W</span> nasse Strecke</div>
          <div class="rule">📋 Bleibt es trocken, muss jeder Fahrer zwei verschiedene Trockenmischungen fahren – sonst <b>+20 s</b>.</div>
        </div>
      </section>
      <button class="btn primary big wide" data-act="startrace">🚦 Rennen starten</button>
      <section class="card" style="margin-top:12px">
        <div class="cap">Startaufstellung</div>
        <div class="qlist">${wk.grid.map((g, i) => {
          const d = drv(g.id), t = team(d.teamId), me = t && t.id === state.teamId;
          return `<div class="qrow${me ? ' me' : ''}"><span class="p">${i + 1}</span><span class="tc" style="background:${t ? t.color : '#555'}"></span><span class="n">${esc(d.name)}${d.role === 'reserve' ? ' <small class="badge">Ersatz</small>' : ''}</span><span class="g">${i === 0 ? fmtLap(g.time) : '+' + (g.time - best).toFixed(3)}</span></div>`;
        }).join('')}</div>
      </section>`;
    }
    return `<header class="plainhead"><button class="iconbtn" data-act="tohq">‹</button><h1>${esc(tr.name)}</h1></header>
    <main class="hqmain">${wkStepper(Q)}${body}</main>`;
  },

  race() {
    return `<div class="race">
      <div class="rbar">
        <div class="lapc"><small class="trn">${esc(race.tr.name)}</small><b><span class="rl">Rd</span> <span id="rLap"></span></b></div>
        <div id="rWeather" class="weather"></div>
        <div class="spd">
          <button id="pauseBtn" data-act="pause">⏸</button>
          ${SPEED_LABELS.map((l, i) => `<button data-act="speed" data-v="${i}">${l}</button>`).join('')}
        </div>
      </div>
      <div class="trackwrap">
        <canvas id="track3d" class="${use3D() ? '' : 'hidden'}"></canvas>
        <canvas id="trackCv"></canvas>
        <div id="tower" class="tower${ui.tower ? '' : ' hidden'}"></div>
        <div id="scBanner" class="scb hidden">SAFETY-CAR</div>
        <div id="lights" class="lights${race.lights ? '' : ' hidden'}"><div class="lamps">${'<i></i>'.repeat(5)}</div><b>LIGHTS OUT – LOS!</b></div>
        <div class="tools">
          <button data-act="towertoggle" title="Zeitenturm">📋</button>
          <button data-act="view3d" id="v3dBtn" class="${use3D() ? 'on' : ''}" title="3D-Ansicht an/aus">🧊</button>
          <button data-act="cam" id="camBtn" title="Kamera">🎥</button>
          <button data-act="simend" title="Zu Ende simulieren">⏭</button>
        </div>
        <div id="ticker" class="ticker"></div>
      </div>
      <div id="ctrl" class="ctrl"></div>
    </div>`;
  },

  result() {
    const r = ui.result;
    return `<header class="plainhead"><h1>Ergebnis · ${esc(r.track)}</h1></header>
    <main class="hqmain">
      ${r.notes && r.notes.length ? `<section class="card warn">${r.notes.map(esc).join('<br>')}</section>` : ''}
      <section class="card">
        <div class="cap">Endstand${r.wasWet ? ' · Regenrennen' : ''}</div>
        <div class="qlist">${r.rows.map(x => {
          const d = drv(x.id), t = team(d.teamId) || { color: '#555' };
          const delta = x.grid - x.pos;
          const dl = x.gap.indexOf('Ausfall') === 0 ? '' : delta > 0 ? `<span class="up">▲${delta}</span>` : delta < 0 ? `<span class="dn">▼${-delta}</span>` : '';
          return `<div class="qrow${x.isP ? ' me' : ''}"><span class="p">${x.pos}</span><span class="tc" style="background:${t.color}"></span><span class="n">${esc(d.name)} ${dl}<small>${x.tyres} · ${x.stops} Stopp${x.stops === 1 ? '' : 's'}${x.pen ? ' · +' + x.pen + ' s Strafe' : ''}</small></span><span class="g">${x.gap}</span><span class="pts">${x.pts ? '+' + x.pts : ''}</span></div>`;
        }).join('')}</div>
        ${r.fastest ? `<div class="muted small">⏱ Schnellste Runde: ${esc(drv(r.fastest.id).name)} · ${fmtLap(r.fastest.time)}</div>` : ''}
      </section>
      <section class="card">
        <div class="cap">Finanzen</div>
        ${r.lines.map(l => `<div class="fin"><span>${l[0]}</span><b class="${l[1] < 0 ? 'neg' : 'pos'}">${l[1] < 0 ? '' : '+'}${fmtMoney(l[1])}</b></div>`).join('')}
        <div class="fin total"><span>Bilanz</span><b class="${r.net < 0 ? 'neg' : 'pos'}">${r.net < 0 ? '' : '+'}${fmtMoney(r.net)}</b></div>
      </section>
      <button class="btn primary big wide" data-act="next">Weiter ›</button>
    </main>`;
  },

  season() {
    const ds = driverStandings(), ts = teamStandings();
    const pos = ts.findIndex(t => t.id === state.teamId) + 1;
    const champ = ds[0];
    const exp = expiring();
    return `<header class="plainhead"><h1>Saison ${state.season} beendet</h1></header>
    <main class="hqmain">
      <section class="card champ">
        <div class="cap">${curTier() === 5 ? 'Weltmeister' : 'Meister · ' + esc(LEAGUES[state.league.id].name)}</div>
        <div class="big1">🏆 ${esc(champ.name)}</div>
        <div class="muted">${esc(team(champ.teamId) ? team(champ.teamId).name : 'ohne Team')} · ${champ.pts} Punkte · ${champ.wins} Siege</div>
        <div class="cap" style="margin-top:12px">Konstrukteurs-Titel</div>
        <div class="big2">${esc(ts[0].name)} · ${ts[0].pts} Pkt.</div>
      </section>
      <section class="card">
        <div class="cap">Dein Team</div>
        <div class="big2">P${pos} in der Konstrukteurswertung</div>
        <div class="fin"><span>Saisonprämie</span><b class="pos">+${fmtMoney((11 - pos) * Mx(2.5))}</b></div>
        <p class="muted small">Neue Saison: Durch Regeländerungen rücken die Autos etwas näher zusammen. Junge Fahrer entwickeln sich weiter, ältere bauen ab. Auch die anderen Teams verhandeln jetzt ihre Verträge neu.</p>
      </section>
      ${(() => {
        const rv = seasonReview();
        return `<section class="card ${rv.fired ? 'warn' : ''}"><div class="cap">🏛️ Urteil des Vorstands</div>
          <div class="fin"><span>Ziel</span><b>${goalText(rv.goal)}</b></div>
          <div class="fin"><span>Erreicht</span><b class="${rv.pos <= rv.goal ? 'pos' : 'neg'}">P${rv.pos}</b></div>
          <div class="fin"><span>Vertrauen</span><b>${Math.round(rv.conf0)} % → ${Math.round(rv.conf)} %</b></div>
          <p class="small">${rv.fired ? '❌ <b>Du bist entlassen.</b> Der Vorstand hat das Vertrauen verloren. Wähle unten deinen neuen Job.' : rv.pos <= rv.goal ? '✅ Ziel erreicht – der Vorstand ist zufrieden.' : '⚠️ Ziel verfehlt. Noch darfst du bleiben – aber nächstes Jahr muss es besser laufen.'}</p></section>
        ${rv.offers.length ? `<section class="card"><div class="cap">📞 ${rv.fired ? 'Jobangebote' : 'Andere Teams wollen dich!'}</div>
          ${rv.offers.map(id => { const t = team(id); return `<button class="teamcard" data-act="jobtake" data-id="${id}" style="--tc:${t.color}"><div class="tc-top"><b>${esc(t.name)}</b><span>⭐ ${Math.round(t.rep)}</span></div><div class="tc-mid"><span>P${ts.findIndex(x => x.id === id) + 1} in dieser Saison</span><span>Budget ${fmtMoneyS(t.sponsor)}/Rennen</span></div></button>`; }).join('')}
          <p class="muted small">${rv.fired ? '' : 'Du kannst auch einfach bleiben. '}Bei einem Wechsel übernimmst du das neue Team mit dessen Anlagen, Personal und Finanzen – Geld, Talente und Projekte deines alten Teams bleiben dort.</p></section>` : ''}`;
      })()}
      ${(() => {
        const rv = seasonReview(), tier = curTier();
        if (rv.fired || rv.take) return '';
        const up = rv.promo ? leaguesOfTier(tier + 1) : [], down = rv.releg ? leaguesOfTier(tier - 1) : [];
        const side = rv.releg ? [] : leaguesOfTier(tier).filter(l => l.id !== state.league.id);
        const head = rv.promo ? '🏆 Meister – Aufstieg möglich!' : rv.releg ? '⬇️ Abstieg' : '🔀 Liga für die nächste Saison';
        const txt = rv.promo ? 'Als Meister darfst du in eine Liga der Stufe ' + (tier + 1) + ' aufsteigen, innerhalb deiner Stufe wechseln oder bleiben.'
          : rv.releg ? 'Als Letzter musst du eine Stufe tiefer antreten. Wähle deine neue Liga.'
          : 'Du kannst in deiner Liga bleiben oder in eine andere Liga der Stufe ' + tier + ' wechseln – zum Beispiel, wenn dir dort Strecken oder Gegner besser liegen.';
        return `<section class="card ${rv.promo ? 'champ' : rv.releg ? 'warn' : ''}"><div class="cap">${head}</div><p class="small">${txt}</p>
          ${up.length ? '<div class="subcap">⬆️ Aufstieg</div>' + up.map(lg => leagueCard(lg, rv.leagueTo === lg.id, 'leaguepick')).join('') : ''}
          ${down.map(lg => leagueCard(lg, rv.leagueTo === lg.id, 'leaguepick')).join('')}
          ${side.length ? '<div class="subcap">🔀 Andere Ligen der Stufe ' + tier + '</div>' + side.map(lg => leagueCard(lg, rv.leagueTo === lg.id, 'leaguepick')).join('') : ''}
          ${rv.releg ? '' : `<button class="btn wide ${rv.leagueTo ? '' : 'primary'}" data-act="leaguepick" data-id="">${rv.leagueTo ? '' : '✅ '}In der ${esc(LEAGUES[state.league.id].name)} bleiben</button>`}
          <p class="muted small">Fahrer, Personal, Talente, Anlagen und Geld nimmst du immer mit. Bei einem Auf- oder Abstieg wird dein Auto auf das neue Reglement umgerechnet; bei einem Wechsel innerhalb der Stufe bleibt seine Stärke gleich, aber in der neuen Region kennt dich noch kaum jemand (Ruf −8).</p></section>`;
      })()}
      ${exp.length ? `<section class="card warn"><div class="cap">⚠️ Auslaufende Verträge</div><p class="small">Diese Personen verlassen dein Team, wenn du jetzt nicht verlängerst:</p>
        ${exp.map(x => `<div class="fin"><span>${esc(x.name)} <small class="muted">${isStaff(x) ? STAFF_ROLES[x.role].name : 'Fahrer'} · ${ratingOf(x)}</small></span><button class="btn sm" data-act="renew" data-id="${x.id}">✍️ Verlängern</button></div>`).join('')}</section>` : ''}
      ${standingsHTML()}
      ${seasonReview().fired ? '' : `<button class="btn primary big wide" data-act="newseason" ${seasonReview().releg && !seasonReview().leagueTo ? 'disabled' : ''}>${seasonReview().releg && !seasonReview().leagueTo ? 'Erst neue Liga wählen' : 'Neue Saison starten ›'}</button>`}
    </main>`;
  },
};

function standingsHTML() {
  const seg = `<div class="seg two">${[['drivers', 'Fahrer'], ['teams', 'Teams'], ['cal', 'Kalender']].map(x => `<button data-act="stand" data-v="${x[0]}" class="${ui.stand === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>`;
  if (ui.stand === 'cal' && ui.screen !== 'season') return `<section class="card">${seg}${calendarHTML()}</section>
    <section class="card"><div class="cap">Spiel</div>
      <button class="btn wide" data-act="tostart">Zum Hauptmenü</button>
      <button class="btn wide" data-act="backup">💾 Spielstand sichern / laden</button>
      <button class="btn wide danger" data-act="reset">Spielstand löschen</button>
    </section>`;
  if (ui.stand === 'teams') {
    return `<section class="card">${seg}
      <div class="qlist">${teamStandings().map((t, i) => `<div class="qrow${t.id === state.teamId ? ' me' : ''}"><span class="p">${i + 1}</span><span class="tc" style="background:${t.color}"></span><span class="n">${esc(t.name)}</span><span class="pts">${t.pts}</span></div>`).join('')}</div></section>`;
  }
  return `<section class="card">${seg}
    <div class="qlist">${driverStandings().map((d, i) => { const t = team(d.teamId) || { color: '#555', name: 'ohne Team', id: '' }; return `<div class="qrow${t.id === state.teamId ? ' me' : ''}"><span class="p">${i + 1}</span><span class="tc" style="background:${t.color}"></span><span class="n">${esc(d.name)}<small>${esc(t.name)}${d.wins ? ' · ' + d.wins + ' Sieg' + (d.wins > 1 ? 'e' : '') : ''}</small></span><span class="pts">${d.pts}</span></div>`; }).join('')}</div></section>`;
}
function calendarHTML() {
  return state.calendar.map((c, i) => {
    const tr = TRACKS[c.track];
    let right;
    if (c.result) {
      const myBest = c.result.findIndex(id => { const d = drv(id); return d && d.teamId === state.teamId; }) + 1;
      right = `<span class="muted small">🏆 ${c.winner ? esc(lastName(drv(c.winner).name)) : '–'}${myBest ? ' · Du: P' + myBest : ''}</span>`;
    } else if (c.cancel && i < state.round) right = '<span class="muted small">⛈️ abgesagt</span>';
    else right = i === state.round ? '<span class="tag req">Nächstes</span>' : `<span class="muted small">Woche ${CAL_WEEKS[i]}</span>`;
    return `<div class="calrow${i === state.round ? ' me' : ''}${c.result ? ' done' : ''}"><span class="p">${i + 1}</span><span class="n">${esc(tr.name)}<small>${esc(tr.country)}</small></span>${right}</div>`;
  }).join('');
}

function bar(v) { return `<div class="bar"><i style="width:${clamp((v - 50) * 2, 2, 100)}%"></i></div>`; }
const trainCost = v => round01((1 + Math.max(0, v - 70 - lvlOff()) * 0.06) * M * eco());
const rateCls = r => r >= 85 ? 'ra' : r >= 74 ? 'rb' : r >= 62 ? 'rc' : 'rd';
function staffDev(x) {
  addStaffDev(x);
  const [ic, lbl] = staffTrend(x), d = x.rating - x.r0;
  return `<div class="muted small sdev">${ic} ${lbl} · Potenzial <span class="stars">${stars(x.pot - lvlOff() * 0.6, 52, 9)}</span> · ${x.exp} Rennen Erfahrung${d ? ` · <span class="${d > 0 ? 'pos' : 'neg'}">${d > 0 ? '▲ +' : '▼ '}${d} diese Saison</span>` : ''}</div>`;
}
function staffEffect(x) {
  const r = x.rating - lvlOff() * 0.6;   // relativ zur Liga
  if (x.role === 'eng') return 'Rundenzeit ' + fmtSigned(-(r - 70) * 0.008, 2) + ' s · Fahrfehler ' + fmtSigned((0.25 - r / 200) * 100, 0) + ' %';
  if (x.role === 'td') return 'Upgrade-Leistung ' + fmtSigned((r / 200 - 0.25) * 100, 0) + ' % · Bauzeit ' + fmtSigned((0.25 - r / 200) * 100, 0) + ' %';
  if (x.role === 'pit') return 'Ø Standzeit ' + fmtNum(2.45 + (70 - r) * 0.012, 2) + ' s · Patzer-Risiko ' + fmtNum((0.1 - r * 0.0006) * 100, 1) + ' %';
  return (1 + (r >= 70 ? 1 : 0) + (r >= 85 ? 1 : 0)) + ' Talente pro Rennen · Genauigkeit ±' + Math.round(((100 - r) / 2 + 6) / 2);
}
const expiring = () => state.drivers.filter(d => d.teamId === state.teamId && (d.role === 'race' || d.role === 'reserve') && d.contract <= state.season)
  .concat(state.staff.filter(x => x.teamId === state.teamId && x.contract <= state.season));

function personCard(x, title, body) {
  const r = ratingOf(x), exp = x.contract <= state.season;
  return `<div class="pcard">
    <div class="pc-top">${face(x)}<span class="rt ${rateCls(r)}">${r}</span>
      <div class="pinfo"><small class="role">${title}</small><b>${esc(x.name)}</b><small>${x.nat} · ${x.age} J. · ${fmtMoney(x.salary)}/Jahr · <span class="${exp ? 'neg' : ''}">Vertrag bis S${x.contract}${exp ? ' ⚠️' : ''}</span></small></div></div>
    ${x.teamId === state.teamId ? moodBar(x) : ''}
    ${body || ''}
    <div class="pbtns"><button class="btn sm" data-act="renew" data-id="${x.id}">✍️ Verlängern</button><button class="btn sm" data-act="replace" data-id="${x.id}">🔄 Ersetzen</button><button class="btn sm danger" data-act="fire" data-id="${x.id}">Entlassen</button></div>
  </div>`;
}
const emptyCard = (title, mkt) => `<div class="pcard empty"><div class="pinfo"><small class="role">${title}</small><b>Unbesetzt</b><small>Interimslösung mit Rating 45 – suche Ersatz auf dem Transfermarkt.</small></div><div class="pbtns"><button class="btn sm primary" data-act="mkt" data-v="${mkt}" data-go="1">🔄 Zum Transfermarkt</button></div></div>`;
function drvStats(d, rk, train) {
  return `<div class="dstats">${Object.keys(STATS).map(s => `<div class="ds"><span>${STATS[s]}</span><div class="bar sm2"><i style="width:${clamp((d[s] - 50) * 2, 2, 100)}%"></i></div><b>${Math.round(d[s])}</b>${train ? `<button class="tr" data-act="train" data-id="${d.id}" data-s="${s}" ${d.trained === rk || state.money < trainCost(d[s]) || d[s] >= 99 ? 'disabled' : ''}>+1 · ${fmtMoneyS(trainCost(d[s]))}</button>` : ''}</div>`).join('')}
    ${homeTracks(d).length ? `<div class="small muted">🏠 Heimstrecke${homeTracks(d).length > 1 ? 'n' : ''}: ${homeTracks(d).map(t => esc(t.name)).join(', ')}</div>` : ''}
    ${traitTag(d) ? `<div class="small">${traitTag(d)} <span class="muted">· ${TRAITS[traitOf(d)][3]}</span></div>` : ''}
    <div class="muted small">Potenzial <span class="stars">${stars(d.pot - lvlOff(), 72, 5)}</span> · ${d.starts || 0} Starts · ${d.pts} Pkt.${d.injured > 0 ? ' · <span class="neg">🚑 verletzt (' + d.injured + ')</span>' : ''}${train ? ' · Training ' + (d.trained === rk ? '✅ erledigt' : '1× pro Wochenende') : ''}</div></div>`;
}

function offersCard() {
  const os = state.offers.filter(o => drv(o.pid));
  if (!os.length) return '';
  return `<section class="card offers" data-flash="offers"><div class="cap">📨 Transferangebote · ${os.length}</div>${os.map(offerRow).join('')}</section>`;
}
function offerRow(o) {
  const d = drv(o.pid), t = offerTeam(o), left = o.r + 3 - state.round;
  const what = o.kind === 'buy' ? `bietet <b>${fmtMoney(o.fee)}</b> Ablöse` : `will ausleihen · Gebühr <b>${fmtMoney(o.fee)}</b> · ${o.seat ? '<b>als Stammfahrer 🏁</b>' : 'als Testfahrer'} bis Ende S${o.until}`;
  return `<div class="offer"><div class="pt"><b><i class="tdot" style="background:${t.color}"></i>${esc(t.name)} ${o.kind === 'loan' ? '🔁' : '💰'}</b><small>${what}</small>
      <small>für <b>${esc(d.name)}</b> (${roleName(d)}, ${d.age} J., ${ratingOf(d)}) · dein geschätzter Wert ${fmtMoney(myValue(d))}${o.kind === 'buy' && o.sellOn ? ' · inkl. 15 % Weiterverkaufsbeteiligung' : ''}</small>
      <small class="${left <= 1 ? 'neg' : 'muted'}">${left <= 1 ? '⏳ Letzte Chance – verfällt vor dem nächsten Rennen' : 'gültig bis nach dem nächsten Rennen'}</small></div>
    <div class="pbtns"><button class="btn sm primary" data-act="offyes" data-id="${o.id}">✅ Annehmen</button><button class="btn sm" data-act="offhaggle" data-id="${o.id}" ${o.haggled ? 'disabled' : ''}>💬 Mehr fordern</button><button class="btn sm danger" data-act="offno" data-id="${o.id}">✖ Ablehnen</button></div></div>`;
}
const sellBtn = d => `<div class="swaps"><button class="btn sm" data-act="sellist" data-id="${d.id}">${d.listed != null ? '📣 Von Transferliste nehmen' : '💰 Auf Transferliste'} · Wert ~${fmtMoney(myValue(d))}</button></div>`;
function moodTag(d) { return d.unhappy >= 3 ? ' · <span class="neg">😠 unzufrieden – entwickelt sich langsamer</span>' : d.unhappy >= 2 ? ' · <span class="neg">😕 wird unruhig</span>' : ''; }

function overviewTiles() {
  const pos = myPos(), lr = state.lastReport;
  const pT = playerTeam(), lu = lineup(state.teamId), st = state.staff.filter(x => x.teamId === state.teamId), off = lvlOff();
  const mean = (a, f) => a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0;
  const fl = ['factory', 'lab', 'wind', 'academy'].map(facLvl), f = forecastNet();
  const tile = (tab, icon, label, val, cls, sub) => `<button class="tile" data-act="tab" data-tab="${tab}"><span class="ti">${icon} ${label}</span><b class="tv ${cls}">${val}</b><small>${sub}</small></button>`;
  return `<section class="tiles">
    ${tile('dev', '🏎️', 'Auto', Math.round(ovr(pT.car)), rateCls(ovr(pT.car) - off + 8), 'Rang ' + carRank(state.teamId) + ' von 10')}
    ${tile('team', '👤', 'Fahrer', Math.round(mean(lu, drvOvr)), rateCls(mean(lu, drvOvr) - off), lu.map(d => esc(lastName(d.name))).join(' · '))}
    ${tile('team', '🎧', 'Personal', Math.round(mean(st, x => x.rating)), rateCls(mean(st, x => x.rating) - off * 0.6 + 6), st.length + ' Mitarbeiter')}
    ${tile('talent', '🌱', 'Talente', juniors().length + '/' + academyCap(state.academy.level), '', state.academy.level ? 'Akademie Stufe ' + state.academy.level : 'kein Jugendzentrum')}
    ${tile('dev', '🏗️', 'Anlagen', 'Ø ' + fmtNum(mean(fl, x => x), 1), '', state.build ? '🚧 ' + FAC[state.build.k].name : state.projects.length + ' Bauteil' + (state.projects.length === 1 ? '' : 'e') + ' in Arbeit')}
    ${tile('office', '💰', 'Finanzen', fmtMoneyS(state.money), state.money < 0 ? 'neg' : '', (f < 0 ? '' : '+') + fmtMoneyS(f) + ' / Rennen')}
    ${tile('market', '🔄', 'Markt', state.offers.length ? '📨 ' + state.offers.length : '›', '', state.offers.length ? 'Angebote für deine Fahrer' : 'Fahrer & Personal holen')}
    ${tile('stand', '🏆', 'Wertung', 'P' + pos, '', playerTeam().pts + ' Pkt. · Ziel P' + state.board.goal)}
    ${tile('news', '📰', 'Neuigkeiten', lr ? (lr.net < 0 ? '' : '+') + fmtMoneyS(lr.net) : '›', lr && lr.net < 0 ? 'neg' : '', lr ? 'Letztes Rennen · ' + esc(lr.track) : 'Nachrichten & Berichte')}
  </section>`;
}

const HQ_TABS = {
  home() {
    const tr = curTrack(), ts = teamStandings(), ds = driverStandings();
    const pos = ts.findIndex(t => t.id === state.teamId) + 1, pt = playerTeam();
    const rep = state.lastReport, lu = lineup(state.teamId);
    const inW = CAL_WEEKS[state.round] - state.week;
    const exp = state.round >= 10 ? expiring() : [];
    // schlankes Startmenü: nächstes Rennen, Themen-Kacheln, nur wichtige Hinweise
    const alerts = [state.offers.length ? ['market', `📨 <b>${state.offers.length} Transferangebot${state.offers.length > 1 ? 'e' : ''}</b> eingegangen – ansehen ›`] : null,
      state.inv.offer ? ['office', '🤝 <b>Investor</b> wartet auf Antwort – ansehen ›'] : null,
      exp.length ? ['team', `⚠️ Verträge laufen aus: ${exp.map(x => esc(lastName(x.name))).join(', ')} – verlängern ›`] : null].filter(Boolean);
    return `${minusCard()}<section class="card next">
        <div class="cap">Nächstes Rennen · ${state.round + 1}/${state.calendar.length} · ${inW > 0 ? 'in ' + inW + (inW === 1 ? ' Woche' : ' Wochen') : 'diese Woche'}</div>
        <div class="nexttop"><canvas id="miniCv" class="mini sm"></canvas><div><h2>${esc(tr.name)}</h2><div class="muted">${esc(tr.country)} · ${tr.laps} Runden · Regen ${Math.round(tr.rain * 100)} %</div></div></div>
        ${state.calendar[state.round].cancel ? `<p class="small neg">⛈️ Abgesagt: ${esc(state.calendar[state.round].cancel)}</p>` : state.calendar[state.round].heat ? '<p class="small neg">🌡️ Hitzewelle: Reifen verschleißen schneller</p>' : ''}
        <button class="btn primary big wide" data-act="weekend">${state.calendar[state.round].cancel ? 'Weiter – Rennen fällt aus ›' : state.weekend ? 'Weiter zum Rennwochenende ›' : 'Zum Rennwochenende ›'}</button>
      </section>
      ${boardCard(true)}
      ${alerts.length ? `<section class="card alerts">${alerts.map(a => `<button class="alert" data-act="tab" data-tab="${a[0]}">${a[1]}</button>`).join('')}</section>` : ''}
      ${overviewTiles()}
      ${rep ? '' : `<section class="card"><div class="cap">Willkommen, Teamchef!</div><p class="muted small">Tippe auf eine Kachel, um zu einem Bereich zu springen – oder nutze die Leiste unten. Mit <b>‹</b> oben links kommst du jederzeit zurück zur Zentrale.</p></section>`}`;
  },

  news() {
    const tr = curTrack(), ts = teamStandings(), ds = driverStandings();
    const pos = ts.findIndex(t => t.id === state.teamId) + 1, pt = playerTeam();
    const rep = state.lastReport, lu = lineup(state.teamId);
    return `${offersCard()}${investorCard()}${legacyCard()}
      ${state.projects.length ? `<section class="card"><div class="cap">Fabrik · ${state.projects.length}/${factorySlots()} Projekte</div>${state.projects.map(projRow).join('')}</section>` : ''}
      ${state.build ? `<section class="card"><div class="cap">Baustelle</div>${buildRow()}</section>` : ''}
      ${state.news.length ? `<section class="card"><div class="cap">Neuigkeiten</div>${state.news.slice(0, 8).map(n => `<div class="news">${esc(n.txt)}<small>S${n.s} · Woche ${n.w}</small></div>`).join('')}</section>` : ''}
      <section class="card">
        <div class="cap">Dein Team</div>
        <div class="stats3"><div><b>P${pos}</b><small>Konstrukteure</small></div><div><b>${pt.pts}</b><small>Punkte</small></div><div><b>${Math.round(ovr(pt.car))}</b><small>Auto-Wert</small></div></div>
        ${lu.map(d => `<div class="qrow"><span class="p">${ds.indexOf(d) >= 0 ? 'P' + (ds.indexOf(d) + 1) : '–'}</span><span class="tc" style="background:${pt.color}"></span><span class="n">${esc(d.name)}${d.role === 'reserve' ? ' <small class="badge">Ersatz</small>' : ''}</span><span class="pts">${d.pts} Pkt.</span></div>`).join('')}
      </section>
      ${rep ? `<section class="card">
        <div class="cap">Letztes Rennen · ${esc(rep.track)}</div>
        <div class="qlist">${rep.rows.map(x => { const d = drv(x.id), t = team(d.teamId) || { color: '#555' }; return `<div class="qrow${x.isP ? ' me' : ''}"><span class="p">${x.pos}</span><span class="tc" style="background:${t.color}"></span><span class="n">${esc(d.name)}</span><span class="g">${x.gap}</span><span class="pts">${x.pts ? '+' + x.pts : ''}</span></div>`; }).join('')}</div>
        <div class="fin total"><span>Bilanz</span><b class="${rep.net < 0 ? 'neg' : 'pos'}">${rep.net < 0 ? '' : '+'}${fmtMoney(rep.net)}</b></div>
      </section>` : `<section class="card"><div class="cap">Willkommen, Teamchef!</div><p class="muted">Baue dein Team im Reiter <b>Team</b> auf (dort findest du auch den <b>Markt</b>), entdecke <b>Talente</b> für deine Akademie, gib in der <b>Technik</b> neue Bauteile in Auftrag und behalte im <b>Büro</b> Finanzen, Sponsoren und Wertung im Blick. Im Rennen entscheidest du über Fahrmodus, Motor, Teamorder und Boxenstopps.</p></section>`}`;
  },

  team() {
    const rk = roundKey(), pid = state.teamId, seats = raceSeats(pid), res = reserveOf(pid);
    const seatCard = s => { const d = seats.find(x => x.seat === s); const title = '🏎️ Stammfahrer · Cockpit ' + (s + 1); return d ? personCard(d, title, drvStats(d, rk, true) + sellBtn(d)) : emptyCard(title, 'drivers'); };
    const resCard = res
      ? personCard(res, '🧑‍🚀 Ersatz- & Testfahrer', drvStats(res, rk, true) + `<div class="swaps">${seats.map(x => `<button class="btn sm" data-act="promote" data-id="${res.id}" data-out="${x.id}">⬆️ Ins Cockpit statt ${esc(lastName(x.name))}</button>`).join('')}</div>` + sellBtn(res))
      : emptyCard('🧑‍🚀 Ersatzfahrer', 'drivers');
    const eng = s => { const x = staffOf(pid, 'eng', s), dn = seats.find(d => d.seat === s); const title = '🎧 Renningenieur · ' + (dn ? esc(lastName(dn.name)) : 'Cockpit ' + (s + 1)); return x ? personCard(x, title, `<div class="eff">${staffEffect(x)}</div>${staffDev(x)}`) : emptyCard(title, 'eng'); };
    const st = role => { const x = staffOf(pid, role), title = STAFF_ROLES[role].icon + ' ' + STAFF_ROLES[role].name; return x ? personCard(x, title, `<div class="eff">${staffEffect(x)}</div>${staffDev(x)}`) : emptyCard(title, 'staff'); };
    return `<section class="card"><div class="cap">Gehälter</div><div class="fin"><span>Gesamt pro Saison</span><b>${fmtMoney(payroll())}</b></div><div class="fin"><span>Pro Rennen</span><b>${fmtMoney(payroll() / RACES)}</b></div></section>
      <div class="sect">🏎️ Fahrer</div>${seatCard(0)}${seatCard(1)}${resCard}
      <div class="sect">🎧 Renningenieure</div>${eng(0)}${eng(1)}
      <div class="sect">🏢 Personal</div>${st('td')}${st('pit')}${st('scout')}
      <section class="card"><div class="cap">So funktionieren Verträge</div><p class="muted small">Verträge laufen bis zum Ende der angegebenen Saison. Wer nicht verlängert wird, verlässt das Team nach der Saison. Bei einer Entlassung ist eine Abfindung von 50 % des Restgehalts fällig. Die Gehälter werden anteilig nach jedem Rennen gezahlt.</p></section>`;
  },

  market() {
    const kinds = { drivers: 'Fahrer', eng: 'Ingenieure', staff: 'Personal' };
    if (ui.mkt === 'ext') ui.mkt = 'drivers';
    if (ui.mkt === 'drivers') ensureExtMarket();
    let list;
    // Fahrer der eigenen Liga und – mit kleinem Hinweis – Fahrer aus anderen Ligen in einer Liste
    if (ui.mkt === 'drivers') list = state.drivers.filter(d => ['race', 'reserve', 'free', 'ext'].includes(d.role) && d.teamId !== state.teamId && !d.loan);
    else if (ui.mkt === 'eng') list = state.staff.filter(x => x.role === 'eng' && x.teamId !== state.teamId && !x.retired);
    else list = state.staff.filter(x => x.role !== 'eng' && (!ui.mktRole || x.role === ui.mktRole) && x.teamId !== state.teamId && !x.retired);
    if (ui.mktFree) list = list.filter(x => !x.teamId && !x.ext);   // Fahrer anderer Ligen haben alle einen Vertrag
    list.sort((a, b) => ratingOf(b) - ratingOf(a));
    const rk = roundKey();
    const rows = list.map(x => {
      const r = ratingOf(x), t = x.teamId ? team(x.teamId) : null, fee = feeOf(x), dem = demandOf(x);
      const role = isStaff(x) ? staffTitle(x) : x.ext ? (x.ext.tier > curTier() ? '⬆️ höhere Liga' : x.ext.tier < curTier() ? '⬇️ untere Liga' : '↔️ gleiche Stufe') : (x.role === 'race' ? fm(x, 'Stammfahrer', 'Stammfahrerin') : x.role === 'reserve' ? fm(x, 'Ersatzfahrer', 'Ersatzfahrerin') : fm(x, 'Fahrer', 'Fahrerin'));
      const extra = isStaff(x) ? ' · ' + staffTrend(addStaffDev(x))[0] + ' <span class="stars">' + stars(x.pot - lvlOff() * 0.6, 52, 9) + '</span>' : ' · <span class="stars">' + stars(x.pot - lvlOff(), 72, 5) + '</span>' + (traitOf(x) ? ' · ' + TRAITS[traitOf(x)][0] + ' ' + fm(x, TRAITS[traitOf(x)][1], TRAITS[traitOf(x)][2]) : '');
      const refused = x.refused === rk;
      return `<button class="mrow${refused ? ' refused' : ''}" data-act="deal" data-id="${x.id}">${face(x, 'sm')}<span class="rt ${rateCls(r)}">${r}</span><span class="mi"><b>${esc(x.name)}</b><small>${role} · ${x.age} J. · ${x.nat}${extra}</small><small>${x.ext ? `<i class="tdot" style="background:${x.ext.color}"></i>${esc(x.ext.team)} · ${esc(x.ext.lg)} (Stufe ${x.ext.tier})` : t ? `<i class="tdot" style="background:${t.color}"></i>${esc(t.name)} · bis S${x.contract}` : '<span class="pos">Vertragsfrei</span>'}${refused ? ' · <span class="neg">lehnt ab</span>' : ''}${wantsToStay(x) ? ' · <span class="neg">🔒 will bleiben</span>' : ''}</small></span><span class="mr"><b>${fmtMoney(dem)}</b><small>pro Jahr</small><small>${fee ? 'Ablöse ' + fmtMoney(fee) : 'ablösefrei'}</small></span></button>`;
    }).join('');
    return `${offersCard()}<section class="card"><div class="seg">${Object.keys(kinds).map(k => `<button data-act="mkt" data-v="${k}" class="${ui.mkt === k ? 'on' : ''}">${kinds[k]}</button>`).join('')}</div>
      ${ui.mkt === 'staff' ? `<div class="seg" style="margin-top:6px">${[['', 'Alle'], ['td', '📐 Techn. Dir.'], ['pit', '🔧 Boxencrew'], ['scout', '🔭 Scout']].map(r => `<button data-act="mktrole" data-v="${r[0]}" class="${(ui.mktRole || '') === r[0] ? 'on' : ''}">${r[1]}</button>`).join('')}</div>` : ''}
      ${`<div class="seg" style="margin-top:6px"><button data-act="mktfree" data-v="0" class="${!ui.mktFree ? 'on' : ''}">Alle</button><button data-act="mktfree" data-v="1" class="${ui.mktFree ? 'on' : ''}">Nur vertragsfrei</button></div>`}
      <p class="muted small" style="margin:8px 0 0">Budget ${fmtMoney(state.money)} · Tippe auf eine Person, um ein Angebot zu machen. Spieler anderer Teams kosten Ablöse.${ui.mkt === 'drivers' ? '<br>⬆️⬇️↔️ = Fahrer aus einer anderen Liga: aus höheren Ligen stärker, aber teurer; aus unteren Ligen günstig. Sie wechseln alle 4 Rennen.' : ''}</p></section>
      <div class="mlist">${rows || '<p class="muted">Niemand gefunden.</p>'}</div>`;
  },

  talent() {
    const sc = state.scouting, scout = staffOf(state.teamId, 'scout'), ac = state.academy, js = juniors(), cap = academyCap(ac.level), rk = roundKey();
    const full = js.length >= cap;
    return `${offersCard()}<section class="card" data-flash="scout">
        <div class="cap">🔭 Scouting · ${scout ? esc(scout.name) + ' (' + scout.rating + ')' : 'kein Chefscout (45)'}</div>
        <div class="seg">${Object.keys(REGIONS).map(k => `<button data-act="region" data-v="${k}" class="${sc.region === k ? 'on' : ''}${sc.region === k && (sc.arrive || 0) > state.week ? ' travel' : ''}">${REGIONS[k].name.split(' ')[0]}</button>`).join('')}</div>
        ${(sc.arrive || 0) > state.week
          ? `<div class="status travel">🧳 Unterwegs nach <b>${REGIONS[sc.region].name}</b> – erste Berichte frühestens ab Woche ${sc.arrive}.</div>`
          : `<div class="status">📍 Sucht in <b>${REGIONS[sc.region].name}</b>. Neue Berichte kommen im Laufe der Wochen – je besser der Scout, desto mehr Talente und desto genauer die Einschätzung.</div>`}
        ${sc.reports.length ? sc.reports.map(p => `<div class="prow"><button class="rej" data-act="reject" data-id="${p.id}" title="Ablehnen" aria-label="Talent ablehnen">✖</button>${face(p, 'sm')}
          <div class="pinfo"><b>${esc(p.name)}</b><small>${p.nat} · ${p.age} J. · Tempo ${p.pace} · Konstanz ${p.cons} · Reifen ${p.tyre}</small><small>Potenzial <b class="pot">${p.est.lo}–${p.est.hi}</b> <span class="stars">${stars((p.est.lo + p.est.hi) / 2 - lvlOff(), 72, 5)}</span>${p.watched ? ' · 🔍 genauer beobachtet' : ''} · ${REGIONS[p.region] ? REGIONS[p.region].name.split(' ')[0] : ''}${p.found != null ? ', Woche ' + p.found : ''}</small></div>
          <div class="pbtns"><button class="btn sm" data-act="watch" data-id="${p.id}" ${p.watched === rk || state.money < Mx(0.15) ? 'disabled' : ''}>🔍 Beobachten · ${fmtMoneyS(Mx(0.15))}</button><button class="btn sm primary" data-act="sign" data-id="${p.id}" ${full || p.refused || state.money < p.fee ? 'disabled' : ''}>${p.refused ? '🙅 Hat abgesagt' : 'Aufnehmen · ' + fmtMoneyS(p.fee)}</button></div>
        </div>`).join('') : '<p class="muted">Noch keine Berichte – dein Scout ist auf der Suche.</p>'}
      </section>
      <section class="card" data-flash="academy">
        <div class="cap">🌱 Jugendakademie</div>
        <div class="acad">${facPips(ac.level)}
          <div class="acad-kv"><span>Plätze <b>${js.length}/${cap}</b></span><span>Entwicklungstempo <b>×${fmtNum(academySpeed(ac.level) / academySpeed(1), 2)}</b></span></div></div>
        ${ac.level >= FAC_MAX ? '<p class="muted small">✅ Höchste Ausbaustufe erreicht.</p>'
          : state.build && state.build.k === 'academy' ? buildRow()
          : `${ac.level === 0 ? '<div class="status travel">🚧 Dein Team hat noch <b>kein Jugendzentrum</b>. Dein Scout findet zwar Talente, aber aufnehmen kannst du sie erst nach dem Bau.</div>' : ''}<button class="btn wide ${ac.level === 0 ? 'primary' : ''}" data-act="facup" data-k="academy" ${state.build ? 'disabled' : ''}>🏗️ ${ac.level === 0 ? 'Jugendzentrum bauen' : 'Ausbau auf Stufe ' + (ac.level + 1)} · ${fmtMoney(facCost('academy', ac.level))} · ${FAC_WEEKS[ac.level]} Wochen</button>${state.build ? `<p class="muted small">Gerade läuft schon eine Baustelle (${FAC[state.build.k].name}).</p>` : ''}`}
        ${js.length ? js.map(j => `<div class="prow">${face(j, 'sm')}
          <div class="pinfo"><b>${esc(j.name)}</b><small>${j.nat} · ${j.age} J. · Tempo ${Math.round(j.pace)} · Konstanz ${Math.round(j.cons)} · Reifen ${Math.round(j.tyre)}</small><small>Potenzial <b class="pot">${j.est ? j.est.lo + '–' + j.est.hi : j.pot}</b> <span class="stars">${stars((j.est ? (j.est.lo + j.est.hi) / 2 : j.pot) - lvlOff(), 72, 5)}</span> · Wert ~${fmtMoney(myValue(j))}${j.listed != null ? ' · 📣 auf Transferliste' : ''}${moodTag(j)}</small></div>
          <div class="pbtns">${freeSeat() != null ? `<button class="btn sm primary" data-act="jseat" data-id="${j.id}" ${j.age < 17 ? 'disabled' : ''}>🏁 Ins freie Cockpit${j.age < 17 ? ' (ab 17)' : ''}</button>` : ''}<button class="btn sm" data-act="jpromote" data-id="${j.id}" ${j.age < 17 ? 'disabled' : ''}>⬆️ Zum Ersatzfahrer${j.age < 17 ? ' (ab 17)' : ''}</button><button class="btn sm" data-act="sellist" data-id="${j.id}">${j.listed != null ? '📣 Zurückziehen' : '💰 Verkaufen'}</button><button class="btn sm danger" data-act="jfire" data-id="${j.id}">Entlassen</button></div>
        </div>`).join('') : '<p class="muted small">Noch keine Talente in der Akademie. Nimm vielversprechende Fahrer aus den Scouting-Berichten auf.</p>'}
        ${myLoans().length ? `<div class="subcap">🔁 Verliehen</div>${myLoans().map(d => { const t = team(d.loan.team); return `<div class="prow"><div class="pinfo"><b>${esc(d.name)}</b><small>bei <i class="tdot" style="background:${t.color}"></i>${esc(t.name)} · ${d.role === 'race' ? 'Stammfahrer' : 'Testfahrer'} · bis Ende S${d.loan.until}</small><small>Tempo ${Math.round(d.pace)} <span class="pos">(+${fmtNum(d.pace - d.loan.pace0, 1)} seit Leihbeginn)</span> · ${(d.starts || 0) - d.loan.starts0} Rennen · ${d.pts} Pkt.</small></div></div>`; }).join('')}` : ''}
        <p class="muted small">Talente entwickeln sich nach jedem Rennen weiter (je höher die Stufe, desto schneller) und die Potenzial-Einschätzung wird genauer. Unterhalt: ${fmtMoney(round01(Mx(0.1) * RF))} pro Talent und Rennen.<br>💰 Gute Talente kannst du verkaufen (Ablöse nach Potenzial, Alter und Stärke – bei Verkauf bis 23 J. mit 15 % Weiterverkaufsbeteiligung) oder an kleinere Teams verleihen: Als Stammfahrer entwickeln sie sich dort am schnellsten.</p>
      </section>`;
  },

  dev() {
    const t = playerTeam(), td = staffOf(state.teamId, 'td'), busy = state.projects.length >= factorySlots();
    return `<section class="card">
        <div class="cap">🏭 Fabrik · ${state.projects.length}/${factorySlots()} Projekte · Woche ${state.week}</div>
        ${state.projects.length ? state.projects.map(projRow).join('') : '<p class="muted small">Keine laufenden Projekte. Gib unten neue Bauteile in Auftrag.</p>'}
        <p class="muted small">📐 Technischer Direktor: ${td ? esc(td.name) + ' (' + td.rating + ')' : 'unbesetzt (45)'} · ${td ? staffEffect(td) : ''}</p>
      </section>
      <section class="card" data-flash="fac">
        <div class="cap">🏗️ Infrastruktur · Unterhalt ${fmtMoney(facUpkeep())} pro Rennen</div>
        ${state.build ? buildRow() : '<p class="muted small">Es kann immer nur eine Baustelle gleichzeitig laufen. Ausbauten sind teuer, dauern Wochen und erhöhen die laufenden Kosten – lohnen sich aber über Jahre.</p>'}
        ${['factory', 'lab', 'wind'].map(facRow).join('')}
      </section>
      ${engineCard()}
      <section class="card"><div class="cap">📊 Profil deines Autos</div><p class="small">Stärke: <b>${carProfile(t).best}</b> · Schwäche: <b>${carProfile(t).worst}</b><br><span class="muted">Strecken mit langen Geraden belohnen den Motor, kurvige Strecken die Aerodynamik, das Chassis zählt überall.</span></p></section>
      ${Object.keys(AREAS).map(area => {
        const v = t.car[area];
        const capped = area === 'engine' && engCapped();
        return `<section class="card"><div class="uptop"><b>${AREAS[area][0]}</b><span>${Math.round(v)}${area === 'engine' && !isWorks(t) ? ' <small class="muted">/ max ' + Math.round(engCap(t)) + '</small>' : ''}</span></div>${bar(v)}<div class="muted small">${AREAS[area][1]}</div>${capped ? '<div class="status travel">🔒 Kundenmotor am Limit der Spezifikation – Upgrades erst, wenn der Hersteller weiterentwickelt (oder siehe Motor-Optionen oben).</div>' : ''}
          ${PARTS[area].map(part => {
            const running = state.projects.find(p => p.part === part[0]);
            const sp = partSpec(area, part), ex = partSpec(area, part, true);
            return `<div class="part"><div class="pt"><b>⬆️ Upgrade</b><small>+${fmtNum(sp.gain, 1)} · ${sp.weeks} ${sp.weeks === 1 ? 'Woche' : 'Wochen'} · ${fmtMoney(sp.cost)}</small></div>
              ${running ? '<span class="tag pit">in Arbeit</span>' : `<div class="pb"><button class="btn sm" data-act="build" data-a="${area}" data-p="${part[0]}" ${busy || capped || state.money < sp.cost ? 'disabled' : ''}>Bauen</button><button class="btn sm" data-act="build" data-a="${area}" data-p="${part[0]}" data-x="1" ${busy || capped || state.money < ex.cost ? 'disabled' : ''}>⚡ ${ex.weeks} Wo. · ${fmtNum(ex.cost / M, 1)}</button></div>`}</div>`;
          }).join('')}</section>`;
      }).join('')}
      <section class="card"><p class="muted small">Bauteile werden in der Fabrik gefertigt und sind erst nach Ablauf der Bauzeit am Auto. Der tatsächliche Gewinn kann um ±25 % vom Plan abweichen. Express-Fertigung kostet 50 % mehr. Die Konkurrenz entwickelt ebenfalls weiter!</p></section>`;
  },

  office() { return leagueInfoCard() + boardCard(false) + investorCard() + legacyCard() + financeCard() + sponsorCard() + repCard(); },

  stand() { return standingsHTML(); },
};
function facPips(l) { return `<div class="lvl">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}<b>Stufe ${l}</b></div>`; }
function facRow(k) {
  const l = facLvl(k), f = FAC[k], b = state.build, mine = b && b.k === k;
  const btn = l >= FAC_MAX ? '<span class="muted small">✅ Maximal ausgebaut</span>'
    : mine ? '<span class="tag pit">im Bau</span>'
    : `<button class="btn sm" data-act="facup" data-k="${k}" ${b ? 'disabled' : ''}>🏗️ Stufe ${l + 1} · ${fmtMoney(facCost(k, l))} · ${FAC_WEEKS[l]} Wo.</button>`;
  return `<div class="fac"><div class="pt"><b>${f.icon} ${f.name}</b>${facPips(l)}<small>${facEffect(k, l)}${l < FAC_MAX ? ' → <span class="pos">' + facEffect(k, l + 1) + '</span>' : ''}</small></div><div class="pb">${btn}</div></div>`;
}
function buildRow() {
  const b = state.build, prog = clamp((state.week - b.start) / Math.max(1, b.done - b.start), 0, 1);
  return `<div class="proj"><div class="pt"><b>🏗️ ${FAC[b.k].name} → Stufe ${b.to}</b><small>fertig in Woche ${b.done} · ${readyLabel(b.done)}</small></div><div class="bar"><i style="width:${Math.max(4, prog * 100)}%;background:#fb8c00"></i></div></div>`;
}
function projRow(p) {
  const prog = clamp((state.week - p.start) / Math.max(1, p.done - p.start), 0, 1);
  return `<div class="proj"><div class="pt"><b>${esc(p.name)}</b><small>${AREAS[p.area][0]} +${fmtNum(p.gain, 1)} erwartet · fertig in Woche ${p.done} · ${readyLabel(p.done)}</small></div><div class="bar"><i style="width:${Math.max(4, prog * 100)}%;background:#1e88e5"></i></div></div>`;
}

// Wie gut passt ein Auto zur Strecke? Aerodynamik zählt in Kurven, Motor auf Geraden, Chassis überall.
const trackPerf = (t, tr) => t.car.aero * tr.wA + t.car.engine * tr.wP + t.car.chassis * (1 - tr.wA - tr.wP);
function carProfile(t) {
  const o = state.teams.filter(x => x !== t), avg = a => o.reduce((s, x) => s + x.car[a], 0) / o.length;
  const d = { aero: t.car.aero - avg('aero'), engine: t.car.engine - avg('engine'), chassis: t.car.chassis - avg('chassis') };
  const nm = { aero: 'Kurven (Aerodynamik)', engine: 'Geraden (Motor)', chassis: 'Allround (Chassis)' };
  const ks = Object.keys(d).sort((a, b) => d[b] - d[a]);
  return { best: nm[ks[0]], worst: nm[ks[2]], d };
}
function trackFitCard(tr) {
  const pT = playerTeam(), here = state.teams.slice().sort((a, b) => trackPerf(b, tr) - trackPerf(a, tr)).indexOf(pT) + 1, all = carRank(pT.id);
  const pf = carProfile(pT), kind = tr.wP - tr.wA > 0.08 ? 'Geraden' : tr.wA - tr.wP > 0.08 ? 'Kurven' : 'ausgewogen';
  const diff = all - here, txt = diff >= 2 ? '<span class="pos">Diese Strecke liegt deinem Auto!</span>' : diff <= -2 ? '<span class="neg">Diese Strecke liegt deinem Auto nicht.</span>' : 'Dein Auto ist hier etwa so stark wie sonst.';
  return `<section class="card"><div class="cap">🏎️ Streckenpassung</div>
    <div class="fin"><span>Strecke: ${kind === 'ausgewogen' ? 'ausgewogen' : 'betont ' + kind}</span><b>Dein Auto hier: P${here} von ${state.teams.length}</b></div>
    <p class="small">${txt} Insgesamt ist dein Auto P${all}. Stärke: <b>${pf.best}</b> · Schwäche: <b>${pf.worst}</b>.</p></section>`;
}

/* ---------- Fahrer-Eigenschaften (fest pro Fahrer, etwa jeder Zweite hat eine) ---------- */
const TRAITS = {
  rain: ['🌧️', 'Regenspezialist', 'Regenspezialistin', 'deutlich schneller auf nasser Strecke'],
  tyre: ['🛞', 'Reifenflüsterer', 'Reifenflüsterin', '10 % weniger Reifenverschleiß'],
  attack: ['⚔️', 'Angriffslustig', 'Angriffslustig', 'kommt deutlich leichter an Gegnern vorbei'],
  defend: ['🛡️', 'Schwer zu überholen', 'Schwer zu überholen', 'Gegner kommen kaum vorbei'],
  start: ['🚀', 'Startrakete', 'Startrakete', 'erwischt oft einen Traumstart'],
  quali: ['⏱️', 'Qualifying-Ass', 'Qualifying-Ass', 'findet auf einer schnellen Runde das letzte Zehntel'],
  calm: ['🧘', 'Nervenstark', 'Nervenstark', 'macht deutlich weniger Fahrfehler'],
  hot: ['🔥', 'Heißsporn', 'Heißsporn', 'etwas schneller, aber dreht sich öfter'],
  late: ['🎯', 'Spätbremser', 'Spätbremserin', 'gewinnt in Zweikämpfen oft die Bremszone'],
  fuel: ['⛽', 'Spritsparer', 'Spritsparerin', 'verbraucht 6 % weniger Sprit'],
  team: ['🤝', 'Teamplayer', 'Teamplayerin', 'nutzt den Windschatten des Teamkollegen besser'],
  stamina: ['🏃', 'Ausdauernd', 'Ausdauernd', 'wird in der zweiten Rennhälfte schneller'],
  cool: ['🧊', 'Kühler Kopf', 'Kühler Kopf', 'macht unter Druck kaum Fehler'],
  wet0: ['☀️', 'Hitzefest', 'Hitzefest', 'Reifen leiden bei Hitze weniger'],
};
const TRAIT_KEYS = Object.keys(TRAITS);
function traitOf(d) {
  if (!d || isStaff(d)) return null;
  if (d.trait) return d.trait;
  const r0 = seedRng(d.id + '|trait');   // wer schon eine Fähigkeit hatte, behält genau diese
  if (r0() < 0.5) return TRAIT_KEYS[Math.floor(r0() * 6) % 6];
  const r = seedRng(d.id + '|trait2');
  return TRAIT_KEYS[Math.floor(r() * TRAIT_KEYS.length) % TRAIT_KEYS.length];
}
const traitTag = d => { const t = traitOf(d); return t ? `<span class="trait" title="${TRAITS[t][3]}">${TRAITS[t][0]} ${fm(d, TRAITS[t][1], TRAITS[t][2])}</span>` : ''; };

/* ---------- Gesichter: einfache gezeichnete Porträts, passend zu Herkunft, Alter und Beruf ---------- */
const SKIN = { eu: ['#f5d7bb', '#eec4a0', '#e2b28b', '#f8e0cb'], sa: ['#dcaa80', '#c99063', '#ad7446', '#e8b992'], as: ['#f3d1ac', '#eac195', '#dfb185'],
  sas: ['#bf8352', '#a86c41', '#925c37'], af: ['#7d4c2c', '#5f3a22', '#93603a'], na: ['#f5d7bb', '#e4b089', '#ad7446', '#7d4c2c', '#f3d1ac'] };
const NAT_SKIN = { BR: 'sa', AR: 'sa', CO: 'sa', CL: 'sa', MX: 'sa', UY: 'sa', PE: 'sa', JP: 'as', KR: 'as', CN: 'as', TH: 'as', MY: 'as', SG: 'as', VN: 'as',
  IN: 'sas', AE: 'sas', SA: 'sas', EG: 'sas', MA: 'sas', DZ: 'sas', ZA: 'af', KE: 'af', TZ: 'af', US: 'na', CA: 'na', AU: 'eu', NZ: 'eu' };
const HAIR = { eu: ['#2b1d14', '#4a3020', '#6f4a2a', '#a9844f', '#d6b676', '#8a3b1c', '#1c1612'], dark: ['#15100c', '#241a12', '#33241a'] };
const FACE_CACHE = new Map();
function shade(hex, f) { const n = parseInt(hex.slice(1), 16), c = v => Math.round(clamp(v * f, 0, 255)); return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); }
function faceKind(x) { return isStaff(x) ? x.role : 'drv'; }
function faceSVG(x) {
  const kind = faceKind(x), t = x.teamId ? team(x.teamId) : null, col = t ? t.color : '#607d8b', age = Math.floor(x.age || 30);
  const key = x.id + '|' + kind + '|' + col + '|' + age;
  if (FACE_CACHE.has(key)) return FACE_CACHE.get(key);
  const r = seedRng(x.id + x.name), rp = a => a[Math.floor(r() * a.length) % a.length], f = isFem(x);
  const reg = NAT_SKIN[x.nat] || 'eu', skin = rp(SKIN[reg]), skinD = shade(skin, 0.86), skinDD = shade(skin, 0.74);
  const lum = (n => ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11))(parseInt(skin.slice(1), 16));
  const darkHair = lum < 185 || !(reg === 'eu' || (reg === 'na' && r() < 0.6));   // dunklere Haut → dunkle Haare
  let hair = rp(darkHair ? HAIR.dark : HAIR.eu);
  const grey = age >= 58 ? 2 : age >= 47 && r() < 0.55 ? 1 : 0;
  if (grey) hair = grey === 2 ? '#d6d6d6' : '#9a9a9a';
  const cap = kind === 'drv' || kind === 'pit', capCol = kind === 'pit' ? '#56606f' : col, capD = shade(capCol, 0.7);
  // Merkmale – alle aus derselben festen Zufallsfolge, damit jede Person immer gleich aussieht
  const style = Math.floor(r() * 4), fw = 9 + r() * 1.1, fh = 10.6 + r() * 0.9, eyeR = 1.05 + r() * 0.3, mouthV = Math.floor(r() * 3);
  const beardV = !f && age >= 23 ? (r() < 0.22 ? 'full' : r() < 0.25 ? 'stubble' : r() < 0.12 ? 'mous' : '') : '';
  const glasses = kind === 'td' || (kind !== 'drv' && kind !== 'pit' && r() < 0.2);
  const bald = !f && !cap && age >= 46 && r() < 0.4;
  const freck = !darkHair && reg !== 'sas' && reg !== 'af' && r() < 0.15;
  const browY = cap ? 19.1 : 18.6, eyeY = 21.8, mouthY = 28.6, top = 21 - fh;   // top = Scheitelpunkt des Kopfes
  const o = [];

  // 1) Kleidung
  const body = kind === 'td' ? '#2f3542' : kind === 'scout' ? '#6b5a48' : col;
  o.push(`<path d="M5 48 C5 38.5 13 34 24 34 C35 34 43 38.5 43 48 Z" fill="${body}"/>`);
  if (kind === 'drv' || kind === 'pit') o.push(`<path d="M18.2 34.6 L24 40.4 L29.8 34.6" fill="none" stroke="#fff" stroke-width="1.5" opacity=".9"/><path d="M9.5 42 L15 39.6 M38.5 42 L33 39.6" stroke="${shade(body, 0.72)}" stroke-width="1.8"/>`);
  if (kind === 'eng') o.push(`<path d="M19.6 34.2 L24 38.6 L28.4 34.2 Z" fill="#f1f3f6"/>`);
  if (kind === 'td') o.push(`<path d="M19.6 34.2 L24 39.8 L28.4 34.2 Z" fill="#e8eaf0"/><path d="M24 39.6 L23 46.5 L24 47.6 L25 46.5 Z" fill="${col}"/>`);
  if (kind === 'scout') o.push(`<path d="M17.4 34.4 Q24 38.6 30.6 34.4 L30.6 36.8 Q24 40.6 17.4 36.8 Z" fill="${col}"/>`);

  // 2) lange Haare hinter dem Kopf
  if (f && !cap && style !== 2) o.push(`<path d="M13.6 19 Q12 31 14.4 ${style === 3 ? 33 : 37} L33.6 ${style === 3 ? 33 : 37} Q36 31 34.4 19 Z" fill="${hair}"/>`);
  if (f && !cap && style === 2) o.push(`<circle cx="24" cy="7.6" r="3.6" fill="${hair}"/>`);   // Dutt
  if (f && cap) o.push(`<path d="M14.2 17.5 Q13 24 14 30 L15.9 29.2 Q15.2 23.5 15.7 17.5 Z M33.8 17.5 Q35 24 34 30 L32.1 29.2 Q32.8 23.5 32.3 17.5 Z" fill="${hair}"/>`);

  // 3) Hals und Ohren, 4) Kopf
  o.push(`<path d="M20 27 L28 27 L28.4 35 Q24 37 19.6 35 Z" fill="${skinD}"/>`);
  o.push(`<ellipse cx="${(24 - fw - 0.2).toFixed(2)}" cy="22.4" rx="1.9" ry="2.5" fill="${skinD}"/><ellipse cx="${(24 + fw + 0.2).toFixed(2)}" cy="22.4" rx="1.9" ry="2.5" fill="${skinD}"/>`);
  o.push(`<ellipse cx="24" cy="21" rx="${fw.toFixed(2)}" ry="${fh.toFixed(2)}" fill="${skin}"/>`);

  // 5) Bart – liegt um den Mund herum, der Mund wird danach darübergezeichnet
  const jaw = `M${(24 - fw + 0.3).toFixed(2)} 21.5 Q${(24 - fw + 0.4).toFixed(2)} 30.5 19 32.6 Q24 34.4 29 32.6 Q${(24 + fw - 0.4).toFixed(2)} 30.5 ${(24 + fw - 0.3).toFixed(2)} 21.5 Q${(24 + fw - 1.4).toFixed(2)} 26.6 28.6 27 Q24 26 19.4 27 Q${(24 - fw + 1.4).toFixed(2)} 26.6 ${(24 - fw + 0.3).toFixed(2)} 21.5 Z`;
  if (beardV === 'full') o.push(`<path d="${jaw}" fill="${hair}"/>`);
  if (beardV === 'stubble') o.push(`<path d="M${(24 - fw + 0.6).toFixed(2)} 24 Q${(24 - fw + 1).toFixed(2)} 31 19.2 32.6 Q24 34.2 28.8 32.6 Q${(24 + fw - 1).toFixed(2)} 31 ${(24 + fw - 0.6).toFixed(2)} 24 Q${(24 + fw - 2).toFixed(2)} 30.4 24 31.2 Q${(24 - fw + 2).toFixed(2)} 30.4 ${(24 - fw + 0.6).toFixed(2)} 24 Z" fill="${hair}" opacity="${darkHair ? 0.22 : 0.16}"/>`);
  if (beardV === 'full' || beardV === 'mous') o.push(`<path d="M20.4 27.7 Q24 26 27.6 27.7 Q26.6 28.5 24 28 Q21.4 28.5 20.4 27.7 Z" fill="${hair}"/>`);

  // 6) Haare oben bzw. Kappe
  if (cap) {
    if (!f) o.push(`<path d="M${(24 - fw + 0.5).toFixed(2)} 17.2 Q${(24 - fw + 0.6).toFixed(2)} 19.6 ${(24 - fw + 1.3).toFixed(2)} 20.2 L${(24 - fw + 1.6).toFixed(2)} 17.2 Z M${(24 + fw - 0.5).toFixed(2)} 17.2 Q${(24 + fw - 0.6).toFixed(2)} 19.6 ${(24 + fw - 1.3).toFixed(2)} 20.2 L${(24 + fw - 1.6).toFixed(2)} 17.2 Z" fill="${hair}" opacity=".9"/>`);
    o.push(`<path d="M${(24 - fw - 0.4).toFixed(2)} 17.4 Q${(24 - fw - 0.2).toFixed(2)} 7.2 24 7.2 Q${(24 + fw + 0.2).toFixed(2)} 7.2 ${(24 + fw + 0.4).toFixed(2)} 17.4 Q24 15.4 ${(24 - fw - 0.4).toFixed(2)} 17.4 Z" fill="${capCol}"/>`);
    o.push(`<path d="M24 7.4 L24 15.9" stroke="${capD}" stroke-width=".6" opacity=".6"/>`);
    o.push(`<path d="M${(24 - fw - 1.2).toFixed(2)} 17.6 Q24 14.8 ${(24 + fw + 1.2).toFixed(2)} 17.6 Q24 16.6 ${(24 - fw - 1.2).toFixed(2)} 17.6 Z" fill="${capD}"/>`);
    o.push(`<circle cx="24" cy="12" r="1.7" fill="#fff" opacity=".85"/><circle cx="24" cy="12" r=".9" fill="${capCol}"/>`);
  } else if (bald) {
    o.push(`<path d="M${(24 - fw + 0.1).toFixed(2)} 23 Q${(24 - fw - 0.1).toFixed(2)} 17 ${(24 - fw + 1.4).toFixed(2)} 15.4 L${(24 - fw + 2).toFixed(2)} 22 Z M${(24 + fw - 0.1).toFixed(2)} 23 Q${(24 + fw + 0.1).toFixed(2)} 17 ${(24 + fw - 1.4).toFixed(2)} 15.4 L${(24 + fw - 2).toFixed(2)} 22 Z" fill="${hair}"/>`);
  } else if (f) {
    const fr = style === 1 ? `Q27 12.4 22 14.6 Q17.5 16.4 ${(24 - fw + 0.2).toFixed(2)} 21` : `Q30 12 24 13.4 Q18 12 ${(24 - fw + 0.2).toFixed(2)} 21`;
    o.push(`<path d="M${(24 - fw + 0.2).toFixed(2)} 21 Q${(24 - fw - 1).toFixed(2)} ${(top - 1.4).toFixed(2)} 24 ${(top - 1.3).toFixed(2)} Q${(24 + fw + 1).toFixed(2)} ${(top - 1.4).toFixed(2)} ${(24 + fw - 0.2).toFixed(2)} 21 ${fr} Z" fill="${hair}"/>`);
  } else if (style === 0) {   // kurz
    o.push(`<path d="M${(24 - fw + 0.1).toFixed(2)} 19 Q${(24 - fw - 0.2).toFixed(2)} ${(top - 0.6).toFixed(2)} 24 ${(top - 0.7).toFixed(2)} Q${(24 + fw + 0.2).toFixed(2)} ${(top - 0.6).toFixed(2)} ${(24 + fw - 0.1).toFixed(2)} 19 Q${(24 + fw - 1.6).toFixed(2)} 13.6 24 13.6 Q${(24 - fw + 1.6).toFixed(2)} 13.6 ${(24 - fw + 0.1).toFixed(2)} 19 Z" fill="${hair}"/>`);
  } else if (style === 1) {   // Seitenscheitel
    o.push(`<path d="M${(24 - fw + 0.1).toFixed(2)} 19.5 Q${(24 - fw - 0.6).toFixed(2)} ${(top - 1.3).toFixed(2)} 24 ${(top - 1.1).toFixed(2)} Q${(24 + fw + 0.6).toFixed(2)} ${(top - 1.3).toFixed(2)} ${(24 + fw - 0.1).toFixed(2)} 19.5 Q${(24 + fw - 1).toFixed(2)} 13 27 12.8 Q21 12.4 ${(24 - fw + 0.2).toFixed(2)} 19.5 Z" fill="${hair}"/>`);
  } else if (style === 2) {   // Locken / voluminös
    o.push(`<path d="M${(24 - fw - 0.4).toFixed(2)} 19 Q${(24 - fw - 2).toFixed(2)} ${(top + 0.4).toFixed(2)} 20 ${(top - 1.4).toFixed(2)} Q24 ${(top - 4).toFixed(2)} 28 ${(top - 1.4).toFixed(2)} Q${(24 + fw + 2).toFixed(2)} ${(top + 0.4).toFixed(2)} ${(24 + fw + 0.4).toFixed(2)} 19 Q${(24 + fw - 1).toFixed(2)} 13.6 24 13.4 Q${(24 - fw + 1).toFixed(2)} 13.6 ${(24 - fw - 0.4).toFixed(2)} 19 Z" fill="${hair}"/>`);
  } else {   // Kurzhaarschnitt
    o.push(`<path d="M${(24 - fw + 0.05).toFixed(2)} 18 Q${(24 - fw - 0.1).toFixed(2)} ${(top - 0.4).toFixed(2)} 24 ${(top - 0.5).toFixed(2)} Q${(24 + fw + 0.1).toFixed(2)} ${(top - 0.4).toFixed(2)} ${(24 + fw - 0.05).toFixed(2)} 18 Q24 14.2 ${(24 - fw + 0.05).toFixed(2)} 18 Z" fill="${hair}" opacity=".92"/>`);
  }

  // 7) Gesicht
  const browCol = grey === 2 ? '#bdbdbd' : grey ? '#7d7d7d' : shade(darkHair ? hair : hair, 0.85);
  o.push(`<path d="M18.4 ${browY + 0.3} Q20.3 ${browY - 0.5} 22.2 ${browY + 0.1} M25.8 ${browY + 0.1} Q27.7 ${browY - 0.5} 29.6 ${browY + 0.3}" fill="none" stroke="${browCol}" stroke-width="${f ? 0.8 : 1.1}" stroke-linecap="round"/>`);
  o.push(`<circle cx="20.5" cy="${eyeY}" r="${eyeR.toFixed(2)}" fill="#24201c"/><circle cx="27.5" cy="${eyeY}" r="${eyeR.toFixed(2)}" fill="#24201c"/><circle cx="20.9" cy="${eyeY - 0.4}" r=".35" fill="#fff" opacity=".75"/><circle cx="27.9" cy="${eyeY - 0.4}" r=".35" fill="#fff" opacity=".75"/>`);
  if (f) o.push(`<path d="M18.9 ${eyeY - 0.9} L18.1 ${eyeY - 1.5} M29.1 ${eyeY - 0.9} L29.9 ${eyeY - 1.5}" stroke="#24201c" stroke-width=".6" stroke-linecap="round"/>`);
  // Nase: nur weiche Andeutung
  o.push(`<path d="M22.9 25.4 Q24 26.5 25.1 25.4" fill="none" stroke="${skinDD}" stroke-width=".9" stroke-linecap="round"/>`);
  // Mund
  const lip = f ? '#b5544a' : '#7e4337';
  if (mouthV === 2) o.push(`<path d="M21.2 ${mouthY} Q24 ${mouthY + 3.2} 26.8 ${mouthY} Z" fill="#5a2a24"/><path d="M21.8 ${mouthY + 0.2} L26.2 ${mouthY + 0.2} L25.8 ${mouthY + 0.9} L22.2 ${mouthY + 0.9} Z" fill="#fff"/>`);
  else if (mouthV === 1) o.push(`<path d="M21.9 ${mouthY + 0.6} Q24 ${mouthY + 1.1} 26.1 ${mouthY + 0.6}" fill="none" stroke="${lip}" stroke-width="${f ? 1.3 : 1}" stroke-linecap="round"/>`);
  else o.push(`<path d="M21.4 ${mouthY} Q24 ${mouthY + (f ? 2 : 1.6)} 26.6 ${mouthY}" fill="none" stroke="${lip}" stroke-width="${f ? 1.3 : 1}" stroke-linecap="round"/>`);
  if (freck) o.push(`<g fill="${shade(skin, 0.72)}" opacity=".65"><circle cx="18.8" cy="24.6" r=".3"/><circle cx="19.9" cy="25" r=".3"/><circle cx="29.2" cy="24.6" r=".3"/><circle cx="28.1" cy="25" r=".3"/></g>`);
  // Alter: Stirnfalten (nicht unter der Kappe) und Krähenfüße
  if (age >= 45 && !cap) o.push(`<path d="M20.4 15.2 Q24 14.6 27.6 15.2${age >= 55 ? ' M21 16.5 Q24 16 27 16.5' : ''}" fill="none" stroke="rgba(0,0,0,.16)" stroke-width=".55" stroke-linecap="round"/>`);
  if (age >= 50) o.push(`<path d="M17.3 ${eyeY - 0.6} L16.5 ${eyeY - 1} M17.3 ${eyeY + 0.4} L16.5 ${eyeY + 0.8} M30.7 ${eyeY - 0.6} L31.5 ${eyeY - 1} M30.7 ${eyeY + 0.4} L31.5 ${eyeY + 0.8}" stroke="rgba(0,0,0,.18)" stroke-width=".5" stroke-linecap="round"/>`);

  // 8) Brille
  if (glasses) o.push(`<g fill="rgba(255,255,255,.08)" stroke="#1c1c1c" stroke-width=".85"><circle cx="20.5" cy="${eyeY}" r="2.3"/><circle cx="27.5" cy="${eyeY}" r="2.3"/></g><path d="M22.8 ${eyeY - 0.2} Q24 ${eyeY - 0.9} 25.2 ${eyeY - 0.2} M18.2 ${eyeY - 0.4} L${(24 - fw + 0.2).toFixed(2)} ${eyeY - 1} M29.8 ${eyeY - 0.4} L${(24 + fw - 0.2).toFixed(2)} ${eyeY - 1}" fill="none" stroke="#1c1c1c" stroke-width=".8"/>`);

  // 9) Headset für Renningenieur:innen
  if (kind === 'eng') {
    const hl = (24 - fw - 1.1).toFixed(2), hr = (24 + fw + 1.1).toFixed(2);
    o.push(`<path d="M${hl} 21 Q${hl} 6.6 24 6.6 Q${hr} 6.6 ${hr} 21" fill="none" stroke="#9fa8b5" stroke-width="1.9"/>`);
    o.push(`<rect x="${(+hl - 2).toFixed(2)}" y="18.6" width="4" height="6.6" rx="1.8" fill="#9fa8b5"/><rect x="${(+hr - 2).toFixed(2)}" y="18.6" width="4" height="6.6" rx="1.8" fill="#9fa8b5"/>`);
    o.push(`<path d="M${(+hl + 0.4).toFixed(2)} 24.6 Q${(+hl + 1).toFixed(2)} 29.4 20 ${mouthY + 0.4}" fill="none" stroke="#3b4250" stroke-width="1"/><circle cx="20" cy="${mouthY + 0.4}" r="1" fill="#3b4250"/>`);
  }

  const svg = `<svg viewBox="6 4.5 36 40" aria-hidden="true">${o.join('')}</svg>`;
  FACE_CACHE.set(key, svg);
  return svg;
}
const face = (x, cls) => `<span class="face${cls ? ' ' + cls : ''}">${faceSVG(x)}</span>`;

/* ---------- Stimmung: steigt bei guten, fällt bei schlechten Ergebnissen ---------- */
// Ohne Vorgeschichte hat jede Person trotzdem ihre eigene Stimmung (fest aus der ID, 30–88)
const moodOf = x => { if (!x) return 60; if (x.mood != null) return x.mood; const r = seedRng(x.id + '|mood'); return Math.round(30 + (r() * 0.5 + r() * 0.5) * 58); };
const moodPenDrv = d => { const m = moodOf(d); return m < 35 ? (35 - m) * 0.006 : m > 82 ? -0.05 : 0; };   // s pro Runde
const moodPenStaff = x => { const m = moodOf(x); return m < 35 ? (35 - m) * 0.12 : 0; };                  // Rating-Punkte
function moodLabel(m) { return m >= 80 ? ['😄', 'Euphorisch'] : m >= 60 ? ['🙂', 'Zufrieden'] : m >= 40 ? ['😐', 'Neutral'] : m >= 22 ? ['😕', 'Unruhig'] : ['😠', 'Frustriert']; }
function moodBar(x) {
  const m = Math.round(moodOf(x)), [ic, tx] = moodLabel(m), col = m >= 60 ? '#43a047' : m >= 40 ? '#fdd835' : m >= 22 ? '#fb8c00' : '#e53935';
  const eff = isStaff(x) ? (m < 35 ? ' · arbeitet schlechter' : '') : (m < 35 ? ' · fährt langsamer' : m > 82 ? ' · fliegt förmlich' : '');
  return `<div class="mood"><span>${ic} Stimmung</span>${pctBar(m, col)}<small>${tx}${eff}${overqual(x) ? ' · fühlt sich unter Wert' : ''}</small></div>`;
}
// zu gut für das aktuelle Team? (Ranking in der Liga deutlich besser als das eigene Auto)
function overqual(x) {
  if (!x.teamId) return false;
  const rk = carRank(x.teamId);
  if (isStaff(x)) {
    const same = state.staff.filter(y => y.teamId && y.role === x.role && !y.retired).sort((a, b) => b.rating - a.rating);
    const myRank = same.indexOf(x) + 1, perTeam = x.role === 'eng' ? 2 : 1;
    return myRank > 0 && myRank <= (rk - 4) * perTeam;
  }
  if (x.role === 'junior') return false;
  const all = state.drivers.filter(d => d.teamId && d.role === 'race').sort((a, b) => drvOvr(b) - drvOvr(a));
  const myRank = all.indexOf(x) + 1;
  return myRank > 0 && myRank <= (rk - 4) * 2;
}
// nach jedem Rennen: Jüngere reagieren stärker, Ältere gelassener; wer "zu gut" fürs Team ist, wird schneller sauer und langsamer froh
function updateMood(cls) {
  const pid = state.teamId, n = cls.length, exp = 2 * carRank(pid) - 0.5;
  // Erwartung je Fahrer: die Nummer 1 eines Teams soll vor der Nummer 2 landen
  const mineAll = cls.filter(c => c.team.id === pid), better = mineAll.length === 2 ? (drvOvr(mineAll[0].d) >= drvOvr(mineAll[1].d) ? mineAll[0] : mineAll[1]) : null;
  const expOf = c => exp + (better ? (c === better ? -1.5 : 1.5) : 0);
  const score = c => c.dnf ? (c.crashed ? -0.7 : -0.25) : clamp((expOf(c) - (cls.indexOf(c) + 1)) / 6, -1, 1);
  const mine = cls.filter(c => c.team.id === pid), teamScore = mine.length ? mine.reduce((a, c) => a + score(c), 0) / mine.length : 0;
  const apply = (x, sc, w) => {
    const age = x.age || 30, young = isStaff(x) ? (age <= 38 ? 1.15 : age <= 48 ? 0.85 : 0.6) : (age <= 24 ? 1.4 : age <= 30 ? 1.1 : age <= 35 ? 0.85 : 0.6);
    const oq = overqual(x), k = sc < 0 ? (oq ? 1.6 : 1) : (oq ? 0.55 : 1);
    x.mood = clamp(moodOf(x) + sc * 6 * w * young * k + (60 - moodOf(x)) * 0.08, 0, 100);
  };
  mine.forEach(c => apply(c.d, score(c) * 0.75 + teamScore * 0.25, 1));
  state.drivers.filter(d => d.teamId === pid && (d.role === 'race' || d.role === 'reserve') && !mine.some(c => c.d === d)).forEach(d => apply(d, teamScore, d.role === 'reserve' ? 0.5 : 0.8));
  state.staff.filter(x => x.teamId === pid && !x.retired).forEach(x => {
    let sc = teamScore;
    if (x.role === 'eng') { const d = raceSeats(pid).find(d => (d.seat || 0) === (x.slot || 0)); const c = d && mine.find(c => c.d.id === d.id); if (c) sc = score(c) * 0.7 + teamScore * 0.3; }
    apply(x, sc, 0.8);
  });
}

/* ---------- Verhandlungen ---------- */
function dealTargets(x) {
  const pid = state.teamId;
  const lbl = (p, empty) => p ? 'ersetzt ' + p.name + ' (' + ratingOf(p) + ')' + (severance(p) ? ' · Abfindung ' + fmtMoney(severance(p)) : '') : empty;
  if (!isStaff(x)) {
    const s = raceSeats(pid), r = reserveOf(pid);
    return [0, 1].map(n => ['seat' + n, 'Stammfahrer · Cockpit ' + (n + 1), lbl(s.find(d => d.seat === n), 'Cockpit ist frei')])
      .concat([['res', 'Ersatz- & Testfahrer', lbl(r, 'Platz ist frei')]]);
  }
  if (x.role === 'eng') return [0, 1].map(n => { const dn = raceSeats(pid).find(d => d.seat === n); return ['eng' + n, 'Renningenieur für ' + (dn ? dn.name : 'Cockpit ' + (n + 1)), lbl(staffOf(pid, 'eng', n), 'Platz ist frei')]; });
  return [['role', STAFF_ROLES[x.role].name, lbl(staffOf(pid, x.role), 'Platz ist frei')]];
}
function replacedOf(x, target) {
  const pid = state.teamId;
  if (!target) return null;
  if (target.startsWith('seat')) return raceSeats(pid).find(d => d.seat === +target.slice(4)) || null;
  if (target === 'res') return reserveOf(pid) || null;
  if (target.startsWith('eng')) return staffOf(pid, 'eng', +target.slice(3)) || null;
  return staffOf(pid, x.role) || null;
}
function defaultTarget(x) {
  const ts = dealTargets(x);
  const free = ts.find(t => !replacedOf(x, t[0]));
  if (free) return free[0];
  const cand = ts.filter(t => t[0] !== 'res').map(t => ({ k: t[0], r: ratingOf(replacedOf(x, t[0])) })).sort((a, b) => a.r - b.r)[0];
  if (isStaff(x)) return cand.k;
  return cand && ratingOf(x) > cand.r ? cand.k : 'res';
}
// Änderungen am Fahrerkader machen ein bereits gestartetes Rennwochenende ungültig
function invalidateWeekend() { if (state.weekend) { state.weekend = null; toast('Rennwochenende wird mit dem neuen Kader neu aufgesetzt'); } }
function refreshAny() { if (ui.screen === 'season') show('season'); else refreshHQ(); }

SHEETS.confirm = function () {
  const c = ui.confirm;
  return sheetHead(c.title) + `<div class="cf">${c.html}</div><div class="sh-btns"><button class="btn" data-act="closesheet">Abbrechen</button><button class="btn primary" data-act="cfok">${c.okLabel}</button></div>`;
};
SHEETS.deal = function () {
  const d = ui.deal, x = person(d.id), sp = isStaff(x), r = ratingOf(x);
  const dem = demandOf(x, d.renew), sal = round01(dem * d.ratio);
  const fee = d.renew ? 0 : feeOf(x);
  const targets = d.renew ? [] : dealTargets(x);
  const rep = d.renew ? null : replacedOf(x, d.target), sev = rep ? severance(rep) : 0;
  const ch = chanceOf(x, d.ratio, d.years, d.renew), refused = x.refused === roundKey();
  const t = x.teamId ? team(x.teamId) : null, up = fee + sev;
  const until = d.renew ? state.season + d.years : state.season + d.years - 1;
  const chTxt = ch > 0.75 ? 'sehr hoch' : ch > 0.55 ? 'gut' : ch > 0.35 ? 'mittel' : ch > 0.18 ? 'gering' : 'sehr gering';
  return sheetHead(d.renew ? '✍️ Vertragsverlängerung' : '🤝 Verhandlung') + `
    <div class="pc-top">${face(x)}<span class="rt ${rateCls(r)}">${r}</span><div class="pinfo"><b>${esc(x.name)}</b><small>${sp ? STAFF_ROLES[x.role].name : 'Fahrer'} · ${x.age} J. · ${x.nat}</small><small>${t ? esc(t.name) + ' · Vertrag bis S' + x.contract + ' · ' + fmtMoney(x.salary) + '/Jahr' : 'Vertragsfrei'}</small></div></div>
    ${!sp && traitTag(x) ? `<div class="small" style="margin:6px 0">${traitTag(x)} <span class="muted">· ${TRAITS[traitOf(x)][3]}</span></div>` : ''}
    ${x.teamId ? `<div class="small muted" style="margin:2px 0 6px">Stimmung im Team: <b>${moodLabel(moodOf(x))[0]} ${moodLabel(moodOf(x))[1]}</b></div>` : ''}
    ${sp ? `<p class="muted small">${STAFF_ROLES[x.role].desc}<br><b>${staffEffect(x)}</b></p>` : `<div class="kv"><span>Tempo <b>${Math.round(x.pace)}</b></span><span>Konstanz <b>${Math.round(x.cons)}</b></span><span>Reifen <b>${Math.round(x.tyre)}</b></span><span>Potenzial <span class="stars">${stars(x.pot - lvlOff(), 72, 5)}</span></span></div>`}
    <div class="cap">Gehaltsangebot · Forderung ${fmtMoney(dem)}/Jahr</div>
    <div class="seg">${[0.9, 1, 1.15, 1.3].map(v => `<button data-act="dealratio" data-v="${v}" class="${d.ratio === v ? 'on' : ''}">${Math.round(v * 100)} %</button>`).join('')}</div>
    <div class="muted small" style="margin-top:4px">= <b>${fmtMoney(sal)}</b> pro Jahr · ${fmtMoney(sal / 10)} pro Rennen</div>
    <div class="cap">Laufzeit</div>
    <div class="seg yrs">${[1, 2, 3].map(y => { const pd = prefDelta(x, y); return `<button data-act="dealyears" data-v="${y}" class="${d.years === y ? 'on' : ''}">${y} ${y === 1 ? 'Saison' : 'Saisons'}<small class="${pd > 0 ? 'pos' : pd < -0.1 ? 'neg' : 'muted'}">${pd > 0 ? '👍 ' : pd < -0.1 ? '👎 ' : ''}${fmtSigned(pd * 100, 0)} %</small></button>`; }).join('')}</div>
    <div class="muted small" style="margin-top:4px">Vertrag bis Ende Saison ${until}</div>
    <div class="quote">💬 ${esc(lastName(x.name))} ${esc(contractPref(x).why)}</div>
    ${targets.length > 1 ? `<div class="cap">Position im Team</div>${targets.map(tg => `<button class="opt ${d.target === tg[0] ? 'on' : ''}" data-act="dealtarget" data-v="${tg[0]}"><b>${tg[1]}</b><small>${esc(tg[2])}</small></button>`).join('')}`
      : targets.length ? `<div class="cap">Position</div><p class="small">${targets[0][1]} – ${esc(targets[0][2])}</p>` : ''}
    <div class="pitsum">
      ${fee ? `<div class="fin"><span>Ablöse an ${esc(x.ext ? x.ext.team + ' (' + x.ext.lg + ')' : t.name)}</span><b>${fmtMoney(fee)}</b></div>` : ''}
      ${rep ? `<div class="fin"><span>Abfindung ${esc(lastName(rep.name))}</span><b>${fmtMoney(sev)}</b></div>` : ''}
      <div class="fin"><span>Sofort fällig</span><b class="${up > state.money ? 'neg' : ''}">${fmtMoney(up)}</b></div>
      <div class="fin"><span>Chance auf Zusage</span><b>${Math.round(ch * 100)} % · ${chTxt}</b></div>
      <div class="chbar"><i style="width:${ch * 100}%"></i></div>
    </div>
    ${refused ? '<p class="neg small">Hat dein letztes Angebot abgelehnt – versuche es nach dem nächsten Rennen erneut.</p>' : ''}
    ${!d.renew && wantsToStay(x) ? `<div class="status travel">🔒 ${esc(lastName(x.name))} ist bei ${esc(t ? t.name : '')} rundum glücklich und will nicht wechseln. Versuch es später wieder – die Stimmung kann kippen.</div>` : ''}
    <div class="sh-btns"><button class="btn" data-act="closesheet">Abbrechen</button><button class="btn primary" data-act="dealoffer" ${refused || up > state.money || (!d.renew && wantsToStay(x)) ? 'disabled' : ''}>✍️ Angebot abgeben</button></div>`;
};

/* ---------- Navigation ---------- */
function show(screen) {
  if (ui.screen === 'race' && screen !== 'race') stopRace();
  if ((screen === 'hq' || screen === 'weekend') && state && state.round >= state.calendar.length) screen = 'season';
  if (screen === 'weekend' && ui.wkStep === 'quali' && state && state.weekend) screen = 'quali';   // Qualifying läuft im eigenen Vollbild
  ui.screen = screen;
  $('#app').className = 'scr-' + screen;
  $('#app').innerHTML = R_SCREENS[screen]();
  window.scrollTo(0, 0);
  const m = $('.hqmain'); if (m) m.scrollTop = 0;
  if (screen === 'hq' && ui.tab === 'home') drawMini('miniCv', curTrack());
  if (screen === 'race') setupRaceView();
  if (screen === 'quali') setupQualiView();
  if (screen === 'weekend') setupWkView();
  if (ui.flash) { document.querySelectorAll('[data-flash="' + ui.flash + '"]').forEach(e => e.classList.add('flash')); ui.flash = null; }
}
function route() {
  if (!state) return show('start');
  if (state.round >= state.calendar.length) return show('season');
  if (state.weekend) return show('weekend');
  ui.tab = 'home';
  show('hq');
}
let toastT = 0;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200);
}
function refreshHQ() { const st = $('.hqmain') ? $('.hqmain').scrollTop : 0; show('hq'); const m = $('.hqmain'); if (m) m.scrollTop = st; }
function refreshWeekend() { const st = $('.hqmain').scrollTop; show('weekend'); $('.hqmain').scrollTop = st; }

function skipCancelled() {
  const cal = state.calendar[state.round];
  advanceWeek(CAL_WEEKS[state.round]);
  const comp = round01(playerTeam().sponsor * BASE_SP * 0.5);
  state.money += comp; cal.result = null; state.round++;
  pushNews('⛈️ ' + TRACKS[cal.track].name + ' fällt aus – keine Punkte. Ausgleichszahlung der Serie: ' + fmtMoney(comp) + '.');
  save(); toast('⛈️ Rennen abgesagt – weiter zum nächsten'); route();
}
function startWeekend() {
  if (!state.weekend && state.calendar[state.round] && state.calendar[state.round].cancel) { skipCancelled(); return; }
  if (state.weekend && !ui.wkStep) ui.wkStep = state.weekend.quali && state.weekend.quali.done ? 'grid' : 'info';
  if (!state.weekend) {
    const tr = curTrack();
    advanceWeek(CAL_WEEKS[state.round]);
    const notes = [];
    state.teams.forEach(t => fillVacancies(t.id, t.id === state.teamId ? notes : null));
    notes.forEach(pushNews);
    const plan = makeWeather(tr);
    const r0 = rainAt(plan, 0);
    const initWet = r0 ? r0 * 0.85 : 0;
    const ids = [];
    state.teams.forEach(t => lineup(t.id).forEach(d => ids.push(d.id)));
    const setOff = { a: rand(-0.35, 0.35), s: rand(-0.35, 0.35) };   // Wind, Asphalt: jedes Wochenende etwas anders
    const setup = {};
    ids.forEach(id => { const d = drv(id); setup[id] = d.teamId === state.teamId ? { a: 0, s: 0 } : aiSetup(tr, initWet, setOff, d, 2); });
    const form = makeForm();
    const grid = runQuali(tr, initWet, form, ids, setup, setOff);   // vorläufig – wird durchs Qualifying ersetzt
    const id = idealFor(initWet);
    const startTyres = {};
    ids.filter(x => drv(x).teamId === state.teamId).forEach(x => { startTyres[x] = id === 'D' ? 'M' : id; });
    state.weekend = { plan, initWet, lineup: ids, grid, form, setup, setOff, quali: { runs: {}, done: false }, startTyres, forecast: forecastText(plan, tr), notes };
    ui.wkStep = 'info';
    save();
  }
  show('weekend');
}

const ACT = {
  // --- Rennen ---
  mode(d) { const c = pcs()[+d.i]; if (!c || !running(c)) return; c.mode = d.m; c.auto = false; updateRaceUI(); },
  radio(d) { openSheet('radio', +d.i); },
  orders() { openSheet('orders'); },
  engine(d) { const c = pcs()[+d.i]; c.engine = d.v; c.auto = false; renderSheet(); updateRaceUI(); },
  style(d) { const c = pcs()[+d.i]; c.style = d.v; renderSheet(); updateRaceUI(); },
  block(d) {
    const c = pcs()[+d.i]; if (!running(c)) return;
    c.block = !c.block;
    log(c.block ? '📻 „' + lastName(c.d.name) + ', halt den Hintermann auf!“' : '📻 ' + lastName(c.d.name) + ': Blockadeauftrag beendet', 'me');
    renderSheet(); updateRaceUI();
  },
  auto(d) {
    const c = pcs()[+d.i]; if (!running(c)) return;
    c.auto = !c.auto;
    if (c.auto) toast('KI übernimmt die Strategie für ' + lastName(c.d.name));
    if (ui.sheet) renderSheet(); updateRaceUI();
  },
  order(d) {
    const o = race.order, p = pcs();
    if (d.v === 'swap') {
      const front = p[0].dist > p[1].dist ? p[0] : p[1];
      o.type = 'swap'; o.yielder = front.d.id;
    } else { o.type = d.v; o.yielder = null; }
    log('📻 Teamorder: ' + orderText(), 'me');
    closeSheet();
  },
  pitmenu(d) {
    const c = pcs()[+d.i]; if (!c) return;
    ui.pitDraft = {
      tyre: c.plan ? c.plan.tyre : autoTyre(c),
      wing: c.wing,
      repair: c.plan ? c.plan.repair : c.dmg > 0.15,
    };
    if (!ui.sheet || ui.sheet.kind !== 'pit') ui.pitPrevPaused = race.paused;
    race.paused = true;
    openSheet('pit', +d.i);
    updateRaceUI();
  },
  pdt(d) { ui.pitDraft.tyre = d.t || null; renderSheet(); },
  pdr() { ui.pitDraft.repair = !ui.pitDraft.repair; renderSheet(); },
  pdconfirm() {
    const c = pcs()[ui.sheet.i], dr = ui.pitDraft;
    c.plan = { tyre: dr.tyre, wing: dr.wing, repair: dr.repair && c.dmg > 0.04 };
    c.auto = false;
    log('📻 Box, Box: ' + lastName(c.d.name) + (c.plan.tyre ? ' → ' + TYRE[c.plan.tyre].name : ''), 'me');
    closeSheet();
  },
  pdcancel() { const c = pcs()[ui.sheet.i]; c.plan = null; log('📻 Stopp abgesagt: ' + lastName(c.d.name), 'me'); closeSheet(); },
  closesheet() { closeSheet(); },
  towertoggle() { ui.tower = !ui.tower; resizeRace(); updateRaceUI(); },
  view3d() {
    ui.view3d = !use3D(); camReset();
    if (raceView) { cancelAnimationFrame(raceView.raf); dispose3D(raceView); }
    const st = race.paused; show('race'); race.paused = st;
    toast(use3D() ? '🧊 3D-Ansicht' : '🗺️ 2D-Ansicht');
  },
  towermode() { ui.towerMode = ui.towerMode === 'lead' ? 'int' : 'lead'; updateRaceUI(); },
  follow(d) { ui.follow = ui.follow === +d.i ? -1 : +d.i; camReset(true); updateRaceUI(); },
  cam() { const n = pcs().length; ui.follow = ui.follow + 1 >= n ? -1 : ui.follow + 1; camReset(true); updateRaceUI(); },
  speed(d) { race.speedIdx = +d.v; race.paused = false; updateRaceUI(); },
  pause() { race.paused = !race.paused; updateRaceUI(); },
  simend() {
    const was = race.paused; race.paused = true;
    askConfirm('⏭️ Rennen überspringen?', 'Das Rennen wird bis zur Zielflagge durchgerechnet. Deine Fahrer fahren dann mit <b>KI-Strategie</b> (Boxenstopps, Reifen, Fahrmodus).', '⏭️ Bis zum Ende simulieren', () => {
      race.cars.forEach(c => { if (c.isP) c.auto = true; });
      race.lights = null; updateLights();
      let guard = 0;
      while (!race.done && guard++ < 400000) step(0.1);
      race.paused = was; updateRaceUI();
    });
  },
  finish() { finishRace(); },
  backup() { openSheet('backup'); },
  async bkfile() {
    const txt = backupJSON(), st = load(), name = 'pitwall-' + (st ? 'S' + st.season + '-R' + (st.round + 1) : 'spielstand') + '.json';
    const blob = new Blob([txt], { type: 'application/json' });
    try {
      const file = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Pitwall-Spielstand' }); toast('💾 Spielstand geteilt'); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('💾 Spielstand gespeichert: ' + name);
  },
  async bkcopy() {
    const code = toCode(backupJSON());
    try { await navigator.clipboard.writeText(code); toast('📋 Code kopiert (' + Math.round(code.length / 1024) + ' KB) – irgendwo einfügen und aufheben'); }
    catch (e) { const ta = $('#bkCode'); if (ta) { ta.value = code; ta.select(); } toast('Code steht im Feld – bitte selbst kopieren'); }
  },
  bkpaste() { const ta = $('#bkCode'); importBackup(ta ? ta.value : ''); },

  continue() { state = load(); ensureMgmt(); route(); },
  newgame(d) {
    if (ui.screen === 'start' && load() && !(d && d.ok)) { askConfirm('🆕 Neues Spiel?', 'Dein vorhandener Spielstand wird dabei <b>überschrieben</b>.', '🆕 Neues Spiel starten', () => ACT.newgame({ ok: 1 })); return; }
    ui.preview = null; show('leagues');
  },
  leaguenew(d) { ui.preview = genLeague(d.id, true); show('teams'); },
  leaguepick(d) { const rv = seasonReview(); rv.leagueTo = d.id || null; save(); const st = $('.hqmain') ? $('.hqmain').scrollTop : 0; show('season'); const m = $('.hqmain'); if (m) m.scrollTop = st; },
  owncolor(d) { ui.ownColor = d.v; document.querySelectorAll('.sw').forEach(b => b.classList.toggle('on', b.dataset.v === d.v)); const c = $('.owncard'); if (c) c.style.setProperty('--tc', d.v); },
  owncreate() {
    const P = ui.preview; if (!P) return;
    const nm = (($('#ownName') || {}).value || '').trim().slice(0, 24) || 'Mein Rennstall';
    const w = P.teams.slice().sort((a, b) => ovr(a.car) - ovr(b.car))[0], oldId = w.id;
    P.drivers.forEach(d => { if (d.teamId === oldId) d.teamId = 'own'; });
    Object.assign(w, { id: 'own', name: nm, color: ui.ownColor, sponsor: round01(w.sponsor * 0.95), start: { sup: w.start.sup, rep: 22, debt: 0, leg: null, fac: [1, 1, 1, 0] } });
    newGame('own', P.id); ui.tab = 'home'; show('hq'); toast('🏁 ' + nm + ' ist gegründet – willkommen in der ' + LEAGUES[state.league.id].name + '!');
  },
  tostart() { show('start'); },
  menu() { show('start'); },
  pickteam(d) { newGame(d.id, ui.preview ? ui.preview.id : 'world'); ui.tab = 'home'; show('hq'); },
  tab(d) { ui.tab = d.tab; show('hq'); },
  tohq() { ui.tab = 'home'; show('hq'); },
  stand(d) { ui.stand = d.v; if (ui.screen === 'season') show('season'); else refreshHQ(); },
  train(d) {
    const x = drv(d.id), cost = trainCost(x[d.s]);
    if (state.money < cost || x.trained === roundKey()) return;
    state.money -= cost; x[d.s] = Math.min(99, x[d.s] + 1); x.trained = roundKey();
    save(); toast(lastName(x.name) + ': ' + STATS[d.s] + ' +1'); refreshHQ();
  },
  promote(d) {
    const r = drv(d.id), o = drv(d.out);
    askConfirm('⬆️ Cockpit tauschen?', `<b>${esc(r.name)}</b> wird Stammfahrer, <b>${esc(o.name)}</b> wird Ersatzfahrer.`, '⬆️ Tauschen', () => {
      r.role = 'race'; r.seat = o.seat; o.role = 'reserve'; o.seat = undefined; r.mood = Math.min(100, moodOf(r) + 15); o.mood = Math.max(0, moodOf(o) - 20);
      invalidateWeekend(); save(); toast(r.name + ' ist jetzt Stammfahrer'); refreshHQ();
    });
  },
  reset() { askConfirm('🗑️ Spielstand löschen?', 'Dein Spielstand wird <b>endgültig gelöscht</b>.', '🗑️ Löschen', () => { localStorage.removeItem(SAVE_KEY); state = null; show('start'); }); },
  weekend() { if (!state.weekend) ui.wkStep = null; startWeekend(); },
  styre(d) { state.weekend.startTyres[d.id] = d.t; save(); refreshWeekend(); },
  rset(d) { raceSetupOf(d.id)[d.k] = +d.v; save(); refreshWeekend(); },
  swing(d) { state.weekend.wings[d.id] = +d.v; save(); refreshWeekend(); },
  startrace() { if (state.weekend && state.weekend.quali && !state.weekend.quali.done) finishQuali(); save(); initRace(); ui.follow = -1; show('race'); },
  qset(d) {
    const wk = state.weekend; if (!wk || wk.quali.done) return;
    const c = qCar(d.id); if (c.st !== 'box' && c.st !== 'chg') return;
    wk.setup[d.id][d.k] = +d.v; qSetChanged(d.id); save();
    if (qView) updateQualiScreen(); else refreshWeekend();
  },
  qout(d) {
    if (!state.weekend) return;
    const c = qCar(d.id);
    if (c.st === 'out' || c.st === 'fly') { if (qAbort(d.id)) toast('↩️ ' + lastName(drv(d.id).name) + ' bricht ab und kommt rein'); }
    else if (!qGo(d.id)) return;
    save(); if (qView) updateQualiScreen();
  },
  qspeed(d) { ui.qSpeed = +d.v; ui.qPause = false; if (qView) updateQualiScreen(); },
  qpause() { ui.qPause = !ui.qPause; if (qView) updateQualiScreen(); },
  qback() { ui.wkStep = 'info'; save(); show('weekend'); },
  qtogrid() { ui.wkStep = 'grid'; save(); show('weekend'); },
  qtower() { ui.qTower = ui.qTower === false; const t = $('#qTower'); if (t) t.classList.toggle('hidden', ui.qTower === false); setupQualiView(); },
  qcamcycle() { const n = playerDrivers().length, f = ui.qFollow == null ? -1 : ui.qFollow; ui.qFollow = f + 1 >= n ? -1 : f + 1; camReset(true); if (qView) updateQualiScreen(); },
  qfollow(d) { ui.qFollow = ui.qFollow === +d.i ? -1 : +d.i; camReset(true); if (qView) updateQualiScreen(); },
  camzoom(d) { camFree().zm *= +d.v; camClamp(); },
  camreset() { camReset(); camBtns(); },
  camrot() { const G = camFree(); G.rot = (G.rot || 0) + Math.PI / 4; G.chase = false; camBtns(); },
  camtilt() { const G = camFree(), i = TILTS.indexOf(G.tilt || 0); G.tilt = TILTS[(i + 1) % TILTS.length]; camBtns(); },
  camchase() { const G = camFree(); G.chase = !G.chase; camBtns(); },
  wkstep(d) { ui.wkStep = d.v; show('weekend'); },
  qend() {
    const wk = state.weekend; if (!wk || wk.quali.done) return;
    finishQuali(); save(); ui.wkStep = 'grid'; show('weekend');
    const p = wk.grid.findIndex(g => drv(g.id).teamId === state.teamId) + 1;
    toast('🏁 Qualifying beendet – bester Startplatz deines Teams: P' + p);
  },

  // --- Markt & Verträge ---
  mkt(d) { ui.mkt = d.v; if (d.go) ui.tab = 'market'; refreshHQ(); },
  mktrole(d) { ui.mktRole = d.v || ''; refreshHQ(); },
  mktfree(d) { ui.mktFree = d.v === '1'; refreshHQ(); },
  deal(d) { const x = person(d.id); ui.deal = { id: x.id, ratio: 1, years: 2, target: defaultTarget(x), renew: false }; openSheet('deal'); },
  renew(d) { ui.deal = { id: d.id, ratio: 1, years: 2, target: null, renew: true }; openSheet('deal'); },
  dealratio(d) { ui.deal.ratio = parseFloat(d.v); renderSheet(); },
  dealyears(d) { ui.deal.years = +d.v; renderSheet(); },
  dealtarget(d) { ui.deal.target = d.v; renderSheet(); },
  dealoffer() {
    const d = ui.deal, x = person(d.id);
    const sal = round01(demandOf(x, d.renew) * d.ratio), fee = d.renew ? 0 : feeOf(x);
    const rep = d.renew ? null : replacedOf(x, d.target), sev = rep ? severance(rep) : 0;
    if (state.money < fee + sev) { toast('Nicht genug Budget'); return; }
    if (!d.renew && wantsToStay(x)) { toast('🔒 ' + x.name + ' will nicht wechseln'); return; }
    const ch = chanceOf(x, d.ratio, d.years, d.renew);
    closeSheet();
    if (Math.random() > ch) {
      x.refused = roundKey(); save();
      toast('❌ ' + x.name + ' lehnt dein Angebot ab.'); refreshAny(); return;
    }
    state.money -= fee + sev;
    if (d.renew) { x.salary = sal; x.contract = state.season + d.years; }
    else {
      const from = x.teamId;
      if (rep) releasePerson(rep);
      if (from) releasePerson(x);
      let role = x.role, slot = 0;
      if (d.target.startsWith('seat')) { role = 'race'; slot = +d.target.slice(4); }
      else if (d.target === 'res') role = 'reserve';
      else if (d.target.startsWith('eng')) slot = +d.target.slice(3);
      if (x.ext) { delete x.ext; if (role === 'ext') role = 'reserve'; }
      assignTo(x, state.teamId, role, slot, state.season + d.years - 1, sal);
      if (from) fillVacancies(from);
      if (!isStaff(x) || (rep && !isStaff(rep))) invalidateWeekend();
    }
    pushNews('✍️ ' + x.name + ' unterschreibt bis Saison ' + x.contract + ' (' + fmtMoney(sal) + '/Jahr)' + (fee ? ' · Ablöse ' + fmtMoney(fee) : ''));
    save(); toast('✅ ' + x.name + ' hat unterschrieben!'); refreshAny();
  },
  replace(d) {
    const x = person(d.id);
    ui.mkt = !isStaff(x) ? 'drivers' : x.role === 'eng' ? 'eng' : 'staff';
    ui.tab = 'market'; show('hq');
  },
  fire(d) {
    const x = person(d.id), sev = severance(x);
    askConfirm('👋 Entlassen?', esc(x.name + ' entlassen? Abfindung: ' + fmtMoney(sev)), '👋 Entlassen', () => {
      state.money -= sev; releasePerson(x);
      if (!isStaff(x)) invalidateWeekend();
      pushNews('👋 ' + x.name + ' wurde entlassen (Abfindung ' + fmtMoney(sev) + ').');
      save(); refreshHQ();
    });
  },

  // --- Talente ---
  region(d) {
    const sc = state.scouting, R = REGIONS[d.v], cost = Mx(0.1), scout = staffOf(state.teamId, 'scout');
    if (sc.region === d.v) { toast((scout ? lastName(scout.name) : 'Dein Scout') + ' ist bereits in ' + R.name); return; }
    askConfirm('🧳 Scout umsetzen?', `Soll ${scout ? '<b>' + esc(scout.name) + '</b>' : 'dein Scout'} nach <b>${R.name}</b> reisen?<br><br>• Reisekosten: <b>${fmtMoney(cost)}</b><br>• Er braucht <b>1–2 Wochen</b> für Anreise und Einarbeitung, bevor die ersten Berichte kommen.<br>• Bisherige Berichte bleiben erhalten.`, '🧳 Losschicken', () => {
      if (state.money < cost) { toast('Nicht genug Budget'); return; }
      state.money -= cost; sc.region = d.v; sc.arrive = Math.floor(state.week) + randi(1, 2);
      pushNews('🧳 Chefscout reist nach ' + R.name + ' – erste Berichte ab Woche ' + sc.arrive + '.');
      save(); ui.flash = 'scout'; toast('🧳 Scout reist nach ' + R.name + ' – erste Berichte ab Woche ' + sc.arrive); refreshHQ();
    });
  },
  cfok() { const fn = ui.confirm && ui.confirm.fn; closeSheet(true); if (fn) fn(); },
  watch(d) {
    const p = state.scouting.reports.find(x => x.id === d.id);
    if (!p || state.money < Mx(0.15)) return;
    state.money -= Mx(0.15); p.watched = roundKey(); p.est = estRange(p.pot, 0, p.est.w * 0.55);
    save(); toast('🔍 Neue Einschätzung: Potenzial ' + p.est.lo + '–' + p.est.hi); refreshHQ();
  },
  sign(d) {
    const sc = state.scouting, p = sc.reports.find(x => x.id === d.id);
    if (!p || p.refused || state.money < p.fee || juniors().length >= academyCap(state.academy.level)) return;
    const mid = (p.est.lo + p.est.hi) / 2, rp = repOf(state.teamId);
    if (mid >= 85 && Math.random() > clamp(0.3 + rp / 100 + (90 - mid) * 0.02, 0.35, 1)) {
      p.refused = true; save(); toast('🙅 ' + p.name + ' wählt lieber ein Team mit größerem Namen (dein Ruf: ' + Math.round(rp) + ').'); refreshHQ(); return;
    }
    state.money -= p.fee;
    const j = mkDriver([p.name, p.nat, state.teamId, p.pace, p.cons, p.tyre, p.age, p.pot], uid('j'), 'junior');
    j.est = p.est; j.salary = 0; j.contract = 0;
    state.drivers.push(j);
    sc.reports = sc.reports.filter(x => x !== p);
    pushNews('🌱 ' + p.name + ' (' + p.age + ') wechselt in deine Jugendakademie.');
    save(); toast('🌱 Willkommen in der Akademie, ' + p.name + '!'); refreshHQ();
  },
  reject(d) {
    const sc = state.scouting, p = sc.reports.find(x => x.id === d.id);
    if (!p) return;
    sc.reports = sc.reports.filter(x => x !== p);
    save(); toast('✖ ' + p.name + ' aus den Scouting-Berichten entfernt'); refreshHQ();
  },
  acadup() { ACT.facup({ k: 'academy' }); },
  engpartner() {
    const t = playerTeam(); if (isWorks(t) || t.eng.partner || t.rep < 60 || state.money < Mx(12)) return;
    askConfirm('🤝 Werkspartnerschaft?', `Für <b>${fmtMoney(Mx(12))}</b> wirst du Werkspartner von <b>${makerName(t.eng.sup)}</b>:<br><br>• Obergrenze steigt auf die volle Spezifikation (${Math.round(makerEng(t.eng.sup))})<br>• Du erhältst automatisch die Hälfte jeder Weiterentwicklung des Herstellers<br>• Liefergebühr sinkt auf ${fmtMoney(Mx(0.15))} pro Rennen<br>• Wechselst du später den Lieferanten, endet die Partnerschaft`, '🤝 Unterschreiben', () => {
      state.money -= Mx(12); t.eng.partner = true;
      pushNews('🤝 Werkspartnerschaft mit ' + makerName(t.eng.sup) + ' unterschrieben.');
      save(); ui.flash = 'eng'; toast('🤝 Du bist jetzt Werkspartner!'); refreshHQ();
    });
  },
  engnext(d) {
    const t = playerTeam(); if (isWorks(t)) return;
    state.engNext = d.v === t.eng.sup ? null : d.v;
    save(); toast(state.engNext ? '🔧 Ab nächster Saison: ' + makerName(d.v) : '🔧 Du bleibst bei ' + makerName(t.eng.sup)); refreshHQ();
  },
  engown() {
    if (state.engProj || facLvl('factory') < 3 || state.money < Mx(45)) return;
    askConfirm('🏭 Eigenen Motor entwickeln?', `Ein riesiges Projekt für <b>${fmtMoney(Mx(45))}</b> und <b>22 Wochen</b>:<br><br>• Danach bist du <b>Werksteam</b>: keine Obergrenze, keine Liefergebühr<br>• Der neue Motor startet aber <b>5 Punkte schwächer</b> und etwas anfälliger – du musst ihn selbst weiterentwickeln<br>• Bis zur Fertigstellung fährst du weiter mit dem Kundenmotor`, '🏭 Projekt starten', () => {
      state.money -= Mx(45); state.engProj = { start: state.week, done: Math.ceil(state.week) + 22 };
      pushNews('🏭 Startschuss für den eigenen Motor – fertig in Woche ' + state.engProj.done + '.');
      save(); ui.flash = 'eng'; toast('🏭 Motorprojekt gestartet'); refreshHQ();
    });
  },
  legpay() {
    if (!state.legacy || state.legacy.k !== 'strike' || state.money < Mx(1.5)) return;
    state.money -= Mx(1.5); state.legacy = null;
    pushNews('💶 Prämie gezahlt – die Boxencrew zieht wieder voll mit.'); invalidateWeekend();
    save(); toast('💶 Streit beigelegt – volle Leistung an der Box!'); refreshHQ();
  },
  repay(d) {
    const amt = d.v === 'all' ? state.debt : Math.min(Mx(5), state.debt);
    if (!amt || state.money < amt) return;
    state.money -= amt; state.debt = round01(state.debt - amt);
    save(); ui.flash = 'fin'; toast('🏦 ' + fmtMoney(amt) + ' getilgt' + (state.debt ? '' : ' – schuldenfrei!')); refreshHQ();
  },
  borrow() {
    if (state.debt + Mx(10) > creditLimit()) return;
    state.debt += Mx(10); state.money += Mx(10); state.board.conf = clamp(state.board.conf - 3, 0, 100);
    save(); ui.flash = 'fin'; toast('🏦 Kredit über ' + fmtMoney(Mx(10)) + ' aufgenommen – der Vorstand runzelt die Stirn'); refreshHQ();
  },
  spsign(d) {
    const sp = state.spOffers.find(x => x.id === d.id); if (!sp || state.sponsors.length >= 3) return;
    state.sponsors.push(sp); state.spOffers = state.spOffers.filter(x => x !== sp);
    pushNews('💼 Neuer Sponsor: ' + sp.name + ' – Ziel: ' + spGoal(sp.g) + '.');
    save(); ui.flash = 'sp'; toast('✍️ ' + sp.name + ' ist an Bord!'); refreshHQ();
  },
  invyes() {
    const o = state.inv.offer; if (!o) return;
    askConfirm('🤝 Investor-Deal annehmen?', `<b>${esc(o.name)}</b> überweist <b>${fmtMoney(o.amt)}</b>.<br><br>Bedingung: ${invText(o)}`, '✅ Deal annehmen', () => {
      const pT = playerTeam(), deal = { t: o.t, name: o.name, amt: o.amt, n: o.n, races: o.races, pen: o.pen, until: o.until, dname: o.dname, r0: state.round, pts0: pT.pts };
      if (o.t === 'drv') {
        const f = o.drv, seats = raceSeats(state.teamId), w = seats.slice().sort((a, b) => drvOvr(a) - drvOvr(b))[0], res = reserveOf(state.teamId);
        if (!w) return;
        f.id = uid('f'); f.short = shortName(f.name); state.drivers.push(f);
        if (res) releasePerson(res);
        f.teamId = state.teamId; f.role = 'race'; f.seat = w.seat; f.contract = state.season; f.salary = 0; f.protege = true;
        w.role = 'reserve'; w.seat = undefined;
        deal.pid = f.id; invalidateWeekend();
      }
      state.money += o.amt; state.inv.deals.push(deal); state.inv.offer = null;
      pushNews('🤝 Deal mit ' + o.name + ': +' + fmtMoney(o.amt) + '.');
      save(); ui.flash = 'inv'; toast('🤝 ' + fmtMoney(o.amt) + ' von ' + o.name + ' erhalten'); refreshHQ();
    });
  },
  invno() { const o = state.inv.offer; if (!o) return; state.inv.offer = null; save(); toast('Angebot von ' + o.name + ' abgelehnt'); refreshHQ(); },
  jobtake(d) {
    const rv = seasonReview(), t = team(d.id); if (!rv.offers.includes(d.id)) return;
    askConfirm('🧳 Zu ' + t.name + ' wechseln?', `Du übernimmst <b>${esc(t.name)}</b> zur neuen Saison – mit deren Auto, Anlagen, Fahrern, Personal und Finanzen.<br><br>Geld, Talente, Projekte und Sponsoren deines bisherigen Teams bleiben dort.`, '🧳 Wechseln', () => {
      rv.take = d.id; newSeason();
    });
  },
  sellist(dd) {
    const d = drv(dd.id); if (!d || d.teamId !== state.teamId || d.loan) return;
    if (d.listed != null) { d.listed = null; toast('📣 ' + d.name + ' von der Transferliste genommen'); }
    else { d.listed = Math.floor(state.week) + randi(1, 2); toast('📣 ' + d.name + ' steht auf der Transferliste – Gebote in 1–2 Wochen'); pushNews('📣 ' + d.name + ' steht auf der Transferliste.'); }
    save(); refreshHQ();
  },
  offyes(dd) {
    const o = state.offers.find(x => x.id === dd.id); if (!o) return;
    const d = drv(o.pid), t = offerTeam(o);
    const html = o.kind === 'buy'
      ? `<b>${esc(d.name)}</b> wechselt für <b>${fmtMoney(o.fee)}</b> zu ${esc(t.name)}.<br><br>• Dein geschätzter Wert: ${fmtMoney(myValue(d))}${o.sellOn ? '<br>• Bei einem späteren Weiterverkauf erhältst du <b>15 %</b>' : ''}${d.role === 'race' ? '<br>• ⚠️ Das Cockpit wird frei – dein Ersatz rückt nach' : d.role === 'reserve' ? '<br>• ⚠️ Du hast danach keinen Ersatzfahrer mehr' : ''}<br>• Budget danach: ${fmtMoney(state.money + o.fee)}`
      : `<b>${esc(d.name)}</b> fährt bis Ende Saison ${o.until} für ${esc(t.name)} – ${o.seat ? '<b>als Stammfahrer</b>: echte Rennpraxis, schnellste Entwicklung' : 'als Test- und Ersatzfahrer'}.<br><br>• Leihgebühr: ${fmtMoney(o.fee)}<br>• Der Akademieplatz ist so lange frei<br>• Danach geht es automatisch zurück in deine Akademie`;
    askConfirm(o.kind === 'buy' ? '💰 Verkauf bestätigen?' : '🔁 Leihe bestätigen?', html, o.kind === 'buy' ? '✅ Verkaufen' : '✅ Ausleihen', () => acceptOffer(o));
  },
  offhaggle(dd) {
    const o = state.offers.find(x => x.id === dd.id); if (!o || o.haggled) return;
    const t = offerTeam(o), r = Math.random();
    o.haggled = true;
    if (r < 0.55) { o.fee = round01(o.fee * rand(1.08, 1.25)); toast('💬 Erfolg! ' + t.name + ' erhöht auf ' + fmtMoney(o.fee)); }
    else if (r < 0.8) toast('💬 ' + t.name + ' bleibt hart: ' + fmtMoney(o.fee) + ' – letztes Wort.');
    else { state.offers = state.offers.filter(x => x !== o); toast('💬 ' + t.name + ' zieht das Angebot verärgert zurück!'); }
    save(); refreshHQ();
  },
  offno(dd) {
    const o = state.offers.find(x => x.id === dd.id); if (!o) return;
    const d = drv(o.pid), t = offerTeam(o);
    state.offers = state.offers.filter(x => x !== o);
    let msg = 'Angebot von ' + t.name + ' abgelehnt';
    if (o.kind === 'buy' && d && (d.role === 'junior' || d.role === 'reserve') && (o.ext || attractiveness(o.team) > attractiveness(state.teamId))) {
      d.unhappy = (d.unhappy || 0) + 1;
      if (d.unhappy >= 3) msg = '😠 ' + d.name + ' ist sauer, nicht zu ' + t.name + ' gedurft zu haben – entwickelt sich vorerst langsamer.';
      else if (d.unhappy === 2) msg = '😕 ' + d.name + ' wird unruhig – wäre gern zu ' + t.name + ' gewechselt.';
    }
    toast(msg); save(); refreshHQ();
  },
  facup(d) {
    const k = d.k, l = facLvl(k), nl = l + 1, c = facCost(k, l), wk = FAC_WEEKS[l], f = FAC[k];
    if (l >= FAC_MAX) return;
    if (state.build) { toast('🚧 Es läuft schon eine Baustelle: ' + FAC[state.build.k].name); return; }
    if (state.money < c) { toast('Nicht genug Budget – benötigt ' + fmtMoney(c)); return; }
    const done = Math.ceil(state.week) + wk;
    askConfirm(f.icon + ' ' + f.name + (l === 0 ? ' bauen?' : ' ausbauen?'), `${l === 0 ? 'Neubau' : 'Ausbau'} auf <b>Stufe ${nl}</b> für <b>${fmtMoney(c)}</b><br><br>• Bisher: ${facEffect(k, l)}<br>• Danach: <b class="pos">${facEffect(k, nl)}</b><br>• Bauzeit <b>${wk} Wochen</b> – fertig in Woche ${done} (${readyLabel(done)})<br>${l > 0 ? '• Unterhalt danach +' + fmtMoney(0.06 * M) + ' pro Rennen' : '• Plus ${fmtMoney(round01(Mx(0.1) * RF))} pro aufgenommenem Talent und Rennen'}<br>• Budget danach: ${fmtMoney(state.money - c)}<br><br><small class="muted">Während der Bauzeit ist keine andere Baustelle möglich.</small>`, '🏗️ Bau beauftragen', () => {
      if (state.money < c || state.build) return;
      state.money -= c;
      state.build = { k, to: nl, start: state.week, done };
      pushNews('🚧 Baustart: ' + f.name + ' wird auf Stufe ' + nl + ' ausgebaut (fertig in Woche ' + done + ').');
      save(); ui.flash = k === 'academy' ? 'academy' : 'fac'; toast('🚧 Bau gestartet: ' + f.name + ' → Stufe ' + nl + ' · ' + wk + ' Wochen'); refreshHQ();
    });
  },
  jpromote(d) {
    const j = drv(d.id), old = reserveOf(state.teamId);
    askConfirm('🎓 Zum Ersatzfahrer?', esc(j.name + ' wird Ersatzfahrer' + (old ? ' – ' + old.name + ' verlässt das Team (Abfindung ' + fmtMoney(severance(old)) + ')' : '') + '. Einverstanden?'), '🎓 Befördern', () => {
      if (old) { state.money -= severance(old); releasePerson(old); }
      j.role = 'reserve'; j.contract = state.season + 2; j.salary = drvSalary(j);
      invalidateWeekend();
      pushNews('🎓 Akademie-Talent ' + j.name + ' ist jetzt Ersatzfahrer.');
      save(); refreshHQ();
    });
  },
  jseat(d) {
    const j = drv(d.id), seat = freeSeat(); if (seat == null || j.age < 17) return;
    askConfirm('🏁 Ins Cockpit?', esc(j.name + ' wird Stammfahrer in Cockpit ' + (seat + 1) + ' (Vertrag bis Saison ' + (state.season + 2) + ').'), '🏁 Befördern', () => {
      j.role = 'race'; j.seat = seat; j.contract = state.season + 2; j.salary = drvSalary(j); j.mood = Math.min(100, moodOf(j) + 20);
      invalidateWeekend();
      pushNews('🏁 Akademie-Talent ' + j.name + ' bekommt ein Stammcockpit!');
      save(); refreshHQ();
    });
  },
  jfire(d) {
    const j = drv(d.id);
    askConfirm('👋 Talent entlassen?', esc(j.name + ' aus der Akademie entlassen?'), '👋 Entlassen', () => {
      state.drivers = state.drivers.filter(x => x !== j);
      save(); refreshHQ();
    });
  },

  // --- Entwicklung ---
  build(d) {
    const part = (PARTS[d.a] || []).find(p => p[0] === d.p); if (!part) return;
    const sp = partSpec(d.a, part, !!d.x);
    if (d.a === 'engine' && engCapped()) { toast('🔒 Kundenmotor am Limit – mehr geht mit diesem Lieferanten nicht'); return; }
    if (state.projects.length >= factorySlots() || state.money < sp.cost || state.projects.some(p => p.part === part[0])) return;
    state.money -= sp.cost;
    const pr = { id: uid('b'), area: d.a, part: part[0], name: part[1], gain: sp.gain, start: state.week, done: state.week + sp.weeks };
    state.projects.push(pr);
    save(); toast('🏭 ' + part[1] + ' in Arbeit – ' + readyLabel(pr.done)); refreshHQ();
  },

  next() { route(); },
  newseason() { newSeason(); },
  async install() {
    if (!ui.installEvt) return;
    ui.installEvt.prompt();
    try { await ui.installEvt.userChoice; } catch (e) { /* ignorieren */ }
    ui.installEvt = null; if (ui.screen === 'start') show('start');
  },
};

function newSeason() {
  const rv = seasonReview();
  const ts = teamStandings(), pos = ts.findIndex(t => t.id === state.teamId) + 1;
  const endNotes = seasonEndMgmt(ts);
  const switched = rv.take && rv.take !== state.teamId;
  state.history.push({ season: state.season, champion: driverStandings()[0].id, team: ts[0].id, playerPos: pos, teamId: state.teamId, league: state.league.id });
  if (!switched) {
    state.money += (11 - pos) * Mx(2.5);
    const pT0 = playerTeam(); pT0.sponsor = round01(clamp(pT0.sponsor + (5.5 - pos) * Mx(0.25) * RF, Mx(3) * RF, Mx(10) * RF));
  }
  const pT = playerTeam();
  state.teams.forEach(t => { ['aero', 'engine', 'chassis'].forEach(a => { t.car[a] = t.car[a] * 0.85 + tierBase() * 0.15; }); t.pts = 0; });
  if (state.makers) Object.values(state.makers).forEach(m => { m.eng = m.eng * 0.85 + (tierBase() + 6) * 0.15; });
  const ns = state.season + 1, leaving = [];
  // Leihen enden
  const back = [];
  loaned().filter(d => d.loan.until < ns).forEach(d => {
    if ((d.loan.from || state.teamId) === state.teamId) back.push(d.name + ' (Tempo ' + Math.round(d.loan.pace0) + ' → ' + Math.round(d.pace) + ', ' + ((d.starts || 0) - d.loan.starts0) + ' Rennen)');
    d.teamId = d.loan.from || state.teamId; d.role = 'junior'; d.seat = undefined; d.contract = 0; d.salary = 0;
    delete d.loan;
  });
  state.offers = [];
  // Verträge
  state.drivers.filter(d => d.teamId && (d.role === 'race' || d.role === 'reserve')).concat(state.staff.filter(x => x.teamId)).forEach(p => {
    if ((p.contract || 0) >= ns) return;
    if (p.teamId === state.teamId) { leaving.push(p.name); releasePerson(p); }
    else if (Math.random() < 0.72) { p.contract = ns + randi(0, 2); p.salary = fairSalary(p); }
    else releasePerson(p);
  });
  // Die Besten der Liga werden von höheren Ligen weggekauft – höchstens 3 pro Saison. Nachrücker kommen aus der Liga darunter.
  const upNews = [], upTeams = new Set();
  if (curTier() < 5) {
    const best = state.drivers.filter(d => d.teamId && d.teamId !== state.teamId && d.role === 'race' && !d.loan).sort((a, b) => drvOvr(b) - drvOvr(a)).slice(0, 6);
    const pr = [0.7, 0.6, 0.45, 0.35, 0.25, 0.2];
    best.forEach((d, i) => {
      if (upNews.length >= 3 || Math.random() >= pr[i]) return;
      const ids = otherLeagues(curTier() + 1), lg = ids.length ? LEAGUES[pick(ids)] : null;
      const fromId = d.teamId;
      upNews.push('🌍 ' + d.name + ' (' + team(d.teamId).name + ') steigt auf' + (lg ? ' – neues Team in der ' + lg.name : '') + '.');
      state.drivers = state.drivers.filter(x => x !== d);
      upTeams.add(fromId);
      const nf = mkFreeDriver(lvlOff()); nf.pace = Math.min(97, nf.pace + randi(1, 4)); nf.pot = Math.max(nf.pot, nf.pace); nf.salary = drvSalary(nf); state.drivers.push(nf);   // Nachrücker
    });
    upTeams.forEach(id => fillVacancies(id));   // Lücke sofort mit einem Nachrücker schließen
    upNews.forEach(n => pushNews(n));
  }
  if (switched) switchTeam(rv.take);   // erst nach der Vertragsrunde: das neue Team verlängert wie ein KI-Team
  // Alter, Entwicklung, Karriereende
  state.drivers.forEach(d => {
    if (d.role === 'retired') return;
    d.age++;
    if (d.age <= 25) { d.pace = Math.min(d.pot, d.pace + rand(0.8, 2.5)); d.cons = Math.min(97, d.cons + rand(0, 1.5)); }
    else if (d.age >= 32) d.pace = Math.max(30, d.pace - rand(0, 1.5));
    else d.pace = clamp(d.pace + rand(-0.7, 0.7), 30, 99);
    d.pts = 0; d.wins = 0; d.podiums = 0; d.injured = 0;
    if (d.role === 'free' && d.age >= 36 && Math.random() < 0.5) d.role = 'retired';
  });
  // Weiterverkäufe: früher verkaufte Fahrer wechseln weiter – du kassierst mit
  const sellOns = [];
  state.drivers.filter(d => d.sellOn && d.teamId && d.teamId !== state.teamId && !d.loan && d.role !== 'retired').forEach(d => {
    const pr = (d.pot >= 88 ? 0.45 : d.pot >= 85 ? 0.3 : 0.12) * (d.age > 26 ? 0.5 : 1);
    if (Math.random() >= pr) return;
    const from = team(d.teamId), better = aiTeams().filter(t => t.id !== d.teamId && attractiveness(t.id) > attractiveness(d.teamId));
    if (!better.length) return;
    const to = pick(better), fee = round01(valueOf(d) * rand(0.9, 1.25)), share = round01(fee * d.sellOn.pct);
    aiSign(d, to.id, true);
    if (d.sellOn.team !== state.teamId) { d.sellOn = null; return; }
    state.money += share;
    sellOns.push('💸 Weiterverkauf: ' + d.name + ' wechselt für ' + fmtMoney(fee) + ' von ' + from.name + ' zu ' + to.name + ' – du erhältst ' + Math.round(d.sellOn.pct * 100) + ' % = ' + fmtMoney(share) + '!');
    d.sellOn = null;
  });
  // KI-Nachwuchs rückt auf
  state.drivers.filter(d => d.role === 'junior' && d.teamId && d.teamId !== state.teamId && d.age >= 19).forEach(d => {
    const old = reserveOf(d.teamId);
    if (old && old.loan) return;
    if (old) releasePerson(old);
    d.role = 'reserve'; d.contract = ns + 1; d.salary = drvSalary(d);
  });
  state.drivers.forEach(d => { d.listed = null; if (d.unhappy) d.unhappy--; });
  const devs = [];
  state.staff.forEach(x => {
    addStaffDev(x); x.age++;
    const ch = staffSeasonDev(x);
    if (x.teamId === state.teamId && ch) devs.push(lastName(x.name) + ' ' + (ch > 0 ? '+' : '') + ch);
    if (!x.teamId && x.age >= 64) x.retired = true;
    else if (x.teamId && x.age >= 66 && Math.random() < 0.4) { if (x.teamId === state.teamId) leaving.push(x.name + ' (Ruhestand)'); releasePerson(x); x.retired = true; }
    x.r0 = x.rating;
  });
  topUpFreeAgents();
  state.teams.forEach(t => { if (t.id !== state.teamId) fillVacancies(t.id); });
  state.season = ns; state.round = 0; state.week = 0; state.weekend = null; state.lastReport = null;
  state.projects.forEach(p => { p.start -= SEASON_WEEKS; p.done -= SEASON_WEEKS; });
  if (state.build) { state.build.start -= SEASON_WEEKS; state.build.done -= SEASON_WEEKS; }
  state.scouting.arrive = Math.max(0, (state.scouting.arrive || 0) - SEASON_WEEKS);
  if (state.engProj) { state.engProj.start -= SEASON_WEEKS; state.engProj.done -= SEASON_WEEKS; }
  // Motorlieferant wechseln
  // Liga wechseln (Aufstieg/Abstieg)
  if (!switched && rv.leagueTo && rv.leagueTo !== state.league.id) {
    const nt = LEAGUES[rv.leagueTo].tier, dir = nt > curTier() ? 1 : nt < curTier() ? -1 : 0;
    joinLeague(rv.leagueTo, dir);
    endNotes.push((dir > 0 ? '🏆 Aufgestiegen! ' : dir < 0 ? '⬇️ Abgestiegen. ' : '🔀 Ligawechsel! ') + 'Willkommen in der ' + LEAGUES[rv.leagueTo].name + ' (Stufe ' + nt + ').' + (dir ? ' Dein Auto wurde auf das neue Reglement umgerechnet.' : ''));
  }
  const pE = playerTeam();
  if (state.engNext && pE.eng && state.engNext !== pE.eng.sup && !isWorks(pE)) {
    pE.eng = { sup: state.engNext, partner: false }; pE.car.engine = makerEng(state.engNext) - 4;
    endNotes.push('🔧 Neuer Motorlieferant: ' + makerName(state.engNext) + ' (Motor ' + Math.round(pE.car.engine) + ').');
  }
  state.engNext = null;
  state.teams.forEach(t => { if (!isWorks(t)) t.car.engine = Math.min(t.car.engine, engCap(t)); });
  // Sponsoren, Vorstand
  state.sponsors = state.sponsors.filter(sp => sp.ends >= ns); refreshSpOffers();
  state.board = { conf: switched ? 60 : rv.fired ? 50 : rv.conf, goal: boardGoal(), season: ns };
  state.mgr = rv.mgr; state.review = null;
  if (state.legacy && state.legacy.k === 'oldstar') { const d = drv(state.legacy.pid); if (!d || d.teamId !== state.teamId) state.legacy = null; }
  advanceWeek(0.5); state.week = 0;
  state.calendar = calendarFor(state.league.id);
  if (leaving.length) pushNews('👋 Verträge ausgelaufen: ' + leaving.join(', ') + ' ' + (leaving.length === 1 ? 'hat' : 'haben') + ' das Team verlassen.');
  if (devs.length) pushNews('🗓️ Entwicklung über den Winter: ' + devs.join(', ') + '.');
  if (back.length) pushNews('🔙 Zurück von der Leihe: ' + back.join(', ') + '.');
  sellOns.forEach(n => pushNews(n));
  endNotes.forEach(n => pushNews(n));
  pushNews('🏛️ Vorstandsziel Saison ' + ns + ': ' + goalText(state.board.goal) + '.');
  pushNews('🏁 Saison ' + ns + ' beginnt!');
  save(); ui.tab = 'home'; show('hq');
}

/* ---------- Start ---------- */
document.addEventListener('click', e => {
  if (e.target.id === 'sheet') { closeSheet(); return; }
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act];
  if (fn) fn(el.dataset, el);
});
document.addEventListener('change', e => {
  if (e.target && e.target.id === 'bkFile' && e.target.files && e.target.files[0]) {
    const r = new FileReader(); r.onload = () => importBackup(r.result); r.readAsText(e.target.files[0]);
  }
});
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); ui.installEvt = e;
  if (ui.screen === 'start') show('start');
});
// sichtbare Höhe statt 100dvh (ältere Handys kennen dvh nicht – dann rutschte die Navigationsleiste ganz nach unten)
const setAppH = () => document.documentElement.style.setProperty('--apph', window.innerHeight + 'px');
setAppH(); window.addEventListener('resize', setAppH); window.addEventListener('orientationchange', () => setTimeout(setAppH, 200));
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {}));
  // Neue Version wurde im Hintergrund geladen: auf ruhigen Bildschirmen direkt neu laden, sonst Hinweis
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded) return;
    if (['start', 'hq', 'leagues', 'teams', 'season', 'result'].includes(ui.screen)) { reloaded = true; location.reload(); }
    else toast('🔄 Neue Version geladen – nach dem Rennen die App einmal neu öffnen');
  });
}
state = load();
ensureMgmt();
show('start');
