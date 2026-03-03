// Platform role definitions and navigation config
export type PlatformRole = 
  | 'admin' | 'founder' | 'accountant' | 'hr' | 'project_manager' 
  | 'viewer' | 'auditor' | 'investor' | 'vendor' | 'employee' 
  | 'finance' | 'csr_grantor'
  | 'incubator_admin' | 'funding_reviewer' | 'super_admin';

export type RoleCategory = 'startup' | 'incubator' | 'funding_agency' | 'investor' | 'platform_admin';

export function getRoleCategory(role: string | null): RoleCategory {
  switch (role) {
    case 'incubator_admin': return 'incubator';
    case 'funding_reviewer': return 'funding_agency';
    case 'investor': return 'investor';
    case 'super_admin': return 'platform_admin';
    default: return 'startup';
  }
}

export interface NavSection {
  to: string;
  label: string;
  icon: string; // lucide icon name
}

export function getNavForRole(role: string | null): NavSection[] {
  const category = getRoleCategory(role);
  
  switch (category) {
    case 'startup':
      return [
        { to: '/', label: 'Today', icon: 'Zap' },
        { to: '/money', label: 'Money', icon: 'IndianRupee' },
        { to: '/projects', label: 'Projects & Grants', icon: 'FolderKanban' },
        { to: '/documents', label: 'Documents', icon: 'FileText' },
        { to: '/reports', label: 'Reports', icon: 'BarChart3' },
        { to: '/people', label: 'People & Payroll', icon: 'UsersRound' },
        { to: '/governance', label: 'Governance', icon: 'Landmark' },
        { to: '/ownership', label: 'Ownership', icon: 'DollarSign' },
        { to: '/team', label: 'Team', icon: 'Users2' },
        { to: '/settings', label: 'Settings', icon: 'Settings' },
      ];
    case 'incubator':
      return [
        { to: '/', label: 'Dashboard', icon: 'LayoutDashboard' },
        { to: '/programs', label: 'Programs', icon: 'GraduationCap' },
        { to: '/startups', label: 'Startups', icon: 'Building2' },
        { to: '/applications', label: 'Applications', icon: 'ClipboardList' },
        { to: '/documents', label: 'Documents', icon: 'FileText' },
      ];
    case 'funding_agency':
      return [
        { to: '/', label: 'Dashboard', icon: 'LayoutDashboard' },
        { to: '/applications', label: 'Applications', icon: 'ClipboardList' },
        { to: '/documents', label: 'Documents', icon: 'FileText' },
        { to: '/evaluations', label: 'Evaluations', icon: 'CheckSquare' },
      ];
    case 'investor':
      return [
        { to: '/', label: 'Discover', icon: 'Compass' },
        { to: '/portfolio', label: 'My Portfolio', icon: 'Briefcase' },
        { to: '/documents', label: 'Documents', icon: 'FileText' },
      ];
    case 'platform_admin':
      return [
        { to: '/', label: 'Dashboard', icon: 'LayoutDashboard' },
        { to: '/users', label: 'Users', icon: 'Users' },
        { to: '/programs', label: 'Programs', icon: 'GraduationCap' },
        { to: '/policies', label: 'Policies', icon: 'FileText' },
        { to: '/audit-logs', label: 'Audit Logs', icon: 'ScrollText' },
        { to: '/platform-settings', label: 'Settings', icon: 'Settings' },
      ];
  }
}
