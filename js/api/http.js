/** An API, transport, or device-location failure with a stable error code. */
export class SkyCastError extends Error {
  /**
   * Create a typed failure. Retry-After is expressed in seconds when available.
   * @param {string} code
   * @param {string} [message]
   * @param {{status?: number, retryAfter?: number, cause?: unknown}} [details]
   */
  constructor(code, message = code, { status, retryAfter, cause } = {}) {
    super(message, { cause });
    this.name = 'SkyCastError';
    this.code = code;
    if (status !== undefined) this.status = status;
    if (retryAfter !== undefined) this.retryAfter = retryAfter;
  }
}

function aborted() {
  return new SkyCastError('aborted', 'Request cancelled.');
}

function retryAfterSeconds(header) {
  if (!header) return undefined;
  if (/^\d+$/.test(header)) {
    const seconds = Number(header);
    return Number.isFinite(seconds) ? seconds : undefined;
  }
  const date = Date.parse(header);
  return Number.isFinite(date) ? Math.max(0, Math.ceil((date - Date.now()) / 1000)) : undefined;
}

function checkStatus(response) {
  if (response.ok) return;
  const { status } = response;
  if (status === 429) {
    throw new SkyCastError('rate-limit', 'Too many requests.', {
      status,
      retryAfter: retryAfterSeconds(response.headers.get('Retry-After'))
    });
  }
  throw new SkyCastError('http', `Request returned HTTP ${status}.`, { status });
}

async function requestAttempt(url, signal, timeoutMs, validate) {
  const controller = new AbortController();
  const cancel = () => controller.abort(aborted());
  if (signal?.aborted) throw aborted();
  signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(() => {
    controller.abort(new SkyCastError('timeout', 'Request timed out.'));
  }, timeoutMs);

  try {
    const response = await fetch(url, { signal: controller.signal, credentials: 'omit' });
    controller.signal.throwIfAborted();
    if (!response.ok) {
      // Cancel the unused response stream without delaying status handling.
      void response.body?.cancel().catch(() => {});
      checkStatus(response);
    }
    const data = await response.json();
    controller.signal.throwIfAborted();
    if (validate) {
      try {
        if (!validate(data)) throw new Error('Unexpected shape.');
      } catch (cause) {
        throw new SkyCastError('invalid-data', 'Unexpected response data.', { cause });
      }
    }
    return data;
  } catch (cause) {
    if (signal?.aborted) throw aborted();
    if (controller.signal.aborted) throw controller.signal.reason;
    if (cause instanceof SkyCastError) throw cause;
    if (cause instanceof SyntaxError) {
      throw new SkyCastError('invalid-data', 'Response was not valid JSON.', { cause });
    }
    throw new SkyCastError('network', 'Network request failed.', { cause });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

function waitForRetry(delay, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(aborted());
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', cancel);
      resolve();
    }, delay);
    function cancel() {
      clearTimeout(timer);
      reject(aborted());
    }
    signal?.addEventListener('abort', cancel, { once: true });
  });
}

/**
 * Fetch and validate JSON, retrying only network failures and HTTP 5xx responses.
 * @param {string|URL} url
 * @param {{signal?: AbortSignal, timeoutMs?: number, retries?: number, validate?: (data: unknown) => boolean}} [options]
 * @returns {Promise<unknown>}
 */
export async function requestJSON(url, { signal, timeoutMs = 8000, retries = 1, validate } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await requestAttempt(url, signal, timeoutMs, validate);
    } catch (error) {
      const retryable = error.code === 'network' ||
        (error.code === 'http' && error.status >= 500 && error.status < 600);
      if (!retryable || attempt >= retries) throw error;
      await waitForRetry(250 * 2 ** attempt, signal);
    }
  }
}
