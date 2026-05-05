const functions = require("firebase-functions");
const logger = require("firebase-functions/logger");
const axios = require("axios");
require("dotenv").config();

// 🔑 1. GET ACCESS TOKEN
async function getAccessToken() {
  const url = "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials";

  const auth =
    Buffer.from(
      `${process.env.CONSUMER_KEY}:${process.env.CONSUMER_SECRET}`
    ).toString("base64");

  const response = await axios.get(url, {
    headers: {
      Authorization: `Basic ${auth}`,
    },
  });

  return response.data.access_token;
}

// 📲 2. STK PUSH
exports.stkPush = functions.https.onRequest(async (req, res) => {
  try {
    const phone = req.body.phone; // 2547XXXXXXXX
    const amount = req.body.amount;

    const token = await getAccessToken();

    const url =
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest";

    const timestamp = new Date()
      .toISOString()
      .replace(/[^0-9]/g, "")
      .slice(0, 14);

    const password = Buffer.from(
      process.env.BUSINESS_SHORTCODE +
        process.env.PASSKEY +
        timestamp
    ).toString("base64");

    const payload = {
      BusinessShortCode: process.env.BUSINESS_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phone,
      PartyB: process.env.BUSINESS_SHORTCODE,
      PhoneNumber: phone,
      CallBackURL: "https://your-callback-url.com/callback",
      AccountReference: "BankingApp",
      TransactionDesc: "Deposit",
    };

    const response = await axios.post(url, payload, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    res.json(response.data);
  } catch (error) {
    logger.error(error);
    res.status(500).send(error.message);
  }
});