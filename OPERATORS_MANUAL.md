# SMS Forwarder - Operators Manual

A Node.js application that receives incoming SMS messages via a Twilio phone number and forwards them to multiple configured recipients.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Setup and Configuration](#setup-and-configuration)
3. [Running Locally](#running-locally)
4. [Deployment to Railway](#deployment-to-railway)
5. [Twilio Webhook Configuration](#twilio-webhook-configuration)
6. [Changing Forwarding Numbers](#changing-forwarding-numbers)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- A [Twilio](https://www.twilio.com/) account with:
  - An Account SID and Auth Token (found on the Twilio Console dashboard)
  - A Twilio phone number capable of receiving SMS
- A [GitHub](https://github.com/) account (for deployment)
- A [Railway](https://railway.app/) account (for cloud hosting)

---

## Setup and Configuration

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd sms-forward
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example environment file and fill in your Twilio credentials:

```bash
cp .env.example .env
```

Edit `.env` with your values:

| Variable               | Description                                      | Example            |
|------------------------|--------------------------------------------------|--------------------|
| `TWILIO_ACCOUNT_SID`  | Your Twilio Account SID                          | `ACxxxxxxxx...`    |
| `TWILIO_AUTH_TOKEN`    | Your Twilio Auth Token                           | `xxxxxxxx...`      |
| `TWILIO_PHONE_NUMBER`  | Your Twilio phone number (E.164 format)          | `+15551112222`     |
| `PORT`                 | Server port (optional, defaults to 3000)         | `3000`             |

Your Twilio Account SID and Auth Token can be found at the top of your [Twilio Console](https://console.twilio.com/).

### 4. Configure forwarding numbers

Edit `config.json` to set the phone numbers that should receive forwarded messages:

```json
{
  "forwardTo": [
    "+15551234567",
    "+15559876543"
  ]
}
```

- Numbers must be in E.164 format (+ followed by country code and number)
- You can add or remove numbers from this array as needed
- Changes to this file require a server restart

---

## Running Locally

### Start the server

```bash
npm start
```

You should see:

```
SMS forwarder listening on port 3000
```

### Expose locally with ngrok

To receive Twilio webhooks locally, use [ngrok](https://ngrok.com/) in a separate terminal:

```bash
ngrok http 3000
```

ngrok will display a public URL (e.g., `https://abc123.ngrok-free.dev`). Use this URL to configure the Twilio webhook (see below).

### Verify the server is running

```bash
curl http://localhost:3000/health
```

Should return: `OK`

---

## Deployment to Railway

### 1. Push your code to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-github-repo-url>
git push -u origin main
```

### 2. Create a Railway project

1. Go to [railway.app](https://railway.app/) and sign in
2. Click **New Project**
3. Select **GitHub Repository**
4. Connect your GitHub account if prompted
5. Select your `sms-forward` repository

### 3. Configure environment variables in Railway

In your Railway project dashboard:

1. Click on your service
2. Go to the **Variables** tab
3. Add the following variables:
   - `TWILIO_ACCOUNT_SID`
   - `TWILIO_AUTH_TOKEN`
   - `TWILIO_PHONE_NUMBER`

Note: `PORT` is set automatically by Railway. Do not set it manually.

### 4. Generate a public domain

1. In your Railway service, go to **Settings**
2. Under **Networking**, click **Generate Domain**
3. Railway will assign a URL like `https://sms-forward-production-xxxx.up.railway.app`

### 5. Update the Twilio webhook

Set your Twilio webhook URL to your Railway domain + `/sms` (see next section).

### Auto-deployment

Railway automatically redeploys when you push to your GitHub repository. Any changes to `config.json` (forwarding numbers) or `index.js` will take effect after the next push.

---

## Twilio Webhook Configuration

1. Log in to the [Twilio Console](https://console.twilio.com/)
2. Navigate to **Phone Numbers** > **Manage** > **Active Numbers**
3. Click on your Twilio phone number
4. Scroll to **Messaging Configuration**
5. Under **A message comes in**, set:
   - Method: **HTTP POST**
   - URL: `https://your-domain.up.railway.app/sms` (Railway) or `https://your-ngrok-url.ngrok-free.dev/sms` (local)
6. Click **Save configuration**

---

## Changing Forwarding Numbers

1. Edit `config.json`:
   ```json
   {
     "forwardTo": [
       "+15551111111",
       "+15552222222"
     ]
   }
   ```
2. If running locally: restart the server (`Ctrl+C`, then `npm start`)
3. If deployed to Railway: commit and push the change to GitHub
   ```bash
   git add config.json
   git commit -m "Update forwarding numbers"
   git push
   ```
   Railway will auto-redeploy.

---

## Troubleshooting

### Server exits immediately / port already in use

**Error:** `EADDRINUSE: address already in use :::3000`

A previous Node.js process is still running on port 3000. Kill it:

```bash
# Windows
taskkill /F /IM node.exe

# macOS/Linux
lsof -ti:3000 | xargs kill -9
```

Then restart with `npm start`.

### Health endpoint returns "Cannot GET /health"

This indicates an Express version mismatch. Ensure you are running Express v4:

```bash
npm install express@4
```

### Server starts but Twilio doesn't forward messages

1. **Check your webhook URL** - In the Twilio Console, verify the webhook URL is correct and uses HTTPS
2. **Check ngrok is running** (local only) - Ensure ngrok is active and pointing to port 3000
3. **Check server logs** - The terminal running `npm start` will show incoming requests and any errors

### Messages are received but not forwarded

1. **Check Twilio messaging logs**: Go to Twilio Console > **Monitor** > **Logs** > **Messaging** to see delivery status and error codes
2. **Verify forwarding numbers** are correct in `config.json` and in E.164 format
3. **Verify your Twilio account** has sufficient balance
4. **Check if destination numbers can receive SMS** - Some VoIP or landline numbers cannot receive texts

### Common Twilio error codes

| Code  | Meaning                              | Fix                                                   |
|-------|--------------------------------------|-------------------------------------------------------|
| 21211 | Invalid phone number                 | Check the number format in `config.json`              |
| 21608 | Unverified number (trial account)    | Verify the number in Twilio Console or upgrade        |
| 21610 | Recipient has opted out              | Recipient must text START to your Twilio number       |
| 20003 | Authentication error                 | Check `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN`    |
| 30008 | Unknown error                        | Check Twilio status page; retry later                 |

### Trial account limitations

If using a Twilio trial account:
- You can only send messages to **verified phone numbers**. Add numbers at: Twilio Console > **Phone Numbers** > **Verified Caller IDs**
- Outbound messages will be prefixed with "Sent from your Twilio trial account"

### Railway deployment issues

- **Build fails**: Check that `package.json` has a `start` script and all dependencies are listed
- **App crashes on startup**: Check Railway logs (click your service > **Deployments** > click latest deployment) for errors. Ensure all environment variables are set.
- **No public URL**: Go to your service **Settings** > **Networking** and generate a domain

### Checking Railway logs

1. Go to your Railway project dashboard
2. Click on your service
3. Click **Deployments**
4. Click on the latest deployment to see build and runtime logs
