require("dotenv").config();
const express = require("express");
const twilio = require("twilio");
const config = require("./config.json");

const app = express();
app.use(express.urlencoded({ extended: false }));

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// Twilio webhook endpoint for incoming SMS
app.post("/sms", (req, res) => {
  const { From, Body } = req.body;
  const twilioNumber = process.env.TWILIO_PHONE_NUMBER;

  console.log(`Received SMS from ${From}: ${Body}`);

  // Forward the message to each number in config
  const forwards = config.forwardTo.map((number) =>
    client.messages
      .create({
        body: `[Fwd from ${From}]: ${Body}`,
        from: twilioNumber,
        to: number,
      })
      .then((msg) => console.log(`Forwarded to ${number}: ${msg.sid}`))
      .catch((err) => console.error(`Failed to forward to ${number}:`, err.message))
  );

  Promise.allSettled(forwards).then(() => {
    console.log("All forwards processed");
  });

  // Respond with empty TwiML so Twilio doesn't retry
  const MessagingResponse = twilio.twiml.MessagingResponse;
  const twiml = new MessagingResponse();
  res.type("text/xml").send(twiml.toString());
});

app.get("/health", (_req, res) => {
  res.send("OK");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`SMS forwarder listening on port ${PORT}`);
});
