'use client';

import * as React from 'react';
import { User, Bot, Copy, Check, Shield, Cpu, BookOpen, Layers } from 'lucide-react';
import { ChatMessage } from '@/types/chat';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const [copied, setCopied] = React.useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  // Format timestamp nicely
  const formattedTime = React.useMemo(() => {
    try {
      const date = new Date(message.timestamp);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }, [message.timestamp]);

  return (
    <div
      className={`group flex gap-4 p-4 rounded-xl transition-all duration-200 border ${
        isUser
          ? 'bg-secondary/40 border-border/40 ml-auto max-w-3xl'
          : 'bg-card border-border/60 text-card-foreground shadow-sm max-w-3xl mr-auto'
      }`}
    >
      {/* Role Avatar */}
      <Avatar
        className={`h-8 w-8 rounded-lg shrink-0 border ${
          isUser
            ? 'bg-secondary text-secondary-foreground border-border'
            : 'bg-primary/10 text-primary border-primary/20'
        }`}
      >
        <AvatarFallback className={isUser ? 'bg-secondary' : 'bg-primary/10'}>
          {isUser ? <User className="w-4 h-4 text-foreground" /> : <Bot className="w-4 h-4 text-primary" />}
        </AvatarFallback>
      </Avatar>

      {/* Message Body */}
      <div className="flex-1 space-y-1.5 overflow-hidden">
        {/* Author Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-foreground">
              {isUser ? 'User' : 'ChatPTP'}
            </span>

            {!isUser && (
              <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-normal border-border text-muted-foreground">
                Assistant
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {formattedTime && (
              <span className="text-[11px] text-muted-foreground font-mono">{formattedTime}</span>
            )}

            {/* Copy Button */}
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleCopy}
                    className="h-6 w-6 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:text-foreground"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span className="sr-only">Copy message</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">
                  {copied ? 'Copied!' : 'Copy to clipboard'}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>

        {/* Message Content */}
        <div className="text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words font-normal">
          {message.content}
        </div>

        {/* Extension Point: Prepared Metadata (Future RAG citations, confidence, tool calls) */}
        {message.metadata && (
          <div className="pt-2 mt-2 border-t border-border/40 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            {message.metadata.provider && (
              <span className="inline-flex items-center gap-1 font-mono">
                <Cpu className="w-3 h-3" /> Provider: {String(message.metadata.provider)}
              </span>
            )}
            {message.metadata.citations && (
              <span className="inline-flex items-center gap-1 text-primary">
                <BookOpen className="w-3 h-3" /> {Array(message.metadata.citations).length} Sources
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
