import { useState, useEffect, useRef } from "react";
import { Send, Mic, MicOff, Paperclip, Globe, Eye, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Agent } from "@/types/agent";
import { analyzeQueryForAgents } from "@/data/agents";
import { AgentDropdown } from "./AgentDropdown";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
interface ChatInputProps {
  onSend: (message: string, agents: Agent[]) => void;
  disabled?: boolean;
}
export function ChatInput({
  onSend,
  disabled
}: ChatInputProps) {
  const [input, setInput] = useState("");
  const [suggestedAgents, setSuggestedAgents] = useState<Agent[]>([]);
  const [selectedAgents, setSelectedAgents] = useState<Agent[]>([]);
  const [showAgentSelector, setShowAgentSelector] = useState(false);
  const maxAgents = 10; // Support up to 10 agents
  const [isRecording, setIsRecording] = useState(false);
  const [researchMode, setResearchMode] = useState<string>("quick");
  const [fetchUI, setFetchUI] = useState(false);
  const [personalized, setPersonalized] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 300)}px`;
    }
  }, [input]);
  useEffect(() => {
    if (input.trim()) {
      const agents = analyzeQueryForAgents(input);
      setSuggestedAgents(agents);
      setSelectedAgents(agents);
    } else {
      setSuggestedAgents([]);
      setSelectedAgents([]);
    }
  }, [input]);
  const handleSend = () => {
    if (input.trim() && !disabled) {
      onSend(input, selectedAgents);
      setInput("");
      setSuggestedAgents([]);
      setSelectedAgents([]);
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
  const handleAgentSelect = (index: number, newAgent: Agent) => {
    const updated = [...selectedAgents];
    updated[index] = newAgent;
    setSelectedAgents(updated);
  };
  const toggleRecording = () => {
    setIsRecording(!isRecording);
    // Voice recording functionality would be implemented here
  };
  const handleFileAttach = () => {
    fileInputRef.current?.click();
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      // Handle file upload logic here
      console.log("Files selected:", files);
    }
  };
  return <div className="w-full max-w-4xl mx-auto">
      <div className="relative">
        {/* Agent Chain Bar */}
        {suggestedAgents.length > 0 && <div className="absolute bottom-full mb-2 left-0 right-0 flex items-center justify-center gap-2 animate-slide-up">
            <div className="bg-card border border-border/50 rounded-xl px-4 py-2 flex items-center gap-3 shadow-sm">
              <span className="text-xs text-muted-foreground font-medium">
                Routing to:
              </span>
              <div className="flex items-center gap-2">
                {selectedAgents.map((agent, index) => <div key={`${agent.id}-${index}`} className="flex items-center gap-1">
                    <AgentDropdown selectedAgent={agent} onSelectAgent={newAgent => handleAgentSelect(index, newAgent)} />
                    {index < selectedAgents.length - 1 && <span className="text-muted-foreground mx-1">→</span>}
                  </div>)}
              </div>
            </div>
          </div>}

        {/* Input Container with toggles inside */}
        <div className="relative bg-card border border-border/50 rounded-xl shadow-sm overflow-hidden focus-within:border-primary/50 transition-all">
          {/* Toggles Bar - Inside top of chat box */}
          <div className="flex items-center gap-4 px-4 pt-2.5 pb-2 border-b border-border/30">
            <Select value={researchMode} onValueChange={setResearchMode}>
              <SelectTrigger className="w-[140px] h-7 bg-muted/30 border-border/50 text-xs rounded-lg">
                <Globe className="h-3 w-3 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border/50">
                <SelectItem value="quick">Quick</SelectItem>
                <SelectItem value="detailed">Detailed</SelectItem>
              </SelectContent>
            </Select>

            

            
          </div>

          <Textarea ref={textareaRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="Ask me anything..." disabled={disabled} className={cn("min-h-[70px] resize-none border-0 bg-transparent overflow-y-auto", "focus-visible:ring-0 focus-visible:ring-offset-0", "pr-32 py-3 px-4 text-sm")} style={{
          maxHeight: "300px"
        }} rows={1} />
          
          <input ref={fileInputRef} type="file" multiple onChange={handleFileChange} className="hidden" />
          
          <div className="absolute right-2 bottom-2 flex items-center gap-1">
            
            
            
            
            <Button onClick={handleSend} disabled={!input.trim() || disabled} size="icon" className="rounded-lg h-8 w-8 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm transition-all disabled:opacity-50">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="mt-2 text-xs text-muted-foreground text-center">
          Press Enter to send • Shift + Enter for new line
        </div>
      </div>
    </div>;
}