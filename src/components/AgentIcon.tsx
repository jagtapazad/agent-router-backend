import * as LucideIcons from "lucide-react";
import { Agent } from "@/types/agent";
import { cn } from "@/lib/utils";

interface AgentIconProps {
  agent: Agent;
  size?: "sm" | "md" | "lg";
  isActive?: boolean;
  onClick?: () => void;
}

export function AgentIcon({ agent, size = "md", isActive, onClick }: AgentIconProps) {
  const Icon = LucideIcons[agent.icon as keyof typeof LucideIcons] as React.ComponentType<{ className?: string }>;
  
  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
  };

  const iconSizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        "relative rounded-lg flex items-center justify-center transition-all duration-200",
        "hover:scale-105 cursor-pointer group",
        sizeClasses[size],
        isActive && "ring-2 ring-primary ring-offset-2 ring-offset-background"
      )}
      style={{
        backgroundColor: agent.color,
      }}
      title={agent.name}
    >
      <Icon className={cn("text-white", iconSizes[size])} />
      
      {/* Tooltip */}
      <div className="absolute bottom-full mb-2 hidden group-hover:block animate-scale-in z-50">
        <div className="bg-card text-card-foreground px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shadow-sm border border-border/50">
          {agent.name}
        </div>
      </div>
    </button>
  );
}
