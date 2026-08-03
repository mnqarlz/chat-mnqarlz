'use client';

import * as React from 'react';
import { Bot, Sparkles } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';

const LOADING_MESSAGES = [
  "Connecting to Enterprise AI Platform...",
  "Processing request with MockProvider...",
  "Formatting response payload...",
  "Preparing response...",
];

interface LoadingIndicatorProps {
  messageIndex?: number;
}

export function LoadingIndicator({ messageIndex = 0 }: LoadingIndicatorProps) {
  const [msgIdx, setMsgIdx] = React.useState(messageIndex);

  React.useEffect(() => {
    const interval = setInterval(() => {
      setMsgIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex gap-4 p-4 rounded-xl bg-card border border-border/60 text-card-foreground shadow-sm max-w-3xl mr-auto animate-in fade-in-50 duration-300">
      {/* Assistant Avatar */}
      <Avatar className="h-8 w-8 rounded-lg bg-primary/10 border border-primary/20 shrink-0">
        <AvatarFallback className="bg-primary/10 text-primary">
          <Bot className="w-4 h-4 text-primary" />
        </AvatarFallback>
      </Avatar>

      {/* Shimmer Content Loading State */}
      <div className="flex-1 space-y-2 py-0.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-foreground">ChatPTP</span>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-primary font-medium">
            <Sparkles className="w-3 h-3 text-primary animate-spin" />
            <span>{LOADING_MESSAGES[msgIdx]}</span>
          </span>
        </div>

        {/* Enterprise Skeleton Shimmer Lines */}
        <div className="space-y-2 pt-1">
          <Skeleton className="h-3.5 w-4/5" />
          <Skeleton className="h-3.5 w-3/5" />
          <Skeleton className="h-3.5 w-2/5" />
        </div>
      </div>
    </div>
  );
}
