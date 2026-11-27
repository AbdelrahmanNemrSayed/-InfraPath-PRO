(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  class ApiError extends Error {
    constructor(message, status = 500, code = "API_ERROR", data = null) {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.code = code;
      this.data = data;
    }
  }

  class NetworkError extends Error {
    constructor(message = "Network connection failed. Please check connectivity.") {
      super(message);
      this.name = "NetworkError";
      this.code = "NETWORK_ERROR";
      this.status = 0;
    }
  }

  class TimeoutError extends Error {
    constructor(message = "Request timed out.", timeoutMs = 45000) {
      super(message);
      this.name = "TimeoutError";
      this.code = "TIMEOUT";
      this.status = 408;
      this.timeoutMs = timeoutMs;
    }
  }

  class RateLimitError extends ApiError {
    constructor(message = "Rate limit exceeded. Please wait.", retryAfter = 60, data = null) {
      super(message, 429, "RATE_LIMITED", data);
      this.name = "RateLimitError";
      this.retryAfter = retryAfter;
    }
  }

  function getLogger() {
    return root.InfraApp.logger || {
      debug: () => {},
      info: () => {},
      warn: () => {},
      error: () => {}
    };
  }

  async function request(url, options = {}) {
    const logger = getLogger();
    const method = (options.method || "GET").toUpperCase();
    const timeoutMs = options.timeoutMs || 45000;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);

    const headers = { ...options.headers };
    let body = options.body;

    if (body && typeof body === "object" && !(body instanceof FormData) && !(body instanceof Blob)) {
      headers["Content-Type"] = headers["Content-Type"] || "application/json";
      body = JSON.stringify(body);
    }

    const startTime = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    logger.debug("ApiClient", `--> ${method} ${url}`);

    try {
      const resp = await fetch(url, {
        ...options,
        method,
        headers,
        body,
        signal: ctrl.signal
      });

      const elapsed = Math.round(((typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now()) - startTime);

      let data = {};
      const contentType = resp.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        try {
          data = await resp.json();
        } catch (_) {
          data = {};
        }
      } else {
        try {
          const text = await resp.text();
          data = { text };
        } catch (_) {
          data = {};
        }
      }

      if (!resp.ok) {
        const errorMsg = data?.error || data?.message || `HTTP ${resp.status}`;
        const errorCode = data?.code || (resp.status === 429 ? "RATE_LIMITED" : "HTTP_ERROR");

        if (resp.status === 429) {
          const retryAfter = Number(resp.headers.get("retry-after")) || 60;
          logger.warn("ApiClient", `<-- 429 Rate Limited: ${method} ${url} (${elapsed}ms) retry-after: ${retryAfter}s`);
          throw new RateLimitError(errorMsg, retryAfter, data);
        }

        logger.warn("ApiClient", `<-- ${resp.status} Error: ${method} ${url} (${elapsed}ms) [${errorCode}]`);
        throw new ApiError(errorMsg, resp.status, errorCode, data);
      }

      logger.debug("ApiClient", `<-- ${resp.status} OK: ${method} ${url} (${elapsed}ms)`);
      return data;
    } catch (err) {
      const elapsed = Math.round(((typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now()) - startTime);

      if (err instanceof ApiError) {
        throw err;
      }
      if (err?.name === "AbortError") {
        logger.error("ApiClient", `<-- Timeout after ${timeoutMs}ms: ${method} ${url}`);
        throw new TimeoutError(`Request timed out after ${Math.round(timeoutMs / 1000)} seconds.`, timeoutMs);
      }
      if (err instanceof TypeError && err.message.includes("fetch")) {
        logger.error("ApiClient", `<-- Network failure: ${method} ${url} (${elapsed}ms): ${err.message}`);
        throw new NetworkError("Network request failed. Please verify that the local server is running.");
      }

      logger.error("ApiClient", `<-- Unhandled error in ${method} ${url}: ${err.message}`);
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  function get(url, options = {}) {
    return request(url, { ...options, method: "GET" });
  }

  function post(url, body, options = {}) {
    return request(url, { ...options, method: "POST", body });
  }

  root.InfraApp.apiClient = {
    request,
    get,
    post,
    ApiError,
    NetworkError,
    TimeoutError,
    RateLimitError
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
