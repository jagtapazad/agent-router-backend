import { Message } from "@/types/agent";
import { AgentIcon } from "./AgentIcon";
import { Bot } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatMessageProps {
  message: Message;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <div className="flex flex-col gap-4 animate-slide-up">
      {isUser ? (
        // User query as header
        <div className="space-y-3">
          <h2 className="text-2xl font-semibold text-foreground leading-tight">
            {message.content}
          </h2>
          
          {message.agents && message.agents.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Routing to:</span>
              <div className="flex items-center gap-1">
                {message.agents.map((agent, index) => (
                  <div key={`${agent.id}-${index}`} className="flex items-center gap-1">
                    <AgentIcon agent={agent} size="sm" />
                    {index < message.agents!.length - 1 && (
                      <span className="text-muted-foreground text-xs">→</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        // Assistant response
        <div className="flex gap-4">
          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Bot className="h-5 w-5 text-primary" />
          </div>
          
          <div className="flex-1 flex flex-col gap-2">
            <div className="bg-card text-card-foreground border border-border rounded-2xl px-5 py-4 shadow-sm">
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
            </div>
            
            <div className="text-xs text-muted-foreground px-2">
              {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
