import { ChatRequest, ChatResponse, HealthResponse, APIError } from '@/types/chat';

export function getAPIBaseURL(): string {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
}

export function validateAPIConfig(): { valid: boolean; message?: string } {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    return {
      valid: false,
      message: 'NEXT_PUBLIC_API_URL environment variable is missing. Defaulting to http://localhost:8000/api/v1',
    };
  }
  try {
    new URL(url);
    return { valid: true };
  } catch {
    return {
      valid: false,
      message: `Invalid NEXT_PUBLIC_API_URL format: "${url}". Must be a valid URL string.`,
    };
  }
}

export class APIClientError extends Error {
  code: string;
  statusCode?: number;

  constructor(message: string, code: string = 'API_ERROR', statusCode?: number) {
    super(message);
    this.name = 'APIClientError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Checks backend health diagnostic endpoint (GET /health)
 */
export async function checkBackendHealth(): Promise<HealthResponse> {
  const baseUrl = getAPIBaseURL();
  // Health endpoint is mounted at server root or API prefix
  // Host is e.g. http://localhost:8000, /health endpoint is at root or relative
  const rootUrl = baseUrl.replace(/\/api\/v1\/?$/, '');
  const url = `${rootUrl}/health`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new APIClientError(`Backend health check failed with status ${response.status}`, 'HEALTH_CHECK_FAILED', response.status);
    }

    const data: HealthResponse = await response.json();
    return data;
  } catch (error) {
    if (error instanceof APIClientError) {
      throw error;
    }
    throw new APIClientError('Enterprise AI Backend is offline or unreachable.', 'BACKEND_OFFLINE');
  }
}

/**
 * Enterprise API client service consuming ChatPTP Backend endpoint (POST /api/v1/chat)
 */
export async function sendChatMessage(request: ChatRequest): Promise<{ data: ChatResponse; latencyMs: number }> {
  const baseUrl = getAPIBaseURL();
  const url = `${baseUrl}/chat`;

  const startTime = performance.now();

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(request),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const endTime = performance.now();
    const latencyMs = Math.round(endTime - startTime);

    if (!response.ok) {
      let errorData: { error?: APIError } = {};
      try {
        errorData = await response.json();
      } catch {
        // Fallback for non-JSON error payloads
      }

      const errorMessage = errorData.error?.message || `Server error (${response.status})`;
      const errorCode = errorData.error?.code || 'SERVER_ERROR';

      throw new APIClientError(errorMessage, errorCode, response.status);
    }

    const data: ChatResponse = await response.json();
    return { data, latencyMs };
  } catch (error) {
    if (error instanceof APIClientError) {
      throw error;
    }
    if ((error as Error).name === 'AbortError') {
      throw new APIClientError('Request timed out while waiting for AI provider response.', 'TIMEOUT');
    }
    throw new APIClientError(
      'Unable to connect to ChatPTP Backend. Please ensure the backend server is running.',
      'NETWORK_ERROR'
    );
  }
}
