import express from "express"
import cors from "cors"
import bodyParser from "body-parser"
import crypto from "crypto"
import { MongoClient } from "mongodb"
import Busboy from "busboy"
import axios from "axios"
import FormData from "form-data"

/* ================= CONFIG ================= */

const app = express()

app.disable("x-powered-by")

// 🔥 STRICT CORS + USER-AGENT FILTER - Allow ONLY specific domains & REAL Browser User-Agents
app.use((req, res, next) => {
  const allowedOrigins = [
    "https://kimetsu-no-tensei.com",
    "https://demon-slayer.rf.gd",
    "http://kimetsu-no-tensei.com",
    "http://demon-slayer.rf.gd"
  ];
  
  // 🔥 PROFESSIONAL USER-AGENT FILTER - Only allow REAL Browser User-Agents
  const userAgent = req.headers['user-agent'] || '';
  
  // Block empty or suspicious User-Agents
  if (!userAgent || userAgent.length < 10) {
    return res.status(403).json({
      success: false,
      message: "FORBIDDEN - KIMETSU NO TENSEI"
    });
  }
  
  // Block known bot/scraper patterns
  const botPatterns = [
    'bot', 'crawler', 'spider', 'scraper', 'curl', 'wget',
    'python', 'java', 'php', 'ruby', 'perl', 'go-http',
    'okhttp', 'http-client', 'restsharp', 'axios', 'fetch',
    'node-fetch', 'got', 'request', 'insomnia', 'bruno',
    'thunder-client', 'postman', 'vscode', 'puppeteer',
    'playwright', 'selenium', 'headless', 'phantomjs',
    'zaproxy', 'burp', 'nmap', 'masscan', 'hydra',
    'sqlmap', 'nikto', 'wpscan', 'joomscan', 'droopescan',
    'whatweb', 'wappalyzer', 'builtwith', 'retrieval',
    'facebookexternalhit', 'twitterbot', 'linkedinbot',
    'slackbot', 'discordbot', 'telegrambot', 'whatsapp'
  ];
  
  const userAgentLower = userAgent.toLowerCase();
  
  // Check if User-Agent contains any bot pattern
  for (const pattern of botPatterns) {
    if (userAgentLower.includes(pattern)) {
      return res.status(403).json({
        success: false,
        message: "FORBIDDEN - KIMETSU NO TENSEI"
      });
    }
  }
  
  // Allow ONLY real browser User-Agents
  const browserPatterns = [
    'mozilla', 'chrome', 'safari', 'firefox', 'edge', 
    'opera', 'brave', 'mobile', 'android', 'iphone', 
    'ipad', 'macintosh', 'windows', 'linux', 'crios',
    'fxios', 'edg', 'opr', 'kimetsu-no-tensei'
  ];
  
  let isBrowser = false;
  for (const pattern of browserPatterns) {
    if (userAgentLower.includes(pattern)) {
      isBrowser = true;
      break;
    }
  }
  
  if (!isBrowser) {
    return res.status(403).json({
      success: false,
      message: "FORBIDDEN - KIMETSU NO TENSEI"
    });
  }
  
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  } else {
    return res.status(403).json({
      success: false,
      message: "FORBIDDEN - KIMETSU NO TENSEI"
    });
  }
  
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-API-Key, X-Internal-Secret");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Max-Age", "86400");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  next();
});

app.use(bodyParser.json({
  limit: "10mb"
}))

app.use(bodyParser.urlencoded({
  extended: true,
  limit: "10mb"
}))

const PORT = process.env.PORT || 3000

/* ================= PROFESSIONAL API KEY ================= */

const API_KEY =
  process.env.API_KEY ||
  "DSR_9fA7xQwLmP2vNcY8kRtB4sZhE6uJiX3mAaT1oP==DSR-CREATED-BY-DREXMOND"

/* ================= DATABASE ================= */

const MONGO_URL =
  process.env.MONGO_URL ||
  "mongodb+srv://Demon-slayer:xx26bGZt0ujXdGvQ@cluster0.xmdvwco.mongodb.net/?appName=Cluster0"

const client = new MongoClient(MONGO_URL, {
  maxPoolSize: 50,
  minPoolSize: 5,
  retryWrites: true,
  retryReads: true
})

await client.connect()

const db = client.db("demonSlayer")

console.log("✅ MongoDB Connected")

/* ================= PROFESSIONAL CACHE SYSTEM ================= */

const CACHE = new Map()
const CACHE_TTL = 1000 * 60 * 5 // 5 MINUTES

function getCacheKey(collection, id = "ALL") {
  return `${collection}:${id}`
}

function setCache(key, value) {
  CACHE.set(key, {
    value,
    expiry: Date.now() + CACHE_TTL
  })
}

function getCache(key) {
  const cached = CACHE.get(key)
  if (!cached) return null
  if (Date.now() > cached.expiry) {
    CACHE.delete(key)
    return null
  }
  return cached.value
}

function deleteCache(collection, id) {
  CACHE.delete(getCacheKey(collection, id))
  CACHE.delete(getCacheKey(collection))
}

setInterval(() => {
  const now = Date.now()
  for (const [key, value] of CACHE.entries()) {
    if (now > value.expiry) {
      CACHE.delete(key)
    }
  }
}, 60000)

/* ================= SECURITY ================= */

function secureCompare(a, b) {
  const bufferA = Buffer.from(a)
  const bufferB = Buffer.from(b)
  if (bufferA.length !== bufferB.length) {
    return false
  }
  return crypto.timingSafeEqual(bufferA, bufferB)
}

function apiKeyMiddleware(req, res, next) {
  try {
    // 🔥 BYPASS: Allow requests from allowed domains without API key
    const origin = req.headers.origin || "";
    const referer = req.headers.referer || "";
    
    const allowedDomains = [
      "kimetsu-no-tensei.com",
      "demon-slayer.rf.gd"
    ];
    
    const isFromAllowedDomain = allowedDomains.some(domain => 
      origin.includes(domain) || referer.includes(domain)
    );
    
    if (isFromAllowedDomain) {
      return next();
    }

    // 🔥 For other domains: Require API key
    const providedKey =
      req.headers["x-api-key"] ||
      req.headers["authorization"]?.replace("Bearer ", "") ||
      req.query.api_key

    if (!providedKey) {
      return res.status(403).json({
        success: false,
        message: "FORBIDDEN - KIMETSU NO TENSEI"
      })
    }

    const isValid = secureCompare(
      String(providedKey),
      String(API_KEY)
    )

    if (!isValid) {
      return res.status(403).json({
        success: false,
        message: "FORBIDDEN - KIMETSU NO TENSEI"
      })
    }

    next()

  } catch (err) {
    return res.status(403).json({
      success: false,
      message: "FORBIDDEN - KIMETSU NO TENSEI"
    })
  }
}

app.use(apiKeyMiddleware)

const INTERNAL_SECRET =
  process.env.INTERNAL_SECRET ||
  "KIMETSU_INTERNAL_SECRET_9384"

app.use((req, res, next) => {
  // 🔥 BYPASS: Allow internal secret check for allowed domains
  const origin = req.headers.origin || "";
  const referer = req.headers.referer || "";
  
  const allowedDomains = [
    "kimetsu-no-tensei.com",
    "demon-slayer.rf.gd"
  ];
  
  const isFromAllowedDomain = allowedDomains.some(domain => 
    origin.includes(domain) || referer.includes(domain)
  );
  
  if (isFromAllowedDomain) {
    return next();
  }

  const internalSecret = req.headers["x-internal-secret"]

  if (internalSecret !== INTERNAL_SECRET) {
    return res.status(403).json({
      success: false,
      message: "FORBIDDEN - KIMETSU NO TENSEI"
    })
  }

  next()
})

/* ================= RATE LIMIT (ANTI-SPAM) ================= */

const requests = new Map()
const RATE_LIMIT_WINDOW = 60 * 1000
const RATE_LIMIT_MAX = 120

function rateLimit(req, res, next) {
  const ip =
    req.headers["x-forwarded-for"] ||
    req.socket.remoteAddress ||
    "unknown"

  const now = Date.now()

  if (!requests.has(ip)) {
    requests.set(ip, [])
  }

  const timestamps = requests
    .get(ip)
    .filter(time => now - time < RATE_LIMIT_WINDOW)

  timestamps.push(now)
  requests.set(ip, timestamps)

  if (timestamps.length > RATE_LIMIT_MAX) {
    return res.status(429).json({
      success: false,
      message: "Too many requests"
    })
  }

  next()
}

app.use(rateLimit)

/* ================= HELPERS ================= */

function cleanDoc(doc) {
  if (!doc) return null
  const { _id, ...rest } = doc
  return {
    id: _id,
    ...rest
  }
}

function applySpecialFields(old = {}, data = {}) {
  const result = { ...data }
  for (const key in data) {
    if (
      typeof data[key] === "object" &&
      data[key] !== null &&
      data[key].__op === "inc"
    ) {
      result[key] =
        Number(old[key] || 0) +
        Number(data[key].value || 0)
    }
  }
  return result
}

function validateInput(value) {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length < 200
  )
}

/* ================= HEALTH CHECK ================= */

app.get("/", async (req, res) => {
  res.json({
    success: true,
    name: "Kimetsu no Tensei - Created By Drexel",
    status: "ONLINE",
    secured: true,
    cache: true
  })
})

/* ================= GET SINGLE DOC ================= */

// 🔥 ORIGINAL ENDPOINT: /:collection/:id
app.get("/:collection/:id", async (req, res) => {
  try {
    const { collection, id } = req.params

    if (
      !validateInput(collection) ||
      !validateInput(id)
    ) {
      return res.status(400).json({
        error: "Invalid parameters"
      })
    }

    const cacheKey = getCacheKey(collection, id)
    const cached = getCache(cacheKey)

    if (cached) {
      return res.json({
        cached: true,
        exists: true,
        data: cached
      })
    }

    const data = await db
      .collection(collection)
      .findOne({ _id: id })

    if (!data) {
      return res.json({
        exists: false
      })
    }

    const cleaned = cleanDoc(data)
    setCache(cacheKey, cleaned)

    res.json({
      cached: false,
      exists: true,
      data: cleaned
    })

  } catch (err) {
    console.error("GET ERROR:", err)
    res.status(500).json({
      error: "GET FAILED"
    })
  }
})

// 🔥 BACKWARD COMPATIBLE: /get/:collection/:id
app.get("/get/:collection/:id", async (req, res) => {
  try {
    const { collection, id } = req.params

    if (
      !validateInput(collection) ||
      !validateInput(id)
    ) {
      return res.status(400).json({
        error: "Invalid parameters"
      })
    }

    const cacheKey = getCacheKey(collection, id)
    const cached = getCache(cacheKey)

    if (cached) {
      return res.json({
        cached: true,
        exists: true,
        data: cached
      })
    }

    const data = await db
      .collection(collection)
      .findOne({ _id: id })

    if (!data) {
      return res.json({
        exists: false
      })
    }

    const cleaned = cleanDoc(data)
    setCache(cacheKey, cleaned)

    res.json({
      cached: false,
      exists: true,
      data: cleaned
    })

  } catch (err) {
    console.error("GET ERROR:", err)
    res.status(500).json({
      error: "GET FAILED"
    })
  }
})

/* ================= GET ALL DOCS ================= */

// 🔥 ORIGINAL ENDPOINT: /:collection
app.get("/:collection", async (req, res) => {
  try {
    const { collection } = req.params

    if (!validateInput(collection)) {
      return res.status(400).json({
        error: "Invalid collection"
      })
    }

    const cacheKey = getCacheKey(collection)
    const cached = getCache(cacheKey)

    if (cached) {
      return res.json({
        cached: true,
        count: cached.length,
        data: cached
      })
    }

    const docs = await db
      .collection(collection)
      .find()
      .toArray()

    const cleaned = docs.map(cleanDoc)
    setCache(cacheKey, cleaned)

    res.json({
      cached: false,
      count: cleaned.length,
      data: cleaned
    })

  } catch (err) {
    console.error("GET ALL ERROR:", err)
    res.status(500).json({
      error: "GET ALL FAILED"
    })
  }
})

// 🔥 BACKWARD COMPATIBLE: /getAll/:collection
app.get("/getAll/:collection", async (req, res) => {
  try {
    const { collection } = req.params

    if (!validateInput(collection)) {
      return res.status(400).json({
        error: "Invalid collection"
      })
    }

    const cacheKey = getCacheKey(collection)
    const cached = getCache(cacheKey)

    if (cached) {
      return res.json({
        cached: true,
        count: cached.length,
        data: cached
      })
    }

    const docs = await db
      .collection(collection)
      .find()
      .toArray()

    const cleaned = docs.map(cleanDoc)
    setCache(cacheKey, cleaned)

    res.json({
      cached: false,
      count: cleaned.length,
      data: cleaned
    })

  } catch (err) {
    console.error("GET ALL ERROR:", err)
    res.status(500).json({
      error: "GET ALL FAILED"
    })
  }
})

/* ================= CREATE / SET DOC ================= */

// 🔥 ORIGINAL ENDPOINT: /:collection/:id
app.post("/:collection/:id", async (req, res) => {
  try {
    const { collection, id } = req.params

    if (
      !validateInput(collection) ||
      !validateInput(id)
    ) {
      return res.status(400).json({
        error: "Invalid parameters"
      })
    }

    let { data, merge } = req.body

    if (!data) {
      data = req.body
    }

    if (!data || typeof data !== "object") {
      return res.status(400).json({
        error: "Invalid data"
      })
    }

    const ref = db.collection(collection)

    if (merge) {
      const old =
        await ref.findOne({ _id: id }) || {}

      let newData = {
        ...old,
        ...data
      }

      newData = applySpecialFields(
        old,
        newData
      )

      newData.id = id

      await ref.updateOne(
        { _id: id },
        {
          $set: newData
        },
        {
          upsert: true
        }
      )

    } else {
      let newData = {
        ...data,
        id
      }

      newData = applySpecialFields(
        {},
        newData
      )

      await ref.replaceOne(
        { _id: id },
        newData,
        {
          upsert: true
        }
      )
    }

    deleteCache(collection, id)

    res.json({
      success: true
    })

  } catch (err) {
    console.error("SET ERROR:", err)
    res.status(500).json({
      error: "SET FAILED"
    })
  }
})

// 🔥 BACKWARD COMPATIBLE: /set/:collection/:id
app.post("/set/:collection/:id", async (req, res) => {
  try {
    const { collection, id } = req.params

    if (
      !validateInput(collection) ||
      !validateInput(id)
    ) {
      return res.status(400).json({
        error: "Invalid parameters"
      })
    }

    let { data, merge } = req.body

    if (!data) {
      data = req.body
    }

    if (!data || typeof data !== "object") {
      return res.status(400).json({
        error: "Invalid data"
      })
    }

    const ref = db.collection(collection)

    if (merge) {
      const old =
        await ref.findOne({ _id: id }) || {}

      let newData = {
        ...old,
        ...data
      }

      newData = applySpecialFields(
        old,
        newData
      )

      newData.id = id

      await ref.updateOne(
        { _id: id },
        {
          $set: newData
        },
        {
          upsert: true
        }
      )

    } else {
      let newData = {
        ...data,
        id
      }

      newData = applySpecialFields(
        {},
        newData
      )

      await ref.replaceOne(
        { _id: id },
        newData,
        {
          upsert: true
        }
      )
    }

    deleteCache(collection, id)

    res.json({
      success: true
    })

  } catch (err) {
    console.error("SET ERROR:", err)
    res.status(500).json({
      error: "SET FAILED"
    })
  }
})

/* ================= UPDATE DOC ================= */

// 🔥 ORIGINAL ENDPOINT: /:collection/:id
app.patch("/:collection/:id", async (req, res) => {
  try {
    const { collection, id } = req.params

    if (
      !validateInput(collection) ||
      !validateInput(id)
    ) {
      return res.status(400).json({
        error: "Invalid parameters"
      })
    }

    let { data } = req.body

    if (!data) {
      data = req.body
    }

    if (!data || typeof data !== "object") {
      return res.status(400).json({
        error: "Invalid data"
      })
    }

    const ref = db.collection(collection)

    const old =
      await ref.findOne({ _id: id }) || {}

    let newData = applySpecialFields(
      old,
      data
    )

    newData.id = id

    await ref.updateOne(
      { _id: id },
      {
        $set: newData
      },
      {
        upsert: false
      }
    )

    deleteCache(collection, id)

    res.json({
      success: true
    })

  } catch (err) {
    console.error("UPDATE ERROR:", err)
    res.status(500).json({
      error: "UPDATE FAILED"
    })
  }
})

// 🔥 BACKWARD COMPATIBLE: /update/:collection/:id
app.patch("/update/:collection/:id", async (req, res) => {
  try {
    const { collection, id } = req.params

    if (
      !validateInput(collection) ||
      !validateInput(id)
    ) {
      return res.status(400).json({
        error: "Invalid parameters"
      })
    }

    let { data } = req.body

    if (!data) {
      data = req.body
    }

    if (!data || typeof data !== "object") {
      return res.status(400).json({
        error: "Invalid data"
      })
    }

    const ref = db.collection(collection)

    const old =
      await ref.findOne({ _id: id }) || {}

    let newData = applySpecialFields(
      old,
      data
    )

    newData.id = id

    await ref.updateOne(
      { _id: id },
      {
        $set: newData
      },
      {
        upsert: false
      }
    )

    deleteCache(collection, id)

    res.json({
      success: true
    })

  } catch (err) {
    console.error("UPDATE ERROR:", err)
    res.status(500).json({
      error: "UPDATE FAILED"
    })
  }
})

/* ================= DELETE DOC ================= */

// 🔥 ORIGINAL ENDPOINT: /:collection/:id
app.delete("/:collection/:id", async (req, res) => {
  try {
    const { collection, id } = req.params

    if (
      !validateInput(collection) ||
      !validateInput(id)
    ) {
      return res.status(400).json({
        error: "Invalid parameters"
      })
    }

    await db
      .collection(collection)
      .deleteOne({ _id: id })

    deleteCache(collection, id)

    res.json({
      success: true
    })

  } catch (err) {
    console.error("DELETE ERROR:", err)
    res.status(500).json({
      error: "DELETE FAILED"
    })
  }
})

// 🔥 BACKWARD COMPATIBLE: /delete/:collection/:id
app.delete("/delete/:collection/:id", async (req, res) => {
  try {
    const { collection, id } = req.params

    if (
      !validateInput(collection) ||
      !validateInput(id)
    ) {
      return res.status(400).json({
        error: "Invalid parameters"
      })
    }

    await db
      .collection(collection)
      .deleteOne({ _id: id })

    deleteCache(collection, id)

    res.json({
      success: true
    })

  } catch (err) {
    console.error("DELETE ERROR:", err)
    res.status(500).json({
      error: "DELETE FAILED"
    })
  }
})

/* ================= PLAYER ENDPOINTS ================= */

// 🔥 REGISTER
app.post("/register", async (req, res) => {
  try {
    const { id, data } = req.body

    if (!id || !data || typeof data !== "object") {
      return res.status(400).json({
        error: "Missing id or data"
      })
    }

    const ref = db.collection("player")
    const newData = { ...data, id }

    await ref.replaceOne(
      { _id: id },
      newData,
      { upsert: true }
    )

    res.json({ success: true })
  } catch (error) {
    console.error("REGISTER ERROR:", error)
    res.status(500).json({ error: "REGISTER FAILED" })
  }
})

// 🔥 GET PLAYER
app.get("/player/:id", async (req, res) => {
  try {
    const { id } = req.params
    if (!validateInput(id)) {
      return res.status(400).json({ error: "Invalid player ID" })
    }

    const player = await db.collection("player").findOne({ _id: id })

    if (!player) {
      return res.json({ exists: false })
    }

    res.json({ exists: true, data: cleanDoc(player) })
  } catch (error) {
    console.error("GET PLAYER ERROR:", error)
    res.status(500).json({ error: "GET PLAYER FAILED" })
  }
})

// 🔥 UPDATE PLAYER
app.patch("/player/:id", async (req, res) => {
  try {
    const { id } = req.params
    const data = req.body

    if (!validateInput(id) || !data || typeof data !== "object") {
      return res.status(400).json({ error: "Invalid data" })
    }

    const ref = db.collection("player")
    const old = await ref.findOne({ _id: id }) || {}
    const newData = applySpecialFields(old, data)
    newData.id = id

    await ref.updateOne({ _id: id }, { $set: newData })

    res.json({ success: true })
  } catch (error) {
    console.error("UPDATE PLAYER ERROR:", error)
    res.status(500).json({ error: "UPDATE PLAYER FAILED" })
  }
})

// 🔥 DELETE PLAYER
app.delete("/player/:id", async (req, res) => {
  try {
    const { id } = req.params
    if (!validateInput(id)) {
      return res.status(400).json({ error: "Invalid player ID" })
    }

    await db.collection("player").deleteOne({ _id: id })
    res.json({ success: true })
  } catch (error) {
    console.error("DELETE PLAYER ERROR:", error)
    res.status(500).json({ error: "DELETE PLAYER FAILED" })
  }
})

// 🔥 GET ALL PLAYERS
app.get("/players", async (req, res) => {
  try {
    const docs = await db.collection("player").find().toArray()
    const cleaned = docs.map(cleanDoc)
    res.json({ count: cleaned.length, data: cleaned })
  } catch (error) {
    console.error("GET PLAYERS ERROR:", error)
    res.status(500).json({ error: "GET PLAYERS FAILED" })
  }
})

/* ================= 21-LAYER UPLOAD SYSTEM ================= */

async function uploadCatbox(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const data = new FormData();
    data.append('reqtype', 'fileupload');
    data.append('userhash', '');
    data.append('fileToUpload', buffer, { filename });

    const result = await axios.post('https://catbox.moe/user/api.php', data, {
      headers: { ...data.getHeaders(), 'User-Agent': 'Mozilla/5.0' },
      timeout: 30000
    });
    return result.data || null;
  } catch { return null; }
}

async function uploadToTermai(buffer, filename = 'image.jpg') {
  try {
    const termaiKey = 'AIzaBj7z2z3xBjsk'
    const termaiDomain = 'https://c.termai.cc'
    const form = new FormData()
    form.append('file', buffer, { filename })

    const response = await axios.post(`${termaiDomain}/api/upload?key=${termaiKey}`, form, {
      headers: { ...form.getHeaders(), 'User-Agent': 'Mozilla/5.0' },
      timeout: 60000
    })

    if (response.data?.status && response.data?.path) {
      return response.data.path
    }

    return null
  } catch { return null; }
}

async function uploadGitHub(buffer, mimeType, generateFilename) {
  try {
    const githubToken = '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';
    const owner = 'RahmadPasker';
    const branch = 'main';
    let repos = ['dat1', 'dat2', 'dat3', 'dat4'];

    async function ensureRepoExists(repo) {
      try {
        await axios.get(`https://api.github.com/repos/${owner}/${repo}`, {
          headers: { Authorization: `Bearer ${githubToken}` }
        });
        return true;
      } catch (e) {
        if (e.response?.status === 404) {
          await axios.post(`https://api.github.com/user/repos`,
            {
              name: repo,
              private: false,
              auto_init: true
            },
            {
              headers: {
                Authorization: `Bearer ${githubToken}`,
                'Content-Type': 'application/json',
                'Accept': 'application/vnd.github+json'
              }
            }
          );
          if (!repos.includes(repo)) repos.push(repo);
          return true;
        } else {
          console.error('GitHub repo check error:', e.response?.data || e.message);
          throw e;
        }
      }
    }

    function getExtension(mimeType) {
      const extensions = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/gif': 'gif',
        'image/webp': 'webp',
        'video/mp4': 'mp4',
        'video/3gpp': '3gp',
        'video/quicktime': 'mov',
        'video/x-msvideo': 'avi',
        'audio/mpeg': 'mp3',
        'audio/ogg': 'ogg',
        'audio/aac': 'aac',
        'application/pdf': 'pdf',
        'application/zip': 'zip',
        'application/vnd.rar': 'rar',
        'text/plain': 'txt',
        'application/msword': 'doc',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx'
      };
      return extensions[mimeType] || 'bin';
    }

    if (buffer.length > 25 * 1024 * 1024) {
      throw new Error('File terlalu besar! Maksimal 25MB untuk GitHub.');
    }

    const ext = getExtension(mimeType);
    const code = crypto.randomBytes(3).toString('hex');
    const fileName = `rahmad-elaina-${Date.now()}.${ext}`;
    const filePathGitHub = `uploads/${fileName}`;
    const base64Content = buffer.toString('base64');
    let targetRepo = repos[Math.floor(Math.random() * repos.length)];
    await ensureRepoExists(targetRepo);
    const response = await axios.put(
      `https://api.github.com/repos/${owner}/${targetRepo}/contents/${filePathGitHub}`,
      {
        message: `Upload file ${fileName} via bot`,
        content: base64Content,
        branch: branch
      },
      {
        headers: {
          Authorization: `Bearer ${githubToken}`,
          'Content-Type': 'application/json',
          'Accept': 'application/vnd.github+json'
        },
        timeout: 30000
      }
    );
    return `https://raw.githubusercontent.com/${owner}/${targetRepo}/${branch}/${filePathGitHub}`;

  } catch (error) {
    console.error('GitHub upload error:', error.response?.data || error.message);
    return null;
  }
}

async function uploadLitterBox(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const form = new FormData();
    form.append('files', buffer, filename);
    const res = await axios.post('https://litterbox.catbox.moe/resources/internals/api/upload', form, {
      headers: form.getHeaders(),
      timeout: 30000
    });
    if (res?.data?.files?.length > 0) return res.data.files[0].url;
    return null;
  } catch { return null; }
}

async function uploadPixeldrain(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const form = new FormData();
    form.append('file', buffer, filename);
    const res = await axios.post('https://pixeldrain.com/api/file', form, {
      headers: { ...form.getHeaders() },
      timeout: 30000
    });
    return `https://pixeldrain.com/u/${res.data.id}` || null;
  } catch { return null; }
}

async function uploadGofile(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const serverRes = await axios.get('https://api.gofile.io/getServer', { timeout: 10000 });
    const server = serverRes.data.data.server;
    const form = new FormData();
    form.append('file', buffer, filename);
    const res = await axios.post(`https://${server}.gofile.io/uploadFile`, form, {
      headers: { ...form.getHeaders() },
      timeout: 30000
    });
    return res?.data?.data?.downloadPage || null;
  } catch { return null; }
}

async function uploadTop4Top(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const origin = 'https://top4top.io';
    const data = new FormData();
    const filename = generateFilename(mimeType);
    const ext = filename.split('.').pop();
    data.append('file_1_', buffer, { filename });
    data.append('submitr', '[ رفع الملفات ]');

    const r = await fetch(origin + '/index.php', { method: 'POST', body: data });
    if (!r.ok) return null;
    const html = await r.text();
    const matches = html.matchAll(/<input readonly="readonly" class="all_boxes" onclick="this.select\(\);" type="text" value="(.+?)" \/>/g);
    const arr = Array.from(matches);
    if (!arr.length) return null;
    return arr.map(v => v[1]).find(v => v.endsWith(ext)) || null;
  } catch { return null; }
}

async function uploadPixhost(buffer, filename = "file.jpg") {
  try {
    const form = new FormData();
    form.append('upload', buffer, filename);
    const { data } = await axios.post('https://pixhost.to/upload', form, {
      headers: form.getHeaders(),
      timeout: 30000
    });
    if (data && data.direct_link) return data.direct_link;
    if (typeof data === 'string') {
      const match = data.match(/https?:\/\/[^\s"']+\.(?:jpg|jpeg|png|gif|webp)/i);
      if (match) return match[0];
    }
    return null;
  } catch { return null; }
}

async function uploadElaina(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const form = new FormData();
    form.append('cdnFile', buffer, filename);
    const { data } = await axios.post('https://rahmad-elaina.my.id/upload', form, {
      headers: form.getHeaders(),
      timeout: 30000
    });
    return data?.url || null;
  } catch { return null; }
}

async function uploadImgur(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const form = new FormData();
    form.append('image', buffer.toString('base64'));
    form.append('type', 'base64');
    const res = await axios.post('https://api.imgur.com/3/image', form, {
      headers: {
        ...form.getHeaders(),
        'Authorization': 'Client-ID 546c25a59c58ad7'
      },
      timeout: 30000
    });
    return res?.data?.data?.link || null;
  } catch { return null; }
}

async function uploadUguu(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const formData = new FormData();
    formData.append("files[]", buffer, { filename });
    const response = await fetch("https://uguu.se/upload.php", {
      method: "POST", headers: { 'User-Agent': 'Mozilla/5.0' }, body: formData
    });
    if (!response.ok) return null;
    const json = await response.json();
    return json?.files?.[0]?.url || null;
  } catch { return null; }
}

async function uploadTurbo(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const form = new FormData();
    form.append('file', buffer, filename);
    const res = await axios.post('https://turbo.ax/files/', form, {
      headers: { ...form.getHeaders(), 'User-Agent': 'Mozilla/5.0' },
      timeout: 30000
    });
    return res?.data?.data?.link?.url || null;
  } catch { return null; }
}

async function uploadFilePost(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const form = new FormData();
    form.append('file', buffer, filename);
    const res = await axios.post('https://filepost.io/api/upload', form, {
      headers: { ...form.getHeaders(), 'User-Agent': 'Mozilla/5.0' },
      timeout: 30000
    });
    return res?.data?.url || null;
  } catch { return null; }
}

async function uploadPomf2(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const form = new FormData();
    form.append('files[]', buffer, filename);
    const res = await fetch('https://pomf2.lain.la/upload.php', {
      method: 'POST', body: form
    });
    const json = await res.json();
    return json?.files?.[0]?.url || null;
  } catch { return null; }
}

async function upload0x0(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const form = new FormData();
    form.append('file', buffer, filename);
    const res = await axios.post('https://0x0.st', form, {
      headers: { ...form.getHeaders() },
      timeout: 30000
    });
    return res?.data || null;
  } catch { return null; }
}

async function uploadAnonFiles(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const form = new FormData();
    form.append('file', buffer, filename);
    const res = await axios.post('https://api.anonfiles.com/upload', form, {
      headers: { ...form.getHeaders() },
      timeout: 30000
    });
    return res?.data?.data?.file?.url?.full || null;
  } catch { return null; }
}

async function uploadFreeImage(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const form = new FormData();
    form.append('file', buffer, filename);
    const res = await axios.post('https://freeimage.host/api/1/upload', form, {
      headers: form.getHeaders(),
      timeout: 30000
    });
    return res?.data?.image?.url || null;
  } catch { return null; }
}

async function uploadTempSh(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const form = new FormData();
    form.append('file', buffer, filename);
    const res = await axios.post('https://temp.sh/upload', form, {
      headers: { ...form.getHeaders() },
      timeout: 30000
    });
    return res?.data?.url || null;
  } catch { return null; }
}

async function uploadFileIO(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const form = new FormData();
    form.append('file', buffer, filename);
    const res = await axios.post('https://file.io', form, {
      headers: { ...form.getHeaders(), 'User-Agent': 'Mozilla/5.0' },
      timeout: 30000
    });
    return res?.data?.link || null;
  } catch { return null; }
}

async function uploadQu(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const form = new FormData();
    const filename = generateFilename(mimeType);
    form.append('files[]', buffer, { filename });
    form.append('expiry', '-1');

    const { files } = await axios.post("https://qu.ax/upload.php", form, {
      headers: { ...form.getHeaders(), "referrer": "https://qu.ax/" }
    }).then(a => a.data);

    return files[0]?.url || null;
  } catch { return null; }
}

async function uploadFilebin(buffer, mimeType, generateFilename) {
  try {
    if (!buffer) return null;
    const filename = generateFilename(mimeType);
    const form = new FormData();
    form.append('file', buffer, filename);
    const res = await axios.post('https://filebin.net', form, {
      headers: { ...form.getHeaders() },
      timeout: 30000
    });
    return res?.data?.file?.url || null;
  } catch { return null; }
}

async function ultimateUpload(buffer, mimeType, baseName) {
  const generateFilename = (mime) => {
    const ext = mime.split("/")[1] || "png";
    return `${baseName}.${ext}`;
  };

  const attempts = [
    () => uploadCatbox(buffer, mimeType, generateFilename),
    () => uploadToTermai(buffer, `${baseName}.${mimeType.split("/")[1] || "png"}`),
    () => uploadGitHub(buffer, mimeType, generateFilename),
    () => uploadElaina(buffer, mimeType, generateFilename),
    () => uploadPixhost(buffer, `${baseName}.${mimeType.split("/")[1] || "jpg"}`),
    () => uploadTop4Top(buffer, mimeType, generateFilename),
    () => uploadLitterBox(buffer, mimeType, generateFilename),
    () => uploadPixeldrain(buffer, mimeType, generateFilename),
    () => uploadGofile(buffer, mimeType, generateFilename),
    () => uploadImgur(buffer, mimeType, generateFilename),
    () => uploadUguu(buffer, mimeType, generateFilename),
    () => uploadTurbo(buffer, mimeType, generateFilename),
    () => uploadFilePost(buffer, mimeType, generateFilename),
    () => uploadPomf2(buffer, mimeType, generateFilename),
    () => upload0x0(buffer, mimeType, generateFilename),
    () => uploadAnonFiles(buffer, mimeType, generateFilename),
    () => uploadFreeImage(buffer, mimeType, generateFilename),
    () => uploadTempSh(buffer, mimeType, generateFilename),
    () => uploadFileIO(buffer, mimeType, generateFilename),
    () => uploadQu(buffer, mimeType, generateFilename),
    () => uploadFilebin(buffer, mimeType, generateFilename)
  ];

  for (const attempt of attempts) {
    try {
      const result = await attempt();
      if (result && typeof result === 'string' && result.startsWith('http')) {
        return result;
      }
    } catch { }
  }
  return null;
}

/* ================= UPLOAD ENDPOINT ================= */

app.post("/uploadImg", (req, res) => {
  console.log("📸 Upload request received");

  try {
    const contentType = req.headers['content-type'] || '';
    if (!contentType || !contentType.startsWith('multipart/form-data')) {
      console.log("❌ Invalid content-type:", contentType);
      return res.status(400).json({ message: "Content-Type must be multipart/form-data" });
    }

    const busboy = Busboy({ headers: req.headers });

    let fileBuffer = null;
    let fileName = "upload.png";
    let fileFound = false;
    let mimeType = "image/png";

    busboy.on('file', (fieldname, file, info) => {
      console.log(`📁 File field: ${fieldname}, filename: ${info.filename}`);

      if (fieldname === 'image') {
        fileFound = true;
        fileName = info.filename || "upload.png";
        mimeType = info.mimeType || "image/png";
        const chunks = [];

        file.on('data', (data) => {
          chunks.push(data);
        });

        file.on('end', () => {
          fileBuffer = Buffer.concat(chunks);
          console.log(`📦 File size: ${fileBuffer.length} bytes`);
        });
      } else {
        file.resume();
      }
    });

    busboy.on('finish', async () => {
      console.log("✅ Busboy finished parsing");

      if (!fileFound || !fileBuffer || fileBuffer.length === 0) {
        console.warn("⚠️ No image file found");
        return res.status(400).json({ message: "No image file found. Field name must be 'image'" });
      }

      console.log(`📤 Processing ${fileName} (${fileBuffer.length} bytes)...`);

      try {
        const baseName = fileName.split('.')[0] || 'upload';
        const uploadedUrl = await ultimateUpload(fileBuffer, mimeType, baseName);

        if (uploadedUrl) {
          console.log("✅ Upload successful:", uploadedUrl);
          return res.status(200).json({ url: uploadedUrl });
        }

        console.error("❌ All upload services failed");
        return res.status(500).json({ message: "All upload services failed. Please try again later." });
      } catch (error) {
        console.error("❌ Upload error:", error.message);
        return res.status(500).json({ message: "Upload failed: " + error.message });
      }
    });

    busboy.on('error', (error) => {
      console.error("❌ Busboy error:", error.message);
      return res.status(500).json({ message: "File parsing error: " + error.message });
    });

    req.pipe(busboy);

  } catch (error) {
    console.error("❌ Upload endpoint error:", error.message);
    return res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

/* ================= 404 ================= */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint not found"
  })
})

/* ================= START ================= */

app.listen(PORT, () => {
  console.log(`🚀 Kimetsu no Tensei API running on port ${PORT}`)
  console.log("🔐 Kimetsu no Tensei Security Enabled")
  console.log("⚡ High Speed Cache Enabled")
  console.log("👨‍💻 Created By Drexel")
  console.log("🔓 Bypass enabled for: kimetsu-no-tensei.com, demon-slayer.rf.gd")
  console.log("🛡️ User-Agent Filter: Only REAL browsers allowed")
  console.log("📡 Endpoints: /:collection/:id, /get/:collection/:id, /set/:collection/:id, /update/:collection/:id, /delete/:collection/:id")
  console.log("📡 Player endpoints: /register, /player/:id, /players")
  console.log("📡 Upload endpoint: /uploadImg")
})
