'use client';

import * as React from 'react';
import { ChatMessage } from '@/types/chat';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { LoadingIndicator } from '@/components/chat/LoadingIndicator';

interface MessageListProps {
  messages: ChatMessage[];
  isLoading: boolean;
}

export function MessageList({ messages, isLoading }: MessageListProps) {
  return (
    <div className="space-y-4 py-4 max-w-4xl mx-auto w-full px-4">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}

      {isLoading && <LoadingIndicator />}
    </div>
  );
}
