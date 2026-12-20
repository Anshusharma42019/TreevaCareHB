import express from "express";
import helmet from "helmet";
import cors from "cors";
import { config } from "./config/config.js";
import { errorConverter, errorHandler } from "./middleware/error.js";
import ApiError from "./utils/ApiError.js";
import routes from "./routes/index.js";
import { shipmaxxWebhook, runCronSyncWebhook } from "./modules/shipmaxx/shipmaxx.controller.js";
import { cacheInvalidatorMiddleware } from "./middleware/cache.js";
import { cache } from "./utils/cache.js";
import interaktController from "./modules/interakt/interakt.controller.js";

const app = express();

// set security HTTP headers
app.use(
  helmet({
    referrerPolicy: { policy: "no-referrer-when-downgrade" },
    crossOriginResourcePolicy: { policy: "cross-origin" },
    frameguard: false,
    contentSecurityPolicy: false,
  })
);

// parse json request body (limit raised to support base64 image uploads)
app.use(express.json({ limit: "10mb" }));

// parse urlencoded request body
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// enable cors
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5000',
  'http://127.0.0.1:5500',
  'http://localhost:5500',
  "https://treev.trivenayurveda.in",
  "https://treeva.in"

];
app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        config.cors.origin === '*' ||
        allowedOrigins.includes(origin) ||
        origin.includes("vercel.app") ||
        origin.includes("xluxtriven.de")
      ) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  }),
);

// Health check — keeps server warm, prevents cold start
app.get("/ping", (req, res) => res.json({ ok: true }));

// Root route - prevents 404 when visiting the base URL
app.get("/", (req, res) => res.json({ 
  status: "success", 
  message: "Welcome to the API! The server is running smoothly." 
}));

// ShipMaxx webhook & Cron triggers (no auth — external callers)
app.post("/webhook/shipmaxx", shipmaxxWebhook);
app.post("/api/v1/webhook/shipmaxx", shipmaxxWebhook);
app.get("/cron/shipmaxx-sync", runCronSyncWebhook);
app.get("/api/shipmaxx/cron/shipmaxx-sync", runCronSyncWebhook);
app.get("/api/v1/shipmaxx/cron/shipmaxx-sync", runCronSyncWebhook);

// Interakt webhook aliases (supports any URL variation entered in Interakt dashboard)
app.post("/webhook/interakt", interaktController.handleWebhook);
app.get("/webhook/interakt", (req, res) => res.status(200).send('OK'));
app.post("/interakt/webhook", interaktController.handleWebhook);
app.get("/interakt/webhook", (req, res) => res.status(200).send('OK'));
app.post("/api/interakt/webhook", interaktController.handleWebhook);
app.get("/api/interakt/webhook", (req, res) => res.status(200).send('OK'));

// v1 api routes
app.use(cacheInvalidatorMiddleware);
app.use("/api/v1", routes);

// Pincode proxy — avoids CORS/referrer issues with external API
app.get("/api/v1/pincode/:pin", async (req, res) => {
  const pin = String(req.params.pin || "").trim();
  if (!/^\d{6}$/.test(pin)) {
    return res.status(400).json({ error: "Invalid pincode. Must be 6 digits." });
  }

  const cacheKey = `pincode:${pin}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    return res.json(cached);
  }

  const endpoints = [
    `https://api.postalpincode.in/pincode/${pin}`,
    `http://www.postalpincode.in/api/pincode/${pin}`,
  ];

  for (const url of endpoints) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "Treeva-CRM/1.0", Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) continue;
      const data = await response.json();
      if (Array.isArray(data) && data[0]?.Status === "Success") {
        cache.set(cacheKey, data, 86400); // Cache valid pincodes for 24h
      }
      return res.json(data);
    } catch {
      // Try next endpoint
    }
  }

  return res.status(502).json({ error: "Failed to fetch pincode data" });
});

// send back a 404 error for any unknown api request
app.use((req, res, next) => {
  next(new ApiError(404, "Not found"));
});

// convert error to ApiError, if needed
app.use(errorConverter);

// handle error
app.use(errorHandler);

export default app;
