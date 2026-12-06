/**
 * Accountify AI — Smart Question Scanner Controller (Phase 3)
 * Strict 8-Step Workflow:
 * 1. Validate & preview JPG/JPEG/PNG upload or camera capture
 * 2. Upload securely to `ai-question-scanner` with progress tracking
 * 3. Display extracted OCR text in editable textarea
 * 4. Require explicit student confirmation before calling `ai-accounting-solver`
 * Never automatically solves an unconfirmed extraction.
 */

import {
  invokeAiEdgeFunction,
  validateAndReadScannerImage,
  formatFileSize
} from './ai-service.js';

(function () {
  if (!window.AccountifyUI || !window.AccountifyAiRenderer) return;

  const { escapeHtml, initAppShell } = window.AccountifyUI;
  const renderer = window.AccountifyAiRenderer;
  const i18n = window.AccountifyI18n;

  let currentLanguage = (i18n && i18n.getLanguage()) || 'en';
  let selectedImage = null; // { fileName, mimeType, byteLength, dataUrl, base64 }
  let cameraStream = null;
  let isBusy = false;
  let lastSolution = null;

  const fileInput = document.getElementById('scannerFileInput');
  const mobileCameraInput = document.getElementById('scannerMobileCameraInput');
  const dropzone = document.getElementById('scannerDropzone');
  const browseBtn = document.getElementById('scannerBrowseBtn');
  const liveCamBtn = document.getElementById('scannerLiveCamBtn');
  const mobileCamBtn = document.getElementById('scannerMobileCamBtn');
  const validationBanner = document.getElementById('scannerValidationBanner');

  const cameraBox = document.getElementById('scannerCameraBox');
  const videoEl = document.getElementById('scannerVideoEl');
  const captureFrameBtn = document.getElementById('scannerCaptureFrameBtn');
  const closeCamBtn = document.getElementById('scannerCloseCamBtn');

  const previewCard = document.getElementById('scannerPreviewCard');
  const previewImg = document.getElementById('scannerPreviewImg');
  const fileNameEl = document.getElementById('scannerFileName');
  const fileMetaEl = document.getElementById('scannerFileMeta');
  const removeBtn = document.getElementById('scannerRemoveBtn');
  const extractBtn = document.getElementById('scannerExtractBtn');

  const progressWrap = document.getElementById('scannerProgressWrap');
  const progressLabel = document.getElementById('scannerProgressLabel');
  const progressPct = document.getElementById('scannerProgressPct');
  const progressFill = document.getElementById('scannerProgressFill');

  const confirmPanel = document.getElementById('scannerConfirmPanel');
  const confidenceBadge = document.getElementById('scannerConfidenceBadge');
  const warningsBox = document.getElementById('scannerWarningsBox');
  const categorySelect = document.getElementById('scannerCategorySelect');
  const extractedInput = document.getElementById('scannerExtractedInput');
  const confirmCheckbox = document.getElementById('scannerConfirmCheckbox');
  const solveConfirmedBtn = document.getElementById('scannerSolveConfirmedBtn');

  const resultArea = document.getElementById('scannerResultArea');
  const followupLink = document.getElementById('scannerFollowupLink');
  const langButtons = document.querySelectorAll('[data-scanner-lang]');

  const stepEls = [
    document.getElementById('scanStep1'),
    document.getElementById('scanStep2'),
    document.getElementById('scanStep3'),
    document.getElementById('scanStep4')
  ];

  function setActiveStep(stepNum) {
    stepEls.forEach((el, idx) => {
      if (!el) return;
      const n = idx + 1;
      el.classList.toggle('done', n < stepNum);
      el.classList.toggle('active', n === stepNum);
    });
  }

  function showValidationMessage(type, msg) {
    if (!validationBanner) return;
    if (!msg) {
      validationBanner.className = 'form-feedback';
      validationBanner.textContent = '';
      return;
    }
    validationBanner.className = `form-feedback visible ${type}`;
    validationBanner.textContent = msg;
  }

  function setProgress(visible, pct = 0, label = '') {
    if (!progressWrap) return;
    progressWrap.classList.toggle('hidden', !visible);
    if (progressFill) progressFill.style.width = `${pct}%`;
    if (progressPct) progressPct.textContent = `${pct}%`;
    if (progressLabel && label) progressLabel.textContent = label;
  }

  function stopCameraStream() {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      cameraStream = null;
    }
    if (videoEl) videoEl.srcObject = null;
    if (cameraBox) cameraBox.classList.add('hidden');
  }

  function updateSolveButtonState() {
    if (!solveConfirmedBtn || !confirmCheckbox || !extractedInput) return;
    const ready =
      !isBusy &&
      confirmCheckbox.checked &&
      extractedInput.value.trim().length >= 4;
    solveConfirmedBtn.disabled = !ready;
  }

  function resetExtractionPanel() {
    if (confirmPanel) confirmPanel.classList.add('hidden');
    if (extractedInput) extractedInput.value = '';
    if (confirmCheckbox) confirmCheckbox.checked = false;
    if (warningsBox) {
      warningsBox.classList.add('hidden');
      warningsBox.innerHTML = '';
    }
    updateSolveButtonState();
  }

  function clearSelectedImage() {
    selectedImage = null;
    if (fileInput) fileInput.value = '';
    if (mobileCameraInput) mobileCameraInput.value = '';
    if (previewImg) previewImg.removeAttribute('src');
    if (previewCard) previewCard.classList.add('hidden');
    setProgress(false);
    resetExtractionPanel();
    setActiveStep(1);
    showValidationMessage('', '');
  }

  async function handleImageFile(file) {
    showValidationMessage('', '');
    const res = await validateAndReadScannerImage(file);
    if (!res.ok) {
      showValidationMessage('error', res.message);
      return;
    }

    selectedImage = res;
    if (previewImg) previewImg.src = res.dataUrl;
    if (fileNameEl) fileNameEl.textContent = res.fileName;
    if (fileMetaEl) fileMetaEl.textContent = `${res.mimeType} • ${formatFileSize(res.byteLength)}`;
    if (previewCard) previewCard.classList.remove('hidden');

    resetExtractionPanel();
    setActiveStep(2);
  }

  async function runOcrExtraction() {
    if (!selectedImage || isBusy) return;
    showValidationMessage('', '');
    resetExtractionPanel();
    isBusy = true;
    if (extractBtn) extractBtn.disabled = true;

    setActiveStep(2);
    setProgress(true, 25, 'Validating & encrypting image payload...');

    const progressTimer = setTimeout(() => {
      setProgress(true, 65, 'Gemini Vision is reading question text & tables...');
    }, 550);

    const res = await invokeAiEdgeFunction('ai-question-scanner', {
      imageBase64: selectedImage.base64,
      mimeType: selectedImage.mimeType,
      fileName: selectedImage.fileName,
      language: currentLanguage
    });

    clearTimeout(progressTimer);
    isBusy = false;
    if (extractBtn) extractBtn.disabled = false;

    if (!res.ok) {
      setProgress(false);
      resultArea.innerHTML = renderer.renderAiErrorCard(res, 'retryScanBtn');
      const retry = document.getElementById('retryScanBtn');
      if (retry) retry.addEventListener('click', runOcrExtraction);
      return;
    }

    setProgress(true, 100, 'Text extracted. Review and confirm below before solving.');
    setTimeout(() => setProgress(false), 1200);

    const ext = res.extraction || {};
    const combinedText = [ext.extractedText, ext.detectedTablesMarkdown].filter(Boolean).join('\n\n');

    if (confirmPanel) confirmPanel.classList.remove('hidden');
    if (extractedInput) extractedInput.value = combinedText;
    if (confirmCheckbox) confirmCheckbox.checked = false;

    if (confidenceBadge) {
      const conf = String(ext.confidence || 'medium').toUpperCase();
      confidenceBadge.textContent = `OCR Confidence: ${conf}`;
      confidenceBadge.className = `badge ${conf === 'HIGH' ? 'badge-green' : conf === 'LOW' ? 'badge-amber' : 'badge-blue'}`;
    }

    if (categorySelect && ext.detectedCategory) {
      const hasOpt = Array.from(categorySelect.options).some((o) => o.value === ext.detectedCategory);
      if (hasOpt) categorySelect.value = ext.detectedCategory;
    }

    const warnings = [...(ext.legibilityWarnings || [])];
    if (ext.isAccountingContent === false) {
      warnings.unshift('The uploaded image may not contain a standard accounting question. Verify the text below carefully.');
    }

    if (warningsBox) {
      if (warnings.length) {
        warningsBox.innerHTML = `<strong>Review Notice:</strong><ul>${warnings.map((w) => `<li>• ${escapeHtml(w)}</li>`).join('')}</ul>`;
        warningsBox.classList.remove('hidden');
      } else {
        warningsBox.classList.add('hidden');
      }
    }

    setActiveStep(3);
    updateSolveButtonState();
    if (extractedInput) extractedInput.focus();
  }

  async function solveConfirmedQuestion() {
    if (isBusy || !confirmCheckbox || !confirmCheckbox.checked || !extractedInput) return;
    const confirmedText = extractedInput.value.trim();
    if (confirmedText.length < 4) return;

    isBusy = true;
    updateSolveButtonState();
    setActiveStep(4);

    resultArea.innerHTML = renderer.renderLoadingBubble(
      currentLanguage === 'ta'
        ? 'உறுதிசெய்யப்பட்ட வினாவிற்குத் தீர்வு உருவாக்கப்படுகிறது...'
        : 'Solving your confirmed question step by step...'
    );

    const res = await invokeAiEdgeFunction('ai-accounting-solver', {
      question: confirmedText,
      category: categorySelect ? categorySelect.value : 'Auto-Detect',
      language: currentLanguage,
      source: 'scanner',
      saveHistory: true
    });

    isBusy = false;
    updateSolveButtonState();

    if (!res.ok) {
      resultArea.innerHTML = renderer.renderAiErrorCard(res, 'retrySolveConfirmBtn');
      const retry = document.getElementById('retrySolveConfirmBtn');
      if (retry) retry.addEventListener('click', solveConfirmedQuestion);
      return;
    }

    lastSolution = res.solution;
    if (followupLink) {
      if (res.conversationId) {
        followupLink.href = `tutor.html?conversationId=${encodeURIComponent(res.conversationId)}`;
        followupLink.classList.remove('hidden');
      } else {
        followupLink.classList.add('hidden');
      }
    }

    resultArea.innerHTML = renderer.renderSolverSolutionHtml(
      res.solution,
      res.programmaticVerification,
      res.language || currentLanguage
    );

    const copyBtn = resultArea.querySelector('[data-copy-solver]');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        renderer.copyTextWithFeedback(renderer.solverOutputToPlainText(lastSolution), copyBtn);
      });
    }
  }

  // Event bindings
  function syncLangButtons() {
    langButtons.forEach((b) => {
      const active = b.getAttribute('data-scanner-lang') === currentLanguage;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  }

  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentLanguage = btn.getAttribute('data-scanner-lang') === 'ta' ? 'ta' : 'en';
      if (i18n) i18n.setLanguage(currentLanguage);
      syncLangButtons();
    });
  });

  window.addEventListener('accountify:language-changed', (e) => {
    const lang = e.detail && e.detail.language;
    if (lang === 'en' || lang === 'ta') {
      currentLanguage = lang;
      syncLangButtons();
    }
  });

  if (browseBtn && fileInput) browseBtn.addEventListener('click', () => fileInput.click());
  if (mobileCamBtn && mobileCameraInput) mobileCamBtn.addEventListener('click', () => mobileCameraInput.click());

  if (dropzone && fileInput) {
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleImageFile(file);
    });
  }

  if (fileInput) {
    fileInput.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) handleImageFile(f);
    });
  }

  if (mobileCameraInput) {
    mobileCameraInput.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) handleImageFile(f);
    });
  }

  if (liveCamBtn) {
    liveCamBtn.addEventListener('click', async () => {
      showValidationMessage('', '');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showValidationMessage('info', 'Live webcam preview is not supported in this browser. Use "Device Camera Picker" or "Choose JPG / PNG" instead.');
        return;
      }
      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' }
        });
        if (videoEl) videoEl.srcObject = cameraStream;
        if (cameraBox) cameraBox.classList.remove('hidden');
      } catch (_) {
        showValidationMessage('error', 'Camera permission denied or camera unavailable. Upload a JPG/PNG photo instead.');
      }
    });
  }

  if (closeCamBtn) {
    closeCamBtn.addEventListener('click', stopCameraStream);
  }

  if (captureFrameBtn && videoEl) {
    captureFrameBtn.addEventListener('click', () => {
      const width = videoEl.videoWidth || 1280;
      const height = videoEl.videoHeight || 720;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoEl, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          stopCameraStream();
          if (!blob) {
            showValidationMessage('error', 'Could not capture photo from camera.');
            return;
          }
          const capturedFile = new File([blob], `camera-question-${Date.now()}.jpg`, {
            type: 'image/jpeg'
          });
          handleImageFile(capturedFile);
        },
        'image/jpeg',
        0.92
      );
    });
  }

  if (removeBtn) removeBtn.addEventListener('click', clearSelectedImage);
  if (extractBtn) extractBtn.addEventListener('click', runOcrExtraction);
  if (confirmCheckbox) confirmCheckbox.addEventListener('change', updateSolveButtonState);
  if (extractedInput) extractedInput.addEventListener('input', updateSolveButtonState);
  if (solveConfirmedBtn) solveConfirmedBtn.addEventListener('click', solveConfirmedQuestion);

  window.addEventListener('beforeunload', stopCameraStream);

  function initScannerPage(authContext) {
    if (!authContext || !authContext.user) return;
    const title = i18n ? i18n.t('page.scanner.title', 'Smart Question Scanner') : 'Smart Question Scanner';
    const sub = i18n
      ? i18n.t('page.scanner.sub', 'Upload or capture a question image, review OCR text, confirm, and solve')
      : 'Upload or capture a question image, review OCR text, confirm, and solve';
    initAppShell('question-scanner', title, sub);

    currentLanguage = (i18n && i18n.getLanguage()) || 'en';
    syncLangButtons();
    setActiveStep(1);
  }

  if (window.AccountifyAuthContext) {
    initScannerPage(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => initScannerPage(e.detail), { once: true });
  }
})();
