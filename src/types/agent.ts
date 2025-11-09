export type AgentTier = "Basic" | "Pro" | "Gold";

export interface Agent {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  capabilities: string[];
  category: string;
  creditsPerExecution: number;
  recommendationScore: number;
  outputEvaluationScore: number;
  problemSpecializationScore: number;
  tier: AgentTier;
  logo?: string;
  downloads?: number;
  rating?: number;
  industry?: string[];
  workflowPhase?: string[];
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agents?: Agent[];
  timestamp: Date;
}
