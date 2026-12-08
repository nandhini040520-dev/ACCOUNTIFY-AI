/**
 * Accountify AI — Bilingual Language System (English & தமிழ் / Tamil)
 * Translates navigation, buttons, labels, audience categories, and instructions.
 * Persists preference locally and synchronizes with Supabase profiles when signed in.
 */

window.AccountifyI18n = (function () {
  const LANG_STORAGE_KEY = 'accountify_lang_v1';

  const TRANSLATIONS = {
    en: {
      // Brand & Global Navigation
      'brand.sub': 'Commerce Learning Platform',
      'brand.portal': 'Student Portal',
      'nav.overview': 'Overview',
      'nav.subjects': 'My Subjects',
      'nav.books': 'Books & PDFs',
      'nav.notes': 'Smart Notes',
      'nav.formulas': 'Formula Library',
      'nav.videos': 'Video Centre',
      'nav.practice': 'AI Practice',
      'nav.tests': 'Mock Tests',
      'nav.lab': 'Accounting Lab',
      'nav.tutor': 'AI Tutor',
      'nav.solver': 'Problem Solver',
      'nav.scanner': 'Question Scanner',
      'nav.detective': 'Error Detective',
      'nav.exams': 'Exam Preparation',
      'nav.exam_analytics': 'Exam Analytics',
      'nav.revision_planner': 'Revision Planner',
      'nav.profile': 'My Profile',
      'nav.pricing': 'Free & Premium',
      'nav.admin': 'Admin CMS',
      'nav.settings': 'Settings',
      'nav.logout': 'Logout',
      'nav.login': 'Login',
      'nav.get_started': 'Get Started',

      // Audiences
      'aud.all': 'All Learners',
      'aud.school': 'School (11th & 12th Std)',
      'aud.college': 'College (B.Com / BBA / B.Com CA / M.Com)',
      'aud.professional': 'Accounting Professionals',

      // Common Actions & Labels
      'btn.search': 'Search',
      'btn.bookmark': 'Bookmark',
      'btn.bookmarked': 'Bookmarked',
      'btn.download': 'Download',
      'btn.explore': 'Explore',
      'btn.calculate': 'Calculate',
      'btn.reset': 'Reset',
      'btn.load_example': 'Load Example',
      'btn.save': 'Save Changes',
      'btn.start_test': 'Start Test',
      'btn.submit_test': 'Submit Test',
      'btn.upgrade': 'Upgrade to Premium',
      'btn.mark_completed': 'Mark Completed',
      'btn.completed': 'Completed',
      'label.language': 'Language',
      'label.free': 'Free',
      'label.premium': 'Premium',
      'label.all': 'All',
      'label.loading': 'Loading...',
      'label.no_results': 'No matching items found.',

      // Page Titles & Descriptions
      'page.dashboard.title': 'Student Overview',
      'page.dashboard.sub': 'Personalized progress, streaks, and upcoming exams',
      'page.notes.title': 'Smart Notes Library',
      'page.notes.sub': 'Subject, chapter & unit notes with 2, 5, 10 & 16-mark answers',
      'page.formulas.title': 'Accounting Formula Library',
      'page.formulas.sub': 'Mathematical formulas with English & Tamil explanations and practice checks',
      'page.videos.title': 'Video Learning Centre',
      'page.videos.sub': 'Topic-wise English & Tamil accounting video lessons and playlists',
      'page.tests.title': 'Practice & Mock Tests',
      'page.tests.sub': 'Timed MCQ, True/False & Fill-in-the-Blank exams with instant evaluation',
      'page.lab.title': 'Practical Accounting Lab',
      'page.lab.sub': 'Interactive Journal, Ledger, Trial Balance, Final Accounts, BRS & Ratio calculators',
      'page.tutor.title': 'AI Accountancy Tutor',
      'page.tutor.sub': 'Bilingual college accountancy professor powered by Gemini AI',
      'page.solver.title': 'Accounting Problem Solver',
      'page.solver.sub': 'Structured 8-step solutions & tables across 12 accounting domains',
      'page.scanner.title': 'Smart Question Scanner',
      'page.scanner.sub': 'Upload or capture a question image, review OCR text, confirm, and solve',
      'page.detective.title': 'AI Error Detective',
      'page.detective.sub': 'Check calculations, Debit/Credit treatment, and journal entries',
      'page.pricing.title': 'Free & Premium Plans',
      'page.pricing.sub': 'Transparent access tiers with server-verified subscription activation',
      'page.admin.title': 'Admin Content Management',
      'page.admin.sub': 'Role-protected CMS for subjects, notes, formulas, videos, tests & access tiers',

      // Dashboard KPI Labels
      'kpi.total_subjects': 'Total Subjects',
      'kpi.completed_lessons': 'Completed Lessons',
      'kpi.saved_notes': 'Saved Bookmarks',
      'kpi.watched_videos': 'Watched Videos',
      'kpi.mock_avg': 'Avg Mock Test Score',
      'kpi.study_progress': 'Study Progress',
      'kpi.streak': 'Learning Streak',

      // Lab Tool Tabs
      'lab.journal': 'A. Journal Entry',
      'lab.ledger': 'B. Ledger',
      'lab.trial_balance': 'C. Trial Balance',
      'lab.cash_book': 'D. Cash Book',
      'lab.trading': 'E. Trading Account',
      'lab.pnl': 'F. Profit & Loss A/c',
      'lab.balance_sheet': 'G. Balance Sheet',
      'lab.brs': 'H. Bank Reconciliation (BRS)',
      'lab.depreciation': 'I. Depreciation',
      'lab.ratios': 'J. Ratio Analysis'
    },

    ta: {
      // Brand & Global Navigation
      'brand.sub': 'வணிகவியல் கற்றல் தளம்',
      'brand.portal': 'மாணவர் தளம்',
      'nav.overview': 'முகப்பு (Overview)',
      'nav.subjects': 'பாடங்கள் (Subjects)',
      'nav.books': 'நூல்கள் & PDF',
      'nav.notes': 'குறிப்புகள் (Notes)',
      'nav.formulas': 'சூத்திரங்கள் (Formulas)',
      'nav.videos': 'காணொளிகள் (Videos)',
      'nav.practice': 'AI பயிற்சி (Practice)',
      'nav.tests': 'மாதிரித் தேர்வுகள்',
      'nav.lab': 'கணக்கியல் ஆய்வகம்',
      'nav.tutor': 'AI ஆசிரியர்',
      'nav.solver': 'கணக்குத் தீர்வு',
      'nav.scanner': 'வினா ஸ்கேனர்',
      'nav.detective': 'தவறு கண்டறிவி',
      'nav.exams': 'தேர்வுத் தயாரிப்பு',
      'nav.exam_analytics': 'தேர்வு பகுப்பாய்வு',
      'nav.revision_planner': 'திருப்புதல் திட்டம்',
      'nav.profile': 'என் சுயவிவரம்',
      'nav.pricing': 'இலவசம் & பிரீமியம்',
      'nav.admin': 'நிர்வாகப் பக்கம்',
      'nav.settings': 'அமைப்புகள்',
      'nav.logout': 'வெளியேறு',
      'nav.login': 'உள்நுழை',
      'nav.get_started': 'தொடங்கு',

      // Audiences
      'aud.all': 'அனைத்து மாணவர்களும்',
      'aud.school': 'பள்ளி மாணவர்கள் (11 & 12-ஆம் வகுப்பு)',
      'aud.college': 'கல்லூரி மாணவர்கள் (B.Com / BBA / B.Com CA / M.Com)',
      'aud.professional': 'கணக்கியல் வல்லுநர்கள்',

      // Common Actions & Labels
      'btn.search': 'தேடு',
      'btn.bookmark': 'சேமி',
      'btn.bookmarked': 'சேமிக்கப்பட்டது',
      'btn.download': 'பதிவிறக்கு',
      'btn.explore': 'ஆராய்க',
      'btn.calculate': 'கணக்கிடு',
      'btn.reset': 'மீட்டமை',
      'btn.load_example': 'உதாரணம் ஏற்று',
      'btn.save': 'மாற்றங்களைச் சேமி',
      'btn.start_test': 'தேர்வைத் தொடங்கு',
      'btn.submit_test': 'தேர்வைச் சமர்ப்பி',
      'btn.upgrade': 'பிரீமியத்திற்கு மேம்படுத்து',
      'btn.mark_completed': 'முடிந்ததாகக் குறி',
      'btn.completed': 'முடிக்கப்பட்டது',
      'label.language': 'மொழி',
      'label.free': 'இலவசம்',
      'label.premium': 'பிரீமியம்',
      'label.all': 'அனைத்தும்',
      'label.loading': 'ஏற்றுகிறது...',
      'label.no_results': 'பொருந்தும் முடிவுகள் இல்லை.',

      // Page Titles & Descriptions
      'page.dashboard.title': 'மாணவர் முகப்பு',
      'page.dashboard.sub': 'உங்கள் உண்மையான கற்றல் முன்னேற்றம் மற்றும் வரவிருக்கும் தேர்வுகள்',
      'page.notes.title': 'அறிவுசார் குறிப்புகள் நூலகம்',
      'page.notes.sub': '2, 5, 10 & 16 மதிப்பெண் வினா-விடைகளுடன் பாடம் மற்றும் அலகு வாரியான குறிப்புகள்',
      'page.formulas.title': 'கணக்கியல் சூத்திரங்கள் நூலகம்',
      'page.formulas.sub': 'தமிழ் மற்றும் ஆங்கில விளக்கங்கள், எடுத்துக்காட்டுகள் மற்றும் பயிற்சி வினாக்கள்',
      'page.videos.title': 'காணொளிக் கற்றல் மையம்',
      'page.videos.sub': 'தமிழ் மற்றும் ஆங்கிலக் கணக்கியல் காணொளிப் பாடங்கள்',
      'page.tests.title': 'பயிற்சி மற்றும் மாதிரித் தேர்வுகள்',
      'page.tests.sub': 'நேரக் கட்டுப்பாடு, உடனடி மதிப்பீடு மற்றும் விளக்கங்களுடன் தேர்வுகள்',
      'page.lab.title': 'நடைமுறைக் கணக்கியல் ஆய்வகம்',
      'page.lab.sub': 'குறிப்பேடு, பேரேடு, இருப்பாய்வு, இறுதி கணக்குகள், BRS & விகிதக் கணக்கீடுகள்',
      'page.tutor.title': 'AI கணக்கியல் ஆசிரியர்',
      'page.tutor.sub': 'தமிழ் மற்றும் ஆங்கிலத்தில் நேரடி AI கணக்கியல் விளக்கங்கள்',
      'page.solver.title': 'கணக்கியல் பிரச்சனை தீர்வு மையம்',
      'page.solver.sub': '12 கணக்கியல் தலைப்புகளில் 8-நிலை தீர்வுகள் மற்றும் அட்டவணைகள்',
      'page.scanner.title': 'அறிவுசார் வினா ஸ்கேனர்',
      'page.scanner.sub': 'படத்தைப் பதிவேற்றி OCR உரையைச் சரிபார்த்து உறுதிசெய்த பின் தீர்வு பெறுக',
      'page.detective.title': 'AI தவறு கண்டறிவி',
      'page.detective.sub': 'உங்கள் கணக்கீடுகள், பற்று/வரவு விதிகள் மற்றும் குறிப்பேட்டுப் பதிவுகளைச் சரிபார்க்கவும்',
      'page.pricing.title': 'இலவசம் மற்றும் பிரீமியம் திட்டங்கள்',
      'page.pricing.sub': 'சரிபார்க்கப்பட்ட கட்டணத்திற்குப் பின் செயல்படும் சந்தா அமைப்பு',
      'page.admin.title': 'நிர்வாக உள்ளடக்க மேலாண்மை (CMS)',
      'page.admin.sub': 'பாடங்கள், குறிப்புகள், சூத்திரங்கள், காணொளிகள் மற்றும் தேர்வுகளை நிர்வகிக்கவும்',

      // Dashboard KPI Labels
      'kpi.total_subjects': 'மொத்த பாடங்கள்',
      'kpi.completed_lessons': 'முடித்த பாடங்கள்',
      'kpi.saved_notes': 'சேமித்தவை',
      'kpi.watched_videos': 'பார்த்த காணொளிகள்',
      'kpi.mock_avg': 'மாதிரித் தேர்வு சராசரி',
      'kpi.study_progress': 'கற்றல் முன்னேற்றம்',
      'kpi.streak': 'தொடர் கற்றல் நாட்கள்',

      // Lab Tool Tabs
      'lab.journal': 'A. குறிப்பேட்டுப் பதிவு',
      'lab.ledger': 'B. பேரேடு (Ledger)',
      'lab.trial_balance': 'C. இருப்பாய்வு',
      'lab.cash_book': 'D. ரொக்க ஏடு',
      'lab.trading': 'E. வியாபாரக் கணக்கு',
      'lab.pnl': 'F. இலாப நட்டக் கணக்கு',
      'lab.balance_sheet': 'G. இருப்புநிலைக் குறிப்பு',
      'lab.brs': 'H. வங்கிச் சரிக்கட்டுப் பட்டியல்',
      'lab.depreciation': 'I. தேய்மானம்',
      'lab.ratios': 'J. விகிதப் பகுப்பாய்வு'
    }
  };

  let currentLang = loadInitialLanguage();

  function loadInitialLanguage() {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'ta' || saved === 'en') return saved;
    } catch (_) {
      // Ignore storage failure
    }
    return 'en';
  }

  function getLanguage() {
    return currentLang;
  }

  function t(key, fallback = '') {
    const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    if (Object.prototype.hasOwnProperty.call(TRANSLATIONS.en, key)) return TRANSLATIONS.en[key];
    return fallback || key;
  }

  function applyDomTranslations(root = document) {
    root.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (!key) return;
      el.textContent = t(key, el.textContent);
    });
    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (!key) return;
      el.setAttribute('placeholder', t(key, el.getAttribute('placeholder') || ''));
    });
    document.documentElement.lang = currentLang === 'ta' ? 'ta' : 'en';
  }

  function setLanguage(lang, options = {}) {
    const normalized = lang === 'ta' ? 'ta' : 'en';
    currentLang = normalized;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, normalized);
    } catch (_) {
      // Ignore storage error
    }
    applyDomTranslations();

    if (!options.silent) {
      window.dispatchEvent(new CustomEvent('accountify:language-changed', {
        detail: { language: normalized, persistToDb: options.persistToDb !== false }
      }));
    }
    return normalized;
  }

  function pickText(obj, enKey, taKey) {
    if (!obj) return '';
    if (currentLang === 'ta' && obj[taKey]) return obj[taKey];
    return obj[enKey] || obj[taKey] || '';
  }

  return {
    TRANSLATIONS,
    getLanguage,
    setLanguage,
    t,
    pickText,
    applyDomTranslations
  };
})();
