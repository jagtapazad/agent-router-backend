import { useParams, Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Navigation } from "@/components/Navigation";
import { Bot, Home, Star, Download, TrendingUp, Award, Zap, Target, Users, ExternalLink, ArrowLeft, Factory, Layers } from "lucide-react";
import { availableAgents } from "@/data/agents";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const AgentInfo = () => {
  const { agentId } = useParams<{ agentId: string }>();
  const agent = availableAgents.find((a) => a.id === agentId);

  if (!agent) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Agent Not Found</h1>
          <Button asChild>
            <Link to="/marketplace">Back to Marketplace</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Mock data
  const relatedAgents = availableAgents.filter(a => a.category === agent.category && a.id !== agent.id).slice(0, 3);
  const adjacentWorkflows = ["Research Pipeline", "Content Generation Flow", "Data Analysis Chain"];
  const userComments = [
    { user: "Sarah M.", rating: 5, comment: "Excellent agent! Saved me hours of work.", date: "2 days ago" },
    { user: "John D.", rating: 4, comment: "Very reliable and accurate outputs.", date: "1 week ago" },
    { user: "Emily R.", rating: 5, comment: "Best in its category. Highly recommend!", date: "2 weeks ago" },
  ];

  const getTierBadgeStyle = (tier: string) => {
    switch (tier) {
      case "Gold":
        return "bg-gold text-gold-foreground border-0";
      case "Pro":
        return "bg-primary text-primary-foreground border-0";
      case "Basic":
        return "bg-muted text-muted-foreground border-0";
      default:
        return "bg-muted text-muted-foreground border-0";
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-3">
              <div className="relative h-10 w-10 rounded-xl bg-primary/10 backdrop-blur-xl border border-primary/20 flex items-center justify-center">
                <div className="absolute inset-0 bg-primary/20 rounded-xl blur-2xl animate-pulse" />
                <Bot className="h-5 w-5 text-primary relative z-10" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight">NEO</h1>
            </Link>
            <Navigation />
          </div>
          
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/">
                <Home className="h-4 w-4" />
              </Link>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 py-8 bg-background">
        <div className="max-w-7xl mx-auto">
          {/* Back Button */}
          <Button variant="ghost" asChild className="mb-4">
            <Link to="/marketplace">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Marketplace
            </Link>
          </Button>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content Column */}
            <div className="lg:col-span-2 space-y-6">
              {/* Hero Card - Most Important Info */}
              <Card className="border-muted">
                <CardHeader className="pb-4">
                  <div className="flex items-start gap-4">
                    <div className="h-16 w-16 rounded-xl flex items-center justify-center text-3xl bg-primary/10 shrink-0">
                      {agent.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <CardTitle className="text-2xl">{agent.name}</CardTitle>
                        <Badge className="bg-background gap-1 shadow-sm shrink-0" variant="outline">
                          <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                          <span className="font-semibold">{agent.rating}</span>
                        </Badge>
                      </div>
                      <CardDescription className="text-base mb-3">
                        {agent.description.split(/(\bClado AI\b|\bApollo AI\b|\bScira AI\b|\bConsensus AI\b|\bPerplexity\b|\bOctagon AI\b|\bLink UP AI\b|\bExa AI\b|\bGPT Researcher\b)/g).map((part, i) => 
                          ['Clado AI', 'Apollo AI', 'Scira AI', 'Consensus AI', 'Perplexity', 'Octagon AI', 'Link UP AI', 'Exa AI', 'GPT Researcher'].includes(part) ? (
                            <span key={i} className="font-semibold text-foreground">{part}</span>
                          ) : part
                        )}
                      </CardDescription>
                      <div className="flex flex-wrap gap-2">
                        <Badge className={getTierBadgeStyle(agent.tier)}>{agent.tier}</Badge>
                        <Badge variant="secondary">{agent.category}</Badge>
                        <Badge variant="outline">
                          {agent.id.includes('ui') ? 'Custom UI' : 'Data Only'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex gap-3">
                    <Button className="flex-1 gap-2">
                      <Download className="h-4 w-4" />
                      Add to My Agents
                    </Button>
                    <Button variant="outline">
                      <Star className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Key Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Card className="border-muted text-center">
                  <CardContent className="pt-5 pb-5">
                    <Zap className="h-5 w-5 mx-auto mb-2 text-primary" />
                    <div className="text-xl font-bold">{agent.creditsPerExecution}</div>
                    <div className="text-xs text-muted-foreground mt-1">Credits</div>
                  </CardContent>
                </Card>
                <Card className="border-muted text-center">
                  <CardContent className="pt-5 pb-5">
                    <Award className="h-5 w-5 mx-auto mb-2 text-primary" />
                    <div className="text-xl font-bold">{agent.outputEvaluationScore}/5</div>
                    <div className="text-xs text-muted-foreground mt-1">Quality</div>
                  </CardContent>
                </Card>
                <Card className="border-muted text-center">
                  <CardContent className="pt-5 pb-5">
                    <Target className="h-5 w-5 mx-auto mb-2 text-primary" />
                    <div className="text-xl font-bold">{agent.problemSpecializationScore}/5</div>
                    <div className="text-xs text-muted-foreground mt-1">Specialization</div>
                  </CardContent>
                </Card>
                <Card className="border-muted text-center">
                  <CardContent className="pt-5 pb-5">
                    <TrendingUp className="h-5 w-5 mx-auto mb-2 text-primary" />
                    <div className="text-xl font-bold">{(agent.downloads! / 1000).toFixed(1)}K</div>
                    <div className="text-xs text-muted-foreground mt-1">Downloads</div>
                  </CardContent>
                </Card>
              </div>

              {/* Workflow & Industry Tags */}
              <Card className="border-muted">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Classification</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {agent.workflowPhase && agent.workflowPhase.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Layers className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium text-muted-foreground">Workflow Phase</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {agent.workflowPhase.map((phase, index) => (
                          <Badge key={index} variant="outline" className="border-primary text-primary">
                            {phase}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {agent.industry && agent.industry.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Factory className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium text-muted-foreground">Specialized Industries</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {agent.industry.map((ind, index) => (
                            <Badge key={index} variant="secondary">
                              {ind}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Capabilities */}
              <Card className="border-muted">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Capabilities</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {agent.capabilities.map((cap, index) => (
                      <Badge key={index} variant="secondary">{cap}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* About */}
              <Card className="border-muted">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">About This Agent</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-foreground leading-relaxed">
                    This agent specializes in {agent.category.toLowerCase()} tasks with advanced capabilities that streamline your workflow. 
                    It combines cutting-edge AI technology with practical automation to deliver consistent, high-quality results.
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Perfect for professionals who need reliable assistance in their daily tasks, this agent has been tested and refined 
                    through thousands of real-world applications, ensuring robust performance across various use cases.
                  </p>
                </CardContent>
              </Card>

              {/* Compatible Workflows */}
              <Card className="border-muted">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Compatible Workflows</CardTitle>
                  <CardDescription>This agent integrates seamlessly with these workflows</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {adjacentWorkflows.map((workflow, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm p-2 rounded-lg hover:bg-muted/50 transition-colors">
                        <ExternalLink className="h-4 w-4 text-muted-foreground" />
                        <span>{workflow}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* User Reviews */}
              <Card className="border-muted">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">User Reviews</CardTitle>
                    <div className="flex items-center gap-2 text-sm">
                      <Star className="h-4 w-4 fill-gold text-gold" />
                      <span className="font-semibold">{agent.rating}/5</span>
                      <span className="text-muted-foreground">({userComments.length})</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {userComments.map((comment, index) => (
                      <div key={index} className="border-b border-border last:border-0 pb-4 last:pb-0">
                        <div className="flex items-start gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="text-xs">{comment.user.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-semibold text-sm">{comment.user}</span>
                              <span className="text-xs text-muted-foreground">{comment.date}</span>
                            </div>
                            <div className="flex gap-0.5 mb-2">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-3 w-3 ${
                                    i < comment.rating ? "fill-gold text-gold" : "text-muted"
                                  }`}
                                />
                              ))}
                            </div>
                            <p className="text-sm text-muted-foreground">{comment.comment}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Creator Info */}
              <Card className="border-muted">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Creator</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-11 w-11">
                      <AvatarFallback className="bg-primary/10">
                        <Users className="h-5 w-5 text-primary" />
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold text-sm">NEO Team</p>
                      <p className="text-xs text-muted-foreground">Verified Creator</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Output Type */}
              <Card className="border-muted">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Output Type</CardTitle>
                </CardHeader>
                <CardContent>
                  <Badge variant="outline" className="mb-2">
                    {agent.id.includes('ui') ? '✨ Custom UI' : '📊 Data Only'}
                  </Badge>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {agent.id.includes('ui')
                      ? 'Provides interactive UI components for direct integration.'
                      : 'Returns structured data for processing in workflows.'}
                  </p>
                </CardContent>
              </Card>

              {/* Goes Well With */}
              {relatedAgents.length > 0 && (
                <Card className="border-muted">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Goes Well With</CardTitle>
                    <CardDescription className="text-xs">Complementary agents</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {relatedAgents.map((relatedAgent) => (
                      <Link
                        key={relatedAgent.id}
                        to={`/agent/${relatedAgent.id}`}
                        className="flex items-center gap-3 p-2 rounded-lg border border-border hover:border-primary/50 hover:bg-muted/50 transition-all group"
                      >
                        <div className="h-9 w-9 rounded-lg flex items-center justify-center text-lg bg-primary/10 group-hover:bg-primary/20 transition-colors shrink-0">
                          {relatedAgent.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-xs truncate">{relatedAgent.name}</p>
                          <p className="text-[10px] text-muted-foreground truncate">{relatedAgent.category}</p>
                        </div>
                      </Link>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AgentInfo;
