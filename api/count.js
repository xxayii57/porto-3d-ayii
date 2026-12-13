// Counter pengunjung Porto 3D Ayii.
// GET /api/count          -> tambah 1 kunjungan, balas { count }
// GET /api/count?peek=1   -> baca angka saja, tanpa menambah
// Angka asli disimpan di Upstash Redis (env dari integrasi Vercel Marketplace).
// Tampilan publik menambahkan 100 di sisi halaman.

const REST_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REST_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(command) {
  const res = await fetch(REST_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REST_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });
  if (!res.ok) throw new Error(`redis ${res.status}`);
  const data = await res.json();
  return data.result;
}

function jakartaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!REST_URL || !REST_TOKEN) {
    return res.status(503).json({ error: "counter not configured" });
  }
  try {
    const peek = req.query && req.query.peek === "1";
    let count;
    if (peek) {
      count = Number((await redis(["GET", "porto:visits"])) || 0);
    } else {
      count = Number(await redis(["INCR", "porto:visits"]));
      // Catatan harian buat statistik pribadi pemilik.
      await redis(["HINCRBY", "porto:daily", jakartaDate(), 1]);
    }
    return res.status(200).json({ count });
  } catch (err) {
    return res.status(502).json({ error: "counter unavailable" });
  }
}
