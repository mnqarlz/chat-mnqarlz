'use client';

import * as React from 'react';
import Image from 'next/image';
import { Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { SuggestedPrompts } from '@/components/chat/SuggestedPrompts';

interface EmptyStateProps {
  onSelectPrompt: (promptText: string) => void;
}

export function EmptyState({ onSelectPrompt }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 py-8 text-center max-w-3xl mx-auto my-auto animate-in fade-in-50 duration-500">
      {/* Platform Branding Badge */}
      <div className="mb-6 flex items-center justify-center">
        <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-b from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center shadow-lg shadow-primary/5">
          <Image
            src="/ptp-logo.png"
            alt="ChatPTP Logo"
            width={36}
            height={36}
            className="object-contain dark:hidden"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          <Image
            src="/ptp-logo-light.png"
            alt="ChatPTP Logo Light"
            width={36}
            height={36}
            className="object-contain hidden dark:block"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          <Layers className="w-6 h-6 text-primary hidden group-has-[img:hidden]:block" />
        </div>
      </div>

      {/* Main Title & Description */}
      <div className="space-y-2 mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-secondary-foreground border border-border text-xs font-medium mb-1">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>Port of Tanjung Pelepas</span>
          <span className="text-muted-foreground">•</span>
          <span className="text-muted-foreground font-normal">Internal AI Platform</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Welcome to ChatPTP
        </h1>

        <p className="text-sm text-muted-foreground max-w-lg mx-auto leading-relaxed">
          Enterprise AI Platform Prototype for intelligent internal workflows, documentation, and decision support.
        </p>

        <div className="flex items-center justify-center gap-2 pt-2">
          <Badge variant="outline" className="text-[11px] font-normal border-border gap-1 text-muted-foreground">
            <ShieldCheck className="w-3 h-3 text-emerald-500" />
            Isolated Enterprise Prototype
          </Badge>
        </div>
      </div>

      {/* Suggested Prompts Cards */}
      <div className="w-full">
        <p className="text-xs font-medium text-muted-foreground mb-4 uppercase tracking-wider text-left max-w-2xl mx-auto">
          Suggested Prompts
        </p>
        <SuggestedPrompts onSelectPrompt={onSelectPrompt} />
      </div>
    </div>
  );
}
