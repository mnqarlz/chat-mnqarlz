'use client';

import * as React from 'react';
import { Box, FileText, Mail, HelpCircle, ArrowUpRight } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface SuggestedPromptsProps {
  onSelectPrompt: (promptText: string) => void;
}

const PROMPT_SUGGESTIONS = [
  {
    icon: Box,
    title: "Containerization Overview",
    description: "Explain containerization and port terminal operations.",
    prompt: "Explain containerization and port terminal operations.",
  },
  {
    icon: FileText,
    title: "Summarize Operational Report",
    description: "Summarize vessel throughput and logistics key metrics.",
    prompt: "Summarize vessel throughput and logistics key metrics.",
  },
  {
    icon: Mail,
    title: "Draft Enterprise Email",
    description: "Draft a professional update email for port stakeholders.",
    prompt: "Draft a professional update email for port stakeholders.",
  },
  {
    icon: HelpCircle,
    title: "Company Policies",
    description: "What are the standard company leave and HR policies?",
    prompt: "What are the standard company leave and HR policies?",
  },
];

export function SuggestedPrompts({ onSelectPrompt }: SuggestedPromptsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl mx-auto">
      {PROMPT_SUGGESTIONS.map((item, index) => {
        const Icon = item.icon;
        return (
          <Card
            key={index}
            onClick={() => onSelectPrompt(item.prompt)}
            className="group relative p-4 cursor-pointer hover:border-primary/50 hover:bg-accent/40 transition-all border-border shadow-none select-none flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="p-2 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <ArrowUpRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>

            <div className="mt-3">
              <h4 className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                {item.title}
              </h4>
              <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">
                {item.description}
              </p>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
