# PageMint

## Why I Built PageMint

Most website builders require drag-and-drop complexity, layout tweaking, and technical knowledge. While modern frameworks like React and Tailwind make frontend development faster, building and customizing pages is still time-consuming for non-developers.

While building websites for clients, I asked myself:

> **Why can't anyone generate a beautiful, responsive website simply by describing it in plain text?**

That question became the starting point for **PageMint**.

PageMint is a premium, AI-powered website builder that transforms your ideas into beautiful, responsive, and customizable websites in seconds. The goal is to make website creation as simple as having a conversation, eliminating the need to write code or deal with complex layout tools.

Beyond generating static pages, PageMint focuses on full customizability and user management. It includes a built-in code editor (powered by Monaco Editor) where users can view and tweak the generated code, an interactive prompt system to request AI-driven styling modifications, a secure user dashboard, a credits-based generation system, and full Razorpay payment integrations to unlock additional generation credits. The application is built with a production-ready monorepo architecture using React, Express, MongoDB, Firebase, and Razorpay.

---

## Project Structure

```text
PageMint/
├── client/                     # React frontend (Vite)
│   ├── dist/                   # Production build output (ignored)
│   ├── public/                 # Static assets & custom logo.png
│   ├── src/
│   │   ├── components/         # Reusable UI components & modals
│   │   ├── hooks/              # Custom React hooks (Razorpay, Auth)
│   │   ├── pages/              # Main route pages (Home, Dashboard, Pricing, Generate, Editor)
│   │   ├── redux/              # Redux store & state management
│   │   ├── App.jsx             # App routing and dynamic serverUrl configuration
│   │   ├── index.css           # Global CSS & Tailwind CSS direct v4 configuration
│   │   └── main.jsx            # React entry point
│   ├── index.html              # HTML shell & SEO configuration
│   └── package.json
│
├── server/                     # Express backend
│   ├── config/                 # Database setup & MongoDB configuration
│   ├── controllers/            # Controller handlers for auth, user, website, payments
│   ├── middlewares/            # JWT authentication validation middleware
│   ├── models/                 # Mongoose database models (User, Website, Transaction)
│   ├── routes/                 # Express API router definitions
│   ├── .env                    # Environment variables (ignored)
│   ├── index.js                # Express server setup, CORS logic, and entry point
│   └── package.json
│
├── package.json                # Root workspaces & Vercel deployment automation script
├── vercel.json                 # Vercel SPA routing rules configuration
└── README.md
```

---

## Directory Overview

### `client/`

The frontend of PageMint, built with React, Vite, and Tailwind CSS. It handles user authentication with Firebase, presents the landing and pricing pages, provides the dashboard and prompt-based editor views, and embeds the Monaco Editor to preview and customize generated pages.

### `server/`

The backend API built with Express. It connects to MongoDB Atlas, manages JWT cookies for authenticated sessions, handles prompt-based website generation via OpenRouter AI APIs, processes webhooks, and manages transactional credit updates using Razorpay.

### Root Folder

Manages root configuration for the monorepo, incorporating npm workspaces (`client`, `server`) to automate dependencies installation and orchestrate production builds on static hosts like Vercel with zero manual configuration.

---

## Architecture Overview

PageMint uses a modular, full-stack request flow designed for reliable AI site generation.

1. A user logs in via Google Authentication (Firebase Client SDK) and receives a secure, HTTP-only JWT token from the backend.
2. The user describes their website in the generator and submits the prompt to the backend.
3. The backend validates user session credits, processes the prompt, and queries OpenRouter API to generate the HTML/CSS template.
4. The generated output is stored in MongoDB and associated with the user's creations.
5. In the editor view, the user can preview the website and type prompts (e.g., "change the theme to dark mode" or "add a pricing grid") to request the AI to modify the existing layout.
6. For premium users, credit replenishments are made securely through Razorpay payment gateways and validated via cryptographic webhook verify checks.

---

## Key Features

* **Instant AI Generation** — Describe your idea and generate a fully styled page in seconds.
* **Prompt-Based Customization** — Edit and refine your website dynamically using natural language.
* **Monaco Code Editor** — View, copy, or edit the underlying code directly inside a built-in development editor.
* **Creations Dashboard** — Securely store, manage, delete, and deploy all your generated websites.
* **Google Authentication** — Secure, cross-site social login powered by Firebase.
* **Credits & Plans System** — Integrates a credits-based generation system with custom transaction logs.
* **Razorpay Payment Gateways** — Seamless checkout to buy credits and unlock pro generation features.
* **Dynamic CORS & Cookie Handling** — Built-in support for multi-origin subdomains and cross-site production cookies.
* **Aesthetic Dark Mode UI** — Sleek dark layout styled with Plus Jakarta Sans and glowing emerald/teal gradients.

---

## Security

PageMint implements multiple security controls to protect user data and financial integrations:

* **HTTP-Only Cookies** — JWT tokens are stored in secure cookies configured with `httpOnly: true`, `secure: true`, and `sameSite: "none"` to prevent XSS attacks across domains.
* **Cryptographic Signatures** — Razorpay webhooks are validated using HMAC-SHA256 signature verification to prevent fraudulent credit awards.
* **CORS Dynamic Whitelist** — Dynamically validates incoming requests against allowed origins, supporting local development, staging hosts, and wildcard `.vercel.app` subdomains.
* **AI Model Safeguards** — Restricts user prompts and filters code outputs to ensure only secure HTML and CSS templates are returned.

---

## System Architecture

The diagram below illustrates how PageMint processes requests, validates authentication, coordinates with AI models, and logs payment actions.

```mermaid
flowchart TD
    subgraph Client [React Frontend]
        UI[User Interface / Monaco Editor]
        Auth[Firebase Google Auth]
        Pay[Razorpay Checkout SDK]
    end

    subgraph Server [Express Backend]
        API[API Router]
        AuthM[isAuth JWT Middleware]
        AIEngine[AI Generation via OpenRouter]
        DB[(MongoDB Atlas)]
    end

    Auth -->|1. Authenticate & Obtain ID Token| UI
    UI -->|2. Send Google ID / Get Session Cookie| AuthM
    UI -->|3. POST /api/website/generate| AuthM
    AuthM -->|Validate JWT Cookie| API
    API -->|4. Request AI Layout | AIEngine
    AIEngine -->|5. Save Website Code & Deduct Credits| DB
    Pay -->|6. Purchase Credits| DB
```

---

## System Design Highlights

* **Workspaces Orchestration** — Uses npm workspaces to manage client and server dependencies globally, enabling simple, single-command installations.
* **Dynamic Server URL Routing** — Client automatically detects its hosting domain. If it runs on Vercel (`.vercel.app`), it overrides the local fallback and routes requests to the production backend automatically.
* **Double-Layer Auth Verification** — Couples Firebase token exchanges on the client with independent JWT token signatures on the server for enhanced session isolation.

---

## Getting Started

### Prerequisites

* Node.js **18+**
* npm **9+**
* MongoDB Atlas Database URL

### Environment Variables

Create a `.env` file inside the `client` directory:

```env
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_SERVER_URL=http://localhost:8000   # Optional locally
```

Create a `.env` file inside the `server` directory:

```env
PORT=8000
MONGODB_URL=your_mongodb_atlas_connection_string
JWT_SECRET=your_custom_jwt_signing_secret
OPENROUTER_API_KEY=your_openrouter_api_key
FRONTEND_URL=http://localhost:5173
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret
```

### Run Locally

Start the backend:

```bash
cd server
npm install
npm run dev
```

Start the frontend:

```bash
cd client
npm install
npm run dev
```

The application will be available at:

* Frontend → `http://localhost:5173`
* Backend → `http://localhost:8000`

---

## API Endpoints

### Authentication & User

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/google` | Google sign-in/sign-up handler |
| `GET` | `/api/auth/logout` | Clear authenticated session cookies |
| `GET` | `/api/user/me` | Fetch currently logged-in user profile |

### AI Website Generation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/website/generate` | Generate initial website layout from prompt |
| `POST` | `/api/website/update/:id` | Update existing website using modification prompts |
| `GET` | `/api/website/get-all` | List all creations associated with current user |
| `GET` | `/api/website/get-by-id/:id` | Retrieve code layout for a specific creation |
| `GET` | `/api/website/get-by-slug/:slug` | Public endpoint to resolve a deployed creation |

### Payments (Razorpay)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/payment/create-order` | Create Razorpay order to purchase credits |
| `POST` | `/api/payment/verify` | Cryptographically verify payment transaction |
| `POST` | `/api/payment/webhook` | Razorpay webhook to receive payment status alerts |
| `GET` | `/api/payment/history` | List payment transaction logs for current user |

---

## Frontend Routes

| Route | Description |
| :--- | :--- |
| `/` | Landing page outlining PageMint features and onboarding |
| `/dashboard` | Creations list panel to view, edit, or delete existing pages |
| `/generate` | Simplified prompt UI to describe and create new pages |
| `/editor/:id` | Layout workspace featuring Monaco code viewer and side prompt panels |
| `/pricing` | Tier cards outlining available credit bundles and billing |

---

## 🛠️ Tech Stack

### Frontend
* **React 19** – UI library.
* **React Router v7** – SPA routing.
* **Redux Toolkit** – Client state management.
* **Monaco Editor** – Embedded layout code editor.
* **Framer Motion** – Micro-animations and page transitions.
* **Tailwind CSS v4** – Modern component styling.

### Backend
* **Node.js & Express** – Rest API and webhook routing.
* **Mongoose & MongoDB** – Database schemas and persistent storage.
* **jsonwebtoken (JWT)** – State-signed auth tokens.
* **OpenRouter APIs** – Prompt-based layout template compilation.

### Deployment
* **Vercel** – Client static page deployments.
* **Render** – Backend node server deployment.

---

## 📚 Learning & Inspiration

Building PageMint provided an opportunity to design end-to-end AI SaaS architecture:
* Deploying clean monorepo configurations to hostings with differing folder setups.
* Structuring cross-site authentication cookies that comply with strict browser privacy guidelines.
* Fine-tuning prompts to instruct LLMs to safely compile raw HTML/CSS output.

Special thanks to the Google DeepMind team and the creators of **React**, **Express**, **Vercel**, and **Render** for maintaining the tools that power PageMint.
