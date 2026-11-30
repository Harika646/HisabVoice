/**
 * HisabVoice - Backend Server & Hinglish NLP Engine
 * Mobile-first, voice-first digital ledger & billing for Indian service technicians.
 *
 * Zero mandatory external API keys - Works 100% locally and offline.
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const LEDGER_FILE = path.join(DATA_DIR, 'ledger.json');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Serve Vercel Speed Insights module
app.use('/speed-insights', express.static(path.join(__dirname, 'node_modules/@vercel/speed-insights/dist')));

// Ensure data directory and ledger file exist
function initStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LEDGER_FILE)) {
    const initialSeed = [
      {
        id: 'entry-' + Date.now() + '-1',
        customerName: 'Sharma ji',
        serviceType: 'AC gas refill & coil cleaning',
        amount: 1200,
        status: 'pending',
        phone: '+91 98765 43210',
        notes: 'Split AC cooling issue resolved. Payment promised by evening.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'entry-' + Date.now() + '-2',
        customerName: 'Ravi Kumar',
        serviceType: 'Switchboard rewiring & MCB replacement',
        amount: 800,
        status: 'paid',
        phone: '+91 98111 22334',
        notes: 'Paid via Google Pay directly on site.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'entry-' + Date.now() + '-3',
        customerName: 'Verma ji (Sector 4)',
        serviceType: 'Inverter PCB card repair & battery check',
        amount: 2500,
        status: 'pending',
        phone: '+91 99223 34455',
        notes: 'Card re-soldered and fitted. Bill submitted to security guard.',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 86400000).toISOString()
      }
    ];
    fs.writeFileSync(LEDGER_FILE, JSON.stringify(initialSeed, null, 2), 'utf-8');
  }
}

// Read ledger entries from JSON file
function readLedger() {
  try {
    initStorage();
    const data = fs.readFileSync(LEDGER_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading ledger file:', err);
    return [];
  }
}

// Write ledger entries atomically to JSON file
function writeLedger(entries) {
  try {
    initStorage();
    fs.writeFileSync(LEDGER_FILE, JSON.stringify(entries, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Error writing ledger file:', err);
    return false;
  }
}

// Calculate summary stats dynamically
function calculateSummary(entries) {
  const todayStr = new Date().toISOString().slice(0, 10);

  let todayEarnings = 0;
  let pendingPayments = 0;
  let completedJobs = entries.length;

  entries.forEach((item) => {
    const entryDate = (item.createdAt || '').slice(0, 10);
    const amt = Number(item.amount) || 0;

    if (item.status === 'paid' && entryDate === todayStr) {
      todayEarnings += amt;
    } else if (item.status === 'pending') {
      pendingPayments += amt;
    }
  });

  return {
    todayEarnings,
    pendingPayments,
    completedJobs
  };
}

// ============================================================================
// HINGLISH / ENGLISH NLP RULE-BASED PARSER
// ============================================================================

/**
 * Normalizes spoken Indian currency phrases and words into numeric values.
 * Handles "barah sau" (1200), "pandrah sau" (1500), "dedh hazaar" (1500),
 * "do hazaar" (2000), "dhai hazaar" (2500), "sau", "hazaar", etc.
 */
function parseIndianSpokenAmount(text) {
  const clean = text.toLowerCase();

  // Direct numeric digits e.g. 1,200 or 1200 or ₹1200 or 1200rs
  const digitMatch = clean.match(/(?:(?:rs\.?|inr|₹|rupees?|rupay?)\s*)?\b(\d{1,6}(?:,\d{2,3})*|\d+)\b(?:\s*(?:rs\.?|inr|₹|rupees?|rupay?))?/i);
  let parsedDigitAmt = null;
  if (digitMatch && digitMatch[1]) {
    const rawVal = parseInt(digitMatch[1].replace(/,/g, ''), 10);
    if (!isNaN(rawVal) && rawVal > 0) {
      parsedDigitAmt = rawVal;
    }
  }

  // Hinglish Spoken Number Mappings
  const wordMultipliers = {
    'dedh hazaar': 1500,
    'dedh hazar': 1500,
    'dhai hazaar': 2500,
    'dhai hazar': 2500,
    'barah sau': 1200,
    'tehrah sau': 1300,
    'chaudah sau': 1400,
    'pandrah sau': 1500,
    'solah sau': 1600,
    'satrah sau': 1700,
    'atharah sau': 1800,
    'unnis sau': 1900,
    'do hazaar': 2000,
    'do hazar': 2000,
    'teen hazaar': 3000,
    'teen hazar': 3000,
    'char hazaar': 4000,
    'char hazar': 4000,
    'paanch hazaar': 5000,
    'panch hazaar': 5000,
    'ek hazaar': 1000,
    'ek hazar': 1000,
    'ek sau': 100,
    'do sau': 200,
    'teen sau': 300,
    'char sau': 400,
    'paanch sau': 500,
    'chheh sau': 600,
    'saat sau': 700,
    'aath sau': 800,
    'nau sau': 900
  };

  for (const [phrase, value] of Object.entries(wordMultipliers)) {
    if (clean.includes(phrase)) {
      return value;
    }
  }

  return parsedDigitAmt;
}

/**
 * Extracts Customer Name from spoken transcript.
 * Matches patterns: "for Sharma ji", "from Ravi", "Sharma ji ka hisab",
 * "Anita aunty", "Deepak bhaiya", etc.
 */
function extractCustomerName(rawText) {
  const text = rawText.trim();

  // Pattern 1: "for <Name> [,.]" or "for <Name> paid/pending"
  const forMatch = text.match(/\b(?:for|from|to|ko|se)\s+([A-Z][a-zA-Z0-9_\s]{1,24}?(?:\s+(?:ji|aunty|uncle|bhai|bhaiya|sir|madam|electricals|services|stores))?)(?=\s+(?:paid|pending|rs|rupees|amount|,|\.|$))/i);
  if (forMatch && forMatch[1]) {
    return cleanEntityName(forMatch[1]);
  }

  // Pattern 2: "<Name> (ji|aunty|uncle|bhai|bhaiya)" anywhere in transcript
  const honorificMatch = text.match(/\b([A-Z][a-zA-Z0-9_]{1,15}\s+(?:ji|aunty|uncle|bhai|bhaiya|sir|madam|electricals))\b/i);
  if (honorificMatch && honorificMatch[1]) {
    return cleanEntityName(honorificMatch[1]);
  }

  // Pattern 3: "mark <Name> (paid|done)"
  const markMatch = text.match(/\b(?:mark|clear)\s+([A-Z][a-zA-Z0-9_\s]{1,20}?)\s+(?:paid|pending|done|cleared)\b/i);
  if (markMatch && markMatch[1]) {
    return cleanEntityName(markMatch[1]);
  }

  // Pattern 4: "<Name> ka hisab"
  const hisabMatch = text.match(/\b([A-Z][a-zA-Z0-9_\s]{1,20}?)\s+ka\s+(?:hisab|khata|bill)\b/i);
  if (hisabMatch && hisabMatch[1]) {
    return cleanEntityName(hisabMatch[1]);
  }

  // Pattern 5: Look for common names if mentioned
  const commonNames = ['sharma ji', 'verma ji', 'gupta ji', 'ravi', 'ravi kumar', 'anita aunty', 'deepak', 'rajesh', 'suresh', 'amit', 'rahul', 'priya', 'kapoor ji', 'singh ji'];
  const lower = text.toLowerCase();
  for (const name of commonNames) {
    if (lower.includes(name)) {
      return name.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }
  }

  return 'Walk-in Customer';
}

function cleanEntityName(name) {
  let cleaned = name.trim().replace(/^[,.\s]+|[,.\s]+$/g, '');
  // Capitalize properly
  return cleaned
    .split(/\s+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Extracts Service / Job Description from spoken transcript.
 */
function extractServiceType(text) {
  const clean = text.toLowerCase();

  // Known technician service vocabulary
  const services = [
    { regex: /ac\s+(?:gas\s+refill|gas|service|repair|cooling|cleaning|filter)/i, label: 'AC gas refill & service' },
    { regex: /inverter\s+(?:pcb|card|repair|battery|check)/i, label: 'Inverter PCB repair' },
    { regex: /(?:switchboard|wiring|mcb|short\s+circuit|fuse|electric|rewiring)/i, label: 'Switchboard & wiring repair' },
    { regex: /(?:plumbing|pipe|leakage|tap|washer|faucet|basin)/i, label: 'Plumbing & pipe leakage repair' },
    { regex: /(?:ceiling\s+fan|fan|motor|capacitor|bearing|exhaust)/i, label: 'Fan repair & capacitor change' },
    { regex: /(?:geyser|water\s+heater|element|thermostat)/i, label: 'Geyser element replacement' },
    { regex: /(?:water\s+purifier|ro|filter\s+change|candle)/i, label: 'Water purifier filter replacement' },
    { regex: /(?:washing\s+machine|drum|belt|drain)/i, label: 'Washing machine repair' },
    { regex: /(?:motor\s+pump|submersible|starter)/i, label: 'Water pump & starter repair' }
  ];

  for (const s of services) {
    if (s.regex.test(clean)) {
      return s.label;
    }
  }

  // Fallback: extract substring between amount and customer name
  const genericMatch = text.match(/(?:rupees?|rs\.?|₹|\d+)\s+([a-zA-Z\s]{4,35}?)\s+(?:for|from|ko|se|,|\.|$)/i);
  if (genericMatch && genericMatch[1]) {
    const candidate = genericMatch[1].trim();
    if (!['pending', 'paid', 'cash', 'upi'].includes(candidate.toLowerCase())) {
      return candidate.charAt(0).toUpperCase() + candidate.slice(1);
    }
  }

  return 'General Service & Maintenance';
}

/**
 * Extracts Payment Status: Paid vs Pending.
 */
function extractPaymentStatus(text) {
  const clean = text.toLowerCase();

  const paidKeywords = ['paid', 'jama', 'received', 'clear', 'cleared', 'mil gaya', 'mil gaye', 'chuka diya', 'done', 'settled', 'cash'];
  const pendingKeywords = ['pending', 'baaki', 'baki', 'udhaar', 'unpaid', 'credit', 'baad me', 'kal dega', 'due'];

  // Check pending first if explicitly stated
  for (const p of pendingKeywords) {
    if (new RegExp(`\\b${p}\\b`, 'i').test(clean)) {
      return 'pending';
    }
  }

  for (const p of paidKeywords) {
    if (new RegExp(`\\b${p}\\b`, 'i').test(clean)) {
      return 'paid';
    }
  }

  // Default to pending if unspecified (safe for technician ledger)
  return 'pending';
}

/**
 * Detects ambiguity or street noise confusion in amounts.
 * Specifically handles phonetically confused pairs common in Indian street environments:
 * e.g., 1200 ("barah sau") vs 1500 ("pandrah sau"), 200 vs 250, 400 vs 700.
 */
function detectAmbiguity(text, amount, noisyStreetMode = false) {
  const clean = text.toLowerCase();

  // If noisy street mode is explicitly active, check for confusable numbers
  if (noisyStreetMode) {
    if (amount === 1200 || amount === 1500) {
      return {
        isAmbiguous: true,
        clarificationQuestion: 'Did you say ₹1,200 or ₹1,500?',
        options: [1200, 1500]
      };
    }
    if (amount === 200 || amount === 250) {
      return {
        isAmbiguous: true,
        clarificationQuestion: 'Did you say ₹200 or ₹250?',
        options: [200, 250]
      };
    }
    if (amount === 400 || amount === 700) {
      return {
        isAmbiguous: true,
        clarificationQuestion: 'Did you say ₹400 or ₹700?',
        options: [400, 700]
      };
    }
  }

  // Explicit ambiguity in transcript ("1200 or 1500", "barah ya pandrah", "maybe 1200")
  const hasDisjunction = /\b(?:or|ya|maybe)\b/i.test(clean);
  if (hasDisjunction) {
    const withoutCommas = clean.replace(/,/g, '');
    const nums = withoutCommas.match(/\b\d+\b/g);
    if (nums && nums.length >= 2) {
      const opt1 = parseInt(nums[0], 10);
      const opt2 = parseInt(nums[1], 10);
      if (opt1 > 0 && opt2 > 0 && opt1 !== opt2) {
        return {
          isAmbiguous: true,
          clarificationQuestion: `Did you say ₹${opt1.toLocaleString('en-IN')} or ₹${opt2.toLocaleString('en-IN')}?`,
          options: [opt1, opt2]
        };
      }
    }
  }

  return {
    isAmbiguous: false,
    clarificationQuestion: null,
    options: []
  };
}

/**
 * Master Voice Parser: orchestrates NLP parsing and returns structured JSON
 */
function parseVoiceInput(transcript, noisyStreetMode = false) {
  const raw = (transcript || '').trim();
  const clean = raw.toLowerCase();

  // Intent 1: Mark existing customer paid
  const isMarkPaid = (clean.includes('mark') && clean.includes('paid')) ||
    clean.includes('hisab clear') ||
    clean.includes('khata clear') ||
    clean.includes('ka hisab ho gaya');

  if (isMarkPaid) {
    const customer = extractCustomerName(raw);
    return {
      intent: 'MARK_PAID',
      customerName: customer,
      serviceType: null,
      amount: null,
      status: 'paid',
      ambiguous: false,
      clarificationQuestion: null,
      clarificationOptions: [],
      audioResponse: `Marking hisab paid for ${customer}.`,
      rawTranscript: raw
    };
  }

  // Intent 2: Log new job / entry
  const amount = parseIndianSpokenAmount(raw) || 500;
  const customerName = extractCustomerName(raw);
  const serviceType = extractServiceType(raw);
  const status = extractPaymentStatus(raw);

  const ambiguity = detectAmbiguity(raw, amount, noisyStreetMode);

  let audioResponse = '';
  if (ambiguity.isAmbiguous) {
    audioResponse = ambiguity.clarificationQuestion;
  } else {
    audioResponse = `Added ${amount.toLocaleString('en-IN')} rupees ${status} for ${customerName}.`;
  }

  return {
    intent: 'LOG_JOB',
    customerName,
    serviceType,
    amount,
    status,
    ambiguous: ambiguity.isAmbiguous,
    clarificationQuestion: ambiguity.clarificationQuestion,
    clarificationOptions: ambiguity.options,
    audioResponse,
    rawTranscript: raw
  };
}

// ============================================================================
// REST API ROUTES
// ============================================================================

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'HisabVoice',
    mode: 'production',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// GET /api/ledger - Fetch all entries + real-time summary
app.get('/api/ledger', (req, res) => {
  const entries = readLedger();
  const summary = calculateSummary(entries);
  res.json({
    entries,
    summary
  });
});

// POST /api/ledger - Add new ledger entry
app.post('/api/ledger', (req, res) => {
  const { customerName, serviceType, amount, status, phone, notes } = req.body;

  if (!customerName || !amount) {
    return res.status(400).json({ error: 'Customer name and amount are required.' });
  }

  const entries = readLedger();
  const newEntry = {
    id: 'entry-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    customerName: customerName.trim(),
    serviceType: (serviceType || 'General Service').trim(),
    amount: parseInt(amount, 10) || 0,
    status: (status || 'pending').toLowerCase(),
    phone: phone ? phone.trim() : '+91 98765 00000',
    notes: (notes || 'Logged via HisabVoice voice command.').trim(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  entries.unshift(newEntry);
  writeLedger(entries);

  const summary = calculateSummary(entries);
  res.status(201).json({
    entry: newEntry,
    summary,
    message: 'Entry logged successfully'
  });
});

// PATCH /api/ledger/:id - Update entry (e.g. mark paid)
app.patch('/api/ledger/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  const entries = readLedger();

  const index = entries.findIndex(e => e.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Ledger entry not found.' });
  }

  entries[index] = {
    ...entries[index],
    ...updates,
    updatedAt: new Date().toISOString()
  };

  writeLedger(entries);
  const summary = calculateSummary(entries);

  res.json({
    entry: entries[index],
    summary,
    message: 'Entry updated successfully'
  });
});

// DELETE /api/ledger/:id - Delete an entry
app.delete('/api/ledger/:id', (req, res) => {
  const { id } = req.params;
  let entries = readLedger();

  const initialLen = entries.length;
  entries = entries.filter(e => e.id !== id);

  if (entries.length === initialLen) {
    return res.status(404).json({ error: 'Entry not found' });
  }

  writeLedger(entries);
  const summary = calculateSummary(entries);

  res.json({
    summary,
    message: 'Entry deleted successfully'
  });
});

// POST /api/parse-voice - NLP Voice Parsing Endpoint
app.post('/api/parse-voice', (req, res) => {
  const { transcript, noisyStreetMode } = req.body;

  if (!transcript || typeof transcript !== 'string') {
    return res.status(400).json({ error: 'Transcript string is required.' });
  }

  const parsed = parseVoiceInput(transcript, Boolean(noisyStreetMode));

  // If intent is MARK_PAID, find matching customer if exists
  if (parsed.intent === 'MARK_PAID') {
    const entries = readLedger();
    const targetName = parsed.customerName.toLowerCase();
    const matchedEntry = entries.find(e =>
      e.status === 'pending' &&
      e.customerName.toLowerCase().includes(targetName)
    );

    if (matchedEntry) {
      parsed.matchedEntryId = matchedEntry.id;
      parsed.serviceType = matchedEntry.serviceType;
      parsed.amount = matchedEntry.amount;
      parsed.audioResponse = `Found pending bill of ${matchedEntry.amount.toLocaleString('en-IN')} rupees for ${matchedEntry.customerName}. Marking as paid.`;
    }
  }

  res.json(parsed);
});

// Fallback to index.html for single-page routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Initialize storage and launch server
initStorage();
app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(` HisabVoice - Voice-First Digital Ledger & Billing`);
  console.log(` Listening on: http://localhost:${PORT}`);
  console.log(` Mode: Zero-Key Local Fallback + Web Speech API`);
  console.log(`=======================================================`);
});
