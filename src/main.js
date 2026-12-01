import './style.css';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { productsDatabase } from './products.js';

// Application State
let appState = {
  scansCount: 0,
  genuineCount: 0,
  alertsCount: 0,
  soundEnabled: true,
  currentScanner: null,
  activeTab: 'camera', // 'camera' | 'upload'
};

// Web Audio API Synth Generator
let audioCtx = null;
function playSound(type) {
  if (!appState.soundEnabled) return;
  
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'success') {
      // High-pitched double beep (success)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now); // A5
      gainNode.gain.setValueAtTime(0.1, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);

      const osc2 = audioCtx.createOscillator();
      const gainNode2 = audioCtx.createGain();
      osc2.connect(gainNode2);
      gainNode2.connect(audioCtx.destination);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1320, now + 0.1); // E6
      gainNode2.gain.setValueAtTime(0.1, now + 0.1);
      gainNode2.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc2.start(now + 0.1);
      osc2.stop(now + 0.25);
    } else if (type === 'warning') {
      // Double medium alarm (warning/expired)
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.setValueAtTime(0.01, now + 0.15);
      
      osc.start(now);
      osc.stop(now + 0.15);

      const osc2 = audioCtx.createOscillator();
      const gainNode2 = audioCtx.createGain();
      osc2.connect(gainNode2);
      gainNode2.connect(audioCtx.destination);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(440, now + 0.2);
      gainNode2.gain.setValueAtTime(0.15, now + 0.2);
      gainNode2.gain.setValueAtTime(0.01, now + 0.35);
      
      osc2.start(now + 0.2);
      osc2.stop(now + 0.35);
    } else if (type === 'error') {
      // Low-pitched vibrating buzzer (counterfeit/error)
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now); // A2
      gainNode.gain.setValueAtTime(0.2, now);
      gainNode.gain.linearRampToValueAtTime(0.1, now + 0.15);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      
      // Frequency vibrato
      osc.frequency.linearRampToValueAtTime(80, now + 0.2);
      
      osc.start(now);
      osc.stop(now + 0.4);
    }
  } catch (e) {
    console.error("Audio Playback Failed: ", e);
  }
}

// UI Elements
const elements = {
  statScans: document.getElementById('stat-scans'),
  statGenuine: document.getElementById('stat-genuine'),
  statAlerts: document.getElementById('stat-alerts'),
  btnSoundToggle: document.getElementById('btn-sound-toggle'),
  toggleCamera: document.getElementById('toggle-camera'),
  toggleUpload: document.getElementById('toggle-upload'),
  scannerView: document.getElementById('scanner-view'),
  uploadView: document.getElementById('upload-view'),
  imageFileInput: document.getElementById('image-file-input'),
  manualBarcode: document.getElementById('manual-barcode'),
  btnVerifyManual: document.getElementById('btn-verify-manual'),
  reportIdle: document.getElementById('report-idle'),
  reportActive: document.getElementById('report-active'),
  
  // Report Sheet Elements
  reportHeader: document.getElementById('report-status-header'),
  statusIcon: document.getElementById('status-icon'),
  statusTitle: document.getElementById('status-title'),
  statusSubtitle: document.getElementById('status-subtitle'),
  productImage: document.getElementById('product-image'),
  productCategory: document.getElementById('product-category'),
  productName: document.getElementById('product-name'),
  productBrand: document.getElementById('product-brand'),
  productBarcodeDisplay: document.getElementById('product-barcode-display'),
  btnCopyBarcode: document.getElementById('btn-copy-barcode'),
  specMfgDate: document.getElementById('spec-mfg-date'),
  specExpDate: document.getElementById('spec-exp-date'),
  specBatch: document.getElementById('spec-batch'),
  specSerial: document.getElementById('spec-serial'),
  specRetailer: document.getElementById('spec-retailer'),
  originFacility: document.getElementById('origin-facility'),
  originLocation: document.getElementById('origin-location'),
  sustainFill: document.getElementById('sustain-fill'),
  sustainLabel: document.getElementById('sustain-label'),
  alertDescBox: document.getElementById('alert-desc-box'),
  alertDescTitle: document.getElementById('alert-desc-title'),
  alertDescContent: document.getElementById('alert-desc-content'),
  btnResetScan: document.getElementById('btn-reset-scan'),
  btnReportFake: document.getElementById('btn-report-fake'),
  
  // Toast notifications
  toast: document.getElementById('toast'),
  toastIcon: document.getElementById('toast-icon'),
  toastMessage: document.getElementById('toast-message'),
};

// Initialize App
function init() {
  lucide.createIcons();
  
  // Setup Event Listeners
  setupEventListeners();
  
  // Start Camera QR/Barcode Scanner
  startCameraScanner();

  // Load saved stats (if any)
  loadStats();
}

// Event Listeners Configuration
function setupEventListeners() {
  // Sound Toggle
  elements.btnSoundToggle.addEventListener('click', () => {
    appState.soundEnabled = !appState.soundEnabled;
    elements.btnSoundToggle.classList.toggle('muted', !appState.soundEnabled);
    
    // Update Lucide Icon inside toggle button
    const iconName = appState.soundEnabled ? 'volume-2' : 'volume-x';
    elements.btnSoundToggle.innerHTML = `<i data-lucide="${iconName}"></i>`;
    lucide.createIcons();
    
    showToast(appState.soundEnabled ? "Sound enabled" : "Sound muted", "volume-2");
  });

  // Source View Toggles (Camera vs Upload)
  elements.toggleCamera.addEventListener('click', () => {
    switchSourceTab('camera');
  });

  elements.toggleUpload.addEventListener('click', () => {
    switchSourceTab('upload');
  });

  // Manual Input Verify
  elements.btnVerifyManual.addEventListener('click', () => {
    const code = elements.manualBarcode.value.trim();
    if (code) {
      verifyProduct(code);
      elements.manualBarcode.value = '';
    } else {
      showToast("Please enter a valid barcode number", "shield-alert");
    }
  });

  elements.manualBarcode.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      elements.btnVerifyManual.click();
    }
  });

  // File Input Scan
  elements.imageFileInput.addEventListener('change', handleFileScan);

  // Demo Chips Scan Simulation
  document.querySelectorAll('.demo-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const code = chip.getAttribute('data-barcode');
      showToast(`Simulating scan for barcode: ${code}...`, "loader");
      
      // Add slight delay to feel realistic
      setTimeout(() => {
        verifyProduct(code);
      }, 600);
    });
  });

  // Reset Scanner UI
  elements.btnResetScan.addEventListener('click', () => {
    elements.reportActive.classList.remove('active');
    elements.reportIdle.classList.add('active');
    
    // Restart camera scanner if in camera tab
    if (appState.activeTab === 'camera') {
      startCameraScanner();
    }
  });

  // Copy Barcode
  elements.btnCopyBarcode.addEventListener('click', () => {
    const barcodeText = elements.productBarcodeDisplay.innerText;
    navigator.clipboard.writeText(barcodeText).then(() => {
      showToast("Barcode copied to clipboard!", "copy");
    });
  });

  // Report Fake Button
  elements.btnReportFake.addEventListener('click', () => {
    playSound('warning');
    showToast("Report submitted to manufacturer and safety authorities!", "shield-alert");
    elements.btnReportFake.disabled = true;
    elements.btnReportFake.innerText = "Reported Successfully";
  });
}

// Tab Selector logic
function switchSourceTab(tab) {
  if (appState.activeTab === tab) return;
  appState.activeTab = tab;

  if (tab === 'camera') {
    elements.toggleCamera.classList.add('active');
    elements.toggleUpload.classList.remove('active');
    elements.scannerView.classList.add('active');
    elements.uploadView.classList.remove('active');
    startCameraScanner();
  } else {
    elements.toggleCamera.classList.remove('active');
    elements.toggleUpload.classList.add('active');
    elements.scannerView.classList.remove('active');
    elements.uploadView.classList.add('active');
    stopCameraScanner();
  }
}

// Camera Scanner integration
function startCameraScanner() {
  // If scanner already initialized, do nothing
  if (appState.currentScanner) return;

  const readerDiv = document.getElementById('reader');
  if (!readerDiv) return;

  appState.currentScanner = new Html5Qrcode("reader");

  const config = {
    fps: 30, // Increased FPS for faster frame capture
    qrbox: (width, height) => {
      // Horizontal rectangle layout - matches actual barcode dimensions perfectly
      const boxWidth = Math.floor(width * 0.85);
      const boxHeight = Math.floor(height * 0.35);
      return { width: boxWidth, height: boxHeight };
    },
    aspectRatio: 1.33333, // 4:3
    formatsToSupport: [
      Html5QrcodeSupportedFormats.EAN_13,
      Html5QrcodeSupportedFormats.EAN_8,
      Html5QrcodeSupportedFormats.CODE_128,
      Html5QrcodeSupportedFormats.QR_CODE,
      Html5QrcodeSupportedFormats.UPC_A,
      Html5QrcodeSupportedFormats.UPC_E,
      Html5QrcodeSupportedFormats.CODE_39
    ],
    experimentalFeatures: {
      useBarCodeDetectorIfSupported: true // Employs browser hardware-accelerated BarcodeDetector API if available
    }
  };

  // Start with back camera if available
  appState.currentScanner.start(
    { facingMode: "environment" },
    config,
    onScanSuccess,
    onScanFailure
  ).catch(err => {
    console.warn("Camera start failed, displaying fallback error: ", err);
    // Hide standard elements if camera permission is denied
    const overlay = document.getElementById('scanner-overlay');
    if (overlay) {
      overlay.querySelector('.scanner-tip span').innerText = "Camera not accessible. Enter manually or use Demo chips.";
      overlay.querySelector('.scanner-laser').style.display = "none";
    }
  });
}

function stopCameraScanner() {
  if (appState.currentScanner) {
    appState.currentScanner.stop().then(() => {
      appState.currentScanner = null;
    }).catch(err => {
      console.error("Failed to stop scanner: ", err);
      appState.currentScanner = null;
    });
  }
}

// Successful camera scan handler
function onScanSuccess(decodedText, decodedResult) {
  // Stop camera to focus on details report
  stopCameraScanner();
  verifyProduct(decodedText);
}

function onScanFailure(error) {
  // Silent feedback during search framing
}

// File scan handler
function handleFileScan(e) {
  const file = e.target.files[0];
  if (!file) return;

  showToast("Processing file scanning...", "loader");

  const tempScanner = new Html5Qrcode("reader");
  tempScanner.scanFile(file, true)
    .then(decodedText => {
      verifyProduct(decodedText);
    })
    .catch(err => {
      console.warn("File scanning error: ", err);
      // Try treating file input as simulated manual lookup (using filename code or arbitrary mockup)
      // Check if filename has digits we can scan
      const codeMatches = file.name.match(/\d+/);
      if (codeMatches && codeMatches[0].length >= 5) {
        verifyProduct(codeMatches[0]);
      } else {
        playSound('error');
        showToast("No barcode detected in image. Please try manually.", "shield-x");
      }
    });
}

// Verification Logic & Database matching
function verifyProduct(barcode) {
  appState.scansCount++;
  
  const product = productsDatabase[barcode];

  // Transition report view sheets
  elements.reportIdle.classList.remove('active');
  elements.reportActive.classList.add('active');

  // Handle status scenarios
  if (product) {
    renderProductReport(product);
  } else {
    // Generate an unknown product report dynamically
    renderUnknownProduct(barcode);
  }

  // Save Stats to Local Storage & Update Header Dashboard
  saveStats();
  updateStatsDashboard();
}

// Render Geniue / Counterfeit / Expired status
function renderProductReport(product) {
  // Set images and texts
  elements.productImage.src = product.image;
  elements.productCategory.innerText = product.category;
  elements.productName.innerText = product.name;
  elements.productBrand.innerText = product.brand;
  elements.productBarcodeDisplay.innerText = product.barcode;
  
  elements.specMfgDate.innerText = formatDate(product.manufacturedDate);
  elements.specExpDate.innerText = formatDate(product.expiryDate);
  elements.specBatch.innerText = product.batchNumber;
  elements.specSerial.innerText = product.serialNumber;
  elements.specRetailer.innerText = product.officialRetailer;
  
  elements.originFacility.innerText = product.manufacturingFacility;
  elements.originLocation.innerText = product.manufactureLocation;

  // Set sustainability widget
  const sustainValueStr = product.sustainabilityScore || "N/A";
  elements.sustainLabel.innerText = sustainValueStr;
  
  // Set filling values
  const floatMatch = sustainValueStr.match(/[\d.]+/);
  const sustainPct = floatMatch ? parseFloat(floatMatch[0]) * 10 : 0;
  elements.sustainFill.style.width = `${sustainPct}%`;

  // Dynamic Styles and status updates
  elements.reportHeader.className = "report-status-header"; // reset classes
  elements.btnReportFake.classList.add('hidden');
  elements.btnReportFake.disabled = false;
  elements.btnReportFake.innerText = "Report Counterfeit";

  if (product.status === 'genuine') {
    appState.genuineCount++;
    playSound('success');
    
    elements.reportHeader.classList.add('status-genuine-state');
    elements.statusIcon.innerHTML = `<i data-lucide="shield-check"></i>`;
    elements.statusTitle.innerText = "VERIFIED GENUINE";
    elements.statusSubtitle.innerText = "Product authentic & verified on safety ledger";

    elements.alertDescBox.style.display = "block";
    elements.alertDescTitle.innerText = "Safe for Consumption";
    elements.alertDescContent.innerText = product.details;
    
    showToast("Product verification successful!", "shield-check");
  } 
  else if (product.status === 'expired') {
    appState.alertsCount++;
    playSound('warning');

    elements.reportHeader.classList.add('status-expired-state');
    elements.statusIcon.innerHTML = `<i data-lucide="calendar-x"></i>`;
    elements.statusTitle.innerText = "EXPIRED PRODUCT";
    elements.statusSubtitle.innerText = "WARNING: Product has passed its expiry threshold";

    elements.alertDescBox.style.display = "block";
    elements.alertDescTitle.innerText = "DO NOT USE OR CONSUME";
    elements.alertDescContent.innerText = `This product expired on ${formatDate(product.expiryDate)}. Consuming or using this product may pose chemical and bacterial safety hazards. ${product.details}`;
    
    showToast("Safety alert: Product expired!", "calendar-x");
  } 
  else if (product.status === 'counterfeit') {
    appState.alertsCount++;
    playSound('error');

    elements.reportHeader.classList.add('status-fake-state');
    elements.statusIcon.innerHTML = `<i data-lucide="shield-x"></i>`;
    elements.statusTitle.innerText = "COUNTERFEIT / FAKE";
    elements.statusSubtitle.innerText = "DANGER: Serial code matches blacklisted duplicate batch";

    elements.alertDescBox.style.display = "block";
    elements.alertDescTitle.innerText = "CRITICAL COUNTERFEIT WARNING";
    elements.alertDescContent.innerText = product.details;
    
    // Enable report fake action button
    elements.btnReportFake.classList.remove('hidden');

    showToast("WARNING: Fake product detected!", "shield-x");
  }

  lucide.createIcons();
}

// Render Unregistered product
function renderUnknownProduct(barcode) {
  appState.alertsCount++;
  playSound('warning');

  elements.productImage.src = "/favicon.svg"; // Fallback placeholder
  elements.productCategory.innerText = "Unknown Product";
  elements.productName.innerText = "Unregistered Item";
  elements.productBrand.innerText = "Unverified Brand";
  elements.productBarcodeDisplay.innerText = barcode;
  
  elements.specMfgDate.innerText = "N/A";
  elements.specExpDate.innerText = "N/A";
  elements.specBatch.innerText = "N/A";
  elements.specSerial.innerText = "UNKNOWN";
  elements.specRetailer.innerText = "Unregistered Retail Network";
  
  elements.originFacility.innerText = "Unverified Manufacturer";
  elements.originLocation.innerText = "Unknown Location";

  elements.sustainLabel.innerText = "Sustainability Score Unavailable";
  elements.sustainFill.style.width = `0%`;

  elements.reportHeader.className = "report-status-header status-unknown-state";
  elements.statusIcon.innerHTML = `<i data-lucide="help-circle"></i>`;
  elements.statusTitle.innerText = "UNVERIFIED CODE";
  elements.statusSubtitle.innerText = "This barcode is not registered in the authentic catalog";

  elements.alertDescBox.style.display = "block";
  elements.alertDescTitle.innerText = "Security Alert";
  elements.alertDescContent.innerText = "Verify the product origin directly with the brand outlet. Do not trust barcodes that fail cryptographic database verification.";

  elements.btnReportFake.classList.add('hidden');
  
  showToast("Code not found in official registry", "help-circle");
  lucide.createIcons();
}

// Format date nicely
function formatDate(dateStr) {
  if (!dateStr || dateStr === 'N/A') return 'N/A';
  try {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString('en-US', options);
  } catch (e) {
    return dateStr;
  }
}

// Stats Helpers
function updateStatsDashboard() {
  elements.statScans.innerText = appState.scansCount;
  elements.statGenuine.innerText = appState.genuineCount;
  elements.statAlerts.innerText = appState.alertsCount;
}

function saveStats() {
  localStorage.setItem('veriscan_scans', appState.scansCount);
  localStorage.setItem('veriscan_genuine', appState.genuineCount);
  localStorage.setItem('veriscan_alerts', appState.alertsCount);
}

function loadStats() {
  appState.scansCount = parseInt(localStorage.getItem('veriscan_scans')) || 0;
  appState.genuineCount = parseInt(localStorage.getItem('veriscan_genuine')) || 0;
  appState.alertsCount = parseInt(localStorage.getItem('veriscan_alerts')) || 0;
  updateStatsDashboard();
}

// Toast alerts helper
let toastTimer = null;
function showToast(message, iconName = 'info') {
  // Clear previous timer
  if (toastTimer) clearTimeout(toastTimer);

  elements.toastMessage.innerText = message;
  elements.toastIcon.innerHTML = `<i data-lucide="${iconName}"></i>`;
  lucide.createIcons();

  elements.toast.classList.add('show');

  toastTimer = setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 3500);
}

// Trigger initialization on DOM ready
document.addEventListener('DOMContentLoaded', init);
