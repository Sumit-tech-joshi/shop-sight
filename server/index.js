require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const axios = require("axios");
const cookieParser = require("cookie-parser");
const crypto = require("crypto");
const helmet = require("helmet");
const cors = require("cors");

const Shop = require("./models/Shop");
const verifyHmac = require("./utils/verifyHmac");

const {
  PORT = 8080,
  MONGO_URI,
  SHOPIFY_API_KEY,
  SHOPIFY_API_SECRET,
  SCOPES,
  HOST,
} = process.env;

if (!MONGO_URI || !SHOPIFY_API_KEY || !SHOPIFY_API_SECRET || !HOST) {
  console.error("Missing required env vars. Fill .env (see .env.example)");
  process.exit(1);
}

const app = express();
app.use(helmet());
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

mongoose
  .connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("Mongo connected"))
  .catch((err) => {
    console.error("Mongo connection error", err);
    process.exit(1);
  });

// helper to generate strong random state
function generateState(len = 24) {
  return crypto.randomBytes(len).toString("hex");
}

// 1) /auth - start OAuth
app.get("/auth", (req, res) => {
  const { shop } = req.query;
  if (!shop) return res.status(400).send("Missing shop parameter");

  const state = generateState();
  // secure cookie; note for ngrok dev, secure:true still works with https ngrok url
  res.cookie("shopify_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
  });

  const redirectUri = `${HOST}/auth/callback`;
  const installUrl =
    `https://${shop}/admin/oauth/authorize?client_id=${SHOPIFY_API_KEY}` +
    `&scope=${encodeURIComponent(SCOPES)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&state=${state}`;
  console.log({ installUrl });
  console.log("NAV /auth hit, shop=", shop);
  res.redirect(installUrl);
});

app.get("/", (req, res) => {
  const shop = req.query.shop || "unknown-shop";
  res.send(`
    <!DOCTYPE html>
    <html>
      <head><title>ShopSight Connected</title></head>
      <body style="font-family: system-ui; padding: 40px;">
        <h1>✅ ShopSight Installed</h1>
        <p>Connected store: <b>${shop}</b></p>
        <p>Your backend and OAuth setup work perfectly.</p>
      </body>
    </html>
  `);
});

// 2) /auth/callback - handle Shopify redirect
app.get("/auth/callback", async (req, res) => {
  try {
    console.log("NAV /auth/callback hit, query=", req.query);
    const { shop, hmac, code, state } = req.query;
    const cookieState = req.cookies.shopify_state;

    if (!shop || !hmac || !code)
      return res.status(400).send("Missing required params");
    if (!cookieState || state !== cookieState)
      return res.status(400).send("Invalid state");

    // if shop already installed, skip exchange (prevents reusing code)
    const existing = await Shop.findOne({ shop });
    if (existing && existing.accessToken) {
      console.log("Shop already installed, skipping token exchange for", shop);
      return res.send(
        `Shop ${shop} already installed. You can open the app in Shopify Admin.`
      );
    }

    // verify hmac
    const ok = verifyHmac(req.query, SHOPIFY_API_SECRET);
    if (!ok) {
      console.error("HMAC validation failed", req.query);
      return res.status(400).send("HMAC validation failed");
    }

    // exchange code for access token
    console.log("Exchanging code for access token for", shop);
    const tokenRes = await axios.post(
      `https://${shop}/admin/oauth/access_token`,
      {
        client_id: SHOPIFY_API_KEY,
        client_secret: SHOPIFY_API_SECRET,
        code,
      },
      { headers: { "Content-Type": "application/json" } }
    );

    console.log("Token response (no token shown):", {
      status: tokenRes.status,
      data: Object.keys(tokenRes.data),
    });

    const accessToken = tokenRes.data.access_token;
    const scope = tokenRes.data.scope || SCOPES;

    await Shop.findOneAndUpdate(
      { shop },
      { shop, accessToken, scope, installedAt: new Date() },
      { upsert: true, new: true }
    );

    console.log("Saved shop to DB:", shop);
    return res.send(
      `App installed for ${shop}. Access token saved. You may close this window and open the app in Shopify Admin.`
    );
  } catch (err) {
    console.error(
      "OAuth callback error",
      err.response?.data || err.message || err
    );
    res.status(500).send("OAuth callback error");
  }
});

// 3) Simple protected API
app.get("/api/dashboard", async (req, res) => {
  try {
    const shop = req.query.shop;
    if (!shop) return res.status(400).json({ error: "Missing shop parameter" });

    const record = await Shop.findOne({ shop });
    if (!record) return res.status(404).json({ error: "Shop not installed" });

    // placeholder response — next phase will call Shopify APIs
    return res.json({
      shop,
      installedAt: record.installedAt,
      message:
        "Shop connected. Next: fetch products & orders using stored accessToken",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on ${PORT}`);
});
