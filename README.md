# 🎙️ HisabVoice (हिसाब वॉयस)

> **Mobile-First, Voice-First Digital Ledger & Billing for Bharat Service Technicians & Small Shopkeepers**

[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-v20%2B-0F766E.svg)](https://nodejs.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED.svg)](https://www.docker.com/)
[![Web Speech API](https://img.shields.io/badge/Speech-Zero--Key%20Browser%20Native-059669.svg)]()

---

## 📌 Executive Summary

Over **15 million independent service technicians in India** (AC mechanics, electricians, plumbers, appliance repairers) operate in high-friction environments with dusty or greasy hands, noisy traffic streets, and multilingual colloquial speech (Hinglish/Hindi/regional dialects). 

Existing digital bookkeeping apps (KhataBook, OKCredit) demand excessive typing, nested menus, and manual digit entry. **HisabVoice** replaces all manual input with **voice-first logging, real-time spoken audio confirmations, smart street-noise ambiguity resolution, and one-tap WhatsApp payment reminders equipped with dynamic UPI payment links.**

---

## 🚀 Key Features

- **🎙️ Zero-Key Voice-First Dictation:** Runs directly in modern browsers using native **Web Speech API** (`webkitSpeechRecognition` / `SpeechRecognition`) with zero external API keys, zero cloud latency fees, and 100% immediate out-of-the-box readiness.
- **🔊 Spoken Audio Feedback:** Uses **Web Speech Synthesis** (`window.speechSynthesis`) to immediately confirm logged amounts and customer names out loud (*"Added 1,200 rupees pending for Sharma ji"*).
- **🧠 Custom Hinglish/English Rule-Based NLP Parser:** Accurately extracts customer names (with Indian honorifics like *ji, aunty, bhai*), service tasks, payment amounts (in numerals or spoken words like *"barah sau"*, *"dedh hazaar"*, *"dhai hazaar"*), and payment status (*"paid"* vs *"pending / baaki"*).
- **🔇 "Noisy Street Mode" with Phonetic Clarification:** Tailored for roadside repair shops and chaotic street noise. If an amount is acoustically ambiguous (e.g. ₹1,200 vs ₹1,500), HisabVoice catches it, speaks a clarifying question (*"Did you say ₹1,200 or ₹1,500?"*), and presents high-contrast 1-tap correction pills.
- **📊 Real-Time Top Summary Dashboard:** High-contrast cards for **Today's Earnings (₹)**, **Pending Payments (₹)**, and **Jobs Completed**, dynamically computed from the persistent JSON ledger.
- **💬 One-Tap WhatsApp Payment Reminders & UPI Link Preview:** Instant generator for polite Hinglish payment reminders with embedded `upi://pay` links (`upi://pay?pa=technician@upi&pn=HisabVoice&am=...`), pre-filled for WhatsApp Web or the WhatsApp mobile app.
- **⚡ 1-Tap Quick Voice Command Chips:** Allows immediate demonstration and offline testing of common technician workflows without requiring an active microphone.

---

## 🎨 Design System & Visual Palette

Engineered specifically for high outdoor contrast and direct sunlight legibility:

| Token | Hex Value | Role |
| :--- | :--- | :--- |
| **Deep Teal** | `#0F766E` | Primary brand color, headers, action buttons, active states |
| **Dark Teal** | `#115E59` | Hover states, interactive highlights |
| **Warm Off-White**| `#FAF9F6` | Eye-friendly paper-like app background |
| **Amber Gold** | `#D97706` | Pending / Udhaar status, ambiguity clarification pills |
| **Emerald Green** | `#059669` | Paid status, positive financial earnings indicators |
| **WhatsApp Green**| `#25D366` | Instant customer reminder button |
| **Slate Dark** | `#0F172A` | Crisp typography and high-contrast text |

---

## 🏗️ Architecture & Data Flow

```mermaid
flowchart TD
    User([Technician in Field]) -->|Spoken Dictation / Voice Chip| WebSpeech[Browser Web Speech Recognition]
    WebSpeech -->|Live Interim Transcript| UI[Live Visual Waveform & Text Box]
    UI -->|HTTP POST /api/parse-voice| Server[Node.js + Express Backend]
    
    subgraph Server Engine
        Server --> NLP[Hinglish Rule-Based NLP Parser]
        NLP --> EntityExtract[Extract: Customer, Service, Amount, Status]
        EntityExtract --> AmbiguityCheck{Ambiguous or Street Noise?}
        AmbiguityCheck -->|Yes| AmbiguousRes[Return Clarification Question & Options]
        AmbiguityCheck -->|No| CleanRes[Return Structured Entry & Audio Text]
    end

    AmbiguousRes --> AmbiguityModal[Amber Clarification Modal + Voice Query]
    AmbiguityModal -->|1-Tap Select| ConfirmModal[Confirmation Card]
    CleanRes --> ConfirmModal
    
    ConfirmModal -->|Spoken Audio Feedback| TTS[Web Speech Synthesis Audio]
    ConfirmModal -->|Confirm & Save| SaveAPI[POST /api/ledger]
    SaveAPI --> Disk[(Persistent Storage: data/ledger.json)]
    Disk --> Dashboard[Top Summary Dashboard & Filterable Feed]
    
    Dashboard -->|Pending Khata| WhatsApp[One-Tap WhatsApp Reminder + UPI Link]
```

---

## 🛠️ Tech Stack & Zero-Key Principle

- **Backend:** Node.js, Express 4.x, CORS, Native File System persistence (`data/ledger.json`).
- **Frontend:** Semantic HTML5, Custom CSS3 (with CSS Variables & Keyframe animations), Modular Vanilla JavaScript ES6+.
- **Speech Dictation:** Browser Native Web Speech API (`webkitSpeechRecognition`).
- **Speech Audio Output:** Browser Native Web Speech Synthesis (`window.speechSynthesis`).
- **Containerization:** Docker (`node:20-alpine`) & Docker Compose.
- **Zero API Keys:** The application does **NOT** require any external OpenAI, Google Cloud, or third-party paid API keys to function completely end-to-end.

---

## 🚀 Getting Started

### Option 1: Running with Docker Compose (Recommended)

Make sure Docker and Docker Compose are installed and running:

```bash
# Build and run the lightweight Alpine container
docker compose up --build
```

Access the application in your browser:
👉 **`http://localhost:3000`**

To stop the container:
```bash
docker compose down
```

---

### Option 2: Running Locally with Node.js

Prerequisites: Node.js (v18+ or v20+) and npm.

```bash
# 1. Install lightweight dependencies
npm install

# 2. Start the application
npm start
```

Access the application in your browser:
👉 **`http://localhost:3000`**

---

## 🗣️ Sample Voice Commands Cheat-Sheet

Tap the large floating microphone at the bottom center or click any of the 1-Tap command chips to test these realistic field scenarios:

1. **Logging a Pending Job (AC Technician):**
   > *"Log 1,200 rupees AC gas refill for Sharma ji, pending"*
   - Extracted Customer: **Sharma ji**
   - Extracted Service: **AC gas refill & service**
   - Extracted Amount: **₹1,200**
   - Extracted Status: **Pending**
   - Audio Feedback: *"Added 1,200 rupees pending for Sharma ji."*

2. **Logging a Paid Job (Electrician):**
   > *"Add 800 rupees wiring repair for Ravi, paid"*
   - Extracted Customer: **Ravi**
   - Extracted Service: **Switchboard & wiring repair**
   - Extracted Amount: **₹800**
   - Extracted Status: **Paid**
   - Audio Feedback: *"Added 800 rupees paid for Ravi."*

3. **Marking an Existing Customer Paid via Voice:**
   > *"Mark Sharma ji paid"*
   - Automatically locates pending entry for Sharma ji, marks it paid, updates dashboard earnings, and speaks: *"Marking hisab paid for Sharma ji."*

4. **Street Noise Ambiguity Resolution:**
   > *"Log 1200 or 1500 for fan repair, pending"*
   - Triggers the amber **Noisy Street Clarification Modal**.
   - Speaks out: *"Did you say ₹1,200 or ₹1,500?"*
   - Offers 1-tap buttons for `₹1,200` and `₹1,500`.

---

## 📡 REST API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check & uptime status |
| `GET` | `/api/ledger` | Fetch all ledger entries & real-time summary statistics |
| `POST` | `/api/ledger` | Add a new ledger entry |
| `PATCH` | `/api/ledger/:id` | Update status (e.g. mark as `paid`) |
| `DELETE` | `/api/ledger/:id` | Delete an entry |
| `POST` | `/api/parse-voice` | Parse raw voice transcript with Hinglish NLP engine |

---

## 📁 Repository Structure

```
hisabvoice/
├── .dockerignore
├── .env.example              # Template config (PORT=3000, optional keys)
├── .gitignore                # Ignores node_modules/ and .env
├── Dockerfile                # Lightweight Alpine Node image
├── docker-compose.yml        # Zero-config container orchestration
├── package.json              # Project dependencies & scripts
├── server.js                 # Express server & Hinglish NLP Engine
├── README.md                 # Full documentation & guide
├── PITCH_DECK_CONTENT.md     # 4-slide PDF pitch deck content
├── data/
│   └── ledger.json           # Persistent ledger store with seed records
└── public/
    ├── index.html            # Mobile-first semantic UI
    ├── styles.css            # Deep Teal design system & animations
    └── app.js                # Web Speech API, Synthesis & App state
```

---

## 📄 License

This project is licensed under the MIT License - feel free to use and adapt for hackathons and commercial prototypes.
