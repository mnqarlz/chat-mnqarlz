'use client';

import * as React from 'react';
import Image from 'next/image';
import { Plus, MessageSquare, ShieldCheck, User, ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useTheme } from 'next-themes';

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onNewChat: () => void;
}

export function SidebarContent({ isCollapsed, onNewChat }: { isCollapsed: boolean; onNewChat: () => void }) {
  const { resolvedTheme } = useTheme();
  const logoPath = resolvedTheme === 'dark' ? '/ptp-logo-light.png' : '/ptp-logo.png';

  return (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground border-r border-sidebar-border select-none">
      {/* Header Branding */}
      <div className="p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="relative w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
            <Image
              src={logoPath}
              alt="PTP Logo"
              width={24}
              height={24}
              className="object-contain"
              onError={(e) => {
                // Hide broken image fallback if missing
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <Layers className="w-4 h-4 text-primary absolute hidden group-has-[img:hidden]:block" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col truncate">
              <span className="font-semibold tracking-tight text-sm text-foreground">ChatPTP</span>
              <span className="text-[11px] text-muted-foreground font-medium">Enterprise AI Workspace</span>
            </div>
          )}
        </div>
      </div>

      {/* New Chat Button */}
      <div className="px-3 py-2">
        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={onNewChat}
                variant="outline"
                className={`w-full justify-start gap-2 bg-background/50 hover:bg-accent hover:text-accent-foreground border-sidebar-border transition-all ${
                  isCollapsed ? 'px-0 justify-center' : 'px-3'
                }`}
              >
                <Plus className="w-4 h-4 text-primary shrink-0" />
                {!isCollapsed && <span className="font-medium text-xs">New Chat</span>}
              </Button>
            </TooltipTrigger>
            {isCollapsed && <TooltipContent side="right">New Chat</TooltipContent>}
          </Tooltip>
        </TooltipProvider>
      </div>

      <Separator className="my-2 bg-sidebar-border" />

      {/* History Placeholder */}
      <div className="flex-1 overflow-hidden px-3">
        {!isCollapsed && (
          <div className="mb-2 px-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Recent Sessions</span>
            <Badge variant="outline" className="text-[10px] py-0 h-4 border-sidebar-border">Prototype</Badge>
          </div>
        )}

        <ScrollArea className="h-full pr-1">
          <div className="space-y-1">
            <div className={`p-2 rounded-md bg-sidebar-accent/50 text-sidebar-accent-foreground flex items-center gap-2 cursor-pointer text-xs border border-sidebar-border/50 ${isCollapsed ? 'justify-center' : ''}`}>
              <MessageSquare className="w-3.5 h-3.5 text-primary shrink-0" />
              {!isCollapsed && <span className="truncate font-medium">Current Conversation</span>}
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* User Profile & Enterprise Security Placeholder */}
      <div className="p-3 border-t border-sidebar-border space-y-2 bg-sidebar/50">
        {!isCollapsed ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-7 h-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary">
                <User className="w-4 h-4" />
              </div>
              <div className="flex flex-col truncate">
                <span className="text-xs font-semibold truncate">Enterprise User</span>
                <span className="text-[10px] text-muted-foreground truncate">port@ptp.com.my</span>
              </div>
            </div>
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
        ) : (
          <div className="flex justify-center">
            <div className="w-7 h-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <User className="w-4 h-4" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function Sidebar({ isCollapsed, onToggleCollapse, onNewChat }: SidebarProps) {
  return (
    <aside
      className={`relative hidden md:flex flex-col h-screen transition-all duration-300 ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      <SidebarContent isCollapsed={isCollapsed} onNewChat={onNewChat} />
      <Button
        variant="ghost"
        size="icon"
        onClick={onToggleCollapse}
        className="absolute -right-3 top-6 z-20 h-6 w-6 rounded-full border border-sidebar-border bg-background shadow-md hover:bg-accent text-muted-foreground hover:text-foreground"
      >
        {isCollapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </Button>
    </aside>
  );
}
