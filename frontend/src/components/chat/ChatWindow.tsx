'use client';

import * as React from 'react';
import { AlertCircle, RefreshCw, Server, WifiOff } from 'lucide-react';
import { ChatMessage, ChatResponse } from '@/types/chat';
import { sendChatMessage, APIClientError } from '@/services/api';
import { EmptyState } from '@/components/chat/EmptyState';
import { MessageList } from '@/components/chat/MessageList';
import { ChatInput } from '@/components/chat/ChatInput';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface ChatWindowProps {
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  conversationId: string | undefined;
  setConversationId: (id: string) => void;
  setProviderName: (provider: string) => void;
  setLastLatencyMs: (latency: number) => void;
  isBackendHealthy: boolean | null;
  onRefreshHealth: () => void;
}

export function ChatWindow({
  messages,
  setMessages,
  conversationId,
  setConversationId,
  setProviderName,
  setLastLatencyMs,
  isBackendHealthy,
  onRefreshHealth,
}: ChatWindowProps) {
  const [input, setInput] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const scrollRef = React.useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom whenever messages or loading state changes
  const scrollToBottom = React.useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  React.useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, scrollToBottom]);

  const handleSelectPrompt = (promptText: string) => {
    setInput(promptText);
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userPrompt = input.trim();
    setInput('');
    setErrorMessage(null);

    // Append user message immediately
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: userPrompt,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      // Call backend API (POST /api/v1/chat)
      const { data, latencyMs } = await sendChatMessage({
        message: userPrompt,
        conversation_id: conversationId,
      });

      setLastLatencyMs(latencyMs);

      // Update active conversation ID & provider metadata
      if (data.conversation_id) {
        setConversationId(data.conversation_id);
      }
      if (data.provider) {
        setProviderName(data.provider);
      }

      // Append assistant response
      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.response,
        timestamp: data.timestamp || new Date().toISOString(),
        metadata: {
          provider: data.provider,
          latency: latencyMs,
        },
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      let msg = 'An unexpected error occurred while communicating with the AI platform.';
      if (err instanceof APIClientError) {
        msg = err.message;
      } else if (err instanceof Error) {
        msg = err.message;
      }
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] w-full bg-background overflow-hidden">
      {/* Offline Banner Alert */}
      {isBackendHealthy === false && (
        <div className="bg-destructive/10 border-b border-destructive/20 px-4 py-2 text-destructive text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span className="font-medium">
              Enterprise AI Backend is offline. Run backend via <code className="font-mono bg-destructive/10 px-1 rounded">python run.py</code> to test live responses.
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={onRefreshHealth}
            className="h-6 text-[11px] border-destructive/30 hover:bg-destructive/10 text-destructive gap-1"
          >
            <RefreshCw className="w-3 h-3" /> Retry Connection
          </Button>
        </div>
      )}

      {/* Scrollable Conversation Viewport */}
      <div className="flex-1 overflow-y-auto px-2">
        {messages.length === 0 ? (
          <EmptyState onSelectPrompt={handleSelectPrompt} />
        ) : (
          <MessageList messages={messages} isLoading={isLoading} />
        )}

        {/* Error Banner Notification */}
        {errorMessage && (
          <div className="max-w-3xl mx-auto my-3 p-3.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center justify-between gap-3 animate-in fade-in-50">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-muted-foreground hover:text-foreground font-medium underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div ref={scrollRef} className="h-4" />
      </div>

      {/* Fixed Bottom Input Bar */}
      <ChatInput
        input={input}
        setInput={setInput}
        onSend={handleSendMessage}
        isLoading={isLoading}
      />
    </div>
  );
}
