import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Navigation } from "@/components/Navigation";
import { Bot, Home, Settings, Trash2, ToggleLeft, Star, Zap } from "lucide-react";
import * as LucideIcons from "lucide-react";
import { availableAgents } from "@/data/agents";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const MyAgents = () => {
  // Mock: User has subscribed to first 8 agents
  const myAgents = availableAgents.slice(0, 8);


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
      <main className="flex-1 px-4 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8 animate-slide-up">
            <h2 className="text-3xl font-bold mb-2">My Agents</h2>
            <p className="text-muted-foreground">
              Manage your installed AI agents and their configurations
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {myAgents.map((agent, index) => {
              const Icon = LucideIcons[agent.icon as keyof typeof LucideIcons] as React.ComponentType<{ className?: string }>;
              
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
              <Card
                key={agent.id}
                className="hover:shadow-lg hover:border-primary/50 transition-all duration-300 animate-slide-up group overflow-hidden border-muted cursor-pointer"
                style={{ animationDelay: `${index * 50}ms` }}
                onClick={() => window.location.href = `/agent/${agent.id}`}
              >
                  {/* Agent Logo/Header Section */}
                  <div className="h-28 relative overflow-hidden bg-primary/5">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div
                        className="h-16 w-16 rounded-xl bg-primary/10 flex items-center justify-center shadow-lg transition-transform group-hover:scale-105"
                      >
                        {Icon && <Icon className="h-8 w-8 text-primary" />}
                      </div>
                    </div>
                    <Badge 
                      className={`${getTierBadgeStyle(agent.tier)} absolute top-3 right-3 text-xs font-semibold`}
                    >
                      {agent.tier}
                    </Badge>
                  </div>

                  <CardHeader className="pb-3 pt-4">
                    <CardTitle className="text-lg mb-1 font-bold">{agent.name}</CardTitle>
                    <div className="flex items-center gap-2 mb-2">
                      <Badge 
                        variant="secondary" 
                        className="text-xs"
                      >
                        Active
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {agent.id.includes('ui') ? 'Custom UI' : 'Data Only'}
                      </Badge>
                      <div className="flex items-center gap-1 text-xs font-medium ml-auto">
                        <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                        <span>{agent.rating}</span>
                      </div>
                    </div>
                    <CardDescription className="text-sm leading-relaxed">{agent.description}</CardDescription>
                  </CardHeader>
                  
                  <CardContent>
                    {/* Quick Stats */}
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      <div className="bg-muted/50 rounded-lg p-2.5 text-center border border-border">
                        <Zap className="h-4 w-4 mx-auto mb-1 text-primary" />
                        <div className="font-bold text-sm">{agent.creditsPerExecution}</div>
                        <div className="text-[10px] text-muted-foreground font-medium">credits</div>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-2.5 text-center border border-border">
                        <div className="font-bold text-sm">{agent.recommendationScore}</div>
                        <div className="text-[10px] text-muted-foreground font-medium">rating</div>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-2.5 text-center border border-border">
                        <div className="font-bold text-sm">{agent.problemSpecializationScore}</div>
                        <div className="text-[10px] text-muted-foreground font-medium">spec</div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1 gap-2 text-xs font-medium"
                      >
                        <Settings className="h-3.5 w-3.5" />
                        Configure
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1 gap-2 text-xs font-medium"
                      >
                        <ToggleLeft className="h-3.5 w-3.5" />
                        Disable
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="px-2.5 hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};

export default MyAgents;
