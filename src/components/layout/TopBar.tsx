import { useLocation, useNavigate } from "react-router-dom";
import { SidebarTrigger } from "@/components/ui/sidebar";
import NotificationBell from "./NotificationBell";
import InviteUsersDialog from "@/components/settings/InviteUsersDialog";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { Search, LogOut } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const titleMap: Record<string, string> = {
  "/": "Today",
  "/money": "Money",
  "/projects": "Projects & Grants",
  "/documents": "Documents",
  "/reports": "Reports",
  "/people": "People & Payroll",
  "/governance": "Governance",
  "/ownership": "Ownership",
  "/settings": "Settings",
  "/ask-firmyn": "Ask Firmyn",
  "/help": "Help",
  "/docs": "Documentation",
  "/pre-onboarding": "Launch Checklist",
};

const searchablePages = [
  { label: "Today", path: "/" },
  { label: "Money", path: "/money" },
  { label: "Projects & Grants", path: "/projects" },
  { label: "Documents", path: "/documents" },
  { label: "Reports", path: "/reports" },
  { label: "People & Payroll", path: "/people" },
  { label: "Governance", path: "/governance" },
  { label: "Ownership", path: "/ownership" },
  { label: "Settings", path: "/settings" },
  { label: "Ask Firmyn", path: "/ask-firmyn" },
  { label: "Help", path: "/help" },
  { label: "Compliance", path: "/compliance" },
  { label: "Vendors", path: "/vendors" },
  { label: "Assets", path: "/assets" },
  { label: "Sales & Invoicing", path: "/sales" },
  { label: "Reconciliation", path: "/reconciliation" },
  { label: "Upload Center", path: "/upload" },
];

function getPageTitle(pathname: string): string {
  if (titleMap[pathname]) return titleMap[pathname];
  for (const [key, val] of Object.entries(titleMap)) {
    if (key !== "/" && pathname.startsWith(key)) return val;
  }
  return "Firmyn";
}

export default function TopBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { role } = usePermissions();
  const isAdmin = role === "founder" || role === "admin";
  const title = getPageTitle(location.pathname);
  const initial = user?.email?.charAt(0).toUpperCase() || "U";

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const filtered = query.trim()
    ? searchablePages.filter((p) =>
        p.label.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  // Cmd+K / Ctrl+K keyboard shortcut
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleSelect(path: string) {
    navigate(path);
    setSearchOpen(false);
    setQuery("");
  }

  return (
    <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background/95 backdrop-blur-sm px-4 sm:px-6 py-2">
      <SidebarTrigger className="shrink-0" />

      {/* Center: search or title */}
      <div className="flex-1 flex justify-center md:justify-start" ref={containerRef}>
        {searchOpen ? (
          <div className="relative w-full max-w-sm">
            <div className="flex items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5">
              <Search className="h-4 w-4 text-muted-foreground shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") { setSearchOpen(false); setQuery(""); }
                  if (e.key === "Enter" && filtered.length > 0) handleSelect(filtered[0].path);
                }}
                placeholder="Search pages…"
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>
            {filtered.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 rounded-lg border border-border bg-popover shadow-lg py-1 z-50">
                {filtered.map((p) => (
                  <button
                    key={p.path}
                    onClick={() => handleSelect(p.path)}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-accent/10 transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-transparent hover:border-input px-3 py-1.5 transition-colors group"
          >
            <Search className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground hidden sm:inline">Search…</span>
            <kbd className="hidden md:inline-flex h-5 items-center gap-0.5 rounded border border-border bg-muted px-1.5 text-[10px] font-medium text-muted-foreground ml-2">⌘K</kbd>
            <span className="text-sm font-semibold text-foreground sm:hidden">{title}</span>
          </button>
        )}
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1">
        {isAdmin && <InviteUsersDialog />}
        <NotificationBell />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary ml-1 hover:ring-2 hover:ring-primary/20 transition-all" aria-label="User menu">
              {initial}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={signOut} className="text-destructive focus:text-destructive">
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
