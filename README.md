# 🔍 VeriScan — Smart Product Authenticity & Expiry Checker

**VeriScan** is a client-side product verification and anti-counterfeit scanner powered by **`html5-qrcode`** and the **Web Audio API**. Scan retail QR codes or barcodes via live camera feed, upload product label images, or test verification states in the built-in Sandbox Demo Center.

![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Scanner](https://img.shields.io/badge/Scanner-html5--qrcode-0EA5E9?style=flat-square)

---

## 🛡️ Verification Capabilities

- **Dual Scanning Modes:**
  - **Live Camera Scanner:** Real-time QR & barcode detection using `Html5Qrcode` directly from the device webcam or mobile camera.
  - **Image Upload Decoder:** Scan barcodes/QR codes from uploaded product photos.
  - **Manual Barcode Lookup:** Enter or paste serial/barcode strings directly for instant verification.
- **Authenticity & Provenance Report:** Displays verification status (`Genuine`, `Expired`, `Counterfeit`, or `Unknown`), product photo, manufacturing & expiry dates, batch number, serial number, manufacturing facility, sustainability score, and official retailer list.
- **Web Audio Acoustic Alerts:** Synthesizes distinct audio cues for each outcome (`success` chime, `warning` expired alarm, `error` counterfeit buzzer) with a header mute toggle.
- **Session Telemetry & Reporting:** Tracks total scans, genuine passes, and security alerts, plus one-click barcode copy and counterfeit alert reporting.

---

## 🧪 Built-In Sandbox Demo Barcodes (`src/products.js`)

Test all verification outcomes immediately without physical packaging:

| Barcode / ID | Product | Status |
| :--- | :--- | :--- |
| `8901030753123` | Lumière Organics Facial Serum | ✅ `genuine` |
| `4006381333931` | VitaActive Daily Multivitamin | ⚠️ `expired` |
| `cloned-headphones-777` | Aura Pro Wireless Headphones | 🚨 `counterfeit` |
| `cloned-skincare-123` | Lumière Organics Facial Serum (Cloned Hash) | 🚨 `counterfeit` |

---

## 📁 Project Structure

```text
veriscan/
├── public/
│   ├── headphones.png          # Product asset
│   ├── multivitamin.png        # Product asset
│   ├── skincare.png            # Product asset
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── main.js                 # Scanner lifecycle, Web Audio synth, UI & stats controller
│   ├── products.js             # Local product authenticity & batch registry
│   ├── counter.js              # Counter utility
│   └── style.css               # Security dashboard UI styles
├── index.html                  # Scanner & Verification Report layout (Lucide Icons CDN)
├── vite.config.js              # Vite configuration (port 5174, strictPort: true)
├── package.json                # Dependencies (html5-qrcode, vite) & scripts
└── run.bat / run_app.bat / RUN_ON_ANY_PC.bat
```

---

## 🚀 Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start Vite development server (http://localhost:5174)
npm run dev
```

Additional scripts in `package.json`:

```bash
npm run build     # Build production assets to dist/
npm run preview   # Preview production build
```

---

## 📝 Technical Notes

- **Camera Permissions:** Live camera scanning requires browser camera access on `localhost` or HTTPS.
- **No Backend or `.env` Required:** All verification lookups run client-side against `src/products.js`.
- **Windows Batch Note:** `run.bat` and `RUN_ON_ANY_PC.bat` reference `node.exe server.js` on `PORT=3026`; for standard local usage, run via `npm run dev` (`http://localhost:5174`) or `npm run preview`.
