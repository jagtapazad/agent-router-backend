import { Agent } from "@/types/agent";
import { AgentIcon } from "./AgentIcon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { availableAgents } from "@/data/agents";
import { Check } from "lucide-react";

interface AgentDropdownProps {
  selectedAgent: Agent;
  onSelectAgent: (agent: Agent) => void;
}

export function AgentDropdown({ selectedAgent, onSelectAgent }: AgentDropdownProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <div className="cursor-pointer">
          <AgentIcon agent={selectedAgent} size="md" isActive />
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64 bg-card border-border/50 rounded-lg" align="start">
        <DropdownMenuLabel className="text-muted-foreground text-xs">
          Select Agent
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border/50" />
        {availableAgents.map((agent) => (
          <DropdownMenuItem
            key={agent.id}
            onClick={() => onSelectAgent(agent)}
            className="flex items-center gap-3 py-2.5 cursor-pointer rounded-md"
          >
            <div
              className="h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: agent.color }}
            >
              <span className="text-white text-lg">
                {agent.icon.charAt(0)}
              </span>
            </div>
            <div className="flex-1">
              <div className="font-medium text-sm">{agent.name}</div>
              <div className="text-xs text-muted-foreground">
                {agent.description}
              </div>
            </div>
            {selectedAgent.id === agent.id && (
              <Check className="h-4 w-4 text-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
