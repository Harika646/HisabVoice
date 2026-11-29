/**
 * HisabVoice - Core Frontend Application
 * Mobile-first, voice-first digital ledger & billing for Indian service technicians.
 *
 * Architecture:
 * 1. Web Speech Recognition (Real-time microphone dictation)
 * 2. Web Speech Synthesis (Spoken audio confirmation & clarification)
 * 3. Step-by-Step Voice Confirmation & Noisy Street Ambiguity Resolution
 * 4. Dynamic Summary Dashboard & Filterable Khata Feed
 * 5. One-Tap Actions: Mark Paid & WhatsApp UPI Reminder Generator
 */

// Application State
const state = {
  entries: [],
  summary: {
    todayEarnings: 0,
    pendingPayments: 0,
    completedJobs: 0
  },
  currentFilter: 'all',
  isListening: false,
  noisyStreetMode: false,
  recognition: null,
  pendingVoiceData: null,
  activeReminderEntry: null
};

// DOM Element References
const elements = {
  // Stats
  todayEarnings: document.getElementById('todayEarnings'),
  pendingPayments: document.getElementById('pendingPayments'),
  completedJobs: document.getElementById('completedJobs'),
  totalEntriesCount: document.getElementById('totalEntriesCount'),
  allCount: document.getElementById('allCount'),
  pendingCount: document.getElementById('pendingCount'),
  paidCount: document.getElementById('paidCount'),

  // Controls & Feed
  noisyStreetToggle: document.getElementById('noisyStreetToggle'),
  micBtn: document.getElementById('micBtn'),
  micWrapper: document.querySelector('.mic-button-wrapper'),
  liveBox: document.getElementById('liveTranscriptionBox'),
  liveText: document.getElementById('liveTranscriptText'),
  voiceInstruction: document.getElementById('voiceInstruction'),
  audioFeedbackStatus: document.getElementById('audioFeedbackStatus'),
  khataFeed: document.getElementById('khataFeed'),
  filterTabs: document.querySelectorAll('.tab-btn'),
  voiceChips: document.querySelectorAll('.voice-chip'),

  // Confirmation Modal
  confirmModal: document.getElementById('confirmModal'),
  closeConfirmBtn: document.getElementById('closeConfirmModalBtn'),
  cancelConfirmBtn: document.getElementById('cancelConfirmBtn'),
  confirmForm: document.getElementById('confirmEntryForm'),
  detectedTranscriptDisplay: document.getElementById('detectedTranscriptDisplay'),
  formCustomerName: document.getElementById('formCustomerName'),
  formServiceType: document.getElementById('formServiceType'),
  formAmount: document.getElementById('formAmount'),
  formStatus: document.getElementById('formStatus'),
  formPhone: document.getElementById('formPhone'),

  // Ambiguity Modal
  ambiguityModal: document.getElementById('ambiguityModal'),
  closeAmbiguityBtn: document.getElementById('closeAmbiguityModalBtn'),
  ambiguityQuestion: document.getElementById('ambiguityQuestion'),
  ambiguityOptionsContainer: document.getElementById('ambiguityOptionsContainer'),
  manualClarifyInput: document.getElementById('manualClarifyInput'),
  confirmManualClarifyBtn: document.getElementById('confirmManualClarifyBtn'),

  // WhatsApp Reminder Modal
  whatsappModal: document.getElementById('whatsappModal'),
  closeWhatsappBtn: document.getElementById('closeWhatsappModalBtn'),
  whatsappMessageContent: document.getElementById('whatsappMessageContent'),
  upiLinkText: document.getElementById('upiLinkText'),
  openWhatsAppBtn: document.getElementById('openWhatsAppBtn'),
  copyReminderBtn: document.getElementById('copyReminderBtn'),

  // Toast
  toast: document.getElementById('toastNotification'),
  toastMessage: document.getElementById('toastMessage')
};

// ============================================================================
// INITIALIZATION
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  initSpeechRecognition();
  initEventListeners();
  fetchLedger();
});

// ============================================================================
// SPEECH SYNTHESIS (AUDIO CONFIRMATION & FEEDBACK)
// ============================================================================

/**
 * Speaks an audio confirmation or clarification to the technician.
 * Uses browser's native window.speechSynthesis.
 */
function speakFeedback(text) {
  if (!('speechSynthesis' in window) || !text) {
    return;
  }

  try {
    // Cancel any previous speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.lang = 'en-IN'; // Indian English / Hinglish natural inflection

    // Find preferred Indian English or natural voice if available
    const voices = window.speechSynthesis.getVoices();
    const indianVoice = voices.find(v => v.lang === 'en-IN' || v.name.includes('India'));
    if (indianVoice) {
      utterance.voice = indianVoice;
    }

    utterance.onstart = () => {
      elements.audioFeedbackStatus.innerHTML = '<i class="fa-solid fa-volume-high"></i> Speaking confirmation...';
    };

    utterance.onend = () => {
      elements.audioFeedbackStatus.innerHTML = '<i class="fa-solid fa-volume-low"></i> Audio confirmation ready';
    };

    utterance.onerror = (e) => {
      console.warn('SpeechSynthesis error:', e);
      elements.audioFeedbackStatus.innerHTML = '<i class="fa-solid fa-volume-xmark"></i> Audio muted';
    };

    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.warn('Speech synthesis failed:', err);
  }
}

// ============================================================================
// SPEECH RECOGNITION (BROWSER WEB SPEECH API)
// ============================================================================

function initSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    console.warn('SpeechRecognition API not supported in this browser. Voice chips will be used for testing.');
    elements.voiceInstruction.textContent = 'Voice dictation fallback: Tap any 1-Tap command chip';
    return;
  }

  try {
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-IN'; // Optimized for Indian accent and Hinglish terms

    recognition.onstart = () => {
      state.isListening = true;
      elements.micWrapper.classList.add('listening');
      elements.liveBox.style.display = 'block';
      elements.liveText.textContent = 'Listening to your voice...';
      elements.voiceInstruction.textContent = 'Listening... Speak clearly';
      triggerHaptic(40);
    };

    recognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      const display = finalTranscript || interimTranscript;
      if (display) {
        elements.liveText.textContent = `"${display}"`;
      }

      if (finalTranscript) {
        processSpokenTranscript(finalTranscript);
      }
    };

    recognition.onerror = (event) => {
      console.warn('Speech recognition error:', event.error);
      stopListening();

      if (event.error === 'not-allowed') {
        showToast('Microphone access denied. Please use the quick-test chips.');
      } else if (event.error !== 'no-speech') {
        showToast(`Mic notice: ${event.error}. You can use voice chips.`);
      }
    };

    recognition.onend = () => {
      stopListening();
    };

    state.recognition = recognition;
  } catch (e) {
    console.error('Failed to initialize SpeechRecognition:', e);
  }
}

function startListening() {
  if (state.recognition && !state.isListening) {
    try {
      state.recognition.start();
    } catch (err) {
      console.warn('Recognition start error:', err);
    }
  } else if (!state.recognition) {
    // Browser doesn't support Web Speech API - trigger sample prompt
    showToast('Dictation not supported in browser. Simulating sample voice command...');
    processSpokenTranscript('Log 1,200 rupees AC gas refill for Sharma ji, pending');
  }
}

function stopListening() {
  state.isListening = false;
  elements.micWrapper.classList.remove('listening');
  elements.voiceInstruction.textContent = 'Tap microphone & speak in Hindi / English / Hinglish';
  setTimeout(() => {
    elements.liveBox.style.display = 'none';
  }, 1200);
}

// ============================================================================
// VOICE COMMAND PROCESSING & NLP INTEGRATION
// ============================================================================

async function processSpokenTranscript(transcript) {
  if (!transcript || !transcript.trim()) return;

  elements.liveText.textContent = `Processing: "${transcript}"...`;

  try {
    const response = await fetch('/api/parse-voice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript,
        noisyStreetMode: state.noisyStreetMode
      })
    });

    if (!response.ok) {
      throw new Error('Failed to parse voice command');
    }

    const parsed = await response.json();
    handleParsedVoiceResult(parsed);
  } catch (err) {
    console.error('Error parsing voice transcript:', err);
    showToast('Error processing voice. Please try again.');
  }
}

/**
 * Handles the structured output from backend parser.
 */
function handleParsedVoiceResult(parsed) {
  triggerHaptic(50);

  // Case 1: Ambiguity detected (e.g., Street Noise 1200 vs 1500)
  if (parsed.ambiguous && parsed.clarificationOptions && parsed.clarificationOptions.length > 0) {
    state.pendingVoiceData = parsed;
    openAmbiguityModal(parsed);
    speakFeedback(parsed.clarificationQuestion || 'Did you say 1,200 or 1,500 rupees?');
    return;
  }

  // Case 2: Intent is MARK_PAID for an existing customer
  if (parsed.intent === 'MARK_PAID') {
    if (parsed.matchedEntryId) {
      // Direct 1-tap update for existing customer
      markEntryPaid(parsed.matchedEntryId, parsed.customerName);
      if (parsed.audioResponse) {
        speakFeedback(parsed.audioResponse);
      }
    } else {
      showToast(`No pending bill found for "${parsed.customerName}".`);
      speakFeedback(`No pending bill found for ${parsed.customerName}.`);
    }
    return;
  }

  // Case 3: Standard LOG_JOB -> Open Confirmation Modal
  state.pendingVoiceData = parsed;
  openConfirmationModal(parsed);

  if (parsed.audioResponse) {
    speakFeedback(parsed.audioResponse);
  }
}

// ============================================================================
// MODAL HANDLERS
// ============================================================================

function openConfirmationModal(data) {
  elements.detectedTranscriptDisplay.textContent = `"${data.rawTranscript || 'Spoken input'}"`;
  elements.formCustomerName.value = data.customerName || '';
  elements.formServiceType.value = data.serviceType || 'General Service';
  elements.formAmount.value = data.amount || '';
  elements.formStatus.value = data.status || 'pending';
  elements.formPhone.value = data.phone || '+91 98765 43210';

  elements.confirmModal.style.display = 'flex';
}

function closeConfirmationModal() {
  elements.confirmModal.style.display = 'none';
  state.pendingVoiceData = null;
}

function openAmbiguityModal(data) {
  elements.ambiguityQuestion.innerHTML = `Did you say <strong>₹${data.clarificationOptions[0].toLocaleString('en-IN')}</strong> or <strong>₹${data.clarificationOptions[1].toLocaleString('en-IN')}</strong>?`;

  elements.ambiguityOptionsContainer.innerHTML = '';
  data.clarificationOptions.forEach((optionAmt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'clarify-chip-btn';
    btn.innerHTML = `<i class="fa-solid fa-indian-rupee-sign"></i> ${optionAmt.toLocaleString('en-IN')}`;
    btn.onclick = () => selectAmbiguityOption(optionAmt);
    elements.ambiguityOptionsContainer.appendChild(btn);
  });

  elements.manualClarifyInput.value = '';
  elements.ambiguityModal.style.display = 'flex';
}

function closeAmbiguityModal() {
  elements.ambiguityModal.style.display = 'none';
}

function selectAmbiguityOption(selectedAmount) {
  closeAmbiguityModal();
  if (state.pendingVoiceData) {
    state.pendingVoiceData.amount = selectedAmount;
    state.pendingVoiceData.ambiguous = false;
    openConfirmationModal(state.pendingVoiceData);
    speakFeedback(`Selected ${selectedAmount.toLocaleString('en-IN')} rupees for ${state.pendingVoiceData.customerName}.`);
  }
}

function openWhatsappModal(entry) {
  state.activeReminderEntry = entry;

  const upiLink = `upi://pay?pa=technician@upi&pn=HisabVoice&am=${entry.amount}&cu=INR`;
  const message = `Namaste ${entry.customerName}, this is a gentle reminder regarding ₹${entry.amount.toLocaleString('en-IN')} due for ${entry.serviceType}. Kindly clear via UPI when convenient: ${upiLink} - Thank you!`;

  elements.whatsappMessageContent.textContent = message;
  elements.upiLinkText.textContent = upiLink;

  // Clean phone number for wa.me URL
  const cleanPhone = (entry.phone || '').replace(/[^0-9]/g, '');
  const encodedText = encodeURIComponent(message);
  elements.openWhatsAppBtn.href = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodedText}` : `https://wa.me/?text=${encodedText}`;

  elements.whatsappModal.style.display = 'flex';
}

function closeWhatsappModal() {
  elements.whatsappModal.style.display = 'none';
  state.activeReminderEntry = null;
}

// ============================================================================
// DATA & API OPERATIONS
// ============================================================================

async function fetchLedger() {
  try {
    const res = await fetch('/api/ledger');
    if (!res.ok) throw new Error('Failed to load ledger');

    const data = await res.json();
    state.entries = data.entries || [];
    state.summary = data.summary || { todayEarnings: 0, pendingPayments: 0, completedJobs: 0 };

    renderSummary();
    renderFeed();
  } catch (err) {
    console.error('Error fetching ledger:', err);
    elements.khataFeed.innerHTML = `
      <div class="empty-feed">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <p>Could not connect to server. Please check your network.</p>
      </div>`;
  }
}

async function saveLedgerEntry(event) {
  event.preventDefault();

  const customerName = elements.formCustomerName.value.trim();
  const serviceType = elements.formServiceType.value.trim();
  const amount = parseInt(elements.formAmount.value, 10);
  const status = elements.formStatus.value;
  const phone = elements.formPhone.value.trim();

  if (!customerName || !amount) {
    showToast('Please enter both customer name and amount');
    return;
  }

  try {
    const res = await fetch('/api/ledger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName,
        serviceType,
        amount,
        status,
        phone,
        notes: 'Logged via HisabVoice voice command.'
      })
    });

    if (!res.ok) throw new Error('Failed to save entry');

    const result = await res.json();
    closeConfirmationModal();

    // Trigger success audio and toast
    showToast(`Saved ₹${amount.toLocaleString('en-IN')} for ${customerName}`);
    speakFeedback(`Saved ${amount.toLocaleString('en-IN')} rupees for ${customerName}`);
    triggerHaptic(60);

    // Refresh data
    fetchLedger();
  } catch (err) {
    console.error('Error saving entry:', err);
    showToast('Failed to save entry. Try again.');
  }
}

async function markEntryPaid(id, customerName) {
  try {
    const res = await fetch(`/api/ledger/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'paid' })
    });

    if (!res.ok) throw new Error('Failed to mark paid');

    const result = await res.json();
    showToast(`Marked ${customerName || 'Customer'} as Paid!`);
    speakFeedback(`Payment received. Marked ${customerName || 'Customer'} as paid.`);
    triggerHaptic(70);

    fetchLedger();
  } catch (err) {
    console.error('Error marking entry paid:', err);
    showToast('Could not update status. Try again.');
  }
}

// ============================================================================
// UI RENDERING
// ============================================================================

function renderSummary() {
  const formatINR = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

  elements.todayEarnings.textContent = formatINR(state.summary.todayEarnings);
  elements.pendingPayments.textContent = formatINR(state.summary.pendingPayments);
  elements.completedJobs.textContent = (state.summary.completedJobs || 0).toString();

  // Counts for tabs
  const allCount = state.entries.length;
  const pendingCount = state.entries.filter(e => e.status === 'pending').length;
  const paidCount = state.entries.filter(e => e.status === 'paid').length;

  elements.totalEntriesCount.textContent = `${allCount} records`;
  elements.allCount.textContent = allCount;
  elements.pendingCount.textContent = pendingCount;
  elements.paidCount.textContent = paidCount;
}

function renderFeed() {
  const filter = state.currentFilter;
  const filteredEntries = state.entries.filter(entry => {
    if (filter === 'all') return true;
    return entry.status === filter;
  });

  if (filteredEntries.length === 0) {
    elements.khataFeed.innerHTML = `
      <div class="empty-feed">
        <i class="fa-solid fa-receipt"></i>
        <p>No ${filter !== 'all' ? filter : ''} records in khata yet.</p>
        <span style="font-size: 0.75rem; margin-top: 4px; display: block;">Tap the mic button below to log your first job!</span>
      </div>`;
    return;
  }

  elements.khataFeed.innerHTML = filteredEntries.map(entry => {
    const isPending = entry.status === 'pending';
    const formattedAmount = '₹' + Number(entry.amount).toLocaleString('en-IN');
    const displayDate = formatEntryDate(entry.createdAt);

    return `
      <article class="feed-card status-${entry.status}" data-id="${entry.id}">
        <div class="card-top-row">
          <div class="card-customer-group">
            <h3>${escapeHtml(entry.customerName)}</h3>
            <span class="card-phone"><i class="fa-brands fa-whatsapp"></i> ${escapeHtml(entry.phone || '+91 98765 00000')}</span>
          </div>
          <div class="card-amount-badge">${formattedAmount}</div>
        </div>

        <div class="card-service">
          <i class="fa-solid fa-wrench"></i>
          <span>${escapeHtml(entry.serviceType)}</span>
        </div>

        <div class="card-meta-row">
          <span class="card-timestamp"><i class="fa-regular fa-clock"></i> ${displayDate}</span>
          <span class="status-tag tag-${entry.status}">
            <i class="fa-solid ${isPending ? 'fa-hourglass-half' : 'fa-check'}"></i>
            ${isPending ? 'Pending' : 'Paid'}
          </span>
        </div>

        ${isPending ? `
          <div class="card-actions">
            <button class="action-btn btn-mark-paid" onclick="window.hisabApp.markPaid('${entry.id}', '${escapeHtml(entry.customerName)}')">
              <i class="fa-solid fa-check"></i> Mark Paid
            </button>
            <button class="action-btn btn-reminder-wa" onclick="window.hisabApp.openWhatsAppReminder('${entry.id}')">
              <i class="fa-brands fa-whatsapp"></i> WhatsApp Reminder
            </button>
          </div>
        ` : ''}
      </article>
    `;
  }).join('');
}

function formatEntryDate(isoStr) {
  if (!isoStr) return 'Just now';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return 'Recently';

  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();

  const timeStr = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  if (isToday) {
    return `Today, ${timeStr}`;
  }

  const dateStr = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return `${dateStr}, ${timeStr}`;
}

// ============================================================================
// EVENT LISTENERS & HELPERS
// ============================================================================

function initEventListeners() {
  // Mic Button Click
  elements.micBtn.addEventListener('click', () => {
    if (state.isListening) {
      if (state.recognition) state.recognition.stop();
      stopListening();
    } else {
      startListening();
    }
  });

  // Noisy Street Mode Toggle
  elements.noisyStreetToggle.addEventListener('change', (e) => {
    state.noisyStreetMode = e.target.checked;
    triggerHaptic(30);
    if (state.noisyStreetMode) {
      showToast('Noisy Street Mode ON: Ambiguous amounts will ask clarification');
      speakFeedback('Noisy street mode enabled.');
    } else {
      showToast('Noisy Street Mode OFF: Normal dictation');
    }
  });

  // Voice Chips Clicks
  elements.voiceChips.forEach(chip => {
    chip.addEventListener('click', () => {
      const command = chip.getAttribute('data-cmd');
      if (command) {
        elements.liveBox.style.display = 'block';
        elements.liveText.textContent = `"${command}"`;
        processSpokenTranscript(command);
      }
    });
  });

  // Filter Tabs Click
  elements.filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      elements.filterTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.currentFilter = tab.getAttribute('data-filter') || 'all';
      renderFeed();
      triggerHaptic(20);
    });
  });

  // Confirmation Form Submit
  elements.confirmForm.addEventListener('submit', saveLedgerEntry);
  elements.closeConfirmBtn.addEventListener('click', closeConfirmationModal);
  elements.cancelConfirmBtn.addEventListener('click', closeConfirmationModal);

  // Ambiguity Modal Close & Fallback
  elements.closeAmbiguityBtn.addEventListener('click', closeAmbiguityModal);
  elements.confirmManualClarifyBtn.addEventListener('click', () => {
    const val = parseInt(elements.manualClarifyInput.value, 10);
    if (val && val > 0) {
      selectAmbiguityOption(val);
    } else {
      showToast('Please enter a valid amount');
    }
  });

  // WhatsApp Modal Close & Copy
  elements.closeWhatsappBtn.addEventListener('click', closeWhatsappModal);
  elements.copyReminderBtn.addEventListener('click', () => {
    const textToCopy = elements.whatsappMessageContent.textContent;
    navigator.clipboard.writeText(textToCopy).then(() => {
      showToast('Reminder & UPI link copied to clipboard!');
      triggerHaptic(40);
    }).catch(() => {
      showToast('Failed to copy. Please select and copy manually.');
    });
  });

  // Close modals on clicking overlay backdrop
  [elements.confirmModal, elements.ambiguityModal, elements.whatsappModal].forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.style.display = 'none';
      }
    });
  });
}

function showToast(msg) {
  elements.toastMessage.textContent = msg;
  elements.toast.classList.add('show');
  setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 3200);
}

function triggerHaptic(duration = 40) {
  if ('vibrate' in navigator) {
    try {
      navigator.vibrate(duration);
    } catch (e) {
      // Ignored
    }
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Global interface for onclick actions in rendered cards
window.hisabApp = {
  markPaid: (id, name) => markEntryPaid(id, name),
  openWhatsAppReminder: (id) => {
    const entry = state.entries.find(e => e.id === id);
    if (entry) {
      openWhatsappModal(entry);
    }
  }
};
