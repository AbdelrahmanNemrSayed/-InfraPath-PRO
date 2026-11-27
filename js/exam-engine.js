/**
 * InfraPath Pro 2.0 — Certification Exam Simulator Engine
 * Provides:
 * - CCNA (200-301) and Fortinet NSE 4 (FortiOS 7.x) practice exams.
 * - Study Mode (instant feedback, deep technical explanations, rationale).
 * - Timed Exam Mode (configurable duration, question flags, score report, domain weighting).
 * - Option and question shuffling with answer index tracking.
 * - Attempt persistence and historical statistics calculation.
 * - Bilingual UI support (English and Arabic).
 */

(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  const EXAM_CONFIGS = {
    CCNA: {
      key: "CCNA",
      titleEn: "Cisco Certified Network Associate (200-301 CCNA)",
      titleAr: "مساعد شبكات سيسكو المعتمد (CCNA 200-301)",
      passPercentage: 82.5,
      defaultDurationMinutes: 120,
      totalBankQuestions: 60,
      domains: [
        "Network Fundamentals",
        "Network Access",
        "IP Connectivity",
        "IP Services",
        "Security Fundamentals",
        "Automation"
      ]
    },
    NSE4: {
      key: "NSE4",
      titleEn: "Fortinet NSE 4 — FortiOS 7.x Network Security Professional",
      titleAr: "محترف أمان شبكات فورتينت (Fortinet NSE 4 - FortiOS 7.x)",
      passPercentage: 70.0,
      defaultDurationMinutes: 90,
      totalBankQuestions: 40,
      domains: [
        "System & High Availability",
        "Firewall Policies & NAT",
        "Authentication & FSSO",
        "Security Profiles & Inspection",
        "IPsec & SSL-VPN"
      ]
    },
    SECPLUS: {
      key: "SECPLUS",
      titleEn: "CompTIA Security+ (SY0-701)",
      titleAr: "كومبتيا سيكيورتي بلس (CompTIA Security+ SY0-701)",
      passPercentage: 75.0,
      defaultDurationMinutes: 90,
      totalBankQuestions: 15,
      domains: [
        "General Security Concepts",
        "Threats, Vulnerabilities & Mitigations",
        "Security Architecture",
        "Security Operations"
      ]
    },
    AZ900: {
      key: "AZ900",
      titleEn: "Microsoft Azure Fundamentals (AZ-900)",
      titleAr: "مايكروسوفت أزور الأساسيات (Microsoft Azure AZ-900)",
      passPercentage: 70.0,
      defaultDurationMinutes: 60,
      totalBankQuestions: 15,
      domains: [
        "Cloud Concepts",
        "Azure Architecture & Core Services",
        "Azure Security, Privacy & Governance"
      ]
    }
  };

  class ExamSession {
    constructor(examKey = "CCNA", mode = "study", options = {}) {
      this.examKey = examKey;
      this.config = EXAM_CONFIGS[examKey] || EXAM_CONFIGS.CCNA;
      this.mode = mode; // "study" or "timed"
      this.questionLimit = options.limit || this.config.totalBankQuestions;
      this.shuffle = options.shuffle !== false;
      this.shuffleOptions = options.shuffleOptions !== false;

      this.startTime = Date.now();
      this.durationMinutes = options.durationMinutes || this.config.defaultDurationMinutes;
      this.currentIndex = 0;
      this.answers = {}; // index -> selectedOptionIndex (in shuffled options)
      this.flags = new Set();
      this.isFinished = false;
      this.result = null;

      this.questions = this._prepareQuestions();
    }

    get finished() {
      return this.isFinished;
    }

    _prepareQuestions() {
      const bank = (root.InfraData && root.InfraData.examQuestions) || [];
      const pool = bank.filter(q => q.exam === this.examKey);

      let selected = pool.slice();
      if (this.shuffle) {
        selected = this._shuffleArray(selected);
      }
      if (this.questionLimit && this.questionLimit < selected.length) {
        selected = selected.slice(0, this.questionLimit);
      }

      // Map options and track correct answer
      return selected.map(q => {
        const indices = [0, 1, 2, 3];
        const optIndices = this.shuffleOptions ? this._shuffleArray(indices) : indices;

        const optionsEn = optIndices.map(i => q.optionsEn[i]);
        const optionsAr = optIndices.map(i => q.optionsAr[i]);
        const newCorrectIndex = optIndices.indexOf(q.correctIndex);

        return {
          rawId: q.id,
          domain: q.domain,
          textEn: q.textEn,
          textAr: q.textAr,
          promptEn: q.textEn,
          promptAr: q.textAr,
          optionsEn,
          optionsAr,
          correctIndex: newCorrectIndex,
          correctAnswer: newCorrectIndex,
          explanationEn: q.explanationEn,
          explanationAr: q.explanationAr,
          reference: q.reference
        };
      });
    }

    _shuffleArray(array) {
      const arr = array.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }

    get finished() { return this.isFinished; }
    get totalQuestions() { return this.questions.length; }
    get flagged() { return this.flags; }

    getTotalQuestions() {
      return this.questions.length;
    }

    getCurrentQuestion() {
      return this.questions[this.currentIndex] || null;
    }

    selectAnswer(optionIndex) {
      if (this.isFinished) return;
      this.answers[this.currentIndex] = optionIndex;
    }

    clearAnswer() {
      if (this.isFinished) return;
      delete this.answers[this.currentIndex];
    }

    toggleFlag() {
      if (this.flags.has(this.currentIndex)) {
        this.flags.delete(this.currentIndex);
      } else {
        this.flags.add(this.currentIndex);
      }
    }

    isFlagged(index = this.currentIndex) {
      return this.flags.has(index);
    }

    getAnswer(index = this.currentIndex) {
      return this.answers[index];
    }

    nextQuestion() {
      if (this.currentIndex < this.questions.length - 1) {
        this.currentIndex++;
        return true;
      }
      return false;
    }

    prevQuestion() {
      if (this.currentIndex > 0) {
        this.currentIndex--;
        return true;
      }
      return false;
    }

    goToQuestion(index) {
      if (index >= 0 && index < this.questions.length) {
        this.currentIndex = index;
        return true;
      }
      return false;
    }

    getSummary() {
      const total = this.questions.length;
      const answered = Object.keys(this.answers).length;
      const unanswered = total - answered;
      const flagged = this.flags.size;
      return { total, answered, unanswered, flagged };
    }

    finish() {
      if (this.isFinished && this.result) return this.result;

      const elapsedMs = Date.now() - this.startTime;
      const total = this.questions.length;
      let correctCount = 0;

      const domainStats = {};
      this.config.domains.forEach(d => {
        domainStats[d] = { total: 0, correct: 0, percentage: 0 };
      });

      this.questions.forEach((q, idx) => {
        const selected = this.answers[idx];
        const isCorrect = q.type === "pbq_input"
          ? String(selected || "").trim().toLowerCase() === String(q.expectedText || "").trim().toLowerCase()
          : selected === q.correctIndex;
        if (isCorrect) correctCount++;

        if (!domainStats[q.domain]) {
          domainStats[q.domain] = { total: 0, correct: 0, percentage: 0 };
        }
        domainStats[q.domain].total++;
        if (isCorrect) domainStats[q.domain].correct++;
      });

      Object.keys(domainStats).forEach(d => {
        const st = domainStats[d];
        st.percentage = st.total > 0 ? Math.round((st.correct / st.total) * 1000) / 10 : 0;
      });

      const percentage = total > 0 ? Math.round((correctCount / total) * 1000) / 10 : 0;
      const passed = percentage >= this.config.passPercentage;

      this.isFinished = true;
      this.result = {
        id: "exam-attempt-" + Math.random().toString(36).slice(2, 10),
        examKey: this.examKey,
        mode: this.mode,
        totalQuestions: total,
        correctCount,
        score: percentage,
        percentage,
        passingThreshold: this.config.passPercentage,
        passingPercentage: this.config.passPercentage,
        passed,
        domainBreakdown: domainStats,
        domainStats,
        durationSeconds: Math.round(elapsedMs / 1000),
        completedAt: new Date().toISOString()
      };

      return this.result;
    }
  }

  root.InfraApp.exam = {
    EXAM_CONFIGS,
    ExamSession
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
