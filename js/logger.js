(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  const LOG_LEVELS = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
    SILENT: 4
  };

  const LEVEL_NAMES = {
    0: "DEBUG",
    1: "INFO",
    2: "WARN",
    3: "ERROR",
    4: "SILENT"
  };

  const MAX_BUFFER_SIZE = 250;

  // Patterns for scrubbing sensitive tokens, keys, and credentials from log messages
  const REDACTION_PATTERNS = [
    { regex: /(Bearer|Basic)\s+[A-Za-z0-9+/=._\-]{8,}/gi, replacement: "$1 [REDACTED_TOKEN]" },
    { regex: /(?:ntn_|secret_)[A-Za-z0-9_\-]{8,}/gi, replacement: "[REDACTED_NOTION_TOKEN]" },
    { regex: /AIza[0-9A-Za-z_\-]{30,45}/g, replacement: "[REDACTED_GEMINI_KEY]" },
    { regex: /("?(?:password|token|secret|apiKey|access_token|client_secret)"?\s*[:=]\s*)"[^"]+"/gi, replacement: '$1"[REDACTED]"' }
  ];

  function sanitize(val) {
    if (val === null || val === undefined) return val;
    if (typeof val === "string") {
      let cleaned = val;
      for (const p of REDACTION_PATTERNS) {
        cleaned = cleaned.replace(p.regex, p.replacement);
      }
      return cleaned;
    }
    if (typeof val === "object") {
      try {
        const jsonStr = JSON.stringify(val);
        let cleaned = jsonStr;
        for (const p of REDACTION_PATTERNS) {
          cleaned = cleaned.replace(p.regex, p.replacement);
        }
        return JSON.parse(cleaned);
      } catch (_) {
        return "[Unserializable Object]";
      }
    }
    return val;
  }

  function detectInitialLogLevel() {
    try {
      if (typeof window !== "undefined" && window.location) {
        const params = new URLSearchParams(window.location.search);
        if (params.has("debug") || params.get("log") === "debug") return LOG_LEVELS.DEBUG;
      }
      if (typeof localStorage !== "undefined") {
        const stored = localStorage.getItem("infraPathPro.logLevel");
        if (stored && LOG_LEVELS[stored.toUpperCase()] !== undefined) {
          return LOG_LEVELS[stored.toUpperCase()];
        }
      }
    } catch (_) {}
    return LOG_LEVELS.INFO;
  }

  class CentralLogger {
    constructor() {
      this.level = detectInitialLogLevel();
      this.buffer = [];
      this.listeners = new Set();
    }

    setLevel(levelNameOrNumber) {
      if (typeof levelNameOrNumber === "string") {
        const upper = levelNameOrNumber.toUpperCase();
        if (LOG_LEVELS[upper] !== undefined) {
          this.level = LOG_LEVELS[upper];
          return;
        }
      } else if (typeof levelNameOrNumber === "number" && levelNameOrNumber >= 0 && levelNameOrNumber <= 4) {
        this.level = levelNameOrNumber;
        return;
      }
      this.level = LOG_LEVELS.INFO;
    }

    getLevelName() {
      return LEVEL_NAMES[this.level] || "INFO";
    }

    _log(levelNum, tag, message, data) {
      if (levelNum < this.level) return;

      const sanitizedTag = String(tag || "App").slice(0, 40);
      const sanitizedMsg = sanitize(String(message || ""));
      const sanitizedData = data !== undefined ? sanitize(data) : undefined;
      const entry = {
        timestamp: new Date().toISOString(),
        level: LEVEL_NAMES[levelNum] || "INFO",
        levelNum,
        tag: sanitizedTag,
        message: sanitizedMsg,
        data: sanitizedData
      };

      // Circular memory buffer
      this.buffer.push(entry);
      if (this.buffer.length > MAX_BUFFER_SIZE) {
        this.buffer.shift();
      }

      // Notify external observers
      for (const listener of this.listeners) {
        try {
          listener(entry);
        } catch (_) {}
      }

      // Console dispatch
      const prefix = `[${entry.timestamp.slice(11, 19)}] [${entry.level}] [${sanitizedTag}]`;
      try {
        switch (levelNum) {
          case LOG_LEVELS.DEBUG:
            if (sanitizedData !== undefined) console.debug(prefix, sanitizedMsg, sanitizedData);
            else console.debug(prefix, sanitizedMsg);
            break;
          case LOG_LEVELS.INFO:
            if (sanitizedData !== undefined) console.info(prefix, sanitizedMsg, sanitizedData);
            else console.info(prefix, sanitizedMsg);
            break;
          case LOG_LEVELS.WARN:
            if (sanitizedData !== undefined) console.warn(prefix, sanitizedMsg, sanitizedData);
            else console.warn(prefix, sanitizedMsg);
            break;
          case LOG_LEVELS.ERROR:
            if (sanitizedData !== undefined) console.error(prefix, sanitizedMsg, sanitizedData);
            else console.error(prefix, sanitizedMsg);
            break;
        }
      } catch (_) {}
    }

    debug(tag, message, data) {
      this._log(LOG_LEVELS.DEBUG, tag, message, data);
    }

    info(tag, message, data) {
      this._log(LOG_LEVELS.INFO, tag, message, data);
    }

    warn(tag, message, data) {
      this._log(LOG_LEVELS.WARN, tag, message, data);
    }

    error(tag, message, data) {
      this._log(LOG_LEVELS.ERROR, tag, message, data);
    }

    getLogs(minLevelName) {
      if (!minLevelName) return [...this.buffer];
      const minNum = LOG_LEVELS[String(minLevelName).toUpperCase()] ?? 0;
      return this.buffer.filter(e => e.levelNum >= minNum);
    }

    clearLogs() {
      this.buffer.length = 0;
    }

    exportLogs() {
      return JSON.stringify(this.buffer, null, 2);
    }

    subscribe(fn) {
      if (typeof fn === "function") {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
      }
      return () => {};
    }
  }

  const loggerInstance = new CentralLogger();

  root.InfraApp.logger = loggerInstance;
  root.InfraApp.LOG_LEVELS = LOG_LEVELS;
})(typeof globalThis !== "undefined" ? globalThis : window);
