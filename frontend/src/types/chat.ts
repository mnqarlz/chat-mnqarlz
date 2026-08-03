/**
 * Frontend Type Definitions matching Backend API contracts
 */

export interface ChatMessageMetadata {
  citations?: Array<{ title: string; url?: string; snippet?: string }>;
  confidence?: number;
  latency?: number;
  provider?: string;
  routing?: string;
  tools?: Array<{ name: string; status: string }>;
  [key: string]: unknown;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  metadata?: ChatMessageMetadata;
}

export interface ChatRequest {
  message: string;
  conversation_id?: string;
}

export interface ChatResponse {
  response: string;
  conversation_id: string;
  provider: string;
  timestamp: string;
}

export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy' | string;
  database: string;
  provider: string;
  environment: string;
  application: string;
}

export interface APIError {
  code: string;
  message: string;
  status_code?: number;
}
