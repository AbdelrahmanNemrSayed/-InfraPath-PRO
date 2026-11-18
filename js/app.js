(function () {
  "use strict";

  const STORAGE_KEY = "infraPathPro.v1";
  const DAYS_ORDER = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const NOTE_CATEGORIES = [
    "Networking", "Cisco", "Windows Server", "Active Directory", "Firewalls",
    "VMware", "Hyper-V", "Linux", "PowerShell", "Python", "Cloud", "Troubleshooting"
  ];
  const STUDY_CATEGORIES = [
    "Networking / CCNA", "Security / FortiGate", "Windows Server / AD", "Virtualization & Cloud"
  ];
  const LAB_PRESETS = [
    { id: "lightweight", ramGb: 2, storageGb: 4 },
    { id: "networking", ramGb: 4, storageGb: 10 },
    { id: "windows", ramGb: 7, storageGb: 80 },
    { id: "advanced", ramGb: 12, storageGb: 120 }
  ];
  const TIMER_PRESETS = [
    { id: "focus", minutes: 25, isBreak: false },
    { id: "theory", minutes: 30, isBreak: false },
    { id: "lab", minutes: 40, isBreak: false },
    { id: "revision", minutes: 20, isBreak: false },
    { id: "break", minutes: 5, isBreak: true }
  ];

  const ICONS = {
    dashboard: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>`,
    roadmap: `<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h14"/><circle cx="18" cy="12" r="2"/></svg>`,
    tasks: `<svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
    planner: `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
    projects: `<svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>`,
    labs: `<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v6.5L5.5 18a2 2 0 0 0 1.7 3h9.6a2 2 0 0 0 1.7-3L14 9.5V3"/></svg>`,
    labenv: `<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 20h8M12 18v2"/></svg>`,
    toolkit: `<svg viewBox="0 0 24 24"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
    notes: `<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
    certs: `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/></svg>`,
    resources: `<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    analytics: `<svg viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="M7 14l4-4 4 3 5-6"/></svg>`,
    settings: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    flame: `<svg viewBox="0 0 24 24"><path d="M12 2c.5 3.5-2.5 5.5-2.5 9a4.5 4.5 0 0 0 9 0c0-3-2-5.5-3.5-7 0 2-1 3-2 3 .5-2 0-4-1-5z"/><path d="M8.5 14.5A3.5 3.5 0 0 0 12 18"/></svg>`,
    clock: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>`
  };

  function localIso(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function shiftDate(daysAgo) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return localIso(d);
  }

  function dayName(date = new Date()) {
    return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][date.getDay()];
  }

  const uid = (prefix) => prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const translations = {
    en: {
      brand: "InfraPath Pro",
      dashboard: "Dashboard", roadmap: "Learning Roadmap", tasks: "Daily Tasks", planner: "Weekly Planner",
      projects: "Projects", labs: "Practical Labs", labenv: "My Lab Environment", toolkit: "Engineer Toolkit",
      notes: "Notes & Knowledge", certs: "Certifications", resources: "Resources",
      analytics: "Analytics & Reports", settings: "Settings",
      learner: "Learner", search: "Search", searchPlaceholder: "Search modules, commands, tasks, notes...",
      noSearchMatches: "No matching items found.",
      save: "Save", cancel: "Cancel", confirm: "Confirm", close: "Close", edit: "Edit", delete: "Delete",
      reset: "Reset", add: "Add", open: "Open", copy: "Copy", copied: "Copied to clipboard",
      readNote: "Read note", exportMd: "Export .md", copyAll: "Copy all",
      toggleTheme: "Toggle theme", notifications: "Notifications", collapseSidebar: "Collapse sidebar",
      expandSidebar: "Expand sidebar", openMenu: "Open menu",
      welcome: "Welcome back", overview: "Your Infrastructure & Network Engineering command center",
      addTask: "Add task", today: "Today", studyHours: "Study hours", completed: "Completed", pending: "Pending",
      progress: "Overall progress", currentMonth: "Current month", projectsDone: "Projects completed",
      streak: "Study streak", daysUnit: "days", activeToday: "Active today", keepGoing: "Log a session or task today",
      ofRoadmap: "of 12-month roadmap", hoursPlannedWeek: "hours planned this week",
      noTasksToday: "No tasks scheduled today.", weeklyObjectives: "Weekly objectives",
      upcomingMilestones: "Upcoming milestones", monthLabel: "Month", studyHoursUnit: "study hours",
      // Smart Next Action
      nextActionBadge: "Recommended Next Step",
      nextActionTaskTitle: "Complete today's priority task: {title}",
      nextActionTaskDesc: "Scheduled for today ({duration} min · {category}). Completing it updates your streak and daily progress.",
      nextActionTaskBtn: "Go to Daily Tasks",
      nextActionProjTitle: "Continue active project: {name}",
      nextActionProjDesc: "Currently at {progress}% completion. Document your next milestone to push forward.",
      nextActionProjBtn: "Open Projects",
      nextActionLabTitle: "Hands-on practice: {title}",
      nextActionLabDesc: "{done}/{total} verification checks complete. Execute this lab to build real operational confidence.",
      nextActionLabBtn: "Start Lab",
      nextActionMonthTitle: "Advance Month {month}: {title}",
      nextActionMonthDesc: "Continue checking off objectives, labs, and assessments for this phase.",
      nextActionMonthBtn: "Open Roadmap",
      nextActionQuizTitle: "Test your readiness with a Quick Quiz",
      nextActionQuizDesc: "Challenge yourself with CCNA, FortiGate, Active Directory, and Cloud review questions.",
      nextActionQuizBtn: "Launch Quiz",
      // Focus Timer
      focusTimer: "Focus Timer", timerStart: "Start", timerPause: "Pause", timerReset: "Reset",
      timerPresetFocus: "25m Focus", timerPresetTheory: "30m Theory", timerPresetLab: "40m Lab",
      timerPresetRevision: "20m Review", timerPresetBreak: "5m Break",
      timerMute: "Mute sound", timerUnmute: "Unmute sound", timerLogNow: "Log {mins}m now",
      timerLoggedToday: "Logged today: {mins} min",
      toastTimerDone: "Session complete! +{mins} min logged to your study streak.",
      toastBreakDone: "Break finished! Ready for your next focus block.",
      toastManualLog: "Logged +{mins} min to today's study activity.",
      // Toolkit
      toolkitSub: "Offline IPv4 subnetting calculator, copy-ready CLI cheatsheet, and interactive flashcards & quizzes.",
      tabSubnet: "IPv4 Subnet Calculator", tabCli: "CLI Quick Reference", tabStudy: "Flashcards & Quiz",
      subnetIpLabel: "IPv4 Address", subnetCidrLabel: "CIDR Prefix", subnetSplitLabel: "Split into",
      subnetCopySummary: "Copy summary", subnetInvalidIp: "Enter a valid IPv4 address (e.g., 192.168.10.45).",
      subnetNetwork: "Network ID", subnetBroadcast: "Broadcast Address", subnetFirstHost: "First Usable Host",
      subnetLastHost: "Last Usable Host", subnetUsable: "Usable Hosts", subnetTotal: "Total Addresses",
      subnetMask: "Subnet Mask", subnetWildcard: "Wildcard Mask", subnetScope: "Class & Scope",
      subnetBinaryTitle: "Binary Breakdown (IP / Mask / Network)",
      subnetSplitTitle: "Equal Subnet Split Preview", subnetSplitNone: "Select a prefix <= /30 to preview equal subnet splits.",
      subnetColIdx: "#", subnetColCidr: "Subnet (CIDR)", subnetColRange: "Usable Host Range", subnetColBroadcast: "Broadcast",
      cliSearchPlaceholder: "Search commands, keywords, or descriptions...", allPlatforms: "All platforms", noCliFound: "No matching commands found.",
      // Flashcards & Quiz
      modeFlashcards: "Flashcards", modeQuiz: "Quick Quiz",
      addFlashcard: "Add flashcard", flipCard: "Flip card", prevCard: "Previous", nextCard: "Next",
      markMastered: "Mastered", markReview: "Needs review", clickToFlip: "Click card to flip",
      questionLabel: "Question", answerLabel: "Answer", masteredCount: "{done}/{total} mastered",
      noFlashcards: "No flashcards in this category.",
      fcQuestion: "Question / Prompt", fcAnswer: "Answer / Explanation",
      toastFcAdded: "Flashcard added",
      quizQuestionOf: "Question {current} of {total}", quizScore: "Score: {score}",
      quizNext: "Next question", quizFinish: "View score", quizRestart: "Restart quiz",
      quizCompleteTitle: "Quiz Complete!", quizCompleteDesc: "You answered {score} out of {total} questions correctly ({pct}%).",
      quizNoQuestions: "No quiz questions available for this category.",
      // Heatmap
      activityHeatmap: "Study activity heatmap (last 12 weeks)",
      heatmapLess: "Less", heatmapMore: "More", heatmapDayTooltip: "{date}: {mins} min",
      totalFocusLogged: "{mins} min logged via timer & tasks",
      // Existing sections
      roadmapSub: "12-month professional learning journey — check milestones to update progress.",
      progressLabel: "Progress", learningObjectives: "Learning objectives", topics: "Topics",
      practicalExercises: "Practical exercises", projectAssessment: "Project & assessment",
      tasksSub: "Plan, complete and review your {mins}-minute daily study sessions.",
      searchTasks: "Search tasks", allStatuses: "All statuses", allCategories: "All categories",
      taskList: "Task list", completeSuffix: "% complete", noTasksMatch: "No tasks match the current filters.",
      minUnit: "min", hoursUnit: "h",
      plannerSub: "{hours}-hour daily study plan ({mins} min/day) with a weekly rhythm.",
      editSchedule: "Edit schedule", minutesPerDay: "{mins} minutes",
      studyBlocks: "{b1} / {b2} / {b3} / {b4} min", todayBadge: "Today",
      projectsSub: "Track implementation evidence and completion milestones.", addProject: "Add project",
      labsSub: "Design, execute and document practical infrastructure labs.", addLab: "Add lab",
      checklistItems: "{done}/{total} checklist items", openLab: "Open lab", editLab: "Edit lab",
      labEnvSub: "Lenovo ThinkPad P50 · Xeon · 16 GB RAM · 512 GB NVMe",
      virtReadiness: "Virtualization readiness", labPresets: "Lab presets",
      vmAllocations: "Recommended VM allocations",
      readiness0: "Intel virtualization (VT-x / VT-d) enabled in BIOS/UEFI",
      readiness1: "Hyper-V or VMware Workstation platform configured",
      readiness2: "Host has at least 30 GB free NVMe SSD storage",
      readiness3: "Host retains at least 4 GB free RAM during labs",
      presetLightweight: "Lightweight", presetLightweightDesc: "1 client · 2 GB RAM · ~4 GB storage",
      presetNetworking: "Networking", presetNetworkingDesc: "3 routers/switches · 4 GB RAM · ~10 GB storage",
      presetWindows: "Windows Server", presetWindowsDesc: "Server + client · 7 GB RAM · ~80 GB storage",
      presetAdvanced: "Advanced", presetAdvancedDesc: "Multiple VMs · 12 GB RAM · ~120 GB storage",
      presetBudgetOk: "Selected preset uses ~{ram} GB of 16 GB host RAM ({free} GB free for host OS) and ~{disk} GB storage.",
      presetBudgetWarn: "High load preset (~{ram} GB / 16 GB RAM). Close heavy host apps and stop unused VMs immediately if paging starts.",
      labWarning: "Stop and reduce VM count if host memory exceeds 12 GB or host activity becomes unstable. Snapshots are not backups.",
      vmRole: "VM role", vmVcpu: "vCPU", vmRam: "RAM", vmGuidance: "Guidance",
      vmServer: "Windows Server", vmServerGuide: "Run one or two domain-lab servers",
      vmClient: "Windows Client", vmClientGuide: "Use one client per practical session",
      vmLinux: "Linux", vmLinuxGuide: "Suitable for monitoring and automation",
      vmFirewall: "Firewall VM", vmFirewallGuide: "Run only for firewall labs",
      notesSub: "Personal technical knowledge, CLI snippets, and troubleshooting runbooks.", addNote: "Add note",
      searchNotes: "Search notes", noNotesFound: "No notes found.",
      certsSub: "Track exam readiness and target dates as you progress.",
      readiness: "Readiness", target: "Target", notSet: "Not set",
      resourcesSub: "12-month curated free courses, official training paths, and technical documentation.", addResource: "Add course / resource",
      searchResources: "Search courses & resources", openResource: "Open resource", noResourcesFound: "No courses or resources found.",
      allMonths: "All months", allLevels: "All levels", coursesCompletedCount: "{done}/{total} courses completed",
      courseMonthField: "Roadmap month (1–12)", courseLevelField: "Difficulty level", courseFormatField: "Format",
      freeTag: "Free",
      // Gemini AI Mentor
      aiMentor: "Gemini AI Mentor", aiButtonShort: "Gemini",
      aiDrawerSub: "Context-aware Infrastructure & Networking Coach",
      aiStatusLive: "Connected via server.py ({model})",
      aiStatusSession: "Connected via session key ({model})",
      aiStatusOffline: "Offline prompt mode (no API key)",
      aiNewChat: "New chat",
      aiPlaceholder: "Ask about VLANs, OSPF, FortiGate, ThinkPad P50 labs, or courses...",
      aiSend: "Send", aiSending: "Thinking...",
      aiCopyForWeb: "Copy prompt for Gemini Web",
      aiWelcomeMsg: "Hi! I know your current roadmap month, active tasks, projects, and ThinkPad P50 (16 GB RAM) limits. Ask me anything or pick a quick prompt above.",
      aiNoKeyGuide: "Live chat needs GEMINI_API_KEY in server.py (or a temporary session key in Settings). You can still click 'Copy prompt for Gemini Web' below to paste your full live context into gemini.google.com!",
      aiChip1: "Explain my current month",
      aiChip2: "ThinkPad P50 lab idea",
      aiChip3: "Recommend free course",
      aiChip4: "3 CCNA/Security questions",
      aiSaveNote: "Save as Note", aiAddTask: "Add as Task",
      aiSavedAsNote: "Saved Gemini reply to Notes", aiSavedAsTask: "Added Gemini suggestion to Daily Tasks",
      aiWebPromptCopied: "Full context prompt copied — paste it into Gemini Web!",
      aiGemPromptCopied: "Gemini Gem System Prompt copied to clipboard",
      // Settings Gemini card
      geminiSettingsTitle: "Gemini AI Integration",
      geminiSettingsDesc: "Run with `python server.py` and set `GEMINI_API_KEY` (or `.env.local`) for secure live chat. Without a key, Offline Prompt Copy works everywhere.",
      geminiModelLabel: "Gemini model",
      geminiSessionKeyLabel: "Optional session API key (RAM only, cleared when tab closes)",
      geminiSessionKeyPlaceholder: "AIza... (optional if server.py has GEMINI_API_KEY)",
      geminiSaveBtn: "Save AI settings", geminiTestBtn: "Check status", geminiCopyGemBtn: "Copy Gem Prompt",
      geminiStatusOk: "Gemini backend ready ({model})",
      geminiStatusNoKey: "Server running — set GEMINI_API_KEY or session key for live chat",
      geminiStatusStatic: "Static mode — start `python server.py` for live Gemini chat",
      markCompleted: "Mark completed", markIncomplete: "Mark incomplete",
      analyticsSub: "Progress reports and activity telemetry from your local data.",
      exportJson: "Export JSON", exportCsv: "Export CSV", print: "Print report",
      weightedMilestones: "Weighted milestones", taskCompletion: "Task completion",
      projectCompletion: "Project completion", completedFocusedTime: "Tasks + Focus Timer",
      monthlyProgress: "Monthly progress", skillsDevelopment: "Skills development", updateSkills: "Update skills",
      settingsSub: "Preferences and local data management.", preferences: "Preferences",
      language: "Language", theme: "Theme", dark: "Dark", light: "Light",
      dailyStudyHours: "Daily study hours", savePreferences: "Save preferences",
      dataSafety: "Data safety", dataSafetyDesc: "All progress is stored in this browser using LocalStorage.",
      backupJson: "Backup JSON", restoreJson: "Restore JSON", resetData: "Reset data",
      // Modals & forms
      editTask: "Edit task", taskTitle: "Task title", description: "Description", date: "Date",
      durationMin: "Duration (minutes)", category: "Category", priority: "Priority", status: "Status",
      notesField: "Notes",
      editProject: "Edit project", projectName: "Project name", technologies: "Technologies (comma separated)",
      completionPct: "Completion percentage (%)", startDate: "Start date", targetDate: "Target date",
      implSteps: "Implementation steps (one per line)", notesEvidence: "Notes and evidence links",
      labTitle: "Lab title", objective: "Objective", reqSoftware: "Required software (comma separated)",
      difficulty: "Difficulty", topology: "Network topology", addressing: "IP addressing plan",
      configSteps: "Configuration steps (one per line)", completionChecklist: "Completion checklist (one per line)",
      expectedResults: "Expected results", troubleshootingScenarios: "Troubleshooting scenarios",
      editNote: "Edit note", title: "Title", tags: "Tags (comma separated)", noteContent: "Content (wrap commands in ``` fences for CLI code blocks)",
      editCert: "Edit certification", certification: "Certification", learningStatus: "Learning status",
      examReadiness: "Exam readiness (%)", targetExamDate: "Target exam date", studyResources: "Study resources",
      personalNotes: "Personal notes", editWeeklySchedule: "Edit weekly schedule",
      resourceName: "Resource name", resourceUrl: "Official URL (https://...)",
      // Canonical values
      "Pending": "Pending", "In progress": "In progress", "Completed": "Completed",
      "Not started": "Not started", "Ready": "Ready",
      "Low": "Low", "Medium": "Medium", "High": "High",
      "Beginner": "Beginner", "Intermediate": "Intermediate", "Advanced": "Advanced",
      "Saturday": "Saturday", "Sunday": "Sunday", "Monday": "Monday", "Tuesday": "Tuesday",
      "Wednesday": "Wednesday", "Thursday": "Thursday", "Friday": "Friday",
      // Toasts & confirms
      toastTaskUpdated: "Task updated", toastTaskAdded: "Task added", toastTaskDeleted: "Task deleted",
      toastTaskDone: "Task completed", toastTaskReopened: "Task reopened",
      toastProjectUpdated: "Project updated", toastProjectAdded: "Project added", toastProjectDeleted: "Project deleted",
      toastLabUpdated: "Lab updated", toastLabAdded: "Lab added", toastLabDeleted: "Lab deleted",
      toastNoteUpdated: "Note updated", toastNoteAdded: "Note added", toastNoteDeleted: "Note deleted",
      toastMdExported: "Markdown note exported",
      toastCertUpdated: "Certification updated",
      toastResourceAdded: "Resource added", toastResourceDeleted: "Resource deleted",
      toastResourceDone: "Resource marked completed", toastResourceUndone: "Resource marked incomplete",
      toastPlannerUpdated: "Weekly schedule updated", toastPrefsSaved: "Preferences saved",
      toastSkillsUpdated: "Skills updated",
      toastJsonExported: "JSON backup exported", toastCsvExported: "CSV report exported",
      toastBackupRestored: "Backup restored successfully", toastBackupInvalid: "The selected file is not a valid InfraPath backup.",
      toastDataReset: "Application data reset", toastCorruptData: "Saved data could not be read. A fresh state was loaded.",
      toastInvalidUrl: "Please enter a valid http:// or https:// URL.",
      toastNotifPending: "You have {count} pending task(s) scheduled for today.",
      toastNotifClear: "All caught up for today! Keep your study streak going.",
      confirmDeleteTask: "Delete this task? This action cannot be undone.",
      confirmDeleteProject: "Delete this project? This action cannot be undone.",
      confirmDeleteLab: "Delete this practical lab? This action cannot be undone.",
      confirmDeleteNote: "Delete this note? This action cannot be undone.",
      confirmDeleteResource: "Delete this resource?",
      confirmRestore: "Restore this backup and replace your current local data?",
      confirmReset: "Reset all InfraPath data to the initial demo state?"
    },
    ar: {
      brand: "إنفراباث برو",
      dashboard: "لوحة التحكم", roadmap: "خطة التعلم", tasks: "المهام اليومية", planner: "المخطط الأسبوعي",
      projects: "المشروعات", labs: "المختبرات العملية", labenv: "بيئة المختبر", toolkit: "أدوات المهندس",
      notes: "الملاحظات والمعرفة", certs: "الشهادات", resources: "المصادر والمكتبة",
      analytics: "التحليلات والتقارير", settings: "الإعدادات",
      learner: "المتدرب", search: "بحث", searchPlaceholder: "ابحث في الأقسام، الأوامر، المهام، الملاحظات...",
      noSearchMatches: "لم يتم العثور على نتائج مطابقة.",
      save: "حفظ", cancel: "إلغاء", confirm: "تأكيد", close: "إغلاق", edit: "تعديل", delete: "حذف",
      reset: "إعادة ضبط", add: "إضافة", open: "فتح", copy: "نسخ", copied: "تم النسخ إلى الحافظة",
      readNote: "قراءة الملاحظة", exportMd: "تصدير .md", copyAll: "نسخ الكل",
      toggleTheme: "تبديل المظهر", notifications: "الإشعارات", collapseSidebar: "طيّ القائمة الجانبية",
      expandSidebar: "توسيع القائمة الجانبية", openMenu: "فتح القائمة",
      welcome: "مرحبًا بعودتك", overview: "مركز قيادة مسارك في هندسة الشبكات والبنية التحتية",
      addTask: "إضافة مهمة", today: "اليوم", studyHours: "ساعات الدراسة", completed: "مكتمل", pending: "قيد الانتظار",
      progress: "التقدم الإجمالي", currentMonth: "الشهر الحالي", projectsDone: "المشروعات المكتملة",
      streak: "أيام الاستمرارية", daysUnit: "يوم", activeToday: "نشط اليوم", keepGoing: "أكمل مهمة أو جلسة دراسة اليوم",
      ofRoadmap: "من خطة الـ 12 شهرًا", hoursPlannedWeek: "ساعة مخططة هذا الأسبوع",
      noTasksToday: "لا توجد مهام مجدولة لليوم.", weeklyObjectives: "الأهداف الأسبوعية",
      upcomingMilestones: "المراحل القادمة", monthLabel: "الشهر", studyHoursUnit: "ساعة دراسة",
      // Smart Next Action
      nextActionBadge: "الخطوة التالية الموصى بها",
      nextActionTaskTitle: "أنجز مهمة اليوم الأهم: {title}",
      nextActionTaskDesc: "مجدولة لليوم ({duration} دقيقة · {category}). إنجازها يحدّث عدّاد الاستمرارية والتقدم اليومي.",
      nextActionTaskBtn: "الانتقال للمهام اليومية",
      nextActionProjTitle: "واصل العمل على مشروعك النشط: {name}",
      nextActionProjDesc: "التقدم الحالي {progress}%. وثّق الخطوة التالية لدفع المشروع نحو الاكتمال.",
      nextActionProjBtn: "فتح المشروعات",
      nextActionLabTitle: "تطبيق عملي مقترح: {title}",
      nextActionLabDesc: "تم إنجاز {done}/{total} من عناصر التحقق. نفّذ هذا المختبر لتعزيز مهارتك العملية.",
      nextActionLabBtn: "ابدأ المختبر",
      nextActionMonthTitle: "تقدّم في الشهر {month}: {title}",
      nextActionMonthDesc: "واصل إنجاز الأهداف والتطبيقات العملية والتقييمات لهذا الشهر.",
      nextActionMonthBtn: "فتح خطة التعلم",
      nextActionQuizTitle: "اختبر جاهزيتك الآن عبر الاختبار السريع",
      nextActionQuizDesc: "تحدَّ نفسك بأسئلة عملية في CCNA وFortiGate وActive Directory والسحابة.",
      nextActionQuizBtn: "ابدأ الاختبار",
      // Focus Timer
      focusTimer: "مؤقّت الدراسة", timerStart: "ابدأ", timerPause: "إيقاف مؤقت", timerReset: "إعادة",
      timerPresetFocus: "25د تركيز", timerPresetTheory: "30د نظري", timerPresetLab: "40د مختبر",
      timerPresetRevision: "20د مراجعة", timerPresetBreak: "5د استراحة",
      timerMute: "كتم الصوت", timerUnmute: "تفعيل الصوت", timerLogNow: "تسجيل {mins}د الآن",
      timerLoggedToday: "المسجّل اليوم: {mins} دقيقة",
      toastTimerDone: "اكتملت الجلسة! تم تسجيل +{mins} دقيقة في سجل الاستمرارية.",
      toastBreakDone: "انتهت الاستراحة! مستعد لجلسة التركيز التالية.",
      toastManualLog: "تم تسجيل +{mins} دقيقة في نشاط دراسة اليوم.",
      // Toolkit
      toolkitSub: "حاسبة شبكات IPv4 بدون إنترنت، ومرجع أوامر CLI سريع النسخ، وبطاقات مراجعة واختبارات تفاعلية.",
      tabSubnet: "حاسبة الشبكات IPv4", tabCli: "مرجع أوامر CLI", tabStudy: "البطاقات والاختبار السريع",
      subnetIpLabel: "عنوان IPv4", subnetCidrLabel: "قناع CIDR", subnetSplitLabel: "تقسيم إلى",
      subnetCopySummary: "نسخ الملخص", subnetInvalidIp: "أدخل عنوان IPv4 صالحًا (مثل: 192.168.10.45).",
      subnetNetwork: "عنوان الشبكة (Network ID)", subnetBroadcast: "عنوان البث (Broadcast)", subnetFirstHost: "أول عنوان مضيف",
      subnetLastHost: "آخر عنوان مضيف", subnetUsable: "الأجهزة المتاحة", subnetTotal: "إجمالي العناوين",
      subnetMask: "قناع الشبكة (Subnet Mask)", subnetWildcard: "قناع Wildcard", subnetScope: "الفئة والنطاق",
      subnetBinaryTitle: "التمثيل الثنائي (IP / Mask / Network)",
      subnetSplitTitle: "معاينة تقسيم الشبكة إلى شبكات فرعية متساوية", subnetSplitNone: "اختر قناعًا <= /30 لمعاينة تقسيم الشبكات الفرعية.",
      subnetColIdx: "#", subnetColCidr: "الشبكة الفرعية (CIDR)", subnetColRange: "نطاق العناوين القابلة للاستخدام", subnetColBroadcast: "البث (Broadcast)",
      cliSearchPlaceholder: "ابحث في الأوامر أو الكلمات المفتاحية أو الشرح...", allPlatforms: "جميع الأنظمة", noCliFound: "لا توجد أوامر مطابقة للبحث.",
      // Flashcards & Quiz
      modeFlashcards: "بطاقات المراجعة", modeQuiz: "اختبار سريع",
      addFlashcard: "إضافة بطاقة", flipCard: "اقلب البطاقة", prevCard: "السابقة", nextCard: "التالية",
      markMastered: "متقَن", markReview: "يحتاج مراجعة", clickToFlip: "اضغط على البطاقة لقلبها",
      questionLabel: "السؤال", answerLabel: "الإجابة", masteredCount: "{done}/{total} متقَن",
      noFlashcards: "لا توجد بطاقات في هذا التصنيف.",
      fcQuestion: "السؤال / المفهوم", fcAnswer: "الإجابة / الشرح",
      toastFcAdded: "تمت إضافة البطاقة",
      quizQuestionOf: "السؤال {current} من {total}", quizScore: "النتيجة: {score}",
      quizNext: "السؤال التالي", quizFinish: "عرض النتيجة", quizRestart: "إعادة الاختبار",
      quizCompleteTitle: "اكتمل الاختبار!", quizCompleteDesc: "أجبت بشكل صحيح على {score} من أصل {total} أسئلة ({pct}%).",
      quizNoQuestions: "لا توجد أسئلة متاحة لهذا التصنيف.",
      // Heatmap
      activityHeatmap: "خريطة نشاط الدراسة (آخر 12 أسبوعًا)",
      heatmapLess: "أقل", heatmapMore: "أكثر", heatmapDayTooltip: "{date}: {mins} دقيقة",
      totalFocusLogged: "{mins} دقيقة مسجلة عبر المؤقّت والمهام",
      // Existing sections
      roadmapSub: "رحلة تعلم احترافية لمدة 12 شهرًا — حدّد العناصر المنجزة لتحديث التقدم تلقائيًا.",
      progressLabel: "التقدم", learningObjectives: "أهداف التعلم", topics: "الموضوعات",
      practicalExercises: "التطبيقات العملية", projectAssessment: "المشروع والتقييم",
      tasksSub: "خطّط وأنجز وراجع جلساتك اليومية ({mins} دقيقة يوميًا).",
      searchTasks: "ابحث في المهام", allStatuses: "جميع الحالات", allCategories: "جميع التصنيفات",
      taskList: "قائمة المهام", completeSuffix: "% مكتمل", noTasksMatch: "لا توجد مهام تطابق الفلاتر الحالية.",
      minUnit: "دقيقة", hoursUnit: "س",
      plannerSub: "خطة دراسة يومية لمدة {hours} ساعات ({mins} دقيقة يوميًا) بوتيرة أسبوعية منتظمة.",
      editSchedule: "تعديل الجدول", minutesPerDay: "{mins} دقيقة",
      studyBlocks: "{b1} / {b2} / {b3} / {b4} دقيقة", todayBadge: "اليوم",
      projectsSub: "تتبع تنفيذ المشروعات ومراحل الإنجاز والأدلة العملية.", addProject: "إضافة مشروع",
      labsSub: "صمّم ونفّذ ووثّق المختبرات العملية للبنية التحتية.", addLab: "إضافة مختبر",
      checklistItems: "{done}/{total} عناصر التحقق", openLab: "فتح المختبر", editLab: "تعديل المختبر",
      labEnvSub: "Lenovo ThinkPad P50 · Xeon · 16 GB RAM · 512 GB NVMe",
      virtReadiness: "جاهزية المحاكاة الافتراضية", labPresets: "أوضاع تشغيل المختبر",
      vmAllocations: "توزيع موارد الأجهزة الافتراضية الموصى به",
      readiness0: "تفعيل المحاكاة الافتراضية (VT-x / VT-d) في BIOS/UEFI",
      readiness1: "إعداد منصة Hyper-V أو VMware Workstation",
      readiness2: "توفّر مساحة فارغة لا تقل عن 30 جيجابايت على قرص NVMe SSD",
      readiness3: "إبقاء 4 جيجابايت على الأقل من الذاكرة متاحة لنظام المضيف",
      presetLightweight: "خفيف", presetLightweightDesc: "جهاز واحد · 2 GB RAM · ~4 GB تخزين",
      presetNetworking: "شبكات", presetNetworkingDesc: "3 موجّهات/مبدّلات · 4 GB RAM · ~10 GB تخزين",
      presetWindows: "خادم ويندوز", presetWindowsDesc: "خادم + عميل · 7 GB RAM · ~80 GB تخزين",
      presetAdvanced: "متقدم", presetAdvancedDesc: "عدة أجهزة افتراضية · 12 GB RAM · ~120 GB تخزين",
      presetBudgetOk: "الوضع المحدد يستهلك تقريبًا {ram} GB من أصل 16 GB RAM (يتبقى {free} GB لنظام المضيف) وحوالي {disk} GB مساحة تخزين.",
      presetBudgetWarn: "وضع حمل مرتفع (~{ram} GB / 16 GB RAM). أغلق التطبيقات الثقيلة وأوقف أي جهاز افتراضي غير مستخدم فورًا.",
      labWarning: "توقف وقلّل عدد الأجهزة الافتراضية إذا تجاوز استهلاك الذاكرة 12 جيجابايت أو أصبح الجهاز بطيئًا. اللقطات (Snapshots) ليست نسخًا احتياطية.",
      vmRole: "دور الجهاز الافتراضي", vmVcpu: "الأنوية", vmRam: "الذاكرة", vmGuidance: "الإرشادات",
      vmServer: "Windows Server", vmServerGuide: "تشغيل خادم واحد أو خادمين لمختبر الدومين",
      vmClient: "Windows Client", vmClientGuide: "تشغيل جهاز عميل واحد في كل جلسة عملية",
      vmLinux: "Linux", vmLinuxGuide: "مناسب لأنظمة المراقبة والأتمتة",
      vmFirewall: "Firewall VM", vmFirewallGuide: "تشغيله فقط أثناء مختبرات جدران الحماية",
      notesSub: "ملاحظاتك التقنية الشخصية، أوامر CLI، وخطوات استكشاف الأخطاء.", addNote: "إضافة ملاحظة",
      searchNotes: "ابحث في الملاحظات", noNotesFound: "لا توجد ملاحظات مطابقة.",
      certsSub: "تتبع جاهزيتك للاختبارات وتواريخها المستهدفة.",
      readiness: "الجاهزية", target: "التاريخ المستهدف", notSet: "غير محدد",
      resourcesSub: "خريطة كورسات مجانية ورسمية منظّمة للـ 12 شهراً مع الوثائق التقنية المعتمدة.", addResource: "إضافة كورس / مصدر",
      searchResources: "ابحث في الكورسات والمصادر", openResource: "فتح المصدر", noResourcesFound: "لا توجد كورسات أو مصادر مطابقة.",
      allMonths: "جميع الشهور", allLevels: "جميع المستويات", coursesCompletedCount: "{done}/{total} كورس مكتمل",
      courseMonthField: "شهر الخطة (1–12)", courseLevelField: "المستوى", courseFormatField: "نوع المصدر",
      freeTag: "مجاني",
      // Gemini AI Mentor
      aiMentor: "مرشد Gemini الذكي", aiButtonShort: "Gemini",
      aiDrawerSub: "مرشدك التفاعلي للشبكات والبنية التحتية",
      aiStatusLive: "متصل عبر server.py ({model})",
      aiStatusSession: "متصل بمفتاح الجلسة ({model})",
      aiStatusOffline: "وضع نسخ السياق (بدون مفتاح API)",
      aiNewChat: "محادثة جديدة",
      aiPlaceholder: "اسأل عن VLANs أو OSPF أو FortiGate أو مختبر ThinkPad P50 أو الكورسات...",
      aiSend: "إرسال", aiSending: "جاري التفكير...",
      aiCopyForWeb: "نسخ السياق لـ Gemini Web",
      aiWelcomeMsg: "أهلاً بك! أنا أفهم تلقائياً شهرك الحالي في خطة الـ 12 شهراً ومهامك ومشروعاتك وحدود جهازك ThinkPad P50 (16GB RAM). اسألني أي شيء أو اختر اقتراحاً سريعاً بالأعلى.",
      aiNoKeyGuide: "للدردشة المباشرة، اضبط GEMINI_API_KEY في server.py (أو أدخل مفتاح جلسة مؤقت في الإعدادات). يمكنك أيضاً الضغط على «نسخ السياق لـ Gemini Web» للصق سؤالك مع ملخص تقدمك مباشرة في gemini.google.com!",
      aiChip1: "اشرح شهر الخطة الحالي",
      aiChip2: "مختبر يناسب ThinkPad P50",
      aiChip3: "اقترح كورس مجاني",
      aiChip4: "3 أسئلة مراجعة سريعة",
      aiSaveNote: "حفظ كملاحظة", aiAddTask: "إضافة كمهمة",
      aiSavedAsNote: "تم حفظ رد Gemini في الملاحظات", aiSavedAsTask: "تمت إضافة مقترح Gemini للمهام اليومية",
      aiWebPromptCopied: "تم نسخ السياق الكامل — الصقه مباشرة في Gemini Web!",
      aiGemPromptCopied: "تم نسخ تعليمات Gemini Gem إلى الحافظة",
      // Settings Gemini card
      geminiSettingsTitle: "ربط مساعد Gemini الذكي",
      geminiSettingsDesc: "شغّل التطبيق عبر `python server.py` مع ضبط `GEMINI_API_KEY` (أو ملف `.env.local`) للتشغيل الآمن. بدون مفتاح، يعمل وضع نسخ السياق لـ Gemini Web دائماً.",
      geminiModelLabel: "نموذج Gemini",
      geminiSessionKeyLabel: "مفتاح API مؤقت للجلسة فقط (يُمسح عند إغلاق التبويب)",
      geminiSessionKeyPlaceholder: "AIza... (اختياري إذا كان المفتاح مضبوطاً في server.py)",
      geminiSaveBtn: "حفظ إعدادات Gemini", geminiTestBtn: "فحص الاتصال", geminiCopyGemBtn: "نسخ تعليمات Gem",
      geminiStatusOk: "خادم Gemini جاهز ({model})",
      geminiStatusNoKey: "الخادم يعمل — أضف GEMINI_API_KEY أو مفتاح جلسة للدردشة المباشرة",
      geminiStatusStatic: "وضع ثابت — شغّل `python server.py` لتفعيل الدردشة المباشرة",
      markCompleted: "تحديد كمكتمل", markIncomplete: "تحديد كغير مكتمل",
      analyticsSub: "تقارير التقدم وخريطة النشاط المحسوبة من بياناتك المحلية.",
      exportJson: "تصدير JSON", exportCsv: "تصدير CSV", print: "طباعة التقرير",
      weightedMilestones: "المتوسط الموزون للمراحل", taskCompletion: "إنجاز المهام",
      projectCompletion: "إنجاز المشروعات", completedFocusedTime: "المهام + مؤقّت الدراسة",
      monthlyProgress: "التقدم الشهري", skillsDevelopment: "تطور المهارات", updateSkills: "تحديث المهارات",
      settingsSub: "التفضيلات وإدارة البيانات المحلية.", preferences: "التفضيلات",
      language: "اللغة", theme: "المظهر", dark: "داكن", light: "فاتح",
      dailyStudyHours: "ساعات الدراسة اليومية", savePreferences: "حفظ التفضيلات",
      dataSafety: "أمان البيانات", dataSafetyDesc: "يتم حفظ جميع بياناتك محليًا في هذا المتصفح باستخدام LocalStorage.",
      backupJson: "نسخ احتياطي JSON", restoreJson: "استعادة JSON", resetData: "إعادة ضبط البيانات",
      // Modals & forms
      editTask: "تعديل المهمة", taskTitle: "عنوان المهمة", description: "الوصف", date: "التاريخ",
      durationMin: "المدة (بالدقائق)", category: "التصنيف", priority: "الأولوية", status: "الحالة",
      notesField: "ملاحظات",
      editProject: "تعديل المشروع", projectName: "اسم المشروع", technologies: "التقنيات (مفصولة بفاصلة)",
      completionPct: "نسبة الإنجاز (%)", startDate: "تاريخ البدء", targetDate: "التاريخ المستهدف",
      implSteps: "خطوات التنفيذ (سطر لكل خطوة)", notesEvidence: "ملاحظات وروابط الأدلة",
      labTitle: "عنوان المختبر", objective: "الهدف", reqSoftware: "البرامج المطلوبة (مفصولة بفاصلة)",
      difficulty: "مستوى الصعوبة", topology: "طوبولوجيا الشبكة", addressing: "خطة عنونة IP",
      configSteps: "خطوات الإعداد (سطر لكل خطوة)", completionChecklist: "قائمة التحقق (سطر لكل عنصر)",
      expectedResults: "النتائج المتوقعة", troubleshootingScenarios: "سيناريوهات استكشاف الأخطاء",
      editNote: "تعديل الملاحظة", title: "العنوان", tags: "الوسوم (مفصولة بفاصلة)", noteContent: "المحتوى (ضع الأوامر داخل ``` لعرضها ككتلة CLI قابلة للنسخ)",
      editCert: "تعديل الشهادة", certification: "الشهادة", learningStatus: "حالة التعلم",
      examReadiness: "الجاهزية للاختبار (%)", targetExamDate: "تاريخ الاختبار المستهدف", studyResources: "مصادر الدراسة",
      personalNotes: "ملاحظات شخصية", editWeeklySchedule: "تعديل الجدول الأسبوعي",
      resourceName: "اسم المصدر", resourceUrl: "الرابط الرسمي (https://...)",
      // Canonical values
      "Pending": "قيد الانتظار", "In progress": "قيد التنفيذ", "Completed": "مكتمل",
      "Not started": "لم يبدأ", "Ready": "جاهز",
      "Low": "منخفضة", "Medium": "متوسطة", "High": "عالية",
      "Beginner": "مبتدئ", "Intermediate": "متوسط", "Advanced": "متقدم",
      "Saturday": "السبت", "Sunday": "الأحد", "Monday": "الاثنين", "Tuesday": "الثلاثاء",
      "Wednesday": "الأربعاء", "Thursday": "الخميس", "Friday": "الجمعة",
      // Toasts & confirms
      toastTaskUpdated: "تم تحديث المهمة", toastTaskAdded: "تمت إضافة المهمة", toastTaskDeleted: "تم حذف المهمة",
      toastTaskDone: "تم إكمال المهمة", toastTaskReopened: "تمت إعادة فتح المهمة",
      toastProjectUpdated: "تم تحديث المشروع", toastProjectAdded: "تمت إضافة المشروع", toastProjectDeleted: "تم حذف المشروع",
      toastLabUpdated: "تم تحديث المختبر", toastLabAdded: "تمت إضافة المختبر", toastLabDeleted: "تم حذف المختبر",
      toastNoteUpdated: "تم تحديث الملاحظة", toastNoteAdded: "تمت إضافة الملاحظة", toastNoteDeleted: "تم حذف الملاحظة",
      toastMdExported: "تم تصدير الملاحظة بصيغة Markdown",
      toastCertUpdated: "تم تحديث الشهادة",
      toastResourceAdded: "تمت إضافة المصدر", toastResourceDeleted: "تم حذف المصدر",
      toastResourceDone: "تم تحديد المصدر كمكتمل", toastResourceUndone: "تم إلغاء اكتمال المصدر",
      toastPlannerUpdated: "تم تحديث الجدول الأسبوعي", toastPrefsSaved: "تم حفظ التفضيلات",
      toastSkillsUpdated: "تم تحديث المهارات",
      toastJsonExported: "تم تصدير النسخة الاحتياطية JSON", toastCsvExported: "تم تصدير تقرير CSV",
      toastBackupRestored: "تمت استعادة النسخة الاحتياطية بنجاح", toastBackupInvalid: "الملف المحدد ليس نسخة احتياطية صالحة لـ InfraPath.",
      toastDataReset: "تمت إعادة ضبط بيانات التطبيق", toastCorruptData: "تعذّرت قراءة البيانات المحفوظة، وتم تحميل الحالة الافتراضية.",
      toastInvalidUrl: "يرجى إدخال رابط صحيح يبدأ بـ http:// أو https://.",
      toastNotifPending: "لديك {count} مهام قيد الانتظار مجدولة لليوم.",
      toastNotifClear: "أنجزت جميع مهام اليوم! حافظ على استمراريتك.",
      confirmDeleteTask: "هل تريد حذف هذه المهمة؟ لا يمكن التراجع عن هذا الإجراء.",
      confirmDeleteProject: "هل تريد حذف هذا المشروع؟ لا يمكن التراجع عن هذا الإجراء.",
      confirmDeleteLab: "هل تريد حذف هذا المختبر العملي؟ لا يمكن التراجع عن هذا الإجراء.",
      confirmDeleteNote: "هل تريد حذف هذه الملاحظة؟ لا يمكن التراجع عن هذا الإجراء.",
      confirmDeleteResource: "هل تريد حذف هذا المصدر؟",
      confirmRestore: "هل تريد استعادة هذه النسخة الاحتياطية واستبدال بياناتك الحالية؟",
      confirmReset: "هل تريد إعادة ضبط جميع بيانات التطبيق إلى الحالة الافتراضية؟"
    }
  };

  const navItems = [
    "dashboard", "roadmap", "tasks", "planner", "projects",
    "labs", "labenv", "toolkit", "notes", "certs", "resources",
    "analytics", "settings"
  ];

  function initialTasks() {
    const todayStr = localIso();
    const categories = ["Networking", "Theory", "Lab", "Revision"];
    const titles = [
      "Review today's networking objective",
      "Complete a 40-minute practical lab",
      "Troubleshoot one connectivity scenario",
      "Document commands and observations"
    ];
    return titles.map((title, i) => ({
      id: "demo-" + i,
      title,
      description: "A realistic learning block based on the daily study routine.",
      date: todayStr,
      duration: i === 1 ? 40 : i === 2 ? 30 : i === 3 ? 20 : 30,
      category: categories[i],
      priority: i === 1 ? "High" : "Medium",
      status: i < 1 ? "In progress" : "Pending",
      notes: "",
      demo: true
    }));
  }

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function createInitialState() {
    return {
      version: 1,
      settings: {
        language: "en",
        theme: "light",
        dailyHours: 2,
        sidebarCollapsed: false,
        labPreset: "networking",
        timerMuted: false,
        geminiModel: "gemini-3.8-flash",
        weeklySchedule: {
          Saturday: "Networking theory",
          Sunday: "Packet Tracer practical labs",
          Monday: "Networking concepts and troubleshooting",
          Tuesday: "Windows Server and Active Directory",
          Wednesday: "Practical lab exercises",
          Thursday: "Review and mini-project",
          Friday: "Rest or optional revision"
        }
      },
      tasks: initialTasks(),
      projects: clone(window.InfraData.projects),
      labs: clone(window.InfraData.labs),
      notes: [
        { id: "n1", title: "TCP vs UDP", category: "Networking", tags: ["OSI", "Transport"], content: "TCP provides ordered, reliable delivery with sequencing and acknowledgments. UDP is connectionless and is commonly used where speed or low overhead matters." },
        { id: "n2", title: "Useful Windows Network Commands", category: "PowerShell", tags: ["Troubleshooting", "Windows"], content: "Essential Windows network diagnostics:\n\n```powershell\nipconfig /all\nGet-NetIPConfiguration\nTest-NetConnection <host> -TraceRoute\nResolve-DnsName <name>\n```" },
        { id: "n3", title: "IPv4 Subnetting Quick Reference", category: "Cisco", tags: ["Subnetting", "CIDR"], content: "Common CIDR prefixes:\n\n```text\n/24 = 255.255.255.0   (254 hosts)\n/25 = 255.255.255.128 (126 hosts)\n/26 = 255.255.255.192 (62 hosts)\n/27 = 255.255.255.224 (30 hosts)\n/30 = 255.255.255.252 (2 hosts - point-to-point)\n```" }
      ],
      resources: clone(window.InfraData.resources),
      certifications: clone(window.InfraData.certifications),
      roadmapChecks: {},
      monthProgress: {},
      labReadiness: [false, false, false, false],
      studySessions: {},
      flashcardProgress: {},
      customFlashcards: [],
      skills: { Networking: 35, Switching: 18, Routing: 15, Security: 10, "Windows Server": 12, Virtualization: 8, Automation: 5, Monitoring: 7 },
      recent: [{ id: "r1", text: "Application initialized", date: localIso() }]
    };
  }

  function safeUrl(url) {
    const s = String(url || "").trim();
    if (/^https?:\/\//i.test(s)) return s;
    return "https://learn.microsoft.com/";
  }

  function normalizeState(raw) {
    const base = createInitialState();
    if (!raw || typeof raw !== "object") return base;
    const rawSettings = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
    const mergedSchedule = Object.assign({}, base.settings.weeklySchedule, rawSettings.weeklySchedule && typeof rawSettings.weeklySchedule === "object" ? rawSettings.weeklySchedule : {});
    const language = rawSettings.language === "ar" ? "ar" : "en";
    const theme = rawSettings.theme === "dark" ? "dark" : "light";
    const dailyHours = Math.max(1, Math.min(12, Number(rawSettings.dailyHours) || base.settings.dailyHours));
    const labPreset = LAB_PRESETS.some(p => p.id === rawSettings.labPreset) ? rawSettings.labPreset : base.settings.labPreset;
    const allowedModels = ["gemini-3.8-flash", "gemini-4-argon", "gemini-3.5-flash-lite"];
    const geminiModel = allowedModels.includes(rawSettings.geminiModel) ? rawSettings.geminiModel : base.settings.geminiModel;
    const seedResMap = Object.fromEntries((window.InfraData.resources || []).map(r => [r.id, r]));

    const cleanSessions = {};
    if (raw.studySessions && typeof raw.studySessions === "object") {
      Object.entries(raw.studySessions).forEach(([k, v]) => {
        const mins = Math.max(0, Number(v) || 0);
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && mins > 0) cleanSessions[k] = Math.round(mins);
      });
    }

    const cleanFcProgress = {};
    if (raw.flashcardProgress && typeof raw.flashcardProgress === "object") {
      Object.entries(raw.flashcardProgress).forEach(([k, v]) => {
        if (v === "mastered" || v === "review") cleanFcProgress[k] = v;
      });
    }

    return {
      version: 1,
      settings: {
        language,
        theme,
        dailyHours,
        sidebarCollapsed: Boolean(rawSettings.sidebarCollapsed),
        labPreset,
        timerMuted: Boolean(rawSettings.timerMuted),
        geminiModel,
        weeklySchedule: mergedSchedule
      },
      tasks: Array.isArray(raw.tasks) ? raw.tasks.map(item => ({
        id: String(item.id || uid("task")),
        title: String(item.title || ""),
        description: String(item.description || ""),
        date: String(item.date || localIso()),
        duration: Math.max(5, Math.min(480, Number(item.duration) || 30)),
        category: String(item.category || "Networking"),
        priority: ["Low", "Medium", "High"].includes(item.priority) ? item.priority : "Medium",
        status: ["Pending", "In progress", "Completed"].includes(item.status) ? item.status : "Pending",
        notes: String(item.notes || ""),
        demo: Boolean(item.demo)
      })) : base.tasks,
      projects: Array.isArray(raw.projects) ? raw.projects.map(item => {
        let progress = Math.max(0, Math.min(100, Number(item.progress) || 0));
        let status = ["Not started", "In progress", "Completed"].includes(item.status) ? item.status : "Not started";
        if (status === "Completed" && progress < 100) progress = 100;
        if (progress === 100) status = "Completed";
        else if (progress > 0 && status === "Not started") status = "In progress";
        return {
          id: String(item.id || uid("project")),
          name: String(item.name || ""),
          description: String(item.description || ""),
          technologies: Array.isArray(item.technologies) ? item.technologies.map(String) : [],
          status,
          progress,
          start: String(item.start || ""),
          target: String(item.target || ""),
          steps: Array.isArray(item.steps) ? item.steps.map(String) : [],
          notes: String(item.notes || "")
        };
      }) : base.projects,
      labs: Array.isArray(raw.labs) ? raw.labs.map(item => ({
        id: String(item.id || uid("lab")),
        title: String(item.title || ""),
        objective: String(item.objective || ""),
        software: Array.isArray(item.software) ? item.software.map(String) : [],
        difficulty: ["Beginner", "Intermediate", "Advanced"].includes(item.difficulty) ? item.difficulty : "Beginner",
        topology: String(item.topology || ""),
        addressing: String(item.addressing || ""),
        steps: Array.isArray(item.steps) ? item.steps.map(String) : [],
        checklist: Array.isArray(item.checklist) ? item.checklist.map(String) : [],
        checkedItems: Array.isArray(item.checkedItems) ? item.checkedItems.map(Number).filter(n => Number.isInteger(n) && n >= 0) : [],
        expected: String(item.expected || ""),
        troubleshooting: String(item.troubleshooting || ""),
        notes: String(item.notes || "")
      })) : base.labs,
      notes: Array.isArray(raw.notes) ? raw.notes.map(item => ({
        id: String(item.id || uid("note")),
        title: String(item.title || ""),
        category: String(item.category || "Networking"),
        tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
        content: String(item.content || "")
      })) : base.notes,
      resources: Array.isArray(raw.resources) ? raw.resources.map(item => {
        const seed = seedResMap[item.id] || {};
        const monthVal = Number(item.month || seed.month || 0);
        return {
          id: String(item.id || uid("res")),
          name: String(item.name || ""),
          description: String(item.description || ""),
          category: String(item.category || seed.category || "Networking"),
          month: monthVal >= 1 && monthVal <= 12 ? monthVal : 1,
          level: ["Beginner", "Intermediate", "Advanced"].includes(item.level) ? item.level : (seed.level || "Intermediate"),
          format: String(item.format || seed.format || "Docs"),
          cost: String(item.cost || seed.cost || "Free"),
          duration: String(item.duration || seed.duration || ""),
          url: safeUrl(item.url),
          completed: Boolean(item.completed),
          notes: String(item.notes || "")
        };
      }) : base.resources,
      certifications: Array.isArray(raw.certifications) ? raw.certifications.map(item => {
        let readiness = Math.max(0, Math.min(100, Number(item.readiness) || 0));
        let status = ["Not started", "In progress", "Ready", "Completed"].includes(item.status) ? item.status : "Not started";
        if (status === "Completed" && readiness < 100) readiness = 100;
        if (readiness === 100 && status === "Not started") status = "Completed";
        return {
          id: String(item.id || uid("cert")),
          name: String(item.name || ""),
          provider: String(item.provider || ""),
          status,
          readiness,
          target: String(item.target || ""),
          resources: String(item.resources || ""),
          topics: Array.isArray(item.topics) ? item.topics.map(String) : [],
          notes: String(item.notes || "")
        };
      }) : base.certifications,
      roadmapChecks: raw.roadmapChecks && typeof raw.roadmapChecks === "object" ? clone(raw.roadmapChecks) : {},
      monthProgress: raw.monthProgress && typeof raw.monthProgress === "object" ? clone(raw.monthProgress) : {},
      labReadiness: Array.isArray(raw.labReadiness) ? [0, 1, 2, 3].map(i => Boolean(raw.labReadiness[i])) : base.labReadiness,
      studySessions: cleanSessions,
      flashcardProgress: cleanFcProgress,
      customFlashcards: Array.isArray(raw.customFlashcards) ? raw.customFlashcards.map(c => ({
        id: String(c.id || uid("fc")),
        category: String(c.category || STUDY_CATEGORIES[0]),
        q: String(c.q || ""),
        a: String(c.a || "")
      })).filter(c => c.q && c.a) : [],
      skills: raw.skills && typeof raw.skills === "object"
        ? Object.fromEntries(Object.entries(Object.assign({}, base.skills, raw.skills)).map(([k, v]) => [k, Math.max(0, Math.min(100, Number(v) || 0))]))
        : base.skills,
      recent: Array.isArray(raw.recent) ? raw.recent : base.recent
    };
  }

  let state = loadState();
  let dialogCallback = null;
  const openMonths = new Set([1]);
  const filters = {
    taskSearch: "", taskStatus: "", taskCategory: "",
    noteSearch: "", noteCategory: "",
    resourceSearch: "", resourceCategory: "", resourceMonth: "", resourceLevel: "",
    cliSearch: "", cliPlatform: ""
  };

  // Gemini AI Mentor runtime state
  const SESSION_KEY_STORAGE = "infraPathPro.geminiSessionKey";
  const aiState = {
    open: false,
    busy: false,
    serverMode: false,
    serverConfigured: false,
    previousInteractionId: "",
    draft: "",
    messages: []
  };

  function getSessionApiKey() {
    try { return (sessionStorage.getItem(SESSION_KEY_STORAGE) || "").trim(); } catch (_) { return ""; }
  }

  function setSessionApiKey(val) {
    try {
      const cleaned = String(val || "").trim();
      if (cleaned) sessionStorage.setItem(SESSION_KEY_STORAGE, cleaned);
      else sessionStorage.removeItem(SESSION_KEY_STORAGE);
    } catch (_) {}
  }

  // Toolkit UI state
  const toolkitState = {
    tab: "subnet",
    subnetIp: "192.168.10.45",
    subnetCidr: 24,
    subnetSplit: 4,
    studyMode: "flashcards",
    studyCategory: "",
    fcIndex: 0,
    fcFlipped: false,
    quizIndex: 0,
    quizScore: 0,
    quizSelected: null,
    quizFinished: false
  };

  // Focus Timer runtime state (persists across route switches)
  const timer = {
    presetId: "focus",
    totalSeconds: 25 * 60,
    remainingSeconds: 25 * 60,
    running: false,
    intervalId: null,
    popoverOpen: false
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) throw new Error("Unsupported or invalid backup");
      return normalizeState(parsed);
    } catch (error) {
      const fresh = createInitialState();
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch (_) {}
      setTimeout(() => toast(t("toastCorruptData")), 50);
      return fresh;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      toast("LocalStorage quota exceeded.");
    }
  }

  function lang() { return state?.settings?.language === "ar" ? "ar" : "en"; }

  function t(key, vars) {
    const dict = translations[lang()] || translations.en;
    let str = dict[key] ?? translations.en[key] ?? key;
    if (vars) {
      Object.entries(vars).forEach(([k, v]) => {
        str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
      });
    }
    return str;
  }

  function monthTitle(m) { return lang() === "ar" && m.titleAr ? m.titleAr : m.title; }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  }

  function safeClass(val, allowed, fallback) {
    const lower = String(val || "").toLowerCase();
    return allowed.includes(lower) ? lower : fallback;
  }

  function toast(message) {
    const region = document.getElementById("toastRegion");
    if (!region) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("fallback");
      }
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast(t("copied"));
  }

  // Gentle Web Audio Chime (100% offline, no external sound files)
  function playTimerChime() {
    if (state.settings.timerMuted) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [587.33, 880]; // D5 -> A5
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.16;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    } catch (_) {}
  }

  // Focus Timer Functions
  function formatTime(secs) {
    const s = Math.max(0, Math.floor(secs));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function timerPresetLabel(id) {
    const map = {
      focus: "timerPresetFocus", theory: "timerPresetTheory", lab: "timerPresetLab",
      revision: "timerPresetRevision", break: "timerPresetBreak"
    };
    return t(map[id] || "timerPresetFocus");
  }

  function logStudyMinutes(minutes) {
    const mins = Math.max(1, Math.round(minutes));
    const key = localIso();
    state.studySessions[key] = (Number(state.studySessions[key]) || 0) + mins;
    saveState();
    const route = routeName();
    if (route === "dashboard" || route === "analytics") renderCurrent();
  }

  function updateTimerUI() {
    const label = document.getElementById("timerLabel");
    const btn = document.getElementById("timerButton");
    if (label) label.textContent = formatTime(timer.remainingSeconds);
    if (btn) {
      btn.classList.toggle("running", timer.running);
      btn.title = t("focusTimer");
      btn.setAttribute("aria-expanded", String(timer.popoverOpen));
    }
    const pop = document.getElementById("timerPopover");
    if (pop && timer.popoverOpen) {
      renderTimerPopover();
    }
  }

  function renderTimerPopover() {
    const pop = document.getElementById("timerPopover");
    if (!pop) return;
    const preset = TIMER_PRESETS.find(p => p.id === timer.presetId) || TIMER_PRESETS[0];
    const loggedToday = state.studySessions[localIso()] || 0;
    const elapsedMins = Math.max(1, Math.round((timer.totalSeconds - timer.remainingSeconds) / 60)) || preset.minutes;
    const logMins = timer.remainingSeconds < timer.totalSeconds ? elapsedMins : preset.minutes;

    pop.innerHTML = `
      <div class="timer-pop-head">
        <strong>${esc(t("focusTimer"))}</strong>
        <button type="button" class="timer-link-btn" data-timer-action="toggle-mute">${esc(state.settings.timerMuted ? t("timerUnmute") : t("timerMute"))}</button>
      </div>
      <div class="timer-display">${formatTime(timer.remainingSeconds)}</div>
      <div class="timer-presets">
        ${TIMER_PRESETS.map(p => `<button type="button" class="timer-preset-btn ${p.id === timer.presetId ? "active" : ""}" data-timer-preset="${p.id}">${esc(timerPresetLabel(p.id))}</button>`).join("")}
      </div>
      <div class="timer-controls">
        <button type="button" class="btn ${timer.running ? "btn-secondary" : "btn-emerald"}" data-timer-action="toggle-run">${esc(timer.running ? t("timerPause") : t("timerStart"))}</button>
        <button type="button" class="btn btn-secondary" data-timer-action="reset">${esc(t("timerReset"))}</button>
      </div>
      <div class="timer-footer">
        <span>${esc(t("timerLoggedToday", { mins: loggedToday }))}</span>
        ${!preset.isBreak ? `<button type="button" class="timer-link-btn" data-timer-action="log-now">+ ${esc(t("timerLogNow", { mins: logMins }))}</button>` : ""}
      </div>
    `;
  }

  function stopTimerInterval() {
    if (timer.intervalId) {
      clearInterval(timer.intervalId);
      timer.intervalId = null;
    }
    timer.running = false;
  }

  function startTimer() {
    if (timer.running) return;
    if (timer.remainingSeconds <= 0) {
      const preset = TIMER_PRESETS.find(p => p.id === timer.presetId) || TIMER_PRESETS[0];
      timer.remainingSeconds = preset.minutes * 60;
    }
    timer.running = true;
    timer.intervalId = setInterval(() => {
      timer.remainingSeconds -= 1;
      if (timer.remainingSeconds <= 0) {
        timer.remainingSeconds = 0;
        stopTimerInterval();
        const preset = TIMER_PRESETS.find(p => p.id === timer.presetId) || TIMER_PRESETS[0];
        playTimerChime();
        if (preset.isBreak) {
          toast(t("toastBreakDone"));
        } else {
          logStudyMinutes(preset.minutes);
          toast(t("toastTimerDone", { mins: preset.minutes }));
        }
      }
      updateTimerUI();
    }, 1000);
    updateTimerUI();
  }

  function selectTimerPreset(presetId) {
    const preset = TIMER_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    stopTimerInterval();
    timer.presetId = preset.id;
    timer.totalSeconds = preset.minutes * 60;
    timer.remainingSeconds = preset.minutes * 60;
    updateTimerUI();
  }

  // Activity, Streak & Progress Calculations
  function dayActivityMinutes(dateStr) {
    const timerMins = Number(state.studySessions[dateStr]) || 0;
    const taskMins = state.tasks.reduce((sum, item) => sum + (item.status === "Completed" && item.date === dateStr ? (Number(item.duration) || 0) : 0), 0);
    return timerMins + taskMins;
  }

  function calculateStreak() {
    const todayStr = localIso();
    const activeToday = dayActivityMinutes(todayStr) > 0;
    let streak = 0;
    let offset = activeToday ? 0 : 1;
    while (offset < 365) {
      const dStr = shiftDate(offset);
      if (dayActivityMinutes(dStr) > 0) {
        streak++;
        offset++;
      } else {
        break;
      }
    }
    return { count: streak, activeToday };
  }

  function totalLoggedMinutesAllTime() {
    const timerTotal = Object.values(state.studySessions).reduce((a, b) => a + (Number(b) || 0), 0);
    const taskTotal = state.tasks.reduce((a, x) => a + (x.status === "Completed" ? Number(x.duration) || 0 : 0), 0);
    return timerTotal + taskTotal;
  }

  function updateSidebarCollapseUI() {
    const collapsed = Boolean(state.settings.sidebarCollapsed);
    const isRtl = lang() === "ar";
    document.getElementById("appShell")?.classList.toggle("sidebar-collapsed", collapsed);
    document.getElementById("sidebar")?.classList.toggle("collapsed", collapsed);
    const btn = document.getElementById("sidebarCollapse");
    if (btn) {
      const arrow = collapsed ? (isRtl ? "‹" : "›") : (isRtl ? "›" : "‹");
      btn.textContent = arrow;
      const label = collapsed ? t("expandSidebar") : t("collapseSidebar");
      btn.title = label;
      btn.setAttribute("aria-label", label);
      btn.setAttribute("aria-expanded", String(!collapsed));
    }
  }

  function applyPreferences() {
    const isRtl = lang() === "ar";
    document.documentElement.setAttribute("data-theme", state.settings.theme);
    document.documentElement.setAttribute("lang", lang());
    document.documentElement.setAttribute("dir", isRtl ? "rtl" : "ltr");
    const themeBtn = document.getElementById("themeToggle");
    if (themeBtn) {
      themeBtn.textContent = state.settings.theme === "dark" ? "☾" : "☀";
      themeBtn.title = t("toggleTheme");
      themeBtn.setAttribute("aria-label", t("toggleTheme"));
    }
    const notifBtn = document.getElementById("notificationButton");
    if (notifBtn) {
      notifBtn.title = t("notifications");
      notifBtn.setAttribute("aria-label", t("notifications"));
    }
    const mobileBtn = document.getElementById("mobileMenu");
    if (mobileBtn) mobileBtn.setAttribute("aria-label", t("openMenu"));
    const searchInput = document.getElementById("globalSearch");
    if (searchInput) searchInput.placeholder = t("searchPlaceholder");
    const profileName = document.getElementById("profileName");
    if (profileName) profileName.textContent = t("learner");
    const dialogClose = document.getElementById("dialogClose");
    if (dialogClose) dialogClose.setAttribute("aria-label", t("close"));
    const dialogCancel = document.getElementById("dialogCancel");
    if (dialogCancel) dialogCancel.textContent = t("cancel");
    const dialogSave = document.getElementById("dialogSave");
    if (dialogSave) dialogSave.textContent = t("save");
    const aiBtn = document.getElementById("aiButton");
    if (aiBtn) aiBtn.title = t("aiMentor");
    const aiLabel = document.getElementById("aiButtonLabel");
    if (aiLabel) aiLabel.textContent = t("aiButtonShort");
    updateSidebarCollapseUI();
    updateTimerUI();
    if (aiState.open) renderAiDrawer();
  }

  function renderNav() {
    document.getElementById("navList").innerHTML = navItems.map(key =>
      `<a class="nav-item" href="#${key}" data-route="${key}" title="${esc(t(key))}"><span class="nav-icon" aria-hidden="true">${ICONS[key] || ""}</span><span class="nav-label">${esc(t(key))}</span></a>`
    ).join("");
  }

  function routeName() {
    const hash = location.hash.replace("#", "");
    return navItems.includes(hash) ? hash : "dashboard";
  }

  function setRouteActive(route) {
    document.querySelectorAll(".nav-item").forEach(el => {
      const active = el.dataset.route === route;
      el.classList.toggle("active", active);
      if (active) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    const bc = document.getElementById("breadcrumb");
    if (bc) {
      bc.innerHTML = `<a href="#dashboard">${esc(t("brand"))}</a> <span>/</span> <strong>${esc(t(route))}</strong>`;
    }
  }

  function taskStats() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(x => x.status === "Completed").length;
    return { total, completed, pending: total - completed, rate: total ? Math.round((completed / total) * 100) : 0 };
  }

  function monthChecklistItems(monthObj) {
    return [
      ...monthObj.objectives.map((text, idx) => ({ key: `o${idx}`, group: "objectives", text })),
      ...monthObj.practical.map((text, idx) => ({ key: `p${idx}`, group: "practical", text })),
      ...monthObj.assessment.map((text, idx) => ({ key: `a${idx}`, group: "assessment", text }))
    ];
  }

  function monthProgress(month) {
    const monthObj = window.InfraData.roadmap.find(m => m.month === month);
    if (!monthObj) return 0;
    const items = monthChecklistItems(monthObj);
    const checks = state.roadmapChecks[month];
    if (Array.isArray(checks)) {
      const validDone = checks.filter(k => items.some(it => it.key === k)).length;
      return items.length ? Math.round((validDone / items.length) * 100) : 0;
    }
    if (state.monthProgress && state.monthProgress[month] != null) {
      return Math.max(0, Math.min(100, Number(state.monthProgress[month]) || 0));
    }
    return 0;
  }

  function overallProgress() {
    const months = window.InfraData.roadmap.map(m => monthProgress(m.month));
    const monthAvg = months.length ? months.reduce((a, b) => a + b, 0) / months.length : 0;
    const projectAvg = state.projects.length
      ? state.projects.reduce((a, p) => a + Math.max(0, Math.min(100, Number(p.progress) || 0)), 0) / state.projects.length
      : 0;
    const taskRate = taskStats().rate;
    const certAvg = state.certifications.length
      ? state.certifications.reduce((a, c) => a + Math.max(0, Math.min(100, Number(c.readiness) || 0)), 0) / state.certifications.length
      : 0;
    return Math.round(monthAvg * 0.40 + projectAvg * 0.25 + taskRate * 0.20 + certAvg * 0.15);
  }

  function getSmartNextAction() {
    const todayStr = localIso();
    const todayPending = state.tasks
      .filter(item => item.date === todayStr && item.status !== "Completed")
      .sort((a, b) => (b.priority === "High" ? 1 : 0) - (a.priority === "High" ? 1 : 0));
    if (todayPending.length) {
      const task = todayPending[0];
      return {
        title: t("nextActionTaskTitle", { title: task.title }),
        desc: t("nextActionTaskDesc", { duration: task.duration, category: task.category }),
        btn: t("nextActionTaskBtn"),
        action: "goto-tasks"
      };
    }
    const activeProject = state.projects.find(p => p.status === "In progress" && Number(p.progress) < 100);
    if (activeProject) {
      return {
        title: t("nextActionProjTitle", { name: activeProject.name }),
        desc: t("nextActionProjDesc", { progress: activeProject.progress || 0 }),
        btn: t("nextActionProjBtn"),
        action: "goto-projects"
      };
    }
    const nextLab = state.labs.find(l => (l.checkedItems || []).length < (l.checklist || []).length);
    if (nextLab) {
      return {
        title: t("nextActionLabTitle", { title: nextLab.title }),
        desc: t("nextActionLabDesc", { done: (nextLab.checkedItems || []).length, total: (nextLab.checklist || []).length }),
        btn: t("nextActionLabBtn"),
        labId: nextLab.id
      };
    }
    const nextMonth = window.InfraData.roadmap.find(m => monthProgress(m.month) < 100);
    if (nextMonth) {
      return {
        title: t("nextActionMonthTitle", { month: nextMonth.month, title: monthTitle(nextMonth) }),
        desc: t("nextActionMonthDesc"),
        btn: t("nextActionMonthBtn"),
        action: "goto-roadmap"
      };
    }
    return {
      title: t("nextActionQuizTitle"),
      desc: t("nextActionQuizDesc"),
      btn: t("nextActionQuizBtn"),
      action: "goto-quiz"
    };
  }

  function statCard(label, value, meta, iconSvg, variant = "") {
    return `<div class="card stat-card"><div><div class="stat-label">${esc(label)}</div><div class="stat-value">${esc(value)}</div><div class="stat-meta">${esc(meta)}</div></div><div class="stat-icon ${variant}" aria-hidden="true">${iconSvg}</div></div>`;
  }

  function taskRow(task) {
    const prioClass = safeClass(task.priority, ["high", "medium", "low"], "medium");
    const pillClass = task.status === "Completed" ? "pill-success" : `pill-${prioClass}`;
    return `<div class="task-row ${task.status === "Completed" ? "done" : ""}">
      <input class="task-check" type="checkbox" data-toggle-task="${esc(task.id)}" ${task.status === "Completed" ? "checked" : ""} aria-label="${esc(task.title)}">
      <div>
        <div class="task-title">${esc(task.title)}</div>
        <div class="task-meta">${esc(task.category)} · ${task.duration} ${esc(t("minUnit"))} · ${esc(t(task.priority))}</div>
      </div>
      <span class="pill ${pillClass}">${esc(t(task.status))}</span>
    </div>`;
  }

  function renderDashboard() {
    const todayStr = localIso();
    const stats = taskStats();
    const progress = overallProgress();
    const streak = calculateStreak();
    const current = window.InfraData.roadmap.find(m => monthProgress(m.month) < 100) || window.InfraData.roadmap[11];
    const todays = state.tasks.filter(item => item.date === todayStr);
    const doneProjects = state.projects.filter(p => p.status === "Completed" || Number(p.progress) >= 100).length;
    const next = getSmartNextAction();

    document.getElementById("view").innerHTML = `
      <div class="page-header">
        <div><h1>${esc(t("welcome"))}</h1><p>${esc(t("overview"))}</p></div>
        <div class="header-actions">
          <button class="btn btn-secondary" type="button" data-action="goto-toolkit">${esc(t("toolkit"))}</button>
          <button class="btn btn-primary" type="button" data-action="add-task">+ ${esc(t("addTask"))}</button>
        </div>
      </div>
      <section class="next-action-card">
        <div>
          <span class="next-action-badge">⚡ ${esc(t("nextActionBadge"))}</span>
          <h2>${esc(next.title)}</h2>
          <p>${esc(next.desc)}</p>
        </div>
        <div>
          ${next.labId
            ? `<button class="btn btn-primary" type="button" data-open-lab="${esc(next.labId)}">${esc(next.btn)}</button>`
            : `<button class="btn btn-primary" type="button" data-action="${esc(next.action)}">${esc(next.btn)}</button>`}
        </div>
      </section>
      <section class="stats-grid">
        ${statCard(t("progress"), progress + "%", t("ofRoadmap"), ICONS.analytics)}
        ${statCard(t("currentMonth"), `${t("monthLabel")} ${current.month}`, monthTitle(current), ICONS.roadmap)}
        ${statCard(t("completed"), `${stats.completed}/${stats.total}`, `${stats.pending} ${t("pending")}`, ICONS.tasks, "emerald")}
        ${statCard(t("streak"), `${streak.count} ${t("daysUnit")}`, streak.activeToday ? t("activeToday") : t("keepGoing"), ICONS.flame, "emerald")}
      </section>
      <section class="dashboard-grid">
        <div class="card">
          <div class="card-header"><h2>${esc(t("today"))}</h2><button class="btn btn-secondary" type="button" data-action="goto-tasks">${esc(t("tasks"))}</button></div>
          <div class="card-body">${todays.length ? todays.map(taskRow).join("") : `<p class="task-meta">${esc(t("noTasksToday"))}</p>`}</div>
        </div>
        <div class="card">
          <div class="card-header"><h2>${esc(t("progress"))}</h2></div>
          <div class="card-body dashboard-progress-wrap">
            <div class="progress-ring-wrap"><div class="progress-ring" style="--value:${progress}"><span>${progress}%</span></div></div>
            <div>
              <div class="stat-label">${esc(t("projectsDone"))}</div>
              <div class="stat-value">${doneProjects}/${state.projects.length}</div>
              <div class="stat-meta" style="margin-top:6px">${state.settings.dailyHours * 7} ${esc(t("hoursPlannedWeek"))}</div>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2>${esc(t("weeklyObjectives"))}</h2><button class="btn btn-secondary" type="button" data-action="goto-planner">${esc(t("planner"))}</button></div>
          <div class="card-body">${DAYS_ORDER.slice(0, 5).map(day => `
            <div class="task-row check-only" style="cursor:default">
              <span class="nav-icon flip-rtl" aria-hidden="true">›</span>
              <div><div class="task-title">${esc(t(day))}</div><div class="task-meta">${esc(state.settings.weeklySchedule[day] || "")}</div></div>
            </div>`).join("")}</div>
        </div>
        <div class="card">
          <div class="card-header"><h2>${esc(t("upcomingMilestones"))}</h2><button class="btn btn-secondary" type="button" data-action="goto-roadmap">${esc(t("roadmap"))}</button></div>
          <div class="card-body">${window.InfraData.roadmap.slice(current.month - 1, Math.min(current.month + 2, 12)).map(m => `
            <div class="task-row">
              <span class="nav-icon" aria-hidden="true">${ICONS.roadmap}</span>
              <div><div class="task-title">${esc(monthTitle(m))}</div><div class="task-meta">${esc(t("monthLabel"))} ${m.month} · ${m.hours} ${esc(t("studyHoursUnit"))}</div></div>
              <span class="pill ${monthProgress(m.month) === 100 ? "pill-success" : "pill-info"}">${monthProgress(m.month)}%</span>
            </div>`).join("")}</div>
        </div>
      </section>`;
  }

  function renderRoadmap() {
    document.getElementById("view").innerHTML = `
      <div class="page-header"><div><h1>${esc(t("roadmap"))}</h1><p>${esc(t("roadmapSub"))}</p></div></div>
      <div class="roadmap-grid">${window.InfraData.roadmap.map(m => {
        const pct = monthProgress(m.month);
        const checkedSet = new Set(state.roadmapChecks[m.month] || []);
        const isOpen = openMonths.has(m.month);
        const renderCheckGroup = (items, prefix) => items.map((item, idx) => {
          const key = `${prefix}${idx}`;
          const checked = checkedSet.has(key);
          return `<li><label class="check-item ${checked ? "checked" : ""}"><input type="checkbox" data-roadmap-month="${m.month}" data-roadmap-key="${key}" ${checked ? "checked" : ""}><span>${esc(item)}</span></label></li>`;
        }).join("");

        return `<article class="card month-card ${isOpen ? "open" : ""}">
          <button class="month-summary" type="button" data-toggle-month="${m.month}" aria-expanded="${isOpen}">
            <span class="month-number">${m.month}</span>
            <div><div class="month-title">${esc(monthTitle(m))}</div><div class="month-hours">${m.hours} ${esc(t("studyHoursUnit"))}</div></div>
            <div class="month-progress"><div class="month-progress-text"><span>${esc(t("progressLabel"))}</span><strong>${pct}%</strong></div><div class="progress-line"><span style="width:${pct}%"></span></div></div>
            <span class="month-chevron" aria-hidden="true">⌄</span>
          </button>
          <div class="month-details">
            <div><strong>${esc(t("learningObjectives"))}</strong><ul class="check-list">${renderCheckGroup(m.objectives, "o")}</ul></div>
            <div><strong>${esc(t("topics"))}</strong><ul class="detail-list">${m.topics.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
            <div><strong>${esc(t("practicalExercises"))}</strong><ul class="check-list">${renderCheckGroup(m.practical, "p")}</ul></div>
            <div><strong>${esc(t("projectAssessment"))}</strong><div class="task-meta" style="margin:6px 0 8px"><b>${esc(m.project)}</b></div><ul class="check-list">${renderCheckGroup(m.assessment, "a")}</ul></div>
          </div>
        </article>`;
      }).join("")}</div>`;
  }

  function renderTasks() {
    const mins = state.settings.dailyHours * 60;
    const categories = [...new Set(state.tasks.map(x => x.category).filter(Boolean))];
    document.getElementById("view").innerHTML = `
      <div class="page-header">
        <div><h1>${esc(t("tasks"))}</h1><p>${esc(t("tasksSub", { mins }))}</p></div>
        <div class="header-actions"><button class="btn btn-primary" type="button" data-action="add-task">+ ${esc(t("addTask"))}</button></div>
      </div>
      <div class="toolbar">
        <input id="taskSearch" type="search" value="${esc(filters.taskSearch)}" placeholder="${esc(t("searchTasks"))}">
        <select id="taskStatus">
          <option value="">${esc(t("allStatuses"))}</option>
          <option value="Pending" ${filters.taskStatus === "Pending" ? "selected" : ""}>${esc(t("Pending"))}</option>
          <option value="In progress" ${filters.taskStatus === "In progress" ? "selected" : ""}>${esc(t("In progress"))}</option>
          <option value="Completed" ${filters.taskStatus === "Completed" ? "selected" : ""}>${esc(t("Completed"))}</option>
        </select>
        <select id="taskCategory">
          <option value="">${esc(t("allCategories"))}</option>
          ${categories.map(c => `<option value="${esc(c)}" ${filters.taskCategory === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
        </select>
      </div>
      <div class="card">
        <div class="card-header"><h2>${esc(t("taskList"))}</h2><span class="pill pill-success" id="taskRateBadge">${taskStats().rate}${esc(t("completeSuffix"))}</span></div>
        <div class="card-body" id="taskList">${renderTaskList()}</div>
      </div>`;
  }

  function renderTaskList() {
    const search = filters.taskSearch.toLowerCase();
    const status = filters.taskStatus;
    const category = filters.taskCategory;
    const filtered = state.tasks.filter(x =>
      (!search || (x.title + " " + x.description + " " + x.category).toLowerCase().includes(search)) &&
      (!status || x.status === status) &&
      (!category || x.category === category)
    );
    if (!filtered.length) return `<p class="task-meta">${esc(t("noTasksMatch"))}</p>`;
    return filtered.map(task => `<div class="task-row ${task.status === "Completed" ? "done" : ""}">
      <input class="task-check" type="checkbox" data-toggle-task="${esc(task.id)}" ${task.status === "Completed" ? "checked" : ""} aria-label="${esc(task.title)}">
      <div>
        <div class="task-title">${esc(task.title)}</div>
        <div class="task-meta">${esc(task.date)} · ${esc(task.category)} · ${task.duration} ${esc(t("minUnit"))} · ${esc(t(task.priority))} · ${esc(t(task.status))}</div>
      </div>
      <div class="item-actions">
        <button class="icon-button" type="button" data-edit-task="${esc(task.id)}" title="${esc(t("edit"))}" aria-label="${esc(t("edit"))}">✎</button>
        <button class="icon-button danger-icon" type="button" data-delete-task="${esc(task.id)}" title="${esc(t("delete"))}" aria-label="${esc(t("delete"))}">×</button>
      </div>
    </div>`).join("");
  }

  function renderPlanner() {
    const hours = state.settings.dailyHours;
    const mins = hours * 60;
    const b1 = Math.round(mins * 0.25);
    const b2 = Math.round(mins * 0.35);
    const b3 = Math.round(mins * 0.25);
    const b4 = Math.max(5, mins - b1 - b2 - b3);
    const currentDay = dayName();

    document.getElementById("view").innerHTML = `
      <div class="page-header">
        <div><h1>${esc(t("planner"))}</h1><p>${esc(t("plannerSub", { hours, mins }))}</p></div>
        <div class="header-actions"><button class="btn btn-primary" type="button" data-action="edit-planner">${esc(t("editSchedule"))}</button></div>
      </div>
      <div class="week-grid">${DAYS_ORDER.map(day => {
        const isToday = day === currentDay;
        return `<div class="day-column ${isToday ? "today" : ""}">
          <div class="day-name"><span>${esc(t(day))}</span>${isToday ? `<span class="pill pill-success">${esc(t("todayBadge"))}</span>` : ""}</div>
          <div class="day-plan">${esc(state.settings.weeklySchedule[day] || "")}</div>
          <div class="task-meta">${esc(t("minutesPerDay", { mins }))}<br>${esc(t("studyBlocks", { b1, b2, b3, b4 }))}</div>
        </div>`;
      }).join("")}</div>`;
  }

  function renderProjects() {
    document.getElementById("view").innerHTML = `
      <div class="page-header">
        <div><h1>${esc(t("projects"))}</h1><p>${esc(t("projectsSub"))}</p></div>
        <div class="header-actions"><button class="btn btn-primary" type="button" data-action="add-project">+ ${esc(t("addProject"))}</button></div>
      </div>
      <div class="project-grid">${state.projects.map(p => {
        const pct = Math.max(0, Math.min(100, Number(p.progress) || 0));
        const badgeClass = p.status === "Completed" ? "pill-success" : p.status === "In progress" ? "pill-info" : "pill-medium";
        return `<article class="card item-card">
          <div><span class="pill ${badgeClass}">${esc(t(p.status))}</span></div>
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.description)}</p>
          <div class="tag-row">${(p.technologies || []).map(x => `<span class="tag">${esc(x)}</span>`).join("")}</div>
          <div style="margin:12px 0 8px" class="progress-line"><span style="width:${pct}%"></span></div>
          <div class="item-meta">
            <span>${pct}${esc(t("completeSuffix"))}</span>
            <div class="item-actions">
              <button class="icon-button" type="button" data-edit-project="${esc(p.id)}" title="${esc(t("edit"))}" aria-label="${esc(t("edit"))}">✎</button>
              <button class="icon-button danger-icon" type="button" data-delete-project="${esc(p.id)}" title="${esc(t("delete"))}" aria-label="${esc(t("delete"))}">×</button>
            </div>
          </div>
        </article>`;
      }).join("")}</div>`;
  }

  function renderLabs() {
    document.getElementById("view").innerHTML = `
      <div class="page-header">
        <div><h1>${esc(t("labs"))}</h1><p>${esc(t("labsSub"))}</p></div>
        <div class="header-actions"><button class="btn btn-primary" type="button" data-action="add-lab">+ ${esc(t("addLab"))}</button></div>
      </div>
      <div class="lab-grid">${state.labs.map(l => {
        const diffClass = safeClass(l.difficulty, ["beginner", "intermediate", "advanced"], "beginner");
        const total = (l.checklist || []).length;
        const done = (l.checkedItems || []).filter(idx => idx >= 0 && idx < total).length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        return `<article class="card item-card">
          <div><span class="pill pill-${diffClass}">${esc(t(l.difficulty))}</span></div>
          <h3>${esc(l.title)}</h3>
          <p>${esc(l.objective)}</p>
          <div class="tag-row">${(l.software || []).map(x => `<span class="tag">${esc(x)}</span>`).join("")}</div>
          <div style="margin:12px 0 8px" class="progress-line"><span style="width:${pct}%"></span></div>
          <div class="item-meta">
            <span>${esc(t("checklistItems", { done, total }))}</span>
            <div class="item-actions">
              <button class="icon-button" type="button" data-open-lab="${esc(l.id)}" title="${esc(t("openLab"))}" aria-label="${esc(t("openLab"))}"><span class="flip-rtl">›</span></button>
              <button class="icon-button" type="button" data-edit-lab="${esc(l.id)}" title="${esc(t("editLab"))}" aria-label="${esc(t("editLab"))}">✎</button>
              <button class="icon-button danger-icon" type="button" data-delete-lab="${esc(l.id)}" title="${esc(t("delete"))}" aria-label="${esc(t("delete"))}">×</button>
            </div>
          </div>
        </article>`;
      }).join("")}</div>`;
  }

  function renderLabEnvironment() {
    const activePreset = LAB_PRESETS.find(p => p.id === state.settings.labPreset) || LAB_PRESETS[1];
    const freeRam = Math.max(0, 16 - activePreset.ramGb);
    const presetMeta = [
      { id: "lightweight", title: t("presetLightweight"), desc: t("presetLightweightDesc") },
      { id: "networking", title: t("presetNetworking"), desc: t("presetNetworkingDesc") },
      { id: "windows", title: t("presetWindows"), desc: t("presetWindowsDesc") },
      { id: "advanced", title: t("presetAdvanced"), desc: t("presetAdvancedDesc") }
    ];
    const readinessKeys = ["readiness0", "readiness1", "readiness2", "readiness3"];

    document.getElementById("view").innerHTML = `
      <div class="page-header"><div><h1>${esc(t("labenv"))}</h1><p>${esc(t("labEnvSub"))}</p></div></div>
      <div class="lab-env-grid">
        <div class="card">
          <div class="card-header"><h2>${esc(t("virtReadiness"))}</h2><span class="pill pill-success">${state.labReadiness.filter(Boolean).length}/4</span></div>
          <div class="card-body">
            ${readinessKeys.map((k, idx) => `
              <label class="task-row check-only ${state.labReadiness[idx] ? "done" : ""}">
                <input type="checkbox" class="task-check" data-toggle-readiness="${idx}" ${state.labReadiness[idx] ? "checked" : ""}>
                <span class="task-title">${esc(t(k))}</span>
              </label>`).join("")}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2>${esc(t("labPresets"))}</h2></div>
          <div class="card-body">
            <div class="preset-grid">
              ${presetMeta.map(p => `
                <button type="button" class="preset ${p.id === activePreset.id ? "active" : ""}" data-select-preset="${p.id}" aria-pressed="${p.id === activePreset.id}">
                  <strong>${esc(p.title)}</strong>
                  <span>${esc(p.desc)}</span>
                </button>`).join("")}
            </div>
            <div class="warning-box">
              ${esc(activePreset.ramGb >= 12
                ? t("presetBudgetWarn", { ram: activePreset.ramGb })
                : t("presetBudgetOk", { ram: activePreset.ramGb, free: freeRam, disk: activePreset.storageGb }))}
              <br><br>${esc(t("labWarning"))}
            </div>
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:14px">
        <div class="card-header"><h2>${esc(t("vmAllocations"))}</h2></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>${esc(t("vmRole"))}</th><th>${esc(t("vmVcpu"))}</th><th>${esc(t("vmRam"))}</th><th>${esc(t("vmGuidance"))}</th></tr></thead>
            <tbody>
              <tr><td>${esc(t("vmServer"))}</td><td>2</td><td>4 GB</td><td>${esc(t("vmServerGuide"))}</td></tr>
              <tr><td>${esc(t("vmClient"))}</td><td>2</td><td>3 GB</td><td>${esc(t("vmClientGuide"))}</td></tr>
              <tr><td>${esc(t("vmLinux"))}</td><td>1–2</td><td>2 GB</td><td>${esc(t("vmLinuxGuide"))}</td></tr>
              <tr><td>${esc(t("vmFirewall"))}</td><td>1–2</td><td>1–2 GB</td><td>${esc(t("vmFirewallGuide"))}</td></tr>
            </tbody>
          </table>
        </div>
      </div>`;
  }

  // ==================== ENGINEER TOOLKIT ====================
  function parseIPv4(ipStr) {
    const parts = String(ipStr || "").trim().split(".");
    if (parts.length !== 4) return null;
    const nums = parts.map(p => (/^\d+$/.test(p) ? Number(p) : -1));
    if (nums.some(n => n < 0 || n > 255)) return null;
    return (((nums[0] << 24) | (nums[1] << 16) | (nums[2] << 8) | nums[3]) >>> 0);
  }

  function intToIPv4(int) {
    return [(int >>> 24) & 255, (int >>> 16) & 255, (int >>> 8) & 255, int & 255].join(".");
  }

  function intToBinary(int) {
    return [24, 16, 8, 0].map(shift => ((int >>> shift) & 255).toString(2).padStart(8, "0")).join(".");
  }

  function classifyIPv4(ipInt) {
    const o1 = (ipInt >>> 24) & 255;
    const o2 = (ipInt >>> 16) & 255;
    const cls = o1 < 128 ? "Class A" : o1 < 192 ? "Class B" : o1 < 224 ? "Class C" : o1 < 240 ? "Class D (Multicast)" : "Class E";
    let scope = "Public";
    if (o1 === 10 || (o1 === 172 && o2 >= 16 && o2 <= 31) || (o1 === 192 && o2 === 168)) scope = "Private (RFC 1918)";
    else if (o1 === 127) scope = "Loopback";
    else if (o1 === 169 && o2 === 254) scope = "Link-Local (APIPA)";
    else if (o1 === 100 && o2 >= 64 && o2 <= 127) scope = "CGNAT (RFC 6598)";
    return `${cls} · ${scope}`;
  }

  function computeSubnet(ipStr, cidr) {
    const ipInt = parseIPv4(ipStr);
    if (ipInt === null) return null;
    const prefix = Math.max(0, Math.min(32, Number(cidr)));
    const mask = prefix === 0 ? 0 : ((0xffffffff << (32 - prefix)) >>> 0);
    const wildcard = (~mask) >>> 0;
    const network = (ipInt & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const total = Math.pow(2, 32 - prefix);
    let usable, firstHost, lastHost;
    if (prefix === 32) {
      usable = 1; firstHost = intToIPv4(network); lastHost = intToIPv4(network);
    } else if (prefix === 31) {
      usable = 2; firstHost = intToIPv4(network); lastHost = intToIPv4(broadcast);
    } else {
      usable = Math.max(0, total - 2);
      firstHost = intToIPv4((network + 1) >>> 0);
      lastHost = intToIPv4((broadcast - 1) >>> 0);
    }
    return {
      ipInt, prefix, mask, wildcard, network, broadcast,
      networkStr: intToIPv4(network),
      broadcastStr: intToIPv4(broadcast),
      maskStr: intToIPv4(mask),
      wildcardStr: intToIPv4(wildcard),
      firstHost, lastHost,
      total: total.toLocaleString(),
      usable: usable.toLocaleString(),
      scope: classifyIPv4(ipInt)
    };
  }

  function renderToolkit() {
    const tab = toolkitState.tab;
    document.getElementById("view").innerHTML = `
      <div class="page-header">
        <div><h1>${esc(t("toolkit"))}</h1><p>${esc(t("toolkitSub"))}</p></div>
      </div>
      <div class="toolkit-tabs" role="tablist">
        <button type="button" class="toolkit-tab ${tab === "subnet" ? "active" : ""}" data-toolkit-tab="subnet" role="tab" aria-selected="${tab === "subnet"}">${esc(t("tabSubnet"))}</button>
        <button type="button" class="toolkit-tab ${tab === "cli" ? "active" : ""}" data-toolkit-tab="cli" role="tab" aria-selected="${tab === "cli"}">${esc(t("tabCli"))}</button>
        <button type="button" class="toolkit-tab ${tab === "study" ? "active" : ""}" data-toolkit-tab="study" role="tab" aria-selected="${tab === "study"}">${esc(t("tabStudy"))}</button>
      </div>
      <div id="toolkitBody">${tab === "subnet" ? renderSubnetCalc() : tab === "cli" ? renderCliReference() : renderStudyDeck()}</div>`;
  }

  function renderSubnetCalc() {
    const res = computeSubnet(toolkitState.subnetIp, toolkitState.subnetCidr);
    const splitCount = toolkitState.subnetSplit;
    const splitBits = Math.log2(splitCount);
    const canSplit = res && (res.prefix + splitBits <= 32);

    let splitRows = "";
    if (canSplit) {
      const childPrefix = res.prefix + splitBits;
      const step = Math.pow(2, 32 - childPrefix);
      const rows = [];
      for (let i = 0; i < splitCount; i++) {
        const net = (res.network + i * step) >>> 0;
        const bcast = (net + step - 1) >>> 0;
        const first = childPrefix >= 31 ? intToIPv4(net) : intToIPv4((net + 1) >>> 0);
        const last = childPrefix >= 31 ? intToIPv4(bcast) : intToIPv4((bcast - 1) >>> 0);
        rows.push(`<tr>
          <td>${i + 1}</td>
          <td class="mono">${intToIPv4(net)}/${childPrefix}</td>
          <td class="mono">${first} – ${last}</td>
          <td class="mono">${intToIPv4(bcast)}</td>
        </tr>`);
      }
      splitRows = `<div class="table-wrap"><table class="data-table">
        <thead><tr><th>${esc(t("subnetColIdx"))}</th><th>${esc(t("subnetColCidr"))}</th><th>${esc(t("subnetColRange"))}</th><th>${esc(t("subnetColBroadcast"))}</th></tr></thead>
        <tbody>${rows.join("")}</tbody>
      </table></div>`;
    } else {
      splitRows = `<p class="task-meta">${esc(t("subnetSplitNone"))}</p>`;
    }

    return `<div class="card">
      <div class="card-body">
        <div class="subnet-controls">
          <div class="form-field">
            <label for="subnetIpInput">${esc(t("subnetIpLabel"))}</label>
            <input class="form-control mono" id="subnetIpInput" value="${esc(toolkitState.subnetIp)}" placeholder="192.168.10.45" dir="ltr">
          </div>
          <div class="form-field">
            <label for="subnetCidrInput">${esc(t("subnetCidrLabel"))}</label>
            <select class="form-select mono" id="subnetCidrInput" dir="ltr">
              ${Array.from({ length: 33 }, (_, i) => `<option value="${i}" ${i === toolkitState.subnetCidr ? "selected" : ""}>/${i} (${intToIPv4(i === 0 ? 0 : ((0xffffffff << (32 - i)) >>> 0))})</option>`).join("")}
            </select>
          </div>
          <button type="button" class="btn btn-secondary" data-action="copy-subnet" ${!res ? "disabled" : ""}>${esc(t("subnetCopySummary"))}</button>
        </div>
        <div id="subnetOutput">
          ${!res ? `<div class="warning-box">${esc(t("subnetInvalidIp"))}</div>` : `
            <div class="subnet-grid">
              <div class="subnet-stat"><span>${esc(t("subnetNetwork"))}</span><strong>${res.networkStr}/${res.prefix}</strong></div>
              <div class="subnet-stat"><span>${esc(t("subnetBroadcast"))}</span><strong>${res.broadcastStr}</strong></div>
              <div class="subnet-stat"><span>${esc(t("subnetFirstHost"))}</span><strong>${res.firstHost}</strong></div>
              <div class="subnet-stat"><span>${esc(t("subnetLastHost"))}</span><strong>${res.lastHost}</strong></div>
              <div class="subnet-stat"><span>${esc(t("subnetUsable"))}</span><strong>${res.usable}</strong></div>
              <div class="subnet-stat"><span>${esc(t("subnetTotal"))}</span><strong>${res.total}</strong></div>
              <div class="subnet-stat"><span>${esc(t("subnetMask"))}</span><strong>${res.maskStr}</strong></div>
              <div class="subnet-stat"><span>${esc(t("subnetWildcard"))}</span><strong>${res.wildcardStr}</strong></div>
            </div>
            <div class="task-meta" style="margin-bottom:8px"><strong>${esc(t("subnetScope"))}:</strong> ${esc(res.scope)}</div>
            <div class="binary-box">
              <div>IP:      ${intToBinary(res.ipInt)}</div>
              <div>Mask:    ${intToBinary(res.mask)}</div>
              <div>Network: ${intToBinary(res.network)}</div>
            </div>
            <div class="card" style="box-shadow:none">
              <div class="card-header">
                <h3>${esc(t("subnetSplitTitle"))}</h3>
                <div class="item-actions">
                  ${[2, 4, 8].map(n => `<button type="button" class="btn ${splitCount === n ? "btn-primary" : "btn-secondary"}" data-subnet-split="${n}">÷${n}</button>`).join("")}
                </div>
              </div>
              <div class="card-body">${splitRows}</div>
            </div>
          `}
        </div>
      </div>
    </div>`;
  }

  function renderCliReference() {
    const allCmds = window.InfraData.cliReference || [];
    const platforms = [...new Set(allCmds.map(c => c.category))];
    return `
      <div class="toolbar">
        <input id="cliSearch" type="search" value="${esc(filters.cliSearch)}" placeholder="${esc(t("cliSearchPlaceholder"))}">
        <select id="cliPlatform">
          <option value="">${esc(t("allPlatforms"))}</option>
          ${platforms.map(p => `<option value="${esc(p)}" ${filters.cliPlatform === p ? "selected" : ""}>${esc(p)}</option>`).join("")}
        </select>
      </div>
      <div class="cli-grid" id="cliGrid">${renderCliCards()}</div>`;
  }

  function renderCliCards() {
    const q = filters.cliSearch.toLowerCase();
    const plat = filters.cliPlatform;
    const list = (window.InfraData.cliReference || []).filter(c =>
      (!plat || c.category === plat) &&
      (!q || `${c.title} ${c.command} ${c.description} ${c.category}`.toLowerCase().includes(q))
    );
    if (!list.length) return `<p class="task-meta">${esc(t("noCliFound"))}</p>`;
    return list.map(c => `
      <article class="card cli-card">
        <div class="cli-card-head">
          <h3>${esc(c.title)}</h3>
          <span class="pill pill-info">${esc(c.category)}</span>
        </div>
        <p>${esc(c.description)}</p>
        <div class="code-block-wrap">
          <div class="code-block-bar">
            <span>${esc(c.category)}</span>
            <button type="button" class="code-copy-btn" data-copy-cli="${esc(c.id)}">${esc(t("copy"))}</button>
          </div>
          <pre class="code-pre">${esc(c.command)}</pre>
        </div>
      </article>`).join("");
  }

  function allFlashcards() {
    return [...(window.InfraData.flashcards || []), ...(state.customFlashcards || [])];
  }

  function filteredFlashcards() {
    const cat = toolkitState.studyCategory;
    return allFlashcards().filter(c => !cat || c.category === cat);
  }

  function filteredQuizQuestions() {
    const cat = toolkitState.studyCategory;
    return (window.InfraData.quizQuestions || []).filter(q => !cat || q.category === cat);
  }

  function renderStudyDeck() {
    const mode = toolkitState.studyMode;
    const header = `
      <div class="study-mode-bar">
        <div class="header-actions">
          <button type="button" class="btn ${mode === "flashcards" ? "btn-primary" : "btn-secondary"}" data-study-mode="flashcards">${esc(t("modeFlashcards"))}</button>
          <button type="button" class="btn ${mode === "quiz" ? "btn-primary" : "btn-secondary"}" data-study-mode="quiz">${esc(t("modeQuiz"))}</button>
        </div>
        <div class="header-actions">
          <select id="studyCategorySelect" class="form-select" style="width:auto">
            <option value="">${esc(t("allCategories"))}</option>
            ${STUDY_CATEGORIES.map(c => `<option value="${esc(c)}" ${toolkitState.studyCategory === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
          ${mode === "flashcards" ? `<button type="button" class="btn btn-primary" data-action="add-flashcard">+ ${esc(t("addFlashcard"))}</button>` : ""}
        </div>
      </div>`;

    if (mode === "quiz") {
      const questions = filteredQuizQuestions();
      if (!questions.length) return `${header}<p class="task-meta">${esc(t("quizNoQuestions"))}</p>`;
      if (toolkitState.quizFinished) {
        const pct = Math.round((toolkitState.quizScore / questions.length) * 100);
        return `${header}
          <div class="card quiz-card" style="text-align:center">
            <span class="pill ${pct >= 70 ? "pill-success" : "pill-medium"}">${pct}%</span>
            <h2 style="margin:12px 0 8px">${esc(t("quizCompleteTitle"))}</h2>
            <p class="task-meta" style="font-size:14px;margin-bottom:18px">${esc(t("quizCompleteDesc", { score: toolkitState.quizScore, total: questions.length, pct }))}</p>
            <button type="button" class="btn btn-primary" data-quiz-action="restart">${esc(t("quizRestart"))}</button>
          </div>`;
      }
      const qIdx = Math.min(toolkitState.quizIndex, questions.length - 1);
      const q = questions[qIdx];
      const answered = toolkitState.quizSelected !== null;
      return `${header}
        <div class="card quiz-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="pill pill-info">${esc(q.category)}</span>
            <span class="task-meta"><strong>${esc(t("quizQuestionOf", { current: qIdx + 1, total: questions.length }))}</strong> · ${esc(t("quizScore", { score: toolkitState.quizScore }))}</span>
          </div>
          <div class="quiz-question">${esc(q.question)}</div>
          <div class="quiz-options">
            ${q.options.map((opt, idx) => {
              let cls = "";
              if (answered) {
                if (idx === q.answer) cls = "correct";
                else if (idx === toolkitState.quizSelected) cls = "wrong";
              }
              return `<button type="button" class="quiz-option ${cls}" data-quiz-answer="${idx}" ${answered ? "disabled" : ""}>${esc(opt)}</button>`;
            }).join("")}
          </div>
          ${answered ? `
            <div class="quiz-explanation">${esc(q.explanation)}</div>
            <div style="display:flex;justify-content:flex-end;margin-top:14px">
              <button type="button" class="btn btn-primary" data-quiz-action="next">${esc(qIdx + 1 < questions.length ? t("quizNext") : t("quizFinish"))}</button>
            </div>` : ""}
        </div>`;
    }

    const cards = filteredFlashcards();
    if (!cards.length) return `${header}<p class="task-meta">${esc(t("noFlashcards"))}</p>`;
    const idx = ((toolkitState.fcIndex % cards.length) + cards.length) % cards.length;
    toolkitState.fcIndex = idx;
    const card = cards[idx];
    const masteredTotal = cards.filter(c => state.flashcardProgress[c.id] === "mastered").length;
    const status = state.flashcardProgress[card.id] || "";
    const pct = Math.round((masteredTotal / cards.length) * 100);

    return `${header}
      <div style="max-width:720px;margin:0 auto 14px">
        <div class="month-progress-text"><span>${esc(t("masteredCount", { done: masteredTotal, total: cards.length }))}</span><strong>${idx + 1} / ${cards.length}</strong></div>
        <div class="progress-line"><span style="width:${pct}%"></span></div>
      </div>
      <div class="flashcard-stage">
        <div class="flashcard ${toolkitState.fcFlipped ? "flipped" : ""}" data-fc-action="flip" role="button" tabindex="0" aria-label="${esc(t("flipCard"))}">
          <div class="flashcard-face">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span class="pill pill-info">${esc(card.category)}</span>
              ${status === "mastered" ? `<span class="pill pill-success">${esc(t("markMastered"))}</span>` : status === "review" ? `<span class="pill pill-medium">${esc(t("markReview"))}</span>` : `<span class="task-meta">${esc(t("questionLabel"))}</span>`}
            </div>
            <div class="flashcard-q">${esc(card.q)}</div>
            <div class="task-meta" style="text-align:center">${esc(t("clickToFlip"))}</div>
          </div>
          <div class="flashcard-face flashcard-back">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span class="pill pill-success">${esc(t("answerLabel"))}</span>
              <span class="tag">${esc(card.category)}</span>
            </div>
            <div class="flashcard-a">${esc(card.a)}</div>
            <div class="task-meta" style="text-align:center">${esc(t("clickToFlip"))}</div>
          </div>
        </div>
      </div>
      <div class="flashcard-actions">
        <div class="header-actions">
          <button type="button" class="btn btn-secondary" data-fc-action="prev">${esc(t("prevCard"))}</button>
          <button type="button" class="btn btn-secondary" data-fc-action="flip">${esc(t("flipCard"))}</button>
          <button type="button" class="btn btn-secondary" data-fc-action="next">${esc(t("nextCard"))}</button>
        </div>
        <div class="header-actions">
          <button type="button" class="btn ${status === "review" ? "btn-primary" : "btn-secondary"}" data-fc-mark="review">${esc(t("markReview"))}</button>
          <button type="button" class="btn btn-emerald" data-fc-mark="mastered">✓ ${esc(t("markMastered"))}</button>
        </div>
      </div>`;
  }

  function addFlashcardDialog() {
    const body = `<div class="form-grid">
      <div class="form-field full"><label>${esc(t("category"))}</label><select class="form-select" name="category">${STUDY_CATEGORIES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select></div>
      <div class="form-field full"><label>${esc(t("fcQuestion"))}</label><textarea class="form-control" name="q" required></textarea></div>
      <div class="form-field full"><label>${esc(t("fcAnswer"))}</label><textarea class="form-control" name="a" required></textarea></div>
    </div>`;
    openDialog(t("addFlashcard"), body, () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      state.customFlashcards.push({ id: uid("fc"), category: data.category, q: data.q.trim(), a: data.a.trim() });
      saveState();
      toolkitState.fcIndex = filteredFlashcards().length - 1;
      toolkitState.fcFlipped = false;
      renderCurrent();
      toast(t("toastFcAdded"));
    });
  }

  // ==================== NOTES (UPGRADED WITH READER + CLI CODE BLOCKS + MD EXPORT) ====================
  function renderNotes() {
    document.getElementById("view").innerHTML = `
      <div class="page-header">
        <div><h1>${esc(t("notes"))}</h1><p>${esc(t("notesSub"))}</p></div>
        <div class="header-actions"><button class="btn btn-primary" type="button" data-action="add-note">+ ${esc(t("addNote"))}</button></div>
      </div>
      <div class="toolbar">
        <input id="noteSearch" type="search" value="${esc(filters.noteSearch)}" placeholder="${esc(t("searchNotes"))}">
        <select id="noteCategory">
          <option value="">${esc(t("allCategories"))}</option>
          ${NOTE_CATEGORIES.map(c => `<option value="${esc(c)}" ${filters.noteCategory === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
        </select>
      </div>
      <div class="card-grid" id="noteGrid">${renderNoteCards()}</div>`;
  }

  function renderNoteCards() {
    const search = filters.noteSearch.toLowerCase();
    const category = filters.noteCategory;
    const list = state.notes.filter(n =>
      (!category || n.category === category) &&
      (!search || (n.title + " " + n.content + " " + (n.tags || []).join(" ")).toLowerCase().includes(search))
    );
    if (!list.length) return `<p class="task-meta">${esc(t("noNotesFound"))}</p>`;
    return list.map(n => `
      <article class="card item-card note-card">
        <div><span class="tag">${esc(n.category)}</span></div>
        <h3>${esc(n.title)}</h3>
        <div class="note-content">${esc(n.content.replace(/```[a-z]*\n?/gi, ""))}</div>
        <div class="tag-row" style="margin:10px 0">${(n.tags || []).map(tag => `<span class="tag">#${esc(tag)}</span>`).join("")}</div>
        <div class="item-meta">
          <button class="btn btn-secondary" type="button" data-read-note="${esc(n.id)}">${esc(t("readNote"))}</button>
          <div class="item-actions">
            <button class="icon-button" type="button" data-export-note="${esc(n.id)}" title="${esc(t("exportMd"))}" aria-label="${esc(t("exportMd"))}">⬇</button>
            <button class="icon-button" type="button" data-edit-note="${esc(n.id)}" title="${esc(t("edit"))}" aria-label="${esc(t("edit"))}">✎</button>
            <button class="icon-button danger-icon" type="button" data-delete-note="${esc(n.id)}" title="${esc(t("delete"))}" aria-label="${esc(t("delete"))}">×</button>
          </div>
        </div>
      </article>`).join("");
  }

  let activeCodeBlocks = [];

  function formatNoteContentHtml(content) {
    activeCodeBlocks = [];
    const text = String(content || "");
    const parts = [];
    const regex = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      const before = text.slice(lastIndex, match.index).trim();
      if (before) parts.push(`<p class="note-text-block">${esc(before)}</p>`);
      const langLabel = match[1] || "CLI";
      const code = match[2].replace(/\n$/, "");
      const idx = activeCodeBlocks.push(code) - 1;
      parts.push(`<div class="code-block-wrap">
        <div class="code-block-bar"><span>${esc(langLabel)}</span><button type="button" class="code-copy-btn" data-copy-block="${idx}">${esc(t("copy"))}</button></div>
        <pre class="code-pre">${esc(code)}</pre>
      </div>`);
      lastIndex = regex.lastIndex;
    }
    const rest = text.slice(lastIndex).trim();
    if (rest) {
      // Auto-detect plain multi-line CLI command notes without fences
      const lines = rest.split("\n").map(l => l.trim()).filter(Boolean);
      const looksLikeCli = lines.length >= 2 && lines.every(l => /^(ipconfig|ping|tracert|show |get-|set-|new-|test-|resolve-|diagnose |configure |sudo |ss |snmp|tcpdump|repadmin|dcdiag|gpupdate|gpresult|\/[0-9]{1,2}\s*=)/i.test(l));
      if (looksLikeCli) {
        const idx = activeCodeBlocks.push(rest) - 1;
        parts.push(`<div class="code-block-wrap">
          <div class="code-block-bar"><span>CLI</span><button type="button" class="code-copy-btn" data-copy-block="${idx}">${esc(t("copy"))}</button></div>
          <pre class="code-pre">${esc(rest)}</pre>
        </div>`);
      } else {
        parts.push(`<p class="note-text-block">${esc(rest)}</p>`);
      }
    }
    return parts.join("") || `<p class="task-meta">-</p>`;
  }

  function openNoteReader(note) {
    if (!note) return;
    const body = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        <div class="tag-row">
          <span class="pill pill-info">${esc(note.category)}</span>
          ${(note.tags || []).map(tag => `<span class="tag">#${esc(tag)}</span>`).join("")}
        </div>
        <div class="item-actions">
          <button type="button" class="btn btn-secondary" data-copy-note="${esc(note.id)}">${esc(t("copyAll"))}</button>
          <button type="button" class="btn btn-secondary" data-export-note="${esc(note.id)}">${esc(t("exportMd"))}</button>
        </div>
      </div>
      <div class="note-reader-body">${formatNoteContentHtml(note.content)}</div>
    `;
    openDialog(note.title, body, () => addNote(note), { saveLabel: t("edit"), cancelLabel: t("close") });
  }

  function exportNoteMarkdown(note) {
    if (!note) return;
    const slug = (note.title || "note").toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/gi, "-").replace(/^-|-$/g, "") || "note";
    const md = `# ${note.title}\n\n- **Category:** ${note.category}\n- **Tags:** ${(note.tags || []).map(x => "#" + x).join(" ") || "None"}\n\n---\n\n${note.content}\n`;
    downloadFile(`${slug}.md`, md, "text/markdown;charset=utf-8");
    toast(t("toastMdExported"));
  }

  function renderCerts() {
    document.getElementById("view").innerHTML = `
      <div class="page-header"><div><h1>${esc(t("certs"))}</h1><p>${esc(t("certsSub"))}</p></div></div>
      <div class="card-grid">${state.certifications.map(c => {
        const pct = Math.max(0, Math.min(100, Number(c.readiness) || 0));
        return `<article class="card item-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <span class="tag">${esc(c.provider)}</span>
            <span class="pill ${c.status === "Completed" || c.status === "Ready" ? "pill-success" : "pill-info"}">${esc(t(c.status))}</span>
          </div>
          <h3>${esc(c.name)}</h3>
          <div class="tag-row" style="margin-bottom:12px">${(c.topics || []).map(tp => `<span class="tag">${esc(tp)}</span>`).join("")}</div>
          <div class="month-progress-text"><span>${esc(t("readiness"))}</span><strong>${pct}%</strong></div>
          <div class="progress-line" style="margin-bottom:12px"><span style="width:${pct}%"></span></div>
          <div class="item-meta">
            <span>${esc(t("target"))}: ${esc(c.target || t("notSet"))}</span>
            <button class="icon-button" type="button" data-edit-cert="${esc(c.id)}" title="${esc(t("edit"))}" aria-label="${esc(t("edit"))}">✎</button>
          </div>
        </article>`;
      }).join("")}</div>`;
  }

  function renderResources() {
    const categories = [...new Set(state.resources.map(r => r.category).filter(Boolean))];
    const total = state.resources.length;
    const done = state.resources.filter(r => r.completed).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    document.getElementById("view").innerHTML = `
      <div class="page-header">
        <div><h1>${esc(t("resources"))}</h1><p>${esc(t("resourcesSub"))}</p></div>
        <div class="header-actions"><button class="btn btn-primary" type="button" data-action="add-resource">+ ${esc(t("addResource"))}</button></div>
      </div>
      <div class="card course-progress-bar">
        <div class="course-progress-track">
          <div class="month-progress-text"><span>${esc(t("coursesCompletedCount", { done, total }))}</span><strong>${pct}%</strong></div>
          <div class="progress-line"><span style="width:${pct}%"></span></div>
        </div>
        <span class="pill pill-success">${esc(t("freeTag"))} · 12 ${esc(t("monthLabel"))}</span>
      </div>
      <div class="toolbar">
        <input id="resourceSearch" type="search" value="${esc(filters.resourceSearch)}" placeholder="${esc(t("searchResources"))}">
        <select id="resourceMonth">
          <option value="">${esc(t("allMonths"))}</option>
          ${window.InfraData.roadmap.map(m => `<option value="${m.month}" ${String(filters.resourceMonth) === String(m.month) ? "selected" : ""}>${esc(t("monthLabel"))} ${m.month} · ${esc(monthTitle(m))}</option>`).join("")}
        </select>
        <select id="resourceCategory">
          <option value="">${esc(t("allCategories"))}</option>
          ${categories.map(c => `<option value="${esc(c)}" ${filters.resourceCategory === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
        </select>
        <select id="resourceLevel">
          <option value="">${esc(t("allLevels"))}</option>
          <option value="Beginner" ${filters.resourceLevel === "Beginner" ? "selected" : ""}>${esc(t("Beginner"))}</option>
          <option value="Intermediate" ${filters.resourceLevel === "Intermediate" ? "selected" : ""}>${esc(t("Intermediate"))}</option>
          <option value="Advanced" ${filters.resourceLevel === "Advanced" ? "selected" : ""}>${esc(t("Advanced"))}</option>
        </select>
      </div>
      <div class="resource-grid" id="resourceGrid">${renderResourceCards()}</div>`;
  }

  function renderResourceCards() {
    const search = filters.resourceSearch.toLowerCase();
    const category = filters.resourceCategory;
    const monthFilter = filters.resourceMonth;
    const levelFilter = filters.resourceLevel;
    const list = state.resources.filter(r =>
      (!category || r.category === category) &&
      (!monthFilter || String(r.month || 1) === String(monthFilter)) &&
      (!levelFilter || r.level === levelFilter) &&
      (!search || `${r.name} ${r.description} ${r.category} ${r.format || ""}`.toLowerCase().includes(search))
    );
    if (!list.length) return `<p class="task-meta">${esc(t("noResourcesFound"))}</p>`;
    return list.map(r => {
      const lvlClass = safeClass(r.level || "Intermediate", ["beginner", "intermediate", "advanced"], "intermediate");
      return `
      <article class="card item-card">
        <div class="course-badges">
          <span class="pill pill-info">${esc(t("monthLabel"))} ${r.month || 1}</span>
          <span class="pill pill-${lvlClass}">${esc(t(r.level || "Intermediate"))}</span>
          <span class="tag">${esc(r.category)}</span>
          ${r.format ? `<span class="tag">${esc(r.format)}</span>` : ""}
          ${r.duration ? `<span class="tag">${esc(r.duration)}</span>` : ""}
        </div>
        <h3>${esc(r.name)}</h3>
        <p>${esc(r.description)}</p>
        <div class="item-meta">
          <a class="btn btn-secondary" href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener noreferrer">${esc(t("openResource"))}</a>
          <div class="item-actions">
            <button class="icon-button ${r.completed ? "active-check" : ""}" type="button" data-toggle-resource="${esc(r.id)}" title="${esc(r.completed ? t("markIncomplete") : t("markCompleted"))}" aria-label="${esc(r.completed ? t("markIncomplete") : t("markCompleted"))}">${r.completed ? "✓" : "○"}</button>
            <button class="icon-button danger-icon" type="button" data-delete-resource="${esc(r.id)}" title="${esc(t("delete"))}" aria-label="${esc(t("delete"))}">×</button>
          </div>
        </div>
      </article>`;
    }).join("");
  }

  function renderActivityHeatmap() {
    const cells = [];
    for (let ago = 83; ago >= 0; ago--) {
      const dateStr = shiftDate(ago);
      const mins = dayActivityMinutes(dateStr);
      const level = mins >= 120 ? "level-4" : mins >= 60 ? "level-3" : mins >= 30 ? "level-2" : mins > 0 ? "level-1" : "";
      const tip = t("heatmapDayTooltip", { date: dateStr, mins });
      cells.push(`<div class="heatmap-cell ${level}" title="${esc(tip)}" aria-label="${esc(tip)}"></div>`);
    }
    const totalMins = totalLoggedMinutesAllTime();
    return `<div class="card heatmap-card">
      <div class="card-header">
        <h2>${esc(t("activityHeatmap"))}</h2>
        <span class="pill pill-info">${esc(t("totalFocusLogged", { mins: totalMins }))}</span>
      </div>
      <div class="card-body">
        <div class="heatmap-scroll"><div class="heatmap-grid">${cells.join("")}</div></div>
        <div class="heatmap-legend">
          <span>${esc(t("heatmapLess"))}</span>
          <span class="heatmap-cell"></span>
          <span class="heatmap-cell level-1"></span>
          <span class="heatmap-cell level-2"></span>
          <span class="heatmap-cell level-3"></span>
          <span class="heatmap-cell level-4"></span>
          <span>${esc(t("heatmapMore"))}</span>
        </div>
      </div>
    </div>`;
  }

  function renderAnalytics() {
    const stats = taskStats();
    const monthBars = window.InfraData.roadmap.map(m => ({ label: String(m.month), value: monthProgress(m.month) }));
    const projectAvg = state.projects.length
      ? Math.round(state.projects.reduce((a, p) => a + Math.max(0, Math.min(100, Number(p.progress) || 0)), 0) / state.projects.length)
      : 0;
    const totalMins = totalLoggedMinutesAllTime();
    const completedHours = Number((totalMins / 60).toFixed(1));

    document.getElementById("view").innerHTML = `
      <div class="page-header">
        <div><h1>${esc(t("analytics"))}</h1><p>${esc(t("analyticsSub"))}</p></div>
        <div class="header-actions">
          <button class="btn btn-secondary" type="button" data-action="export-json">${esc(t("exportJson"))}</button>
          <button class="btn btn-secondary" type="button" data-action="export-csv">${esc(t("exportCsv"))}</button>
          <button class="btn btn-primary" type="button" data-action="print">${esc(t("print"))}</button>
        </div>
      </div>
      <section class="stats-grid">
        ${statCard(t("progress"), overallProgress() + "%", t("weightedMilestones"), ICONS.analytics)}
        ${statCard(t("completed"), stats.rate + "%", t("taskCompletion"), ICONS.tasks, "emerald")}
        ${statCard(t("projects"), projectAvg + "%", t("projectCompletion"), ICONS.projects)}
        ${statCard(t("studyHours"), `${completedHours} ${t("hoursUnit")}`, t("completedFocusedTime"), ICONS.clock, "emerald")}
      </section>
      <div class="analytics-grid">
        <div class="card">
          <div class="card-header"><h2>${esc(t("monthlyProgress"))}</h2></div>
          <div class="card-body">
            <div class="chart-bars">
              ${monthBars.map(b => `
                <div class="chart-bar-wrap" title="${esc(t("monthLabel"))} ${b.label}: ${b.value}%">
                  <span class="chart-value">${b.value}%</span>
                  <div class="chart-bar" style="height:${Math.max(4, Math.round(b.value * 1.35))}px"></div>
                  <div class="chart-label">${b.label}</div>
                </div>`).join("")}
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h2>${esc(t("skillsDevelopment"))}</h2>
            <button class="btn btn-secondary" type="button" data-action="edit-skills">${esc(t("updateSkills"))}</button>
          </div>
          <div class="card-body">
            ${Object.entries(state.skills).map(([name, value]) => `
              <div style="margin:10px 0">
                <div class="month-progress-text"><span>${esc(name)}</span><strong>${value}%</strong></div>
                <div class="progress-line"><span style="width:${value}%"></span></div>
              </div>`).join("")}
          </div>
        </div>
      </div>
      ${renderActivityHeatmap()}`;
  }

  function renderSettings() {
    const model = state.settings.geminiModel || "gemini-3.8-flash";
    const sessionKey = getSessionApiKey();
    const statusPill = aiState.serverConfigured
      ? `<span class="pill pill-success">${esc(t("geminiStatusOk", { model }))}</span>`
      : aiState.serverMode && sessionKey
        ? `<span class="pill pill-success">${esc(t("aiStatusSession", { model }))}</span>`
        : aiState.serverMode
          ? `<span class="pill pill-medium">${esc(t("geminiStatusNoKey"))}</span>`
          : `<span class="pill pill-info">${esc(t("geminiStatusStatic"))}</span>`;

    document.getElementById("view").innerHTML = `
      <div class="page-header"><div><h1>${esc(t("settings"))}</h1><p>${esc(t("settingsSub"))}</p></div></div>
      <div class="settings-grid">
        <div class="card">
          <div class="card-header"><h2>${esc(t("preferences"))}</h2></div>
          <div class="card-body">
            <div class="form-grid">
              <div class="form-field">
                <label for="languageSetting">${esc(t("language"))}</label>
                <select class="form-select" id="languageSetting">
                  <option value="en" ${lang() === "en" ? "selected" : ""}>English</option>
                  <option value="ar" ${lang() === "ar" ? "selected" : ""}>العربية</option>
                </select>
              </div>
              <div class="form-field">
                <label for="themeSetting">${esc(t("theme"))}</label>
                <select class="form-select" id="themeSetting">
                  <option value="light" ${state.settings.theme === "light" ? "selected" : ""}>${esc(t("light"))}</option>
                  <option value="dark" ${state.settings.theme === "dark" ? "selected" : ""}>${esc(t("dark"))}</option>
                </select>
              </div>
              <div class="form-field">
                <label for="hoursSetting">${esc(t("dailyStudyHours"))}</label>
                <input class="form-control" id="hoursSetting" type="number" min="1" max="12" value="${state.settings.dailyHours}">
              </div>
            </div>
            <button class="btn btn-primary" type="button" style="margin-top:14px" data-action="save-settings">${esc(t("savePreferences"))}</button>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2>${esc(t("dataSafety"))}</h2></div>
          <div class="card-body">
            <p class="task-meta" style="margin-bottom:14px">${esc(t("dataSafetyDesc"))}</p>
            <div class="header-actions">
              <button class="btn btn-secondary" type="button" data-action="export-json">${esc(t("backupJson"))}</button>
              <button class="btn btn-secondary" type="button" data-action="import-json">${esc(t("restoreJson"))}</button>
              <button class="btn btn-danger" type="button" data-action="reset-data">${esc(t("resetData"))}</button>
            </div>
            <input id="restoreFile" type="file" accept=".json,application/json" hidden>
          </div>
        </div>
        <div class="card" style="grid-column:1 / -1">
          <div class="card-header">
            <h2>✦ ${esc(t("geminiSettingsTitle"))}</h2>
            ${statusPill}
          </div>
          <div class="card-body">
            <p class="task-meta" style="margin-bottom:14px">${esc(t("geminiSettingsDesc"))}</p>
            <div class="form-grid">
              <div class="form-field">
                <label for="geminiModelSetting">${esc(t("geminiModelLabel"))}</label>
                <select class="form-select mono" id="geminiModelSetting" dir="ltr">
                  <option value="gemini-3.8-flash" ${model === "gemini-3.8-flash" ? "selected" : ""}>gemini-3.8-flash (Recommended)</option>
                  <option value="gemini-4-argon" ${model === "gemini-4-argon" ? "selected" : ""}>gemini-4-argon (Deep Reasoning)</option>
                  <option value="gemini-3.5-flash-lite" ${model === "gemini-3.5-flash-lite" ? "selected" : ""}>gemini-3.5-flash-lite (Fast)</option>
                </select>
              </div>
              <div class="form-field">
                <label for="geminiSessionKeyInput">${esc(t("geminiSessionKeyLabel"))}</label>
                <input class="form-control mono" id="geminiSessionKeyInput" type="password" value="${esc(sessionKey)}" placeholder="${esc(t("geminiSessionKeyPlaceholder"))}" autocomplete="off" dir="ltr">
              </div>
            </div>
            <div class="header-actions" style="margin-top:14px">
              <button class="btn btn-primary" type="button" data-action="save-gemini">${esc(t("geminiSaveBtn"))}</button>
              <button class="btn btn-secondary" type="button" data-action="test-gemini">${esc(t("geminiTestBtn"))}</button>
              <button class="btn btn-secondary" type="button" data-action="copy-gem-prompt">${esc(t("geminiCopyGemBtn"))}</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  // ==================== DIALOGS & FORMS ====================
  function openDialog(title, body, callback, options = {}) {
    const dialog = document.getElementById("appDialog");
    const saveBtn = document.getElementById("dialogSave");
    const cancelBtn = document.getElementById("dialogCancel");
    document.getElementById("dialogTitle").textContent = title;
    document.getElementById("dialogBody").innerHTML = body;
    dialogCallback = callback || null;

    cancelBtn.textContent = options.cancelLabel || t("cancel");
    saveBtn.textContent = options.saveLabel || t("save");
    saveBtn.className = options.danger ? "btn btn-danger" : "btn btn-primary";
    saveBtn.hidden = Boolean(options.hideSave);

    dialog.showModal();
  }

  function closeDialog() {
    dialogCallback = null;
    const dialog = document.getElementById("appDialog");
    if (dialog && dialog.open) dialog.close();
  }

  function confirmAction(message, callback, danger = true) {
    openDialog(
      t("confirm"),
      `<p style="margin:0;font-size:14px;line-height:1.6">${esc(message)}</p>`,
      () => callback(),
      { saveLabel: t("confirm"), danger }
    );
  }

  function taskForm(task) {
    task = task || { title: "", description: "", date: localIso(), duration: 30, category: "Networking", priority: "Medium", status: "Pending", notes: "" };
    return `<div class="form-grid">
      <div class="form-field full"><label>${esc(t("taskTitle"))}</label><input class="form-control" name="title" value="${esc(task.title)}" required></div>
      <div class="form-field full"><label>${esc(t("description"))}</label><textarea class="form-control" name="description">${esc(task.description)}</textarea></div>
      <div class="form-field"><label>${esc(t("date"))}</label><input class="form-control" type="date" name="date" value="${esc(task.date)}"></div>
      <div class="form-field"><label>${esc(t("durationMin"))}</label><input class="form-control" type="number" name="duration" min="5" max="480" value="${task.duration}"></div>
      <div class="form-field"><label>${esc(t("category"))}</label><input class="form-control" name="category" value="${esc(task.category)}"></div>
      <div class="form-field"><label>${esc(t("priority"))}</label><select class="form-select" name="priority">
        <option value="Low" ${task.priority === "Low" ? "selected" : ""}>${esc(t("Low"))}</option>
        <option value="Medium" ${task.priority === "Medium" ? "selected" : ""}>${esc(t("Medium"))}</option>
        <option value="High" ${task.priority === "High" ? "selected" : ""}>${esc(t("High"))}</option>
      </select></div>
      <div class="form-field"><label>${esc(t("status"))}</label><select class="form-select" name="status">
        <option value="Pending" ${task.status === "Pending" ? "selected" : ""}>${esc(t("Pending"))}</option>
        <option value="In progress" ${task.status === "In progress" ? "selected" : ""}>${esc(t("In progress"))}</option>
        <option value="Completed" ${task.status === "Completed" ? "selected" : ""}>${esc(t("Completed"))}</option>
      </select></div>
      <div class="form-field full"><label>${esc(t("notesField"))}</label><textarea class="form-control" name="notes">${esc(task.notes || "")}</textarea></div>
    </div>`;
  }

  function addTask(task) {
    openDialog(task ? t("editTask") : t("addTask"), taskForm(task), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      data.title = data.title.trim();
      data.category = data.category.trim() || "Networking";
      data.duration = Math.max(5, Math.min(480, Number(data.duration) || 30));
      if (task) { Object.assign(task, data); toast(t("toastTaskUpdated")); }
      else { state.tasks.push({ id: uid("task"), ...data, demo: false }); toast(t("toastTaskAdded")); }
      saveState(); renderCurrent();
    });
  }

  function projectForm(project) {
    project = project || { name: "", description: "", technologies: [], status: "Not started", progress: 0, start: "", target: "", steps: [], notes: "" };
    return `<div class="form-grid">
      <div class="form-field full"><label>${esc(t("projectName"))}</label><input class="form-control" name="name" value="${esc(project.name)}" required></div>
      <div class="form-field full"><label>${esc(t("description"))}</label><textarea class="form-control" name="description">${esc(project.description || "")}</textarea></div>
      <div class="form-field full"><label>${esc(t("technologies"))}</label><input class="form-control" name="technologies" value="${esc((project.technologies || []).join(", "))}"></div>
      <div class="form-field"><label>${esc(t("status"))}</label><select class="form-select" name="status" id="projectStatusInput">
        <option value="Not started" ${project.status === "Not started" ? "selected" : ""}>${esc(t("Not started"))}</option>
        <option value="In progress" ${project.status === "In progress" ? "selected" : ""}>${esc(t("In progress"))}</option>
        <option value="Completed" ${project.status === "Completed" ? "selected" : ""}>${esc(t("Completed"))}</option>
      </select></div>
      <div class="form-field"><label>${esc(t("completionPct"))}</label><input class="form-control" type="number" name="progress" id="projectProgressInput" min="0" max="100" value="${project.progress || 0}"></div>
      <div class="form-field"><label>${esc(t("startDate"))}</label><input class="form-control" type="date" name="start" value="${esc(project.start || "")}"></div>
      <div class="form-field"><label>${esc(t("targetDate"))}</label><input class="form-control" type="date" name="target" value="${esc(project.target || "")}"></div>
      <div class="form-field full"><label>${esc(t("implSteps"))}</label><textarea class="form-control" name="steps">${esc((project.steps || []).join("\n"))}</textarea></div>
      <div class="form-field full"><label>${esc(t("notesEvidence"))}</label><textarea class="form-control" name="notes">${esc(project.notes || "")}</textarea></div>
    </div>`;
  }

  function addProject(project) {
    openDialog(project ? t("editProject") : t("addProject"), projectForm(project), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      data.name = data.name.trim();
      data.progress = Math.max(0, Math.min(100, Number(data.progress) || 0));
      if (data.status === "Completed" && data.progress < 100) data.progress = 100;
      if (data.progress === 100) data.status = "Completed";
      else if (data.progress > 0 && data.status === "Not started") data.status = "In progress";
      data.technologies = data.technologies.split(",").map(x => x.trim()).filter(Boolean);
      data.steps = data.steps.split("\n").map(x => x.trim()).filter(Boolean);
      if (project) { Object.assign(project, data); toast(t("toastProjectUpdated")); }
      else { state.projects.push({ id: uid("project"), ...data }); toast(t("toastProjectAdded")); }
      saveState(); renderCurrent();
    });
  }

  function openLabGuide(lab) {
    if (!lab) return;
    const checkedSet = new Set(lab.checkedItems || []);
    const body = `
      <div class="lab-detail-section">
        <h4>${esc(t("objective"))}</h4>
        <div class="lab-detail-box">${esc(lab.objective || "-")}</div>
      </div>
      <div class="form-grid" style="margin-bottom:14px">
        <div class="lab-detail-section" style="margin:0">
          <h4>${esc(t("topology"))}</h4>
          <div class="lab-detail-box">${esc(lab.topology || "-")}</div>
        </div>
        <div class="lab-detail-section" style="margin:0">
          <h4>${esc(t("addressing"))}</h4>
          <div class="lab-detail-box">${esc(lab.addressing || "-")}</div>
        </div>
      </div>
      <div class="lab-detail-section">
        <h4>${esc(t("configSteps"))}</h4>
        <ol class="detail-list" style="margin-top:4px">${(lab.steps || []).map(s => `<li>${esc(s)}</li>`).join("")}</ol>
      </div>
      <div class="lab-detail-section">
        <h4>${esc(t("completionChecklist"))}</h4>
        <ul class="check-list">
          ${(lab.checklist || []).map((item, idx) => {
            const checked = checkedSet.has(idx);
            return `<li><label class="check-item ${checked ? "checked" : ""}"><input type="checkbox" data-lab-check-id="${esc(lab.id)}" data-lab-check-idx="${idx}" ${checked ? "checked" : ""}><span>${esc(item)}</span></label></li>`;
          }).join("")}
        </ul>
      </div>
      ${lab.expected ? `<div class="lab-detail-section"><h4>${esc(t("expectedResults"))}</h4><div class="lab-detail-box">${esc(lab.expected)}</div></div>` : ""}
      ${lab.troubleshooting ? `<div class="lab-detail-section"><h4>${esc(t("troubleshootingScenarios"))}</h4><div class="lab-detail-box">${esc(lab.troubleshooting)}</div></div>` : ""}
      ${lab.notes ? `<div class="lab-detail-section"><h4>${esc(t("notesField"))}</h4><div class="lab-detail-box">${esc(lab.notes)}</div></div>` : ""}
    `;
    openDialog(lab.title, body, () => addLab(lab), { saveLabel: t("editLab"), cancelLabel: t("close") });
  }

  function labForm(lab) {
    lab = lab || { title: "", objective: "", software: [], difficulty: "Beginner", topology: "", addressing: "", steps: [], checklist: [], checkedItems: [], expected: "", troubleshooting: "", notes: "" };
    return `<div class="form-grid">
      <div class="form-field full"><label>${esc(t("labTitle"))}</label><input class="form-control" name="title" value="${esc(lab.title)}" required></div>
      <div class="form-field full"><label>${esc(t("objective"))}</label><textarea class="form-control" name="objective">${esc(lab.objective || "")}</textarea></div>
      <div class="form-field"><label>${esc(t("reqSoftware"))}</label><input class="form-control" name="software" value="${esc((lab.software || []).join(", "))}"></div>
      <div class="form-field"><label>${esc(t("difficulty"))}</label><select class="form-select" name="difficulty">
        <option value="Beginner" ${lab.difficulty === "Beginner" ? "selected" : ""}>${esc(t("Beginner"))}</option>
        <option value="Intermediate" ${lab.difficulty === "Intermediate" ? "selected" : ""}>${esc(t("Intermediate"))}</option>
        <option value="Advanced" ${lab.difficulty === "Advanced" ? "selected" : ""}>${esc(t("Advanced"))}</option>
      </select></div>
      <div class="form-field full"><label>${esc(t("topology"))}</label><textarea class="form-control" name="topology">${esc(lab.topology || "")}</textarea></div>
      <div class="form-field full"><label>${esc(t("addressing"))}</label><textarea class="form-control" name="addressing">${esc(lab.addressing || "")}</textarea></div>
      <div class="form-field full"><label>${esc(t("configSteps"))}</label><textarea class="form-control" name="steps">${esc((lab.steps || []).join("\n"))}</textarea></div>
      <div class="form-field full"><label>${esc(t("completionChecklist"))}</label><textarea class="form-control" name="checklist">${esc((lab.checklist || []).join("\n"))}</textarea></div>
      <div class="form-field full"><label>${esc(t("expectedResults"))}</label><textarea class="form-control" name="expected">${esc(lab.expected || "")}</textarea></div>
      <div class="form-field full"><label>${esc(t("troubleshootingScenarios"))}</label><textarea class="form-control" name="troubleshooting">${esc(lab.troubleshooting || "")}</textarea></div>
      <div class="form-field full"><label>${esc(t("notesField"))}</label><textarea class="form-control" name="notes">${esc(lab.notes || "")}</textarea></div>
    </div>`;
  }

  function addLab(lab) {
    openDialog(lab ? t("editLab") : t("addLab"), labForm(lab), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      data.title = data.title.trim();
      data.software = data.software.split(",").map(x => x.trim()).filter(Boolean);
      data.steps = data.steps.split("\n").map(x => x.trim()).filter(Boolean);
      data.checklist = data.checklist.split("\n").map(x => x.trim()).filter(Boolean);
      if (lab) {
        data.checkedItems = (lab.checkedItems || []).filter(i => i < data.checklist.length);
        Object.assign(lab, data);
        toast(t("toastLabUpdated"));
      } else {
        state.labs.push({ id: uid("lab"), ...data, checkedItems: [] });
        toast(t("toastLabAdded"));
      }
      saveState(); renderCurrent();
    });
  }

  function noteForm(note) {
    note = note || { title: "", category: "Networking", tags: [], content: "" };
    return `<div class="form-grid">
      <div class="form-field full"><label>${esc(t("title"))}</label><input class="form-control" name="title" value="${esc(note.title)}" required></div>
      <div class="form-field"><label>${esc(t("category"))}</label><select class="form-select" name="category">${NOTE_CATEGORIES.map(c => `<option value="${esc(c)}" ${note.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
      <div class="form-field"><label>${esc(t("tags"))}</label><input class="form-control" name="tags" value="${esc((note.tags || []).join(", "))}"></div>
      <div class="form-field full"><label>${esc(t("noteContent"))}</label><textarea class="form-control mono" name="content" style="min-height:180px">${esc(note.content || "")}</textarea></div>
    </div>`;
  }

  function addNote(note) {
    openDialog(note ? t("editNote") : t("addNote"), noteForm(note), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      data.title = data.title.trim();
      data.tags = data.tags.split(",").map(x => x.trim()).filter(Boolean);
      if (note) { Object.assign(note, data); toast(t("toastNoteUpdated")); }
      else { state.notes.unshift({ id: uid("note"), ...data }); toast(t("toastNoteAdded")); }
      saveState(); renderCurrent();
    });
  }

  function addResource() {
    const body = `<div class="form-grid">
      <div class="form-field full"><label>${esc(t("resourceName"))}</label><input class="form-control" name="name" required></div>
      <div class="form-field full"><label>${esc(t("description"))}</label><textarea class="form-control" name="description"></textarea></div>
      <div class="form-field"><label>${esc(t("category"))}</label><input class="form-control" name="category" value="Networking" required></div>
      <div class="form-field"><label>${esc(t("courseMonthField"))}</label><select class="form-select" name="month">${window.InfraData.roadmap.map(m => `<option value="${m.month}">${esc(t("monthLabel"))} ${m.month} · ${esc(monthTitle(m))}</option>`).join("")}</select></div>
      <div class="form-field"><label>${esc(t("courseLevelField"))}</label><select class="form-select" name="level">
        <option value="Beginner">${esc(t("Beginner"))}</option>
        <option value="Intermediate" selected>${esc(t("Intermediate"))}</option>
        <option value="Advanced">${esc(t("Advanced"))}</option>
      </select></div>
      <div class="form-field"><label>${esc(t("courseFormatField"))}</label><input class="form-control" name="format" value="Official Path"></div>
      <div class="form-field full"><label>${esc(t("resourceUrl"))}</label><input class="form-control" type="url" name="url" placeholder="https://..." required></div>
    </div>`;
    openDialog(t("addResource"), body, () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      if (!/^https?:\/\//i.test(data.url.trim())) { toast(t("toastInvalidUrl")); return; }
      state.resources.unshift({
        id: uid("res"), name: data.name.trim(), description: data.description.trim(),
        category: data.category.trim() || "Networking",
        month: Math.max(1, Math.min(12, Number(data.month) || 1)),
        level: data.level || "Intermediate",
        format: data.format.trim() || "Docs",
        cost: "Free", duration: "",
        url: data.url.trim(), completed: false, notes: ""
      });
      saveState(); renderCurrent(); toast(t("toastResourceAdded"));
    });
  }

  function certForm(cert) {
    return `<div class="form-grid">
      <div class="form-field full"><label>${esc(t("certification"))}</label><input class="form-control" name="name" value="${esc(cert.name)}" required></div>
      <div class="form-field"><label>${esc(t("learningStatus"))}</label><select class="form-select" name="status" id="certStatusInput">
        <option value="Not started" ${cert.status === "Not started" ? "selected" : ""}>${esc(t("Not started"))}</option>
        <option value="In progress" ${cert.status === "In progress" ? "selected" : ""}>${esc(t("In progress"))}</option>
        <option value="Ready" ${cert.status === "Ready" ? "selected" : ""}>${esc(t("Ready"))}</option>
        <option value="Completed" ${cert.status === "Completed" ? "selected" : ""}>${esc(t("Completed"))}</option>
      </select></div>
      <div class="form-field"><label>${esc(t("examReadiness"))}</label><input class="form-control" type="number" name="readiness" id="certReadinessInput" min="0" max="100" value="${cert.readiness || 0}"></div>
      <div class="form-field"><label>${esc(t("targetExamDate"))}</label><input class="form-control" type="date" name="target" value="${esc(cert.target || "")}"></div>
      <div class="form-field full"><label>${esc(t("studyResources"))}</label><textarea class="form-control" name="resources">${esc(cert.resources || "")}</textarea></div>
      <div class="form-field full"><label>${esc(t("personalNotes"))}</label><textarea class="form-control" name="notes">${esc(cert.notes || "")}</textarea></div>
    </div>`;
  }

  function editCert(cert) {
    openDialog(t("editCert"), certForm(cert), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      data.readiness = Math.max(0, Math.min(100, Number(data.readiness) || 0));
      if (data.status === "Completed" && data.readiness < 100) data.readiness = 100;
      if (data.readiness === 100 && data.status === "Not started") data.status = "Completed";
      Object.assign(cert, data);
      saveState(); renderCurrent(); toast(t("toastCertUpdated"));
    });
  }

  function editPlanner() {
    const body = `<div class="form-grid">${DAYS_ORDER.map(day =>
      `<div class="form-field"><label>${esc(t(day))}</label><input class="form-control" name="${esc(day)}" value="${esc(state.settings.weeklySchedule[day] || "")}"></div>`
    ).join("")}</div>`;
    openDialog(t("editWeeklySchedule"), body, () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      DAYS_ORDER.forEach(day => { state.settings.weeklySchedule[day] = (data[day] || "").trim(); });
      saveState(); renderCurrent(); toast(t("toastPlannerUpdated"));
    });
  }

  function editSkills() {
    const body = `<div class="form-grid">${Object.entries(state.skills).map(([name, val]) =>
      `<div class="form-field"><label>${esc(name)} (%)</label><input class="form-control" type="number" min="0" max="100" name="${esc(name)}" value="${val}"></div>`
    ).join("")}</div>`;
    openDialog(t("updateSkills"), body, () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      Object.keys(state.skills).forEach(k => {
        state.skills[k] = Math.max(0, Math.min(100, Number(data[k]) || 0));
      });
      saveState(); renderCurrent(); toast(t("toastSkillsUpdated"));
    });
  }

  // ==================== EXPORT / RESTORE ====================
  function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJSON() {
    downloadFile("infra-path-backup.json", JSON.stringify(state, null, 2), "application/json");
    toast(t("toastJsonExported"));
  }

  function exportCSV() {
    const rows = [["Type", "Name", "Status", "Progress", "Date"]];
    state.tasks.forEach(item => rows.push(["Task", item.title, item.status, item.status === "Completed" ? "100" : "0", item.date]));
    state.projects.forEach(p => rows.push(["Project", p.name, p.status, p.progress || 0, p.target || ""]));
    state.certifications.forEach(c => rows.push(["Certification", c.name, c.status, c.readiness || 0, c.target || ""]));
    const csv = "\uFEFF" + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
    downloadFile("infra-path-progress.csv", csv, "text/csv;charset=utf-8");
    toast(t("toastCsvExported"));
  }

  function importJSON(file, inputEl) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (inputEl) inputEl.value = "";
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.projects)) {
          throw new Error("Invalid backup");
        }
        confirmAction(t("confirmRestore"), () => {
          state = normalizeState(parsed);
          saveState();
          applyPreferences();
          renderNav();
          renderCurrent();
          toast(t("toastBackupRestored"));
        }, false);
      } catch (error) {
        toast(t("toastBackupInvalid"));
      }
    };
    reader.onerror = () => {
      if (inputEl) inputEl.value = "";
      toast(t("toastBackupInvalid"));
    };
    reader.readAsText(file);
  }

  // ==================== GLOBAL SEARCH ====================
  function collectSearchResults(term) {
    const q = term.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    navItems.forEach(key => {
      if (t(key).toLowerCase().includes(q) || translations.en[key].toLowerCase().includes(q) || key.includes(q)) {
        results.push({ label: t(key), type: t("dashboard"), route: key });
      }
    });
    if ("subnet cidr ip mask wildcard".includes(q) || q.includes("subnet") || q.includes("حاسبة")) {
      results.push({ label: t("tabSubnet"), type: t("toolkit"), route: "toolkit", toolkitTab: "subnet" });
    }
    if ("quiz flashcard exam".includes(q) || q.includes("quiz") || q.includes("اختبار") || q.includes("بطاقات")) {
      results.push({ label: t("tabStudy"), type: t("toolkit"), route: "toolkit", toolkitTab: "study" });
    }
    (window.InfraData.cliReference || []).forEach(c => {
      if (`${c.title} ${c.command} ${c.category} ${c.description}`.toLowerCase().includes(q)) {
        results.push({ label: `${c.title} (${c.category})`, type: "CLI", route: "toolkit", toolkitTab: "cli", filter: c.title });
      }
    });
    window.InfraData.roadmap.forEach(m => {
      const text = `${m.title} ${m.titleAr || ""} ${m.project} ${m.topics.join(" ")}`.toLowerCase();
      if (text.includes(q)) {
        results.push({ label: `${t("monthLabel")} ${m.month}: ${monthTitle(m)}`, type: t("roadmap"), route: "roadmap", month: m.month });
      }
    });
    state.tasks.forEach(item => {
      if (`${item.title} ${item.category} ${item.description}`.toLowerCase().includes(q)) {
        results.push({ label: item.title, type: t("tasks"), route: "tasks", filter: item.title });
      }
    });
    state.projects.forEach(p => {
      if (`${p.name} ${p.description} ${(p.technologies || []).join(" ")}`.toLowerCase().includes(q)) {
        results.push({ label: p.name, type: t("projects"), route: "projects" });
      }
    });
    state.labs.forEach(l => {
      if (`${l.title} ${l.objective} ${(l.software || []).join(" ")}`.toLowerCase().includes(q)) {
        results.push({ label: l.title, type: t("labs"), route: "labs", labId: l.id });
      }
    });
    state.notes.forEach(n => {
      if (`${n.title} ${n.content} ${n.category} ${(n.tags || []).join(" ")}`.toLowerCase().includes(q)) {
        results.push({ label: n.title, type: t("notes"), route: "notes", filter: n.title });
      }
    });
    state.certifications.forEach(c => {
      if (`${c.name} ${c.provider} ${(c.topics || []).join(" ")}`.toLowerCase().includes(q)) {
        results.push({ label: c.name, type: t("certs"), route: "certs" });
      }
    });
    state.resources.forEach(r => {
      if (`${r.name} ${r.description} ${r.category}`.toLowerCase().includes(q)) {
        results.push({ label: r.name, type: t("resources"), route: "resources", filter: r.name });
      }
    });
    return results.slice(0, 10);
  }

  let currentSearchResults = [];

  function hideSearchResults() {
    const box = document.getElementById("globalSearchResults");
    if (box) box.hidden = true;
  }

  function executeSearchResult(item) {
    hideSearchResults();
    document.getElementById("globalSearch").value = "";
    if (item.month) openMonths.add(item.month);
    if (item.toolkitTab) toolkitState.tab = item.toolkitTab;
    if (item.route === "toolkit" && item.toolkitTab === "cli" && item.filter) filters.cliSearch = item.filter;
    if (item.route === "tasks" && item.filter) filters.taskSearch = item.filter;
    if (item.route === "notes" && item.filter) filters.noteSearch = item.filter;
    if (item.route === "resources" && item.filter) filters.resourceSearch = item.filter;
    if (location.hash.replace("#", "") === item.route) renderCurrent();
    else location.hash = item.route;
    if (item.labId) {
      const lab = state.labs.find(l => l.id === item.labId);
      if (lab) setTimeout(() => openLabGuide(lab), 40);
    }
  }

  function renderSearchDropdown(term) {
    const box = document.getElementById("globalSearchResults");
    if (!box) return;
    if (!term.trim()) { box.hidden = true; currentSearchResults = []; return; }
    currentSearchResults = collectSearchResults(term);
    if (!currentSearchResults.length) {
      box.innerHTML = `<div class="search-empty">${esc(t("noSearchMatches"))}</div>`;
    } else {
      box.innerHTML = currentSearchResults.map((item, idx) =>
        `<button type="button" class="search-result-item" data-search-idx="${idx}"><span>${esc(item.label)}</span><span class="search-result-type">${esc(item.type)}</span></button>`
      ).join("");
    }
    box.hidden = false;
  }

  // ==================== GEMINI AI MENTOR ====================
  const GEMINI_GEM_SYSTEM_PROMPT = `You are InfraPath Pro AI Mentor, a Senior Network & Infrastructure Engineer coaching a learner through a structured 12-month Infrastructure & Network Engineering roadmap.

Learner Environment & Constraints:
- Workstation: Lenovo ThinkPad P50 (Intel Xeon, 16 GB RAM, 512 GB NVMe SSD).
- Always keep concurrent lab VM allocations <= 11-12 GB RAM (leaving >= 4 GB RAM for host stability) and remind that VM snapshots are not backups.
- Curriculum Pillars (Months 1-12): Networking Fundamentals, CCNA Switching/Routing (VLAN/STP/OSPF/ACL/NAT), Enterprise Networking (HSRP/LACP/QoS), Wireless (UniFi/MikroTik), Firewalls & Security (FortiGate/Sophos/VPN), Windows Server & Active Directory (AD DS/DNS/DHCP/GPO), Virtualization (Hyper-V/VMware), Automation (PowerShell/Python/Git/Ansible), Monitoring (Zabbix/PRTG/Wireshark), Azure Hybrid Cloud, and Capstone Enterprise Hotel Infrastructure Design.

How to Respond:
1. Respond in the learner's language (Arabic or English), keeping CLI commands, protocol names, and IP examples in accurate technical English.
2. Wrap all CLI snippets inside fenced code blocks (\`\`\`cisco, \`\`\`fortigate, \`\`\`powershell, \`\`\`bash) so they can be saved straight into InfraPath Pro Notes.
3. Provide step-by-step verification commands and common troubleshooting pitfalls.
4. Recommend only free/official courses and ThinkPad P50-safe lab topologies.`;

  function buildGeminiContext() {
    const current = window.InfraData.roadmap.find(m => monthProgress(m.month) < 100) || window.InfraData.roadmap[11];
    const stats = taskStats();
    const streak = calculateStreak();
    const todayStr = localIso();
    const pendingToday = state.tasks.filter(x => x.date === todayStr && x.status !== "Completed").map(x => x.title);
    const activeProjects = state.projects.filter(p => p.status === "In progress").map(p => `${p.name} (${p.progress}%)`);
    const preset = state.settings.labPreset || "networking";
    return [
      `Overall Roadmap Progress: ${overallProgress()}%`,
      `Current Active Month: Month ${current.month} - ${current.title} (${monthProgress(current.month)}% done)`,
      `Month Topics: ${current.topics.join(", ")}`,
      `Daily Study Target: ${state.settings.dailyHours}h/day | Streak: ${streak.count} days`,
      `Tasks Completed: ${stats.completed}/${stats.total} | Pending Today: ${pendingToday.length ? pendingToday.join("; ") : "None"}`,
      `In-Progress Projects: ${activeProjects.length ? activeProjects.join("; ") : "None yet"}`,
      `Lab Workstation: Lenovo ThinkPad P50 (Xeon, 16 GB RAM, 512 GB NVMe) | Selected Preset: ${preset}`
    ].join("\n");
  }

  function buildGeminiWebPrompt(userQuestion) {
    const q = (userQuestion || "").trim() || (lang() === "ar"
      ? "ساعدني في فهم وتطبيق موضوعات الشهر الحالي في خطتي مع تمرين عملي مناسب لجهازي."
      : "Help me understand and practice my current month's topics with a ThinkPad P50-safe lab.");
    return `${GEMINI_GEM_SYSTEM_PROMPT}\n\n--- LIVE LEARNER CONTEXT ---\n${buildGeminiContext()}\n\n--- MY QUESTION ---\n${q}`;
  }

  async function checkGeminiStatus(notify = false) {
    try {
      const resp = await fetch("/api/gemini/status", { cache: "no-store" });
      if (!resp.ok) throw new Error("not-server");
      const data = await resp.json();
      aiState.serverMode = Boolean(data.serverMode);
      aiState.serverConfigured = Boolean(data.configured);
      if (notify) {
        const model = state.settings.geminiModel || "gemini-3.8-flash";
        toast(aiState.serverConfigured
          ? t("geminiStatusOk", { model })
          : getSessionApiKey()
            ? t("aiStatusSession", { model })
            : t("geminiStatusNoKey"));
      }
    } catch (_) {
      aiState.serverMode = false;
      aiState.serverConfigured = false;
      if (notify) toast(t("geminiStatusStatic"));
    }
    if (aiState.open) renderAiDrawer();
    if (routeName() === "settings") renderSettings();
  }

  function canUseLiveGemini() {
    return aiState.serverMode && (aiState.serverConfigured || Boolean(getSessionApiKey()));
  }

  function aiStatusText() {
    const model = state.settings.geminiModel || "gemini-3.8-flash";
    if (aiState.serverMode && aiState.serverConfigured) return t("aiStatusLive", { model });
    if (aiState.serverMode && getSessionApiKey()) return t("aiStatusSession", { model });
    return t("aiStatusOffline");
  }

  function openAiDrawer() {
    aiState.open = true;
    const drawer = document.getElementById("aiDrawer");
    const overlay = document.getElementById("aiOverlay");
    const btn = document.getElementById("aiButton");
    renderAiDrawer();
    if (drawer) { drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false"); }
    if (overlay) overlay.classList.add("open");
    if (btn) btn.setAttribute("aria-expanded", "true");
  }

  function closeAiDrawer() {
    aiState.open = false;
    const drawer = document.getElementById("aiDrawer");
    const overlay = document.getElementById("aiOverlay");
    const btn = document.getElementById("aiButton");
    if (drawer) { drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); }
    if (overlay) overlay.classList.remove("open");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function renderAiDrawer() {
    const drawer = document.getElementById("aiDrawer");
    if (!drawer) return;
    const live = canUseLiveGemini();
    const chips = [
      { key: "aiChip1", prompt: lang() === "ar" ? "اشرح لي أهم مفاهيم الشهر الحالي في خطتي بخطوات عملية وأوامر تحقق." : "Explain the core concepts of my current roadmap month with practical steps and verification commands." },
      { key: "aiChip2", prompt: lang() === "ar" ? "اقترح لي مختبراً عملياً يناسب ThinkPad P50 (16GB RAM) مرتبطاً بشهري الحالي مع خطة IP وأوامر الإعداد." : "Design a ThinkPad P50-safe (16GB RAM) practical lab for my current month with IP plan and CLI commands." },
      { key: "aiChip3", prompt: lang() === "ar" ? "ما أفضل كورس مجاني ورسمي لشهري الحالي وكيف أوزعه على أسبوعي؟" : "What is the best free/official course for my current month and how should I schedule it this week?" },
      { key: "aiChip4", prompt: lang() === "ar" ? "أعطني 3 أسئلة مراجعة سريعة (سؤال وجواب) في موضوعات الشهر الحالي." : "Give me 3 concise Q&A review flashcards covering my current roadmap month." }
    ];

    const msgsHtml = aiState.messages.length
      ? aiState.messages.map((m, idx) => {
        if (m.role === "user") {
          return `<div class="ai-bubble user"><div style="white-space:pre-wrap">${esc(m.text)}</div></div>`;
        }
        return `<div class="ai-bubble assistant">
          <div class="note-reader-body">${formatNoteContentHtml(m.text)}</div>
          <div class="ai-bubble-actions">
            <button type="button" class="ai-mini-btn" data-ai-save-note="${idx}">${esc(t("aiSaveNote"))}</button>
            <button type="button" class="ai-mini-btn" data-ai-save-task="${idx}">${esc(t("aiAddTask"))}</button>
            <button type="button" class="ai-mini-btn" data-ai-copy-msg="${idx}">${esc(t("copy"))}</button>
          </div>
        </div>`;
      }).join("")
      : `<div class="ai-bubble assistant">${esc(t("aiWelcomeMsg"))}</div>`;

    drawer.innerHTML = `
      <div class="ai-drawer-head">
        <div class="ai-drawer-title">
          <span class="ai-spark" aria-hidden="true">✦</span>
          <div>
            <h2>${esc(t("aiMentor"))}</h2>
            <div class="ai-drawer-sub">${esc(t("aiDrawerSub"))}</div>
          </div>
        </div>
        <div class="item-actions">
          <button type="button" class="btn btn-secondary" style="min-height:32px;padding:4px 10px;font-size:11px" data-ai-action="new-chat">${esc(t("aiNewChat"))}</button>
          <button type="button" class="icon-button" style="width:32px;height:32px" data-ai-action="close" aria-label="${esc(t("close"))}">×</button>
        </div>
      </div>
      <div class="ai-status-bar">
        <span class="pill ${live ? "pill-success" : "pill-medium"}">${esc(aiStatusText())}</span>
        <button type="button" class="timer-link-btn" data-ai-action="open-settings">${esc(t("settings"))}</button>
      </div>
      <div class="ai-quick-chips">
        ${chips.map((c, idx) => `<button type="button" class="ai-chip" data-ai-chip="${idx}">${esc(t(c.key))}</button>`).join("")}
      </div>
      <div class="ai-messages" id="aiMessages">
        ${!live ? `<div class="ai-bubble system-notice">${esc(t("aiNoKeyGuide"))}</div>` : ""}
        ${msgsHtml}
        ${aiState.busy ? `<div class="ai-bubble assistant"><span class="task-meta">✦ ${esc(t("aiSending"))}</span></div>` : ""}
      </div>
      <div class="ai-composer">
        <textarea id="aiPromptInput" placeholder="${esc(t("aiPlaceholder"))}" ${aiState.busy ? "disabled" : ""}>${esc(aiState.draft)}</textarea>
        <div class="ai-composer-bar">
          <button type="button" class="btn btn-secondary" style="font-size:12px" data-ai-action="copy-web-prompt">${esc(t("aiCopyForWeb"))}</button>
          <button type="button" class="btn btn-primary" data-ai-action="send" ${aiState.busy ? "disabled" : ""}>✦ ${esc(aiState.busy ? t("aiSending") : t("aiSend"))}</button>
        </div>
      </div>
    `;
    drawer._quickPrompts = chips.map(c => c.prompt);
    const listEl = document.getElementById("aiMessages");
    if (listEl) listEl.scrollTop = listEl.scrollHeight;
  }

  async function sendAiMessage(explicitPrompt) {
    if (aiState.busy) return;
    const inputEl = document.getElementById("aiPromptInput");
    const message = String(explicitPrompt != null ? explicitPrompt : (inputEl?.value || aiState.draft || "")).trim();
    if (!message) return;

    if (!canUseLiveGemini()) {
      aiState.draft = message;
      copyText(buildGeminiWebPrompt(message));
      toast(t("aiWebPromptCopied"));
      renderAiDrawer();
      return;
    }

    aiState.draft = "";
    aiState.messages.push({ role: "user", text: message });
    aiState.busy = true;
    renderAiDrawer();

    try {
      const headers = { "Content-Type": "application/json" };
      const sessionKey = getSessionApiKey();
      if (!aiState.serverConfigured && sessionKey) {
        headers["X-Session-Gemini-Key"] = sessionKey;
      }
      const resp = await fetch("/api/gemini/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({
          message,
          contextSummary: buildGeminiContext(),
          language: lang(),
          model: state.settings.geminiModel || "gemini-3.8-flash",
          previousInteractionId: aiState.previousInteractionId
        })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
      aiState.previousInteractionId = data.interactionId || "";
      aiState.messages.push({ role: "assistant", text: data.text || "" });
    } catch (err) {
      aiState.messages.push({ role: "assistant", text: `⚠️ ${err.message}` });
    } finally {
      aiState.busy = false;
      renderAiDrawer();
    }
  }

  function renderCurrent() {
    const route = routeName();
    setRouteActive(route);
    const renderers = {
      dashboard: renderDashboard, roadmap: renderRoadmap, tasks: renderTasks, planner: renderPlanner,
      projects: renderProjects, labs: renderLabs, labenv: renderLabEnvironment, toolkit: renderToolkit,
      notes: renderNotes, certs: renderCerts, resources: renderResources, analytics: renderAnalytics, settings: renderSettings
    };
    (renderers[route] || renderDashboard)();
  }

  // ==================== EVENT LISTENERS ====================
  document.addEventListener("change", (event) => {
    const el = event.target;

    if (el.matches("[data-toggle-task]")) {
      const task = state.tasks.find(item => item.id === el.dataset.toggleTask);
      if (task) {
        task.status = el.checked ? "Completed" : "Pending";
        saveState(); renderCurrent();
        toast(task.status === "Completed" ? t("toastTaskDone") : t("toastTaskReopened"));
      }
      return;
    }

    if (el.matches("[data-roadmap-month]")) {
      const month = Number(el.dataset.roadmapMonth);
      const key = el.dataset.roadmapKey;
      const list = new Set(state.roadmapChecks[month] || []);
      if (el.checked) list.add(key);
      else list.delete(key);
      state.roadmapChecks[month] = [...list];
      saveState(); renderCurrent();
      return;
    }

    if (el.matches("[data-toggle-readiness]")) {
      const idx = Number(el.dataset.toggleReadiness);
      if (idx >= 0 && idx < 4) {
        state.labReadiness[idx] = el.checked;
        saveState(); renderCurrent();
      }
      return;
    }

    if (el.matches("[data-lab-check-id]")) {
      const lab = state.labs.find(l => l.id === el.dataset.labCheckId);
      const idx = Number(el.dataset.labCheckIdx);
      if (lab) {
        const set = new Set(lab.checkedItems || []);
        if (el.checked) set.add(idx);
        else set.delete(idx);
        lab.checkedItems = [...set].sort((a, b) => a - b);
        el.closest(".check-item")?.classList.toggle("checked", el.checked);
        saveState(); renderCurrent();
      }
      return;
    }

    if (el.id === "subnetCidrInput") {
      toolkitState.subnetCidr = Number(el.value);
      const body = document.getElementById("toolkitBody");
      if (body) body.innerHTML = renderSubnetCalc();
      return;
    }

    if (el.id === "studyCategorySelect") {
      toolkitState.studyCategory = el.value;
      toolkitState.fcIndex = 0;
      toolkitState.fcFlipped = false;
      toolkitState.quizIndex = 0;
      toolkitState.quizScore = 0;
      toolkitState.quizSelected = null;
      toolkitState.quizFinished = false;
      const body = document.getElementById("toolkitBody");
      if (body) body.innerHTML = renderStudyDeck();
      return;
    }

    if (el.id === "cliSearch" || el.id === "cliPlatform") {
      filters.cliSearch = document.getElementById("cliSearch")?.value || "";
      filters.cliPlatform = document.getElementById("cliPlatform")?.value || "";
      const grid = document.getElementById("cliGrid");
      if (grid) grid.innerHTML = renderCliCards();
      return;
    }

    if (el.id === "projectStatusInput") {
      const progInput = document.getElementById("projectProgressInput");
      if (progInput) {
        if (el.value === "Completed") progInput.value = "100";
        else if (el.value === "Not started") progInput.value = "0";
        else if (el.value === "In progress" && (Number(progInput.value) === 0 || Number(progInput.value) === 100)) progInput.value = "25";
      }
      return;
    }

    if (el.id === "certStatusInput") {
      const readInput = document.getElementById("certReadinessInput");
      if (readInput) {
        if (el.value === "Completed") readInput.value = "100";
        else if (el.value === "Not started") readInput.value = "0";
        else if (el.value === "Ready" && Number(readInput.value) < 80) readInput.value = "85";
      }
      return;
    }

    if (el.id === "restoreFile") {
      importJSON(el.files[0], el);
      return;
    }

    if (el.id === "taskSearch" || el.id === "taskStatus" || el.id === "taskCategory") {
      filters.taskSearch = document.getElementById("taskSearch")?.value || "";
      filters.taskStatus = document.getElementById("taskStatus")?.value || "";
      filters.taskCategory = document.getElementById("taskCategory")?.value || "";
      const list = document.getElementById("taskList");
      if (list) list.innerHTML = renderTaskList();
      return;
    }

    if (el.id === "noteSearch" || el.id === "noteCategory") {
      filters.noteSearch = document.getElementById("noteSearch")?.value || "";
      filters.noteCategory = document.getElementById("noteCategory")?.value || "";
      const grid = document.getElementById("noteGrid");
      if (grid) grid.innerHTML = renderNoteCards();
      return;
    }

    if (el.id === "resourceSearch" || el.id === "resourceCategory" || el.id === "resourceMonth" || el.id === "resourceLevel") {
      filters.resourceSearch = document.getElementById("resourceSearch")?.value || "";
      filters.resourceCategory = document.getElementById("resourceCategory")?.value || "";
      filters.resourceMonth = document.getElementById("resourceMonth")?.value || "";
      filters.resourceLevel = document.getElementById("resourceLevel")?.value || "";
      const grid = document.getElementById("resourceGrid");
      if (grid) grid.innerHTML = renderResourceCards();
    }
  });

  document.addEventListener("input", (event) => {
    const el = event.target;
    if (el.id === "aiPromptInput") { aiState.draft = el.value; return; }
    if (el.id === "globalSearch") { renderSearchDropdown(el.value); return; }
    if (el.id === "subnetIpInput") {
      toolkitState.subnetIp = el.value;
      const out = document.getElementById("subnetOutput");
      if (out) {
        const temp = document.createElement("div");
        temp.innerHTML = renderSubnetCalc();
        const freshOut = temp.querySelector("#subnetOutput");
        if (freshOut) out.innerHTML = freshOut.innerHTML;
      }
      return;
    }
    if (el.id === "projectProgressInput") {
      const statusInput = document.getElementById("projectStatusInput");
      if (statusInput) {
        const val = Number(el.value);
        if (val >= 100) statusInput.value = "Completed";
        else if (val <= 0) statusInput.value = "Not started";
        else statusInput.value = "In progress";
      }
      return;
    }
    if (el.id === "certReadinessInput") {
      const statusInput = document.getElementById("certStatusInput");
      if (statusInput) {
        const val = Number(el.value);
        if (val >= 100) statusInput.value = "Completed";
        else if (val <= 0) statusInput.value = "Not started";
        else if (statusInput.value === "Not started" || statusInput.value === "Completed") statusInput.value = "In progress";
      }
      return;
    }
    if (["taskSearch", "noteSearch", "resourceSearch", "cliSearch"].includes(el.id)) {
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest("#globalSearchWrap")) hideSearchResults();
    if (!event.target.closest("#timerWrap") && timer.popoverOpen) {
      timer.popoverOpen = false;
      const pop = document.getElementById("timerPopover");
      if (pop) pop.hidden = true;
      updateTimerUI();
    }

    const fcCard = event.target.closest("[data-fc-action='flip']");
    if (fcCard && fcCard.classList.contains("flashcard")) {
      toolkitState.fcFlipped = !toolkitState.fcFlipped;
      fcCard.classList.toggle("flipped", toolkitState.fcFlipped);
      return;
    }

    const el = event.target.closest("button,a");
    if (!el) return;

    // Gemini AI Mentor Drawer Controls
    if (el.id === "aiButton") {
      if (aiState.open) closeAiDrawer();
      else openAiDrawer();
      return;
    }
    if (el.dataset.aiChip != null) {
      const drawer = document.getElementById("aiDrawer");
      const prompt = drawer?._quickPrompts?.[Number(el.dataset.aiChip)];
      if (prompt) {
        if (canUseLiveGemini()) sendAiMessage(prompt);
        else {
          aiState.draft = prompt;
          renderAiDrawer();
          document.getElementById("aiPromptInput")?.focus();
        }
      }
      return;
    }
    if (el.dataset.aiAction) {
      switch (el.dataset.aiAction) {
        case "close": closeAiDrawer(); break;
        case "new-chat":
          aiState.messages = [];
          aiState.previousInteractionId = "";
          aiState.draft = "";
          renderAiDrawer();
          break;
        case "open-settings":
          closeAiDrawer();
          location.hash = "settings";
          break;
        case "send":
          sendAiMessage();
          break;
        case "copy-web-prompt": {
          const val = document.getElementById("aiPromptInput")?.value || aiState.draft;
          copyText(buildGeminiWebPrompt(val));
          toast(t("aiWebPromptCopied"));
          break;
        }
      }
      return;
    }
    if (el.dataset.aiSaveNote != null) {
      const msg = aiState.messages[Number(el.dataset.aiSaveNote)];
      if (msg) {
        const current = window.InfraData.roadmap.find(m => monthProgress(m.month) < 100) || window.InfraData.roadmap[0];
        state.notes.unshift({
          id: uid("note"),
          title: `Gemini · ${monthTitle(current)}`,
          category: "Networking",
          tags: ["Gemini", `Month-${current.month}`],
          content: msg.text
        });
        saveState();
        if (routeName() === "notes") renderCurrent();
        toast(t("aiSavedAsNote"));
      }
      return;
    }
    if (el.dataset.aiSaveTask != null) {
      const msg = aiState.messages[Number(el.dataset.aiSaveTask)];
      if (msg) {
        const firstLine = msg.text.split("\n").map(s => s.replace(/^[#*\-\d.\s]+/, "").trim()).find(Boolean) || "Gemini study task";
        state.tasks.push({
          id: uid("task"),
          title: firstLine.slice(0, 90),
          description: msg.text.slice(0, 320),
          date: localIso(),
          duration: 30,
          category: "Networking",
          priority: "Medium",
          status: "Pending",
          notes: "",
          demo: false
        });
        saveState();
        if (routeName() === "tasks" || routeName() === "dashboard") renderCurrent();
        toast(t("aiSavedAsTask"));
      }
      return;
    }
    if (el.dataset.aiCopyMsg != null) {
      const msg = aiState.messages[Number(el.dataset.aiCopyMsg)];
      if (msg) copyText(msg.text);
      return;
    }

    // Timer Popover Controls
    if (el.id === "timerButton") {
      timer.popoverOpen = !timer.popoverOpen;
      const pop = document.getElementById("timerPopover");
      if (pop) pop.hidden = !timer.popoverOpen;
      updateTimerUI();
      return;
    }
    if (el.dataset.timerPreset) { selectTimerPreset(el.dataset.timerPreset); return; }
    if (el.dataset.timerAction) {
      const preset = TIMER_PRESETS.find(p => p.id === timer.presetId) || TIMER_PRESETS[0];
      switch (el.dataset.timerAction) {
        case "toggle-run":
          if (timer.running) { stopTimerInterval(); updateTimerUI(); }
          else startTimer();
          break;
        case "reset":
          stopTimerInterval();
          timer.remainingSeconds = preset.minutes * 60;
          timer.totalSeconds = preset.minutes * 60;
          updateTimerUI();
          break;
        case "toggle-mute":
          state.settings.timerMuted = !state.settings.timerMuted;
          saveState();
          renderTimerPopover();
          break;
        case "log-now": {
          const elapsedMins = Math.max(1, Math.round((timer.totalSeconds - timer.remainingSeconds) / 60));
          const mins = timer.remainingSeconds < timer.totalSeconds ? elapsedMins : preset.minutes;
          stopTimerInterval();
          timer.remainingSeconds = preset.minutes * 60;
          logStudyMinutes(mins);
          updateTimerUI();
          toast(t("toastManualLog", { mins }));
          break;
        }
      }
      return;
    }

    // Global Search
    if (el.dataset.searchIdx != null) {
      const item = currentSearchResults[Number(el.dataset.searchIdx)];
      if (item) executeSearchResult(item);
      return;
    }

    // Toolkit Controls
    if (el.dataset.toolkitTab) {
      toolkitState.tab = el.dataset.toolkitTab;
      renderToolkit();
      return;
    }
    if (el.dataset.subnetSplit) {
      toolkitState.subnetSplit = Number(el.dataset.subnetSplit);
      const body = document.getElementById("toolkitBody");
      if (body) body.innerHTML = renderSubnetCalc();
      return;
    }
    if (el.dataset.copyCli) {
      const cmd = (window.InfraData.cliReference || []).find(c => c.id === el.dataset.copyCli);
      if (cmd) copyText(cmd.command);
      return;
    }
    if (el.dataset.studyMode) {
      toolkitState.studyMode = el.dataset.studyMode;
      toolkitState.fcFlipped = false;
      const body = document.getElementById("toolkitBody");
      if (body) body.innerHTML = renderStudyDeck();
      return;
    }
    if (el.dataset.fcAction) {
      const cards = filteredFlashcards();
      if (!cards.length) return;
      if (el.dataset.fcAction === "flip") {
        toolkitState.fcFlipped = !toolkitState.fcFlipped;
        document.querySelector(".flashcard")?.classList.toggle("flipped", toolkitState.fcFlipped);
        return;
      }
      if (el.dataset.fcAction === "next") { toolkitState.fcIndex = (toolkitState.fcIndex + 1) % cards.length; toolkitState.fcFlipped = false; }
      if (el.dataset.fcAction === "prev") { toolkitState.fcIndex = (toolkitState.fcIndex - 1 + cards.length) % cards.length; toolkitState.fcFlipped = false; }
      const body = document.getElementById("toolkitBody");
      if (body) body.innerHTML = renderStudyDeck();
      return;
    }
    if (el.dataset.fcMark) {
      const cards = filteredFlashcards();
      const card = cards[toolkitState.fcIndex];
      if (card) {
        state.flashcardProgress[card.id] = el.dataset.fcMark;
        saveState();
        toolkitState.fcIndex = (toolkitState.fcIndex + 1) % cards.length;
        toolkitState.fcFlipped = false;
        const body = document.getElementById("toolkitBody");
        if (body) body.innerHTML = renderStudyDeck();
      }
      return;
    }
    if (el.dataset.quizAnswer != null) {
      if (toolkitState.quizSelected !== null) return;
      const questions = filteredQuizQuestions();
      const q = questions[toolkitState.quizIndex];
      if (!q) return;
      const choice = Number(el.dataset.quizAnswer);
      toolkitState.quizSelected = choice;
      if (choice === q.answer) toolkitState.quizScore += 1;
      const body = document.getElementById("toolkitBody");
      if (body) body.innerHTML = renderStudyDeck();
      return;
    }
    if (el.dataset.quizAction) {
      const questions = filteredQuizQuestions();
      if (el.dataset.quizAction === "next") {
        if (toolkitState.quizIndex + 1 < questions.length) {
          toolkitState.quizIndex += 1;
          toolkitState.quizSelected = null;
        } else {
          toolkitState.quizFinished = true;
        }
      } else if (el.dataset.quizAction === "restart") {
        toolkitState.quizIndex = 0;
        toolkitState.quizScore = 0;
        toolkitState.quizSelected = null;
        toolkitState.quizFinished = false;
      }
      const body = document.getElementById("toolkitBody");
      if (body) body.innerHTML = renderStudyDeck();
      return;
    }

    // Notes copy / read / export
    if (el.dataset.copyBlock != null) {
      const code = activeCodeBlocks[Number(el.dataset.copyBlock)];
      if (code != null) copyText(code);
      return;
    }
    if (el.dataset.copyNote) {
      const n = state.notes.find(x => x.id === el.dataset.copyNote);
      if (n) copyText(n.content);
      return;
    }
    if (el.dataset.readNote) return openNoteReader(state.notes.find(n => n.id === el.dataset.readNote));
    if (el.dataset.exportNote) return exportNoteMarkdown(state.notes.find(n => n.id === el.dataset.exportNote));

    // Roadmap & Lab Presets
    if (el.matches("[data-toggle-month]")) {
      const month = Number(el.dataset.toggleMonth);
      const card = el.closest(".month-card");
      const nowOpen = card.classList.toggle("open");
      el.setAttribute("aria-expanded", String(nowOpen));
      if (nowOpen) openMonths.add(month);
      else openMonths.delete(month);
      return;
    }
    if (el.dataset.selectPreset) {
      state.settings.labPreset = el.dataset.selectPreset;
      saveState(); renderCurrent();
      return;
    }

    // CRUD triggers
    if (el.dataset.editTask) return addTask(state.tasks.find(item => item.id === el.dataset.editTask));
    if (el.dataset.deleteTask) return confirmAction(t("confirmDeleteTask"), () => {
      state.tasks = state.tasks.filter(item => item.id !== el.dataset.deleteTask);
      saveState(); renderCurrent(); toast(t("toastTaskDeleted"));
    });
    if (el.dataset.editProject) return addProject(state.projects.find(p => p.id === el.dataset.editProject));
    if (el.dataset.deleteProject) return confirmAction(t("confirmDeleteProject"), () => {
      state.projects = state.projects.filter(p => p.id !== el.dataset.deleteProject);
      saveState(); renderCurrent(); toast(t("toastProjectDeleted"));
    });
    if (el.dataset.openLab) return openLabGuide(state.labs.find(l => l.id === el.dataset.openLab));
    if (el.dataset.editLab) return addLab(state.labs.find(l => l.id === el.dataset.editLab));
    if (el.dataset.deleteLab) return confirmAction(t("confirmDeleteLab"), () => {
      state.labs = state.labs.filter(l => l.id !== el.dataset.deleteLab);
      saveState(); renderCurrent(); toast(t("toastLabDeleted"));
    });
    if (el.dataset.editNote) return addNote(state.notes.find(n => n.id === el.dataset.editNote));
    if (el.dataset.deleteNote) return confirmAction(t("confirmDeleteNote"), () => {
      state.notes = state.notes.filter(n => n.id !== el.dataset.deleteNote);
      saveState(); renderCurrent(); toast(t("toastNoteDeleted"));
    });
    if (el.dataset.editCert) return editCert(state.certifications.find(c => c.id === el.dataset.editCert));
    if (el.dataset.toggleResource) {
      const r = state.resources.find(item => item.id === el.dataset.toggleResource);
      if (r) {
        r.completed = !r.completed;
        saveState(); renderCurrent();
        toast(r.completed ? t("toastResourceDone") : t("toastResourceUndone"));
      }
      return;
    }
    if (el.dataset.deleteResource) return confirmAction(t("confirmDeleteResource"), () => {
      state.resources = state.resources.filter(r => r.id !== el.dataset.deleteResource);
      saveState(); renderCurrent(); toast(t("toastResourceDeleted"));
    });

    switch (el.dataset.action) {
      case "add-task": addTask(); break;
      case "goto-tasks": location.hash = "tasks"; break;
      case "goto-planner": location.hash = "planner"; break;
      case "goto-roadmap": location.hash = "roadmap"; break;
      case "goto-projects": location.hash = "projects"; break;
      case "goto-toolkit": location.hash = "toolkit"; break;
      case "goto-quiz":
        toolkitState.tab = "study";
        toolkitState.studyMode = "quiz";
        if (location.hash === "#toolkit") renderCurrent();
        else location.hash = "toolkit";
        break;
      case "copy-subnet": {
        const res = computeSubnet(toolkitState.subnetIp, toolkitState.subnetCidr);
        if (res) {
          copyText(`Network: ${res.networkStr}/${res.prefix}\nMask: ${res.maskStr} (Wildcard: ${res.wildcardStr})\nUsable Range: ${res.firstHost} - ${res.lastHost} (${res.usable} hosts)\nBroadcast: ${res.broadcastStr}\nScope: ${res.scope}`);
        }
        break;
      }
      case "add-flashcard": addFlashcardDialog(); break;
      case "add-project": addProject(); break;
      case "add-lab": addLab(); break;
      case "add-note": addNote(); break;
      case "add-resource": addResource(); break;
      case "edit-planner": editPlanner(); break;
      case "edit-skills": editSkills(); break;
      case "export-json": exportJSON(); break;
      case "export-csv": exportCSV(); break;
      case "print": window.print(); break;
      case "import-json": document.getElementById("restoreFile")?.click(); break;
      case "reset-data":
        confirmAction(t("confirmReset"), () => {
          state = createInitialState();
          saveState(); applyPreferences(); renderNav(); renderCurrent();
          toast(t("toastDataReset"));
        });
        break;
      case "save-settings":
        state.settings.language = document.getElementById("languageSetting").value === "ar" ? "ar" : "en";
        state.settings.theme = document.getElementById("themeSetting").value === "dark" ? "dark" : "light";
        state.settings.dailyHours = Math.max(1, Math.min(12, Number(document.getElementById("hoursSetting").value) || 2));
        saveState(); applyPreferences(); renderNav(); renderCurrent();
        toast(t("toastPrefsSaved"));
        break;
      case "save-gemini": {
        const selModel = document.getElementById("geminiModelSetting")?.value;
        if (["gemini-3.8-flash", "gemini-4-argon", "gemini-3.5-flash-lite"].includes(selModel)) {
          state.settings.geminiModel = selModel;
        }
        const keyVal = document.getElementById("geminiSessionKeyInput")?.value || "";
        setSessionApiKey(keyVal);
        saveState();
        renderCurrent();
        if (aiState.open) renderAiDrawer();
        toast(t("toastPrefsSaved"));
        break;
      }
      case "test-gemini":
        checkGeminiStatus(true);
        break;
      case "copy-gem-prompt":
        copyText(GEMINI_GEM_SYSTEM_PROMPT);
        toast(t("aiGemPromptCopied"));
        break;
    }
  });

  // Dialog form handling
  document.getElementById("dialogForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const cb = dialogCallback;
    closeDialog();
    if (cb) cb();
  });
  document.getElementById("dialogClose").addEventListener("click", closeDialog);
  document.getElementById("dialogCancel").addEventListener("click", closeDialog);
  document.getElementById("appDialog").addEventListener("cancel", () => { dialogCallback = null; });

  // Shell controls
  document.getElementById("themeToggle").addEventListener("click", () => {
    state.settings.theme = state.settings.theme === "dark" ? "light" : "dark";
    saveState(); applyPreferences();
    if (routeName() === "settings") renderSettings();
  });

  document.getElementById("sidebarCollapse").addEventListener("click", () => {
    state.settings.sidebarCollapsed = !state.settings.sidebarCollapsed;
    saveState(); updateSidebarCollapseUI();
  });

  document.getElementById("mobileMenu").addEventListener("click", () => {
    document.getElementById("sidebar").classList.add("mobile-open");
    document.getElementById("sidebarOverlay").classList.add("open");
  });

  document.getElementById("sidebarOverlay").addEventListener("click", () => {
    document.getElementById("sidebar").classList.remove("mobile-open");
    document.getElementById("sidebarOverlay").classList.remove("open");
  });

  document.getElementById("aiOverlay").addEventListener("click", closeAiDrawer);

  document.getElementById("notificationButton").addEventListener("click", () => {
    const todayPending = state.tasks.filter(item => item.date === localIso() && item.status !== "Completed").length;
    toast(todayPending ? t("toastNotifPending", { count: todayPending }) : t("toastNotifClear"));
  });

  document.getElementById("profileButton").addEventListener("click", () => { location.hash = "settings"; });

  document.getElementById("globalSearch").addEventListener("keydown", (event) => {
    if (event.key === "Escape") { hideSearchResults(); event.target.blur(); return; }
    if (event.key === "Enter") {
      event.preventDefault();
      const term = event.target.value.trim();
      if (!term) return;
      const matches = collectSearchResults(term);
      if (matches.length) executeSearchResult(matches[0]);
      else toast(t("noSearchMatches"));
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && aiState.open) {
      closeAiDrawer();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && document.activeElement?.id === "aiPromptInput") {
      event.preventDefault();
      sendAiMessage();
      return;
    }
    if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
      event.preventDefault();
      document.getElementById("globalSearch").focus();
    }
    if ((event.key === "Enter" || event.key === " ") && document.activeElement?.classList.contains("flashcard")) {
      event.preventDefault();
      toolkitState.fcFlipped = !toolkitState.fcFlipped;
      document.activeElement.classList.toggle("flipped", toolkitState.fcFlipped);
    }
  });

  window.addEventListener("hashchange", () => {
    document.getElementById("sidebar").classList.remove("mobile-open");
    document.getElementById("sidebarOverlay").classList.remove("open");
    hideSearchResults();
    renderCurrent();
  });

  applyPreferences();
  renderNav();
  renderCurrent();
  checkGeminiStatus(false);
})();
