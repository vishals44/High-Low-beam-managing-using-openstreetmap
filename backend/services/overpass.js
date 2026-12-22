// Gets road and area details from OpenStreetMap
const axios = require("axios");
require("dotenv").config();

const SERVERS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.openstreetmap.ru/api/interpreter",
  "https://overpass.osm.jp/api/interpreter",
];

// Optional: free API key from overpass.ch gives a more stable server
if (process.env.OVERPASS_API_KEY) {
  SERVERS.unshift(
    `https://api.overpass.ch/v1/${process.env.OVERPASS_API_KEY}/interpreter`
  );
}

const ROADS =
  "^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|service|living_street)(_link)?$";

/* ---------- small cache: same place within ~10 m is reused for 5 minutes ---------- */
const cache = new Map();
const CACHE_MS = 5 * 60 * 1000;

function cacheKey(lat, lon) {
  return lat.toFixed(4) + "," + lon.toFixed(4);
}

/* ---------- distance helpers ---------- */
function distanceToSegment(a, b) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / len)) : 0;
  return Math.hypot(a.x + t * dx, a.y + t * dy);
}

function roadDistance(way, lat, lon) {
  const points = way.geometry.map((p) => ({
    x: (p.lon - lon) * 111320 * Math.cos((lat * Math.PI) / 180),
    y: (p.lat - lat) * 111320,
  }));
  return Math.min(...points.slice(1).map((p, i) => distanceToSegment(points[i], p)));
}

/* ---------- Overpass ---------- */
async function ask(query) {
  let lastError;
  for (const serverUrl of SERVERS) {
    try {
      const res = await axios.post(
        serverUrl,
        new URLSearchParams({ data: query }).toString(),
        {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "BeamControlProject/1.0 (student project)",
          },
          timeout: 12000,
          validateStatus: () => true,
        }
      );

      if (res.status !== 200 || !res.data || !Array.isArray(res.data.elements)) {
        console.error("Overpass problem:", serverUrl, "status", res.status);
        lastError = new Error("Bad answer from " + serverUrl);
        continue;
      }

      console.log("Overpass OK:", serverUrl);
      return res.data.elements;
    } catch (e) {
      console.error("Overpass failed:", serverUrl, e.response?.status || e.code);
      lastError = e;
    }
  }
  throw lastError;
}

async function getTagsFromOverpass(lat, lon) {
  const all = await ask(
    `[out:json][timeout:10];way(around:30,${lat},${lon})[highway];out tags geom;`
  );
  const roadRegex = new RegExp(ROADS);
  const roads = all.filter((w) => w.tags && roadRegex.test(w.tags.highway));

  if (roads.length) {
    roads.sort((a, b) => roadDistance(a, lat, lon) - roadDistance(b, lat, lon));
    return roads[0].tags;
  }

  // no road nearby: look for forest / residential land
  const areas = await ask(
    `[out:json][timeout:10];(way(around:50,${lat},${lon})[landuse~"^(forest|residential)$"];way(around:50,${lat},${lon})[natural=wood];);out tags;`
  );
  return areas.length ? areas[0].tags : null;
}

/* ---------- Backup: Nominatim (also OpenStreetMap data) ---------- */
async function getTagsFromNominatim(lat, lon) {
  const res = await axios.get("https://nominatim.openstreetmap.org/reverse", {
    params: { format: "jsonv2", lat, lon, zoom: 17 },
    headers: { "User-Agent": "BeamControlProject/1.0 (student project)" },
    timeout: 10000,
  });
  const d = res.data;
  console.log("Nominatim answer:", d && !d.error ? d.category + "/" + d.type : "nothing");
  if (!d || d.error) return null;

  const tags = { name: d.name || undefined };
  if (d.category === "highway") tags.highway = d.type;
  else if (d.category === "landuse") tags.landuse = d.type;
  else if (d.category === "natural") tags.natural = d.type;
  else return null;
  return tags;
}

/* ---------- Main function used by routes/analyze.js ---------- */
async function getTags(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);

  const key = cacheKey(lat, lon);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.time < CACHE_MS) {
    console.log("Map answer from cache");
    return hit.tags;
  }

  let tags;
  try {
    tags = await getTagsFromOverpass(lat, lon);
  } catch (e) {
    console.error("Overpass unavailable, trying Nominatim backup");
    tags = await getTagsFromNominatim(lat, lon);
  }

  cache.set(key, { tags, time: Date.now() });
  return tags;
}

module.exports = { getTags };