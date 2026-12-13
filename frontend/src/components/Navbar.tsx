import { Link, NavLink, useNavigate } from "react-router-dom";
import { cn } from "cn";
import { BrandMark } from "@/components/BrandMark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const navItems: NavItem[] = [
    { to: "/", label: "Events", end: true },
    { to: "/bookings", label: "My Bookings" },
    ...(isAdmin ? [{ to: "/admin", label: "Admin" }] : []),
  ];

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="sticky top-0 z-30 w-full bg-surface-card/90 backdrop-blur-md border-b border-outline">
      <div className="max-w-[1200px] h-[56px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
        <Link to="/" className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm">
          <BrandMark size="sm" />
        </Link>

        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-8 h-full">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "relative h-full inline-flex items-center text-[14px] leading-[20px] font-medium tracking-[-0.01em] transition-colors duration-120 ease-out border-b-2",
                  isActive
                    ? "text-on-surface border-primary"
                    : "text-on-surface-variant border-transparent hover:text-on-surface",
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {user && (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-[13px] leading-[18px] text-on-surface truncate max-w-[160px]">
                {user.name}
              </span>
              <Badge
                variant="outline"
                className={cn(
                  "bg-surface-muted border-outline px-2 py-1 font-mono text-[11px] leading-[14px] tracking-[0.04em] uppercase",
                  isAdmin ? "text-on-surface" : "text-on-surface-variant",
                )}
              >
                {user.role}
              </Badge>
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="h-8 px-3 text-[12px] leading-[16px] font-medium"
          >
            Logout
          </Button>
        </div>
      </div>

      <nav
        aria-label="Mobile Navigation"
        className="md:hidden border-t border-outline bg-surface-card/95 px-4 h-10 flex items-center gap-6 overflow-x-auto"
      >
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                "h-full inline-flex items-center text-[13px] font-medium whitespace-nowrap border-b-2 transition-colors duration-120 ease-out",
                isActive
                  ? "text-on-surface border-primary"
                  : "text-on-surface-variant border-transparent hover:text-on-surface",
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
