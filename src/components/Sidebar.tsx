import { Link, useLocation, useNavigate } from "react-router-dom";
import { Clock, User, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { cn } from "@/lib/utils";
import { Separator } from "./ui/separator";

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  queryHistory?: Array<{
    id: string;
    content: string;
    timestamp: Date;
  }>;
  onLoadQuery?: (queryId: string) => void;
  onNewThread?: () => void;
}

export const Sidebar = ({
  isOpen,
  onToggle,
  queryHistory = [],
  onLoadQuery,
  onNewThread
}: SidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const handleNewThread = () => {
    onNewThread?.();
  };
  
  const profileItem = {
    path: "/profile",
    label: "Profile",
    icon: User
  };

  return (
    <>
      {/* Minimized sidebar - always visible */}
      <aside className={cn("fixed left-0 top-0 z-40 h-screen border-r border-border/50 bg-card transition-all duration-300", isOpen ? "w-64" : "w-16")}>
        <div className="flex flex-col h-full">
          {/* Toggle button */}
          <div className="flex items-center justify-end p-3 h-14">
            <Button variant="ghost" size="icon" onClick={onToggle} className="h-8 w-8 hover:bg-muted">
              {isOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </Button>
          </div>

          {/* New Thread Button */}
          <div className="px-2 pt-2">
            <Button 
              onClick={handleNewThread}
              variant="ghost" 
              className={cn(
                "w-full gap-3 px-3 py-5 rounded-lg hover:bg-muted",
                isOpen ? "justify-start" : "justify-center"
              )}
              title={!isOpen ? "New Thread" : undefined}
            >
              <Plus className="h-4 w-4 flex-shrink-0" />
              {isOpen && <span className="text-sm font-medium">New Thread</span>}
            </Button>
          </div>

          {/* Navigation */}
          <ScrollArea className="flex-1 px-2">
            <nav className="space-y-1 py-2">
              <div>
                <Button 
                  variant="ghost"
                  className={cn(
                    "w-full gap-3 px-3 py-5 rounded-lg",
                    isOpen ? "justify-start" : "justify-center"
                  )}
                  title={!isOpen ? "History" : undefined}
                >
                  <Clock className="h-4 w-4 flex-shrink-0" />
                  {isOpen && <span className="text-sm font-medium">History</span>}
                </Button>
                
                {/* Show history items when open */}
                {isOpen && (
                  <div className="ml-4 mt-1 space-y-1">
                    {queryHistory.slice(0, 10).map(query => (
                      <Button 
                        key={query.id} 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => onLoadQuery?.(query.id)} 
                        className="w-full justify-start text-xs text-muted-foreground hover:text-foreground hover:bg-muted truncate rounded-md py-2"
                      >
                        <span className="truncate">{query.content.substring(0, 30)}...</span>
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </nav>
          </ScrollArea>
            
          {/* Separator before profile */}
          <div className="px-2 pb-2">
            <Separator className="bg-border/50" />
          </div>
          
          {/* Profile at bottom */}
          <nav className="p-2 pb-4">
            <Button
              variant={location.pathname === profileItem.path ? "default" : "ghost"}
              className={cn(
                "w-full gap-3 px-3 py-5 rounded-lg",
                isOpen ? "justify-start" : "justify-center",
                location.pathname === profileItem.path && "bg-primary text-primary-foreground shadow-sm"
              )}
              title={!isOpen ? profileItem.label : undefined}
              onClick={() => navigate(profileItem.path)}
            >
              <profileItem.icon className="h-4 w-4 flex-shrink-0" />
              {isOpen && <span className="text-sm font-medium">{profileItem.label}</span>}
            </Button>
          </nav>

          {/* Footer */}
          {isOpen && (
            <div className="p-4 border-t border-border/50 bg-muted/20">
              <p className="text-xs text-muted-foreground">NEO v1.0</p>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
