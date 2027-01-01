# Bihari Kisan

**A farm marketplace where farmers list produce, buyers place orders, and both can follow an order through delivery.**

[Run locally](#run-locally) · [Kisan Mitra](#kisan-mitra) · [API reference](#api-reference) · [Testing](#testing) · [Troubleshooting](#troubleshooting) · [Contribute](#contribute)

A farmer with 50 kg of tomatoes can upload a photo, describe the crop, and set a price. A buyer can find the listing, choose a quantity, and place an order using a saved address. The farmer then updates the order as it moves from processing to delivery. **Kisan Mitra**, the built-in assistant, helps farmers use these features in everyday language.

## What each person can do

| Role | Main tasks |
| --- | --- |
| Farmer (`seller` in the API) | Submit a farm verification application, check its status, add or edit crops, manage orders, and ask Kisan Mitra for help. |
| Buyer | Search produce, view listings, manage a cart and delivery addresses, place orders, and review past orders. |
| Driver | Submit a driver application with supporting documents for administrator review. |
| Administrator | Review farmer and driver applications, inspect submissions, and approve or reject them. |

The order flow records a payment method. Selecting a method alone does not confirm that money has moved. Driver applications are separate from order status updates.

## Run locally

Use **Node.js 24**, npm, Git, and a MongoDB database. For a working email and photo upload flow, set up a Brevo sender and an ImageKit account. The startup configuration also checks three Google OAuth values.

### 1. Clone and install

Run these commands in PowerShell, macOS Terminal, or a Linux shell.

```sh
git clone https://github.com/vishal-kumar-70477/biharikisan.git
cd biharikisan
npm ci
```

Run npm commands from the **repository root**. One Express server renders the EJS pages and handles the API. You do not need a separate frontend development server.

### 2. Configure the environment

Create a file named `.env` beside the root [package.json](./package.json). Paste the template below and fill in every blank value. Use a dedicated development database.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/biharikisan_dev
JWT_SECRET_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REFRESH_TOKEN=
SENDER=
IMAGEKIT_PRIVATE_KEY=
EMAIL_API_KEY=
```

| Variable | What to enter |
| --- | --- |
| `MONGO_URI` | A local MongoDB connection string, as shown above, or your hosted development database URI. |
| `JWT_SECRET_KEY` | A private random value used to sign tokens. Generate one with the command below. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` | Your Google OAuth client credentials and refresh token. The startup checks require all three even when Brevo handles email. |
| `SENDER` | The email address verified for sending transactional mail. |
| `IMAGEKIT_PRIVATE_KEY` | The server-side ImageKit key for uploads. |
| `EMAIL_API_KEY` | An active Brevo API key for transactional email. |

Generate a JWT secret locally and paste the output into `JWT_SECRET_KEY`.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

[The configuration loader](./backend/src/config/config.js) reads the root `.env` first. It uses `backend/.env` only if the root file is absent. It does not merge the two files. Keep secrets out of Git, screenshots, and `frontend/public/`.

### 3. Start the server

```sh
npm run dev
```

Use `npm start` to run without file watching. Both commands start [backend/server.js](./backend/server.js) on port **3000**.

- Open [Bihari Kisan](http://localhost:3000/) to view the homepage.
- Open [the health endpoint](http://localhost:3000/health) and look for `"status": "OK"`.
- Open [registration](http://localhost:3000/dash/register) or [email OTP login](http://localhost:3000/login-with-otp) to try an account flow.

The health endpoint checks that Express responds. A successful health check can coexist with a MongoDB connection failure. Check the server logs and a database-backed action as well.

### 4. Create a development administrator (optional)

To review applications locally, set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` privately in the server environment. Confirm that `MONGO_URI` points to your development database, then run the [one-time script](./backend/src/admin/createAdmin.js).

```sh
node backend/src/admin/createAdmin.js
```

Remove the three setup values from the environment after creating the account. Keep the login in a password manager.

## Try a complete order

Use separate browser profiles for the farmer and buyer so their sign-in cookies stay separate. Use test data and a sample crop photo.

1. **Farmer** — Open **Sell Crop**, add a photo, description, quantity in kilograms, and price. Check that the listing appears in **My Farm**.
2. **Buyer** — Find the listing, add it to the cart, and check the selected quantity. Add an address and place a test order.
3. **Farmer** — Open **My orders** and check the new order. Advance the status one step at a time.
4. **Buyer** — Reopen the order history and compare the status with the farmer's view.

Orders in either `pending` or `confirmed` can move to `processing`, then `shipped`, then `delivered`. An invalid transition returns HTTP `409`.

## Kisan Mitra

Sign in as a farmer and open [the farmer dashboard](http://localhost:3000/farmerDash). Try asking **“मैं अपनी फसल की फोटो और कीमत कैसे जोड़ूँ?”** or **“Where can I check my farm verification status?”**

The assistant is designed to answer in the farmer's language, including Hindi, English, and Hinglish. It can explain a workflow, but it cannot inspect an account, publish a crop, or change an order. Use the dashboard to confirm account details.

### Enable chat

Add the following values to the same `.env` file and restart the server. Set a valid Gemini key to generate replies. The model line is optional and shows the default configured in the project.

```dotenv
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
```

The marketplace can start without a Gemini key. The [assistant service](./backend/src/services/farmerAssistant.service.js) accepts messages of up to **1,000 characters**, checks conversation ownership, and uses up to **12 recent messages** for follow-ups. After a successful reply it saves the question and answer together in MongoDB.

### Optional memory for Socket.IO

The HTTP chat route works without Pinecone. For a Socket.IO conversation with an existing chat ID, [the socket handler](./backend/src/sockets/aiSocket.js) can retrieve up to three related messages filtered by both user and chat.

1. Create a dedicated **768-dimensional** Pinecone index named `cohort-chat-gpt-vectors`, or update the name in [vector.services.js](./backend/src/services/vector.services.js) to match your index.
2. Set `PINECONE_API_KEY` in the server environment and restart the server.
3. Continue an existing conversation using the `ai-message` event with `chat` and `content`. Listen for `ai-response` and `ai-error`.

The [embedding adapter](./backend/src/services/ai.services.js) requests 768 values from `gemini-embedding-2`. Keep the index dimension aligned with that setting. The memory service stores message text in vector metadata. Use test conversations during development and keep passwords, OTPs, identity documents, and payment details out of chat.

## Architecture

```mermaid
flowchart TD
    Browser["Browser"] -->|Pages and JSON| Express["Express and EJS"]
    Browser -->|Farmer chat events| Socket["Socket.IO"]
    Express --> Market["Marketplace controllers"]
    Express --> Assistant["Kisan Mitra"]
    Socket --> Assistant
    Market --> DB[("MongoDB")]
    Market --> Mail["Brevo email"]
    Market --> Media["ImageKit uploads"]
    Assistant --> DB
    Assistant --> Gemini["Gemini"]
    Socket -. Optional chat memory .-> Pinecone[("Pinecone")]
```

| Location | What lives there |
| --- | --- |
| [backend/server.js](./backend/server.js) | HTTP listener, database startup, and Socket.IO initialization. |
| [backend/src/app.js](./backend/src/app.js) | Express middleware, EJS configuration, health check, and route mounts. |
| [routes](./backend/src/routes/) and [controllers](./backend/src/controllers/) | HTTP endpoints and the actions they perform. |
| [models](./backend/src/models/) | Mongoose schemas for accounts, applications, listings, carts, orders, and conversations. |
| [middlewares](./backend/src/middlewares/) | Role checks, token handling, and multipart uploads with Multer. |
| [services](./backend/src/services/) and [sockets](./backend/src/sockets/) | Email, media storage, AI adapters, and real-time chat. |
| [frontend/routes](./frontend/routes/) | Server-side page routers that select EJS views. |
| [frontend/views](./frontend/views/) and [frontend/public](./frontend/public/) | Templates, shared page components, stylesheets, browser scripts, and images. |

## API reference

The paths below are relative to `http://localhost:3000`. Use a signed-in session for protected requests. Replace `:id` or `:chatId` with an actual record ID. The farmer role uses the URL prefix `/biharikisan/seller`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Check server availability. |
| POST | `/biharikisan/auth/register` | Start registration. |
| POST | `/biharikisan/auth/otp-verification` | Verify a registration OTP. |
| POST | `/biharikisan/auth/login` | Sign in with a password. |
| POST | `/biharikisan/auth/send-otp` | Request a login OTP. |
| POST | `/biharikisan/auth/login-by-otp` | Complete OTP login. |
| GET | `/biharikisan/buyer/browse-Products` | Browse listings. |
| GET | `/biharikisan/buyer/search` | Search products. |
| POST | `/biharikisan/buyer/add-To-Cart/:id` | Add a product to the cart. |
| GET | `/biharikisan/buyer/view-Cart` | Read the cart. |
| POST | `/biharikisan/buyer/place-Order/:id` | Place an order for a product. |
| GET | `/biharikisan/buyer/view-Orders` | Read order history. |
| POST | `/biharikisan/seller/application` | Submit a farm verification application. |
| GET | `/biharikisan/seller/application/status` | Check verification status. |
| POST | `/biharikisan/seller/upload-Products` | Create a listing with a photo. |
| PATCH | `/biharikisan/seller/edit-Products/:id` | Update a listing. |
| GET | `/biharikisan/seller/orders` | Read incoming orders. |
| POST | `/biharikisan/seller/updateOrderStatus` | Advance an order using `orderId` and `status`. |
| POST | `/biharikisan/seller/ai-chat` | Start or continue a farmer conversation. |
| GET | `/biharikisan/seller/ai-chat/:chatId` | Read recent messages for the signed-in farmer. |
| POST | `/biharikisan/driver/application` | Submit a driver application. |
| GET | `/biharikisan/admin/applications` | List farmer applications for review. |
| GET | `/biharikisan/admin/driver-applications` | List driver applications for review. |

### Example requests

**Create a listing.** In Postman, sign in as a farmer and retain the session cookie. Select **Body → form-data** for `POST /biharikisan/seller/upload-Products`. Let Postman set the multipart boundary.

| Field | Type | Example |
| --- | --- | --- |
| `productImage` | File | A local photo of tomatoes |
| `productDesc` | Text | Fresh tomatoes |
| `productQuantity` | Text | `50` |
| `productPrice` | Text | `30` |

**Ask Kisan Mitra.** Run this example in the browser console on the local farmer dashboard while signed in. It sends one question to Gemini and saves the conversation on success.

```js
async function askKisanMitra(message, chatId) {
  const response = await fetch("/biharikisan/seller/ai-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, chatId })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Chat request failed");
  return data;
}

askKisanMitra("How do I list my tomatoes?")
  .then(({ reply, chat }) => console.log(reply, chat._id))
  .catch(console.error);
```

Pass the returned `chat._id` as the second argument for a follow-up. Omit it to start a new conversation.

## Testing

After `npm ci`, run the [farmer assistant tests](./backend/test/farmerAssistant.test.js) from the repository root.

```sh
node --test backend/test/farmerAssistant.test.js
```

The suite uses test substitutes for external services. It checks farmer access, invalid input, chat ownership, Gemini request formatting, and conversation history. It does not verify real email delivery, uploads, or a live model response.

For a manual check, try the [complete order flow](#try-a-complete-order), review a sample application with a development administrator, and confirm that a buyer cannot open the farmer assistant. Use synthetic documents for verification tests.

## Deployment

- Install dependencies at the repository root with `npm ci`. Include both `backend/` and `frontend/` in the deployment.
- Set environment variables in the hosting provider's private settings. Use separate development and production credentials.
- For a persistent Node.js host, run `npm start`. The current listener uses port 3000. If your host assigns a port, change the listener to use `process.env.PORT || 3000` before deploying.
- For a serverless HTTP deployment, route requests to the Express app exported by [app.js](./backend/src/app.js). Socket.IO initializes separately in [server.js](./backend/server.js) and needs a compatible long-running server for persistent connections.
- Verify the deployed homepage, `/health`, a database-backed request, and the features that depend on external providers before sharing a demo URL.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `mongodb connection url is not defined` | Check the spelling of `MONGO_URI`. On Windows, confirm the file is named `.env` and has no hidden `.txt` extension. Restart Node. |
| Startup reports a missing Google or email setting | Fill all eight required variables in the same environment file. An existing root file takes precedence over `backend/.env`. |
| `/health` works but the API returns `503` | Check whether local MongoDB is running or whether the hosted database permits connections from this server. Verify the database user and URI. |
| `EADDRINUSE` on port 3000 | Stop the previous development server with Ctrl+C before starting a second instance. |
| OTP email fails or Brevo returns `401` | Check the active API key, verified sender, and provider logs. Keep OTPs and credentials out of issue reports. |
| Product photo fails to upload | Use multipart form data, select a file for `productImage`, and check the ImageKit private key. |
| Kisan Mitra returns `403` or `503` | For `403`, check the farmer role. For `503`, check MongoDB, the Gemini key, model access, and the server logs. |

## Contribute

1. Check [existing issues](https://github.com/vishal-kumar-70477/biharikisan/issues) or open one with the affected role, steps to reproduce, expected behavior, and actual result.
2. Fork the repository, clone your fork, and create a focused branch with `git switch -c fix/cart-quantity` or a name that describes your change.
3. Run the relevant tests and try the affected workflow locally. Review your diff for secrets, session cookies, and personal data.
4. Open a [pull request](https://github.com/vishal-kumar-70477/biharikisan/pulls) describing the change and how you tested it. Include a redacted screenshot for visual changes.

**Project owner** · [Vishal Kumar](https://github.com/vishal-kumar-70477)

**License** · No license file is currently included. Please contact the project owner about reuse or redistribution.
