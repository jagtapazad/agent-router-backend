import { Agent } from "@/types/agent";

export const availableAgents: Agent[] = [
  {
    id: "people-research",
    name: "People Research",
    description: "Research people's backgrounds, profiles, and professional information using Clado AI, Apollo AI, and Scira AI",
    icon: "Users",
    color: "hsl(217 91% 60%)",
    capabilities: ["people", "profile", "background", "person", "contact", "professional"],
    category: "Research & Analysis",
    creditsPerExecution: 50,
    recommendationScore: 4.8,
    outputEvaluationScore: 4.8,
    problemSpecializationScore: 4.9,
    tier: "Gold",
    downloads: 154,
    rating: 4.8,
    industry: ["HR", "Recruitment", "Business Development"],
    workflowPhase: ["Initiator", "Mid Funnel"],
  },
  {
    id: "market-research",
    name: "Market Research",
    description: "Analyze markets, trends, competitors, and business opportunities using Octagon AI, Link UP AI, Exa AI, Scira AI, and GPT Researcher",
    icon: "TrendingUp",
    color: "hsl(145 70% 50%)",
    capabilities: ["market", "trends", "competitor", "analysis", "business", "opportunity"],
    category: "Research & Analysis",
    creditsPerExecution: 60,
    recommendationScore: 4.9,
    outputEvaluationScore: 4.9,
    problemSpecializationScore: 4.9,
    tier: "Gold",
    downloads: 189,
    rating: 4.9,
    industry: ["Business", "Marketing", "Strategy"],
    workflowPhase: ["Initiator", "Mid Funnel"],
  },
  {
    id: "scientific-research",
    name: "Scientific Research",
    description: "Search scientific papers, research studies, and academic publications using Consensus AI and Perplexity",
    icon: "Microscope",
    color: "hsl(180 80% 50%)",
    capabilities: ["scientific", "research", "papers", "academic", "studies", "publication"],
    category: "Research & Analysis",
    creditsPerExecution: 70,
    recommendationScore: 4.9,
    outputEvaluationScore: 4.9,
    problemSpecializationScore: 5.0,
    tier: "Gold",
    downloads: 126,
    rating: 4.9,
    industry: ["Research", "Academia", "Healthcare"],
    workflowPhase: ["Initiator", "Mid Funnel"],
  },
  {
    id: "social-media-research",
    name: "Social Media Research",
    description: "Track brand mentions, analyze social media trends, and monitor conversations using Scira AI and GPT Researcher",
    icon: "Share2",
    color: "hsl(280 70% 60%)",
    capabilities: ["social", "media", "mentions", "brand", "trends", "monitoring", "conversation"],
    category: "Research & Analysis",
    creditsPerExecution: 55,
    recommendationScore: 4.7,
    outputEvaluationScore: 4.7,
    problemSpecializationScore: 4.8,
    tier: "Pro",
    downloads: 142,
    rating: 4.7,
    industry: ["Marketing", "PR", "Brand Management"],
    workflowPhase: ["Initiator", "Mid Funnel"],
  },
];

export const categories = [
  "All",
  "Research & Analysis",
];

export function analyzeQueryForAgents(query: string): Agent[] {
  const lowerQuery = query.toLowerCase();
  const matchedAgents: Array<{ agent: Agent; score: number }> = [];

  for (const agent of availableAgents) {
    let score = 0;
    for (const capability of agent.capabilities) {
      if (lowerQuery.includes(capability)) {
        score += 1;
      }
    }
    
    if (score > 0) {
      matchedAgents.push({ agent, score });
    }
  }

  // Sort by score and return top 3
  return matchedAgents
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((m) => m.agent);
}
