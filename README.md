# ProofPath

**A decision evidence ledger for vendor selection.** ProofPath helps a team compare proposals against its own requirements, trace findings back to source passages, surface conflicting claims, and keep the final approval with a human reviewer.

> This repository is a portfolio MVP. The included vendors and proposals are fictional. It is not procurement, legal, security, or compliance advice.

## Why this project

Most AI demos optimize for a convincing answer. ProofPath makes a different bet: an answer is useful only when a reviewer can inspect its source, see what is missing, and understand how a decision changed. AI can organize evidence; it cannot approve a vendor or choose the winner.

## What works in the MVP

- A vendor comparison room with weighted requirements and transparent evidence alignment scores.
- Sample proposals with linked passages, page references, support conflicts, and unanswered requirements.
- A source library with PDF, DOCX, TXT, Markdown, and CSV text extraction.
- Optional structured evidence analysis through the OpenAI Responses API.
- Server-side exact quote and page validation before model findings reach the UI.
- Human review controls, conflict states, a local approval gate, a decision activity view, and a text export.
- Browser-local persistence for demo state. The extraction API does not persist uploaded files or extracted text.
- A static GitHub Pages build for the public demo. It supports browser-local review and TXT/Markdown/CSV import; the FastAPI-backed local version adds AI review and PDF/DOCX extraction.

## Public demo

The public demo is served from GitHub Pages after the `Deploy ProofPath demo` workflow completes. It uses fictional proposals and browser-local storage. Do not upload confidential documents. AI analysis and PDF/DOCX extraction are available only when running the local API.

## Run locally

Requirements: Node.js 22.12+ and Python 3.12+.

### 1. Start the API

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --reload --port 3001
```

### 2. Start the web app

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The comparison room works with fictional demo data without an AI key. File extraction requires the API to be running.

### 3. Enable AI evidence review (optional)

Copy `backend/.env.example` to `backend/.env`, set `OPENAI_API_KEY` and `OPENAI_MODEL`, then start the API. Never commit credentials. The server calls the [Responses API](https://platform.openai.com/docs/api-reference/responses) with a strict JSON schema. The model is configured explicitly so each user can select a model available to their account.

The model receives document text only after the user chooses **Run evidence review**. The API request sets `store: false`. Do not upload confidential documents to a public demo or send them to a model provider unless your organization has approved that use.

## How the evidence check works

1. The model returns a vendor and criterion assessment with source IDs, a page, and a verbatim quote.
2. The API checks the quote against the extracted text for that exact source and page.
3. A supported or partial finding without a valid quote is downgraded to unverified.
4. Valid quotes are marked **needs review** until a person checks them in the interface.
5. The weighted score summarizes evidence status only. It does not determine a winner.

## Architecture

```text
React + TypeScript + Vite
        │ /api proxy
        ▼
FastAPI ── PDF/DOCX/text extraction
        └── OpenAI Responses API (optional, server-side key)
```

The UI state is saved in browser `localStorage`. The API is stateless. A production version should add account authentication, server-side persistence, tenant isolation, immutable audit events, retention controls, encrypted storage, and deployment-specific access controls before handling real procurement documents.

## Stack

Package versions are pinned to the current registry releases checked on December 8, 2026: React 19.3.1, TypeScript 7.0.2, Vite 8.4.2, Tailwind CSS 4.3.5, FastAPI 0.165.2, Pydantic 2.14.4, and pypdf 7.3.1. The backend uses the documented OpenAI Responses API with strict JSON-schema output. Recheck stable versions and API requirements before upgrading.

## Current limitations

- OCR is not included; scanned PDFs need a text layer.
- DOCX and plain-text page references are approximate (page 1).
- Demo state and reviewer actions are stored only in the current browser.
- There is no authentication, multi-user access, or server-side audit log.
- Quote matching proves text presence, not that a clause is legally binding or interpreted correctly.
- AI findings can be incomplete or wrong. Review every source and resolve every conflict yourself.

## License

MIT. See [LICENSE](LICENSE).
