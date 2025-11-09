import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Navigation } from "@/components/Navigation";
import * as LucideIcons from "lucide-react";
import { Bot, Home, TrendingUp, Users, Zap, Activity, Clock, Crown } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { availableAgents } from "@/data/agents";

const Analytics = () => {
  const stats = [
    {
      title: "Total Queries",
      value: "12,458",
      change: "+12.3%",
      icon: Activity,
    },
    {
      title: "Subscribed Agents",
      value: "8",
      change: "+2 this week",
      icon: Users,
    },
    {
      title: "Success Rate",
      value: "96.8%",
      change: "+2.1%",
      icon: TrendingUp,
    },
    {
      title: "Avg Response Time",
      value: "1.2s",
      change: "-0.3s faster",
      icon: Zap,
    },
  ];

  // Mock data for top agents this week
  const topAgentsThisWeek = [
    { agent: availableAgents[0], queries: 1245, trend: "+15%" },
    { agent: availableAgents[1], queries: 987, trend: "+8%" },
    { agent: availableAgents[2], queries: 654, trend: "+5%" },
  ];

  // Mock data for agent usage distribution
  const agentUsageData = [
    { name: "Travel Agent", usage: 25 },
    { name: "Finance Agent", usage: 20 },
    { name: "Calendar Agent", usage: 18 },
    { name: "Research Agent", usage: 15 },
    { name: "Email Agent", usage: 12 },
    { name: "Others", usage: 10 },
  ];

  // Mock data for query trends (last 7 days)
  const queryTrends = [
    { day: "Mon", queries: 1456 },
    { day: "Tue", queries: 1678 },
    { day: "Wed", queries: 1523 },
    { day: "Thu", queries: 1892 },
    { day: "Fri", queries: 2103 },
    { day: "Sat", queries: 1234 },
    { day: "Sun", queries: 1572 },
  ];

  const maxQueries = Math.max(...queryTrends.map(d => d.queries));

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
            <h2 className="text-3xl font-bold mb-2">Analytics Dashboard</h2>
            <p className="text-muted-foreground">
              Track performance metrics and agent usage statistics
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <Card
                  key={stat.title}
                  className="border-muted hover:border-primary/50 hover:shadow-lg transition-all duration-300 animate-slide-up"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {stat.title}
                    </CardTitle>
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold mb-1">{stat.value}</div>
                    <p className="text-xs text-muted-foreground">
                      <span className="text-primary font-medium">
                        {stat.change}
                      </span>{" "}
                      from last week
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
            {/* Top Agents This Week */}
            <Card className="animate-slide-up border-muted" style={{ animationDelay: "200ms" }}>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Crown className="h-4 w-4 text-primary" />
                  </div>
                  <CardTitle className="text-lg">Top Agents This Week</CardTitle>
                </div>
                <CardDescription>
                  Most frequently used agents in the last 7 days
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {topAgentsThisWeek.map((item, index) => {
                    const Icon = LucideIcons[item.agent.icon as keyof typeof LucideIcons] as React.ComponentType<{ className?: string }>;
                    return (
                      <div
                        key={item.agent.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center w-7 h-7 rounded-md text-xs font-bold text-muted-foreground bg-background">
                            #{index + 1}
                          </div>
                          <div
                            className="h-9 w-9 rounded-lg flex items-center justify-center bg-primary/10"
                          >
                            {Icon && <Icon className="h-5 w-5 text-primary" />}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{item.agent.name}</p>
                            <p className="text-xs text-muted-foreground">{item.queries} queries</p>
                          </div>
                        </div>
                        <div className="text-sm font-medium text-primary">{item.trend}</div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Agent Usage Distribution */}
            <Card className="animate-slide-up border-muted" style={{ animationDelay: "250ms" }}>
              <CardHeader>
                <CardTitle className="text-lg">Agent Usage Distribution</CardTitle>
                <CardDescription>
                  Percentage breakdown of agent usage
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {agentUsageData.map((item, index) => (
                    <div key={item.name} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{item.name}</span>
                        <span className="text-muted-foreground font-medium">{item.usage}%</span>
                      </div>
                      <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all duration-500"
                          style={{
                            width: `${item.usage}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Query Trends */}
          <Card className="animate-slide-up border-muted" style={{ animationDelay: "300ms" }}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Activity className="h-4 w-4 text-primary" />
                </div>
                <CardTitle className="text-lg">Query Trends (Last 7 Days)</CardTitle>
              </div>
              <CardDescription>
                Daily query volume over the past week
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between gap-3 h-48">
                {queryTrends.map((item) => (
                  <div key={item.day} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full flex items-end justify-center relative group">
                      <div
                        className="w-full bg-primary rounded-t-md transition-all duration-300 hover:bg-primary/80 cursor-pointer"
                        style={{
                          height: `${(item.queries / maxQueries) * 100}%`,
                          minHeight: "24px",
                        }}
                      >
                        <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-popover border border-border px-2 py-1.5 rounded-md text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-lg">
                          {item.queries} queries
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground font-medium">{item.day}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="mt-4 animate-slide-up border-muted" style={{ animationDelay: "350ms" }}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Clock className="h-4 w-4 text-primary" />
                </div>
                <CardTitle className="text-lg">Recent Agent Activity</CardTitle>
              </div>
              <CardDescription>
                Latest queries processed by your agents
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {[
                  {
                    query: "Book a flight to Tokyo",
                    agents: "Travel Agent, Calendar Agent",
                    time: "2 minutes ago",
                    duration: "1.2s",
                  },
                  {
                    query: "Track my monthly expenses",
                    agents: "Finance Agent",
                    time: "15 minutes ago",
                    duration: "0.9s",
                  },
                  {
                    query: "Schedule team meeting",
                    agents: "Calendar Agent, Email Agent",
                    time: "1 hour ago",
                    duration: "1.5s",
                  },
                  {
                    query: "Analyze sales data",
                    agents: "Research Agent",
                    time: "2 hours ago",
                    duration: "2.1s",
                  },
                  {
                    query: "Write a LinkedIn post about AI",
                    agents: "LinkedIn Post Agent",
                    time: "3 hours ago",
                    duration: "1.8s",
                  },
                ].map((activity, index) => (
                  <div
                    key={index}
                    className="flex items-start justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-sm mb-0.5">{activity.query}</p>
                      <p className="text-xs text-muted-foreground">
                        {activity.agents}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-0.5">
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {activity.time}
                      </span>
                      <span className="text-xs text-primary font-medium">
                        {activity.duration}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Analytics;
