# AI-Powered Amount Detection Service (Node/Express)

Extracts financial amounts from medical bills/receipts (typed or scanned). Handles OCR noise, digit corrections, context classification, and returns structured JSON with provenance and confidence.

## Features
- OCR (image → text) using `tesseract.js` (English)
- Robust numeric token extraction with currency hints
- OCR digit normalization (fix common misreads like O→0, l→1)
- Context classification: total, paid, due, discount, tax
- Provenance strings for each labeled value
- Guardrail when no amounts are detected

---

## Setup

### Prerequisites
- Node.js 18+ and npm
- Optional: For best OCR performance, install system Tesseract for your OS. `tesseract.js` works standalone but native Tesseract may be faster.

Windows (optional native Tesseract):
- Download installer from `https://github.com/UB-Mannheim/tesseract/wiki` and add it to PATH.

### Install dependencies
```bash
npm install
```

### Run the server
```bash
npm start
# or during development with auto-reload
npm run dev
```

- Default port: `3000` (override with `PORT` env var)

Environment example on Windows PowerShell:
```powershell
$env:PORT=4000; npm start
```

---

## Architecture

```
src/
  server.js       # Express server; routes: /health, /analyze
  pipeline.js     # Orchestrates extraction → normalization → classification
  extract.js      # Step 1: extract raw numeric/percent tokens + currency hint
  normalize.js    # Step 2: fix OCR digit errors, parse numbers
  classify.js     # Step 3: label amounts by nearby context, build provenance
  utils/
    text.js       # Text cleaning helpers (whitespace, ASCII normalization)
```

### Processing pipeline
1) OCR/Text extraction (Step 1)
- Input: raw text (preferred) or image file
- Output JSON: `{ raw_tokens, currency_hint, confidence }`
- Guardrail: if no tokens, returns `{ status: "no_amounts_found", reason: "document too noisy" }`

2) Normalization (Step 2)
- Fix misrecognized digits and parse to numbers
- Output JSON: `{ normalized_amounts, normalization_confidence }`

3) Context classification (Step 3)
- Uses surrounding words to label amounts (total, paid, due, discount, tax)
- Adds provenance: the exact text snippet used
- Output JSON: `{ amounts: [{type, value, source}], confidence }`

4) Final output (Step 4)
- Combines currency hint, labeled amounts, confidences, and raw tokens
- Output JSON: `{ currency, amounts, status: "ok", meta: {...} }`

---

## API

### Health
GET `/health`

Response
```json
{ "status": "ok" }
```

### Analyze
POST `/analyze`

Accepts either JSON with text or multipart with an image (JPG/PNG). If both are sent, `text` is preferred; image is only OCR’d when text is missing.

- JSON request
  - Content-Type: `application/json`
  - Body: `{ "text": "..." }`

- Multipart request
  - Content-Type: `multipart/form-data`
  - Fields: `image` (file), optional `text`

Example input text:
```
Total: INR 1200 | Paid: 1000 | Due: 200 | Discount: 10%
```

Success response example
```json
{
  "currency": "INR",
  "amounts": [
    { "type": "total_bill", "value": 1200, "source": "text: 'Total: INR 1200'" },
    { "type": "paid", "value": 1000, "source": "text: 'Paid: 1000'" },
    { "type": "due", "value": 200, "source": "text: 'Due: 200'" }
  ],
  "status": "ok",
  "meta": {
    "extraction_confidence": 0.74,
    "normalization_confidence": 0.82,
    "classification_confidence": 0.8,
    "raw_tokens": ["1200", "1000", "200", "10%"]
  }
}
```

Guardrail response when nothing useful is found
```json
{ "status": "no_amounts_found", "reason": "document too noisy" }
```

Error response example
```json
{ "status": "error", "message": "Provide 'text' or an 'image' file" }
```

---

## Testing with curl

Text JSON
```bash
curl -s -X POST http://localhost:3000/analyze \
  -H "Content-Type: application/json" \
  -d '{"text":"Total: INR 1200 | Paid: 1000 | Due: 200 | Discount: 10%"}' | jq
```

Image (JPG/PNG)
```bash
curl -s -X POST http://localhost:3000/analyze \
  -F image=@/absolute/path/to/bill.jpg | jq
```

Custom port
```bash
PORT=4000 npm start
curl -s -X POST http://localhost:4000/analyze \
  -H "Content-Type: application/json" \
  -d '{"text":"Total: INR 1200 | Paid: 1000 | Due: 200"}' | jq
```

---

## Testing with Postman
- Method: POST
- URL: `http://localhost:3000/analyze`

Option A: JSON
- Body → raw → JSON
```json
{ "text": "Total: INR 1200 | Paid: 1000 | Due: 200 | Discount: 10%" }
```

Option B: Multipart
- Body → form-data
  - Key: `image` (type: File) → choose a receipt image
  - Optional Key: `text` (type: Text) → overrides OCR if provided

Expected success response: same structure as above.


