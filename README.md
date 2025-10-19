
# OKComputer – Ezy AI Automation Platform

This repo contains a static web app (HTML + JS) for the Ezy AI Automation Platform.
There is no `package.json` or backend in the project — it is front‑end only.

## 🚀 Use on GitHub

### 1) Create the repository
1. Go to GitHub → **New Repository** → name it e.g. `okcomputer-ezy-ai`.
2. **Do not** initialize with a README (we will upload one).

### 2) Add the files
- On your computer: unzip this project.
- In the GitHub repo → **Add file → Upload files** → drag the entire folder contents and commit.

### 3) (Optional) Enable GitHub Pages (free hosting)
1. Go to **Settings → Pages**.
2. **Source**: Deploy from a branch → **Branch**: `main` (or `master`), **Folder**: `/ (root)` (or `/docs` if you move files there).
3. Save. After a minute, your site will be live at the URL shown on the Page settings.

> If you want automatic deployments, use the provided GitHub Actions workflow in `.github/workflows/pages.yml` (included below).

## 🔐 About API keys (OpenAI, etc.)

**Do not put secrets in front‑end JS** — they become public. Use one of these safe patterns:

- **n8n**: Store the OpenAI key as a Credential in n8n (Settings → Credentials). Then call n8n via a **Webhook URL** from this front‑end. n8n will talk to OpenAI with your secret key, and return safe data to the browser.
- **Serverless proxy**: Put a small function on **Vercel/Netlify/Cloudflare Workers**; store the API key as an environment variable; the browser hits your function endpoint; the function calls OpenAI.
- **Backend server**: If you prefer, add an Express/FastAPI backend and store the key on the server side.

## 🔁 Example: n8n webhook flow

1. In **n8n**, create a workflow that starts with a **Webhook** node (HTTP Method: POST).
2. Add an **OpenAI** node (use your n8n credential) to generate captions/hooks.
3. Add any logic for formatting + posting (Twitter/LinkedIn/Meta integrations or an outgoing webhook to your scheduler).
4. **Activate** the workflow and copy the Webhook URL.
5. In your front‑end JS, `fetch()` the webhook URL with the topic/prompt payload. Do NOT put your API key on the frontend.

```js
// example call from main.js
fetch("https://your-n8n-domain/webhook/okcomputer-generate", {
  method: "POST",
  headers: {"Content-Type": "application/json"},
  body: JSON.stringify({ topic: "med-spa monthly facial promo", tone: "confident" })
}).then(res => res.json()).then(data => {
  // display post ideas from n8n/OpenAI
  console.log(data);
});
```

## 🧰 Local development

You can open `index.html` in your browser directly. For cleaner testing, run a tiny local server:

```bash
# Option A: Python 3
python -m http.server 8000

# Option B: Node (if you install it later)
npx serve .
```

Then visit `http://localhost:8000`.

## 📦 Repo hygiene

Important files included here:
- `.gitignore` – prevents committing system files and future `.env` files.
- `.github/workflows/pages.yml` – CI workflow to deploy GitHub Pages on push (optional).

## ⚙️ GitHub Actions: Pages deployment

Place this file at `.github/workflows/pages.yml` in your repo to auto‑deploy a static site:

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [ "main" ]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
      - name: Setup Pages
        uses: actions/configure-pages@v5
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: .
      - name: Deploy to GitHub Pages
        uses: actions/deploy-pages@v4
```

## ✅ Next steps

- Decide your backend path: **n8n Webhook** (recommended) or **serverless proxy**.
- Wire your front‑end forms/buttons to call that endpoint.
- Add a `README` badge with your Pages URL once live.
- If you later add Node/Python tooling, create a proper backend and **never** expose secrets in the client.

---

**Author:** Ezy AI • OKComputer
