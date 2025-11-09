import { Link, useLocation } from "react-router-dom";
import { Store, User, BarChart3 } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

export const Navigation = () => {
  const location = useLocation();
  
  const navItems = [
    { path: "/marketplace", label: "Join Waitlist", icon: Store },
  ];

  return (
    <nav className="flex items-center gap-2">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.path;
        
        return (
          <Button
            key={item.path}
            asChild
            variant={isActive ? "default" : "ghost"}
            size="sm"
            className={cn(
              "gap-2 transition-all rounded-lg",
              isActive && "bg-primary text-primary-foreground"
            )}
          >
            <Link to={item.path}>
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline text-sm">{item.label}</span>
            </Link>
          </Button>
        );
      })}
    </nav>
  );
};
