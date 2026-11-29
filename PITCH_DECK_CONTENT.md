# HisabVoice - 4-Slide Pitch Deck Content

> Ready-to-present, high-impact presentation text designed for a 4-slide PDF pitch deck or hackathon demo presentation.

---

## 🗂️ Slide 1: Problem & Solution

### **Title:** The Bharat Blue-Collar Ledger Dilemma
### **Subtitle:** Voice-First Billing & Job Logging for India’s Hands-Busy Workforce

#### **The Core Problem:**
- **Physical Hand Friction:** Indian field mechanics (AC technicians, plumbers, electricians) work with greasy, wet, or dusty hands, making typing on touchscreens nearly impossible on the job.
- **Cognitive & Literacy Barrier:** Existing bookkeeping apps (KhataBook, OKCredit) require multi-step navigation, typing names in English keyboards, and manual calculator inputs.
- **Lost Revenue & Bad Debt:** Technicians regularly forget to record small ₹300–₹1,500 jobs or fail to follow up on pending udhaar, resulting in a **15%–20% monthly revenue loss**.
- **Acoustic Chaos:** Field technicians operate on noisy street corners, repair workshops, and roadside stalls where standard voice assistants fail or get confused.

#### **The HisabVoice Solution:**
- **Zero-Touch Voice Logging:** Speak naturally in colloquial Hinglish (*"Log 1,200 rupees AC gas refill for Sharma ji, pending"*).
- **Two-Way Audio Loop:** Instant spoken confirmation (*"Added 1,200 rupees pending for Sharma ji"*) confirms details without looking at the screen.
- **Smart Noisy Street Mode:** Actively detects ambiguous numbers (e.g. ₹1,200 vs ₹1,500) and asks a quick spoken clarification before saving.
- **Frictionless Collections:** One-tap automated WhatsApp payment reminders with instant UPI pay links (`upi://pay`).

---

## 👥 Slide 2: Who It Is For & Market Size

### **Title:** The ₹12,000+ Crore Informal Service Economy
### **Subtitle:** Empowering Bharat’s Grassroots Technicians and Neighborhood Khata

#### **Target User Personas:**
1. **Appliance & HVAC Technicians (AC mechanics, refrigerator, washing machine fixers):** High frequency of spare-part billing and multi-day pending payments.
2. **Field Electricians & Plumbers:** Constant mobile calls, on-site jobs, dusty gloves, immediate cash/UPI settlements.
3. **Hyperlocal Repair Workshops (Bike mechanics, motor winders, hardware shops):** High footfall, roadside noise, rapid daily transactions.

#### **Total Addressable Market (TAM / SAM / SOM in India):**
- **TAM (Total Addressable Market):** **65 Million+** Micro-entrepreneurs, informal tradespeople, and small kirana/repair shops in India.
- **SAM (Serviceable Addressable Market):** **15 Million+** Urban & Semi-Urban independent field technicians and repair specialists currently using paper diaries or memory.
- **SOM (Serviceable Obtainable Market - Phase 1):** **1.2 Million** Smartphone-equipped service technicians across Tier 1, 2, and 3 industrial hubs in Northern and Western India (Delhi NCR, Ahmedabad, Pune, Jaipur, Lucknow).

---

## ⚙️ Slide 3: Technical Dependencies & Offline/No-Key Fallback

### **Title:** Resilient, Zero-Key, Edge-First Architecture
### **Subtitle:** Zero Cloud Dependency, Zero Token Costs, Immediate Field Usability

#### **1. Zero Mandatory External API Keys:**
- Unlike generic AI wrappers that break when OpenAI API keys expire or incur per-token charges, HisabVoice runs **100% free and functional out of the box**.
- Utilizes browser-native **Web Speech Recognition** (`webkitSpeechRecognition`) for local audio-to-text dictation.
- Utilizes browser-native **Web Speech Synthesis** (`window.speechSynthesis`) for real-time spoken voice feedback in Indian English/Hindi inflections.

#### **2. Custom Hinglish/English Rule-Based NLP Engine:**
- Server-side and client-side deterministic tokenization and entity extraction.
- Maps spoken colloquial Indian number words (*"barah sau"* = 1200, *"dedh hazaar"* = 1500, *"dhai hazaar"* = 2500) and colloquial payment statuses (*"jama"*, *"baaki"*, *"udhaar"*, *"cleared"*).
- **Phonetic Ambiguity Guard:** Handles background noise by comparing acoustic confusion pairs and prompting the user with single-tap clarification chips.

#### **3. Lightweight Containerized Deployment:**
- Minimal **Node.js 20 Alpine** Docker image (< 120MB).
- Instant startup via `docker compose up --build`.
- Atomic local file persistence (`data/ledger.json`) ensuring technician data survives offline restarts.

---

## 📈 Slide 4: Go-To-Market & Monetization Strategy

### **Title:** Viral WhatsApp Loops & Path to Profitability
### **Subtitle:** Bottom-Up Organic Adoption Across Technician Clusters

#### **Go-To-Market (GTM) Launch Engine:**
- **Technician Wholesale Hub Partnerships:** Distribute QR code flyers at wholesale electrical, spare parts, and refrigeration gas markets (e.g., Bhagirath Palace Delhi, Lamington Road Mumbai).
- **Viral WhatsApp Khata Loop:** Every payment reminder sent to a customer contains a branded footer: *"Sent via HisabVoice - Free Voice Khata for Technicians"*. Every customer is a potential technician contact.
- **Trade Union & ITI Outreach:** Tie-ups with vocational training institutes (ITIs) and technician associations for onboarding new apprentices.

#### **Monetization Roadmap:**
1. **Freemium Core (Free Forever):** Unlimited voice logging, local digital ledger, and standard WhatsApp reminders.
2. **HisabVoice Pro (₹149 / month):**
   - Automated Daily SMS & IVR Automated Voice Call follow-ups for unpaid customer dues.
   - Branded digital PDF invoices and tax receipts generated via voice.
   - Multi-device cloud sync and technician staff management.
3. **Embedded Fintech Revenue (B2B2C):**
   - UPI merchant commission kickbacks on collected customer payments.
   - Working capital micro-loans (sachet credit of ₹10,000–₹50,000 for purchasing tools and parts) based on verified ledger transaction flow.
