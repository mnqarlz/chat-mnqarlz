'use client';

import * as React from 'react';
import { Send, Paperclip, ShieldAlert, Sparkles, CornerDownLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface ChatInputProps {
  input: string;
  setInput: (val: string) => void;
  onSend: () => void;
  isLoading: boolean;
}

export function ChatInput({ input, setInput, onSend, isLoading }: ChatInputProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  // Auto resize textarea height dynamically up to 200px max
  React.useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading) {
        onSend();
      }
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pb-4">
      <div className="relative rounded-xl border border-input bg-card shadow-lg shadow-black/5 focus-within:border-primary/50 transition-all overflow-hidden p-2">
        {/* Auto-resizing Textarea */}
        <Textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask ChatPTP anything about internal PTP processes, documentation, or queries..."
          disabled={isLoading}
          rows={1}
          className="min-h-[48px] max-h-[200px] border-0 bg-transparent px-3 py-2 text-sm focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground/70"
        />

        {/* Input Footer Controls */}
        <div className="flex items-center justify-between pt-2 px-2 border-t border-border/40">
          <div className="flex items-center gap-2">
            {/* Attachment Button Placeholder */}
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={isLoading}
                    className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-accent"
                    onClick={() => {
                      alert("Attachment capabilities will be connected in future Enterprise RAG phase.");
                    }}
                  >
                    <Paperclip className="w-4 h-4" />
                    <span className="sr-only">Attach file</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Attach Document (RAG Extension)</TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <span className="text-[11px] text-muted-foreground hidden sm:inline-flex items-center gap-1 font-mono">
              <CornerDownLeft className="w-3 h-3 text-muted-foreground/60" /> Enter to send, Shift+Enter for new line
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Character Count */}
            <span className="text-[11px] text-muted-foreground font-mono">
              {input.length} chars
            </span>

            {/* Send Button */}
            <Button
              onClick={onSend}
              disabled={!input.trim() || isLoading}
              size="sm"
              className="h-8 px-3 gap-1.5 shadow-sm font-medium"
            >
              <span>Send</span>
              <Send className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Enterprise Security Compliance Disclaimer */}
      <p className="text-[11px] text-center text-muted-foreground mt-2 flex items-center justify-center gap-1">
        <ShieldAlert className="w-3 h-3 text-muted-foreground/60 shrink-0" />
        <span>ChatPTP Prototype • Confidential internal Port of Tanjung Pelepas platform</span>
      </p>
    </div>
  );
}
