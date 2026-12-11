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
      'lab.ratios': 'J. Ratio Analysis',

      // Examination Runner & Results (English Medium)
      'exam.quick_unit_assessment': 'Quick Unit Assessment',
      'exam.pattern_exam': 'University Pattern Examination',
      'exam.custom_mock': 'Custom Mock Examination',
      'exam.full_syllabus': 'Full Syllabus',
      'exam.unit_label': 'Unit',
      'exam.question_of': 'Question {n} of {total}',
      'exam.time_remaining': 'Time Remaining',
      'exam.autosave_active': 'Refresh-safe countdown & auto-save active',
      'exam.mark_review': 'Mark for Review',
      'exam.marked_review': 'Marked for Review ★',
      'exam.save_answer': 'Save Answer',
      'exam.prev': '← Previous',
      'exam.save_next': 'Save & Next →',
      'exam.submit_exam': 'Submit Examination',
      'exam.palette': 'Question Palette',
      'exam.answered_count': 'Answered',
      'exam.unanswered_count': 'Unanswered',
      'exam.review_count': 'Marked for Review',
      'exam.format_guide': 'Exam Format Guide:',
      'exam.fill_blank_label': 'Fill in the Blank Answer',
      'exam.fill_blank_placeholder': 'Type exact word or number...',
      'exam.textarea_placeholder': 'Type your structured answer, working notes, journal lines, or formulas here...',
      'exam.start_timed': 'Start Timed Exam',
      'exam.launch_custom': 'Launch Timed Examination',
      'exam.resume_attempt': 'Resume Unfinished Attempt',
      'exam.back_to_prep': 'Back to Exam Centre',
      'exam.builder_title': 'Custom Mock Test & University Pattern Builder',
      'exam.builder_sub': 'Configure subject, unit/full syllabus, difficulty, duration, and question formats — or launch a university Section A/B/C pattern',
      'exam.history_title': 'Your Examination History & Score Log',
      'exam.analytics_btn': 'Analytics',
      'exam.view_result': 'View Result',
      'exam.confirm_submit': 'Submit this examination now? Please review unanswered questions before confirming.',

      // Examination Results (English Medium)
      'result.evaluated': 'Examination Evaluated',
      'result.auto_submitted': 'Time Expired — Auto-Submitted',
      'result.time_used': 'Time Used',
      'result.marks_obtained': 'Marks Obtained',
      'result.objective_complete': 'Objective grading complete.',
      'result.view_analytics': 'View Exam Analytics',
      'result.all_mock_tests': 'All Mock Tests',
      'result.breakdown_title': 'Detailed Question-by-Question Breakdown',
      'result.marks_label': 'Marks',
      'result.your_answer': 'Your Answer',
      'result.not_answered': 'Not answered',
      'result.evaluation_feedback': 'Evaluation Feedback',
      'result.expected_key': 'Expected Answer Key',
      'result.explanation': 'Explanation',
      'result.ai_estimated': 'AI-Estimated Step Mark',
      'result.key_hidden': 'Answer key hidden until scheduled reveal time.',
      'result.loaded_records': 'Loaded from Supabase examination records',

      // Practice & Formulas (English Medium)
      'practice.panel_title': 'AI Accounting Practice & Answer Evaluator',
      'practice.panel_sub': 'Evaluates methods, formulas, Dr/Cr entries, working steps & step-marking rubrics',
      'practice.check_answer': 'Check Answer (AI Marking)',
      'practice.clear_form': 'Clear Form',
      'practice.eval_title': 'Step-by-Step Evaluation & Marking Report',
      'practice.eval_sub': 'Evaluates method, formula, arithmetic, missing steps & valid alternatives',
      'practice.score': 'Score',
      'practice.score_label': 'Score',
      'practice.marks_unit': 'Marks',
      'practice.missing_working': 'Missing Working Steps',
      'practice.marking_breakdown': 'Step-by-Step Marking Breakdown',
      'practice.criterion': 'Criterion',
      'practice.marks_col': 'Marks',
      'practice.reason_col': 'Assessment Reason',
      'practice.correct_steps': 'Correct Steps',
      'practice.incorrect_steps': 'Incorrect Steps',
      'practice.missing_steps': 'Missing Working Steps',
      'practice.formula_mistakes': 'Formula Mistakes',
      'practice.calc_errors': 'Calculation Errors',
      'practice.concept_mistakes': 'Conceptual Mistakes',
      'practice.alt_methods': 'Valid Alternative Methods',
      'practice.mistake_analysis': 'Detailed Mistake Analysis',
      'practice.correct_solution': 'Complete Correct Solution & Final Answer',
      'practice.complete_solution': 'Complete Correct Solution & Final Answer (AI-Estimated Evaluation Aid)',
      'practice.final_answer': 'Final Answer',
      'practice.suggestions': 'Suggestions for Improvement',
      'formula.all_subjects': 'All Subjects',
      'formula.all_units': 'All Units',
      'formula.all_chapters': 'All Chapters / Topics',
      'formula.method_fallback': 'Accounting Method',
      'formula.pro_badge': 'Pro',
      'formula.ten_point_guide': '10-Point Guide',
      'formula.variables': 'Variables Meaning',
      'formula.variables_meaning': 'Variables Meaning',
      'formula.when_to_use': 'When to Use',
      'formula.step_method': 'Step-by-Step Method',
      'formula.step_by_step': 'Step-by-Step Method',
      'formula.solved_example': 'Solved Example',
      'formula.practical_example': 'Practical Example',
      'formula.common_mistake': 'Common Mistake to Avoid',
      'formula.practice_question': 'Practice Question',
      'formula.answer_placeholder': 'Answer',
      'formula.value_unit': 'value',
      'formula.check': 'Check Answer',
      'formula.check_answer': 'Check Answer',
      'formula.show_solution': 'Show Solution',
      'formula.hide_solution': 'Hide Solution',
      'formula.final_answer': 'Final Answer',
      'formula.working_solution': 'Working Solution',
      'formula.ai_eval': 'Evaluate in AI Panel →',
      'formula.eval_ai_panel': 'Evaluate in AI Panel',

      // Public / Auth
      'auth.student_login': 'Student Login',
      'auth.sign_in': 'Sign In',
      'auth.create_account': 'Create Account'
    },

    ta: {
      // Brand & Global Navigation (Pure Academic Tamil)
      'brand.sub': 'வணிகவியல் மற்றும் கணக்கியல் கற்றல் தளம்',
      'brand.portal': 'மாணவர் தளம்',
      'nav.overview': 'முகப்பு',
      'nav.subjects': 'பாடங்கள்',
      'nav.books': 'நூல்கள் & PDF',
      'nav.notes': 'குறிப்புகள்',
      'nav.formulas': 'சூத்திரங்கள்',
      'nav.videos': 'காணொளிகள்',
      'nav.practice': 'AI பயிற்சி',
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
      'lab.ratios': 'J. விகிதப் பகுப்பாய்வு',

      // Examination Runner & Results (Pure Academic Tamil Medium)
      'exam.quick_unit_assessment': 'விரைவு அலகுத் தேர்வு',
      'exam.pattern_exam': 'பல்கலைக்கழக மாதிரித் தேர்வு',
      'exam.custom_mock': 'தனிப்பயன் மாதிரித் தேர்வு',
      'exam.full_syllabus': 'முழுப் பாடத்திட்டம்',
      'exam.unit_label': 'அலகு',
      'exam.question_of': 'வினா {n} / {total}',
      'exam.time_remaining': 'மீதமுள்ள நேரம்',
      'exam.autosave_active': 'நேரக் கணிப்பான் மற்றும் தானியங்கி சேமிப்பு செயலில் உள்ளது',
      'exam.mark_review': 'மறுஆய்விற்குக் குறி',
      'exam.marked_review': 'மறுஆய்விற்கு குறிக்கப்பட்டது ★',
      'exam.save_answer': 'விடையைச் சேமி',
      'exam.prev': '← முந்தைய வினா',
      'exam.save_next': 'சேமி & அடுத்த வினா →',
      'exam.submit_exam': 'தேர்வைச் சமர்ப்பி',
      'exam.palette': 'வினா அட்டவணை',
      'exam.answered_count': 'பதிலளித்தவை',
      'exam.unanswered_count': 'பதிலளிக்காதவை',
      'exam.review_count': 'மறுஆய்வு வினாக்கள்',
      'exam.format_guide': 'தேர்வு எழுதும் வழிகாட்டி:',
      'exam.fill_blank_label': 'கோடிட்ட இடத்திற்கான விடை',
      'exam.fill_blank_placeholder': 'சரியான சொல் அல்லது எண்ணை உள்ளிடவும்...',
      'exam.textarea_placeholder': 'உங்கள் கணக்குத் தீர்வு, குறிப்பேட்டுப் பதிவுகள், சூத்திரங்கள் மற்றும் செய்முறை குறிப்புகளை இங்கே எழுதவும்...',
      'exam.start_timed': 'தேர்வைத் தொடங்கு',
      'exam.launch_custom': 'நேரக் கட்டுப்பாட்டுத் தேர்வைத் தொடங்கு',
      'exam.resume_attempt': 'முடியாத தேர்வைத் தொடர்',
      'exam.back_to_prep': 'தேர்வு மையத்திற்குத் திரும்பு',
      'exam.builder_title': 'தனிப்பயன் மாதிரித் தேர்வு & பல்கலைக்கழகத் தேர்வு அமைப்பான்',
      'exam.builder_sub': 'பாடம், அலகு/முழுப் பாடத்திட்டம், கடினத்தன்மை, நேரம் மற்றும் வினா வகைகளைத் தேர்ந்தெடுத்துத் தேர்வு எழுதுங்கள்',
      'exam.history_title': 'உங்கள் தேர்வு வரலாறு மற்றும் மதிப்பெண் பதிவுகள்',
      'exam.analytics_btn': 'பகுப்பாய்வு',
      'exam.view_result': 'முடிவைக் காண்க',
      'exam.confirm_submit': 'தேர்வை இப்போது சமர்ப்பிக்கவா? பதிலளிக்காத வினாக்கள் உள்ளனவா என்பதைச் சரிபார்த்த பின் உறுதிப்படுத்தவும்.',

      // Examination Results (Pure Academic Tamil Medium)
      'result.evaluated': 'தேர்வு மதிப்பிடப்பட்டது',
      'result.auto_submitted': 'நேரம் முடிந்தது — தானாக சமர்ப்பிக்கப்பட்டது',
      'result.time_used': 'பயன்படுத்திய நேரம்',
      'result.marks_obtained': 'பெற்ற மதிப்பெண்கள்',
      'result.objective_complete': 'புறவய வினா மதிப்பீடு முடிந்தது.',
      'result.view_analytics': 'தேர்வு பகுப்பாய்வைக் காண்க',
      'result.all_mock_tests': 'அனைத்து மாதிரித் தேர்வுகள்',
      'result.breakdown_title': 'ஒவ்வொரு வினாவிற்குமான விரிவான மதிப்பீடு',
      'result.marks_label': 'மதிப்பெண்கள்',
      'result.your_answer': 'உங்கள் விடை',
      'result.not_answered': 'விடை அளிக்கப்படவில்லை',
      'result.evaluation_feedback': 'மதிப்பீட்டுக் கருத்து',
      'result.expected_key': 'எதிர்பார்க்கப்படும் சரியான விடை',
      'result.explanation': 'விளக்கம்',
      'result.ai_estimated': 'AI மதிப்பிட்ட படிநிலை மதிப்பெண்',
      'result.key_hidden': 'நிர்வாகி நிர்ணயித்த நேரத்திற்குப் பிறகே விடைக்குறிப்பு வெளியிடப்படும்.',
      'result.loaded_records': 'Supabase தேர்வுப் பதிவுகளிலிருந்து பெறப்பட்டது',

      // Practice & Formulas (Pure Academic Tamil Medium)
      'practice.panel_title': 'AI கணக்கியல் பயிற்சி & விடை மதிப்பீட்டாளர்',
      'practice.panel_sub': 'கணக்கியல் முறை, சூத்திரம், பற்று/வரவு பதிவுகள் மற்றும் படிநிலை மதிப்பெண்களை மதிப்பிடுகிறது',
      'practice.check_answer': 'விடையைச் சரிபார் (AI மதிப்பீடு)',
      'practice.clear_form': 'படிவத்தை அழி',
      'practice.eval_title': 'படிப்படியான மதிப்பீடு மற்றும் மதிப்பெண் அறிக்கை',
      'practice.eval_sub': 'கணக்கியல் முறை, சூத்திரம், கணக்கீடு மற்றும் செய்முறைப் படிகளை மதிப்பிடுகிறது',
      'practice.score': 'மதிப்பெண்',
      'practice.score_label': 'மதிப்பெண்',
      'practice.marks_unit': 'மதிப்பெண்கள்',
      'practice.missing_working': 'செய்முறைப் படிகள் விடுபட்டுள்ளன',
      'practice.marking_breakdown': 'படிப்படியான மதிப்பெண் பிரிவு',
      'practice.criterion': 'மதிப்பீட்டுக் கூறு',
      'practice.marks_col': 'மதிப்பெண்',
      'practice.reason_col': 'மதிப்பீட்டுக் காரணம்',
      'practice.correct_steps': 'சரியான படிகள்',
      'practice.incorrect_steps': 'தவறான படிகள்',
      'practice.missing_steps': 'விடுபட்ட செய்முறைப் படிகள்',
      'practice.formula_mistakes': 'சூத்திரத் தவறுகள்',
      'practice.calc_errors': 'கணக்கீட்டுப் பிழைகள்',
      'practice.concept_mistakes': 'கருத்துப் பிழைகள்',
      'practice.alt_methods': 'ஏற்கத்தக்க மாற்று முறைகள்',
      'practice.mistake_analysis': 'விரிவான தவறு பகுப்பாய்வு',
      'practice.correct_solution': 'முழுமையான சரியான தீர்வு & இறுதி விடை',
      'practice.complete_solution': 'முழுமையான சரியான தீர்வு & இறுதி விடை (AI மதிப்பீட்டு உதவி)',
      'practice.final_answer': 'இறுதி விடை',
      'practice.suggestions': 'மேம்படுத்துவதற்கான பரிந்துரைகள்',
      'formula.all_subjects': 'அனைத்துப் பாடங்கள்',
      'formula.all_units': 'அனைத்து அலகுகள்',
      'formula.all_chapters': 'அனைத்து அத்தியாயங்கள் / தலைப்புகள்',
      'formula.method_fallback': 'கணக்கியல் முறை',
      'formula.pro_badge': 'புரோ',
      'formula.ten_point_guide': '10-அம்ச வழிகாட்டி',
      'formula.variables': 'மாறிகளின் பொருள்',
      'formula.variables_meaning': 'மாறிகளின் பொருள்',
      'formula.when_to_use': 'எப்போது பயன்படுத்த வேண்டும்',
      'formula.step_method': 'படிப்படியான கணக்கீட்டு முறை',
      'formula.step_by_step': 'படிப்படியான கணக்கீட்டு முறை',
      'formula.solved_example': 'தீர்க்கப்பட்ட எடுத்துக்காட்டு',
      'formula.practical_example': 'நடைமுறை உதாரணம்',
      'formula.common_mistake': 'தவிர்க்க வேண்டிய பொதுவான தவறு',
      'formula.practice_question': 'பயிற்சி வினா',
      'formula.answer_placeholder': 'விடை',
      'formula.value_unit': 'மதிப்பு',
      'formula.check': 'விடையைச் சரிபார்',
      'formula.check_answer': 'விடையைச் சரிபார்',
      'formula.show_solution': 'தீர்வைக் காண்க',
      'formula.hide_solution': 'தீர்வை மறை',
      'formula.final_answer': 'இறுதி விடை',
      'formula.working_solution': 'செய்முறைத் தீர்வு',
      'formula.ai_eval': 'AI மதிப்பீட்டுப் பலகையில் சரிபார் →',
      'formula.eval_ai_panel': 'AI மதிப்பீட்டுப் பலகையில் சரிபார்',

      // Public / Auth
      'auth.student_login': 'மாணவர் உள்நுழைவு',
      'auth.sign_in': 'உள்நுழைக',
      'auth.create_account': 'கணக்கை உருவாக்கு'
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
