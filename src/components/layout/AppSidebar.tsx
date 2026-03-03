import firmynLogo from "@/assets/logo.png";
import { NavLink, useLocation } from "react-router-dom";
import {
  IndianRupee, FolderKanban, FileText,
  BarChart3, Settings, LogOut, Building2, ChevronDown, Zap,
  ShieldCheck, LayoutDashboard, GraduationCap,
  ClipboardList, Compass, Briefcase, ScrollText, Users, HelpCircle,
  UsersRound, Landmark, DollarSign, MessageSquareText, ClipboardCheck, BookOpen,
  Eye, Users2, Calendar, Cpu,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCompany } from "@/lib/company-context";
import { usePermissions } from "@/lib/permissions";
import { getRoleCategory } from "@/lib/platform-roles";
import { cn } from "@/lib/utils";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

interface NavItem {
  to: string;
  icon: React.ComponentType<{ className?: string }> | null;
  label: string;
}

function getNavItems(role: string | null): NavItem[] {
  const category = getRoleCategory(role);
  switch (category) {
    case 'startup':
      return [
        { to: "/", icon: Zap, label: "Today" },
        { to: "/money", icon: IndianRupee, label: "Money" },
        { to: "/projects", icon: FolderKanban, label: "Projects & Grants" },
        { to: "/documents", icon: FileText, label: "Documents" },
        { to: "/reports", icon: BarChart3, label: "Reports" },
        { to: "---", icon: null, label: "---" },
        { to: "/people", icon: UsersRound, label: "People & Payroll" },
        { to: "/compliance", icon: Calendar, label: "Compliance" },
        { to: "/governance", icon: Landmark, label: "Governance" },
        { to: "/ownership", icon: DollarSign, label: "Ownership" },
        { to: "/team", icon: Cpu, label: "Technology" },
        { to: "/ask-firmyn", icon: MessageSquareText, label: "Firmyn AI Advisor" },
        { to: "---2", icon: null, label: "---" },
        { to: "/stakeholder-views", icon: Eye, label: "Stakeholder Views" },
        { to: "/pre-onboarding", icon: ClipboardCheck, label: "Launch Checklist" },
        { to: "/settings", icon: Settings, label: "Settings" },
        { to: "/trust", icon: ShieldCheck, label: "Trust & Security" },
        { to: "/help", icon: HelpCircle, label: "Help" },
      ];
    case 'incubator':
      return [
        { to: "/", icon: LayoutDashboard, label: "Dashboard" },
        { to: "/documents", icon: FileText, label: "Documents" },
        { to: "/docs", icon: BookOpen, label: "Documentation" },
      ];
    case 'funding_agency':
      return [
        { to: "/", icon: LayoutDashboard, label: "Dashboard" },
        { to: "/documents", icon: FileText, label: "Documents" },
        { to: "/docs", icon: BookOpen, label: "Documentation" },
      ];
    case 'investor':
      return [
        { to: "/", icon: Compass, label: "Discover" },
        { to: "/documents", icon: FileText, label: "Documents" },
        { to: "/docs", icon: BookOpen, label: "Documentation" },
      ];
    case 'platform_admin':
      return [
        { to: "/", icon: LayoutDashboard, label: "Dashboard" },
        { to: "/docs", icon: BookOpen, label: "Documentation" },
      ];
    default:
      return [{ to: "/", icon: Zap, label: "Today" }];
  }
}

export default function AppSidebar() {
  const { signOut, user } = useAuth();
  const { company } = useCompany();
  const { role } = usePermissions();
  const location = useLocation();
  const navItems = getNavItems(role);
  const category = getRoleCategory(role);
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  const roleLabel = () => {
    switch (category) {
      case 'incubator': return 'Incubator Admin';
      case 'funding_agency': return 'Funding Reviewer';
      case 'investor': return 'Investor';
      case 'platform_admin': return 'Super Admin';
      default: return role ? role.replace("_", " ") : "Member";
    }
  };

  return (
    <Sidebar collapsible="icon">
      {/* Brand */}
      <SidebarHeader className="border-b border-sidebar-border px-3 py-4">
        <a href="https://firmyn.in" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 group">
          <img src={firmynLogo} alt="Firmyn" className="h-8 w-8 shrink-0 rounded-lg object-contain" />
          {!collapsed && (
            <span className="text-base font-bold text-sidebar-accent-foreground tracking-tight group-hover:text-accent transition-colors">Firmyn</span>
          )}
        </a>
      </SidebarHeader>

      {/* Company / Role */}
      {!collapsed && (
        <div className="mx-3 mt-3 rounded-md bg-sidebar-accent px-3 py-2.5">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-sidebar-accent-foreground">
                {company?.name || roleLabel()}
              </p>
              <p className="text-xs text-sidebar-muted capitalize">{roleLabel()}</p>
            </div>
            {company && <ChevronDown className="h-4 w-4 text-sidebar-muted shrink-0" />}
          </div>
        </div>
      )}

      {/* Navigation */}
      <SidebarContent className="mt-4">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                if (item.label === "---") {
                  return (
                    <div key={item.to} className="my-2 mx-3 border-t border-sidebar-border" />
                  );
                }

                const isActive =
                  item.to === "/"
                    ? location.pathname === "/"
                    : location.pathname.startsWith(item.to);

                return (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.label}
                    >
                      <NavLink to={item.to}>
                        {item.icon && <item.icon className="h-4 w-4 shrink-0" />}
                        <span>{item.label}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Rail for drag-to-collapse */}
      <SidebarRail />

      {/* User */}
      <SidebarFooter className="border-t border-sidebar-border">
        <div className={cn("flex items-center gap-2", collapsed ? "justify-center" : "px-2 py-1.5")}>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-xs font-medium text-sidebar-accent-foreground">
            {user?.email?.charAt(0).toUpperCase()}
          </div>
          {!collapsed && (
            <>
              <div className="flex-1 min-w-0">
                <p className="truncate text-xs font-medium text-sidebar-accent-foreground">
                  {user?.user_metadata?.full_name || user?.email}
                </p>
              </div>
              <button onClick={signOut} className="text-sidebar-muted hover:text-sidebar-accent-foreground transition-colors" title="Sign out" aria-label="Sign out">
                <LogOut className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
