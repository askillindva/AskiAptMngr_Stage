import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Building2,
  Receipt,
  ContactRound,
  MessageSquare,
  Calendar,
  RefreshCw,
  Settings,
} from "lucide-react";

interface SidebarProps {
  userRole?: string;
}

export default function Sidebar({ userRole }: SidebarProps) {
  const mainMenuItems = [
    {
      href: "/",
      icon: LayoutDashboard,
      label: "Dashboard",
      testId: "sidebar-dashboard",
    },
    {
      href: "/associations",
      icon: Building2,
      label: "Associations",
      badge: userRole === 'app_admin' ? 3 : undefined,
      testId: "sidebar-associations",
    },
    {
      href: "/expenses",
      icon: Receipt,
      label: "Expense Management",
      testId: "sidebar-expenses",
    },
  ];

  const communicationItems = [
    {
      href: "/contacts",
      icon: ContactRound,
      label: "Contact Directory",
      testId: "sidebar-contacts",
    },
    {
      href: "/communications",
      icon: MessageSquare,
      label: "Messages",
      badge: 12,
      testId: "sidebar-messages",
    },
    {
      href: "/events",
      icon: Calendar,
      label: "Events",
      testId: "sidebar-events",
    },
  ];

  const settingsItems = [
    {
      href: "/renewals",
      icon: RefreshCw,
      label: "Annual Renewals",
      testId: "sidebar-renewals",
    },
    {
      href: "/settings",
      icon: Settings,
      label: "System Settings",
      testId: "sidebar-settings",
    },
  ];

  const SidebarSection = ({ title, items }: { title: string; items: any[] }) => (
    <div className="px-4 mt-8">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
        {title}
      </h3>
      <ul className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = window.location.pathname === item.href;
          
          return (
            <li key={item.href}>
              <a
                href={item.href}
                className={cn(
                  "flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                  isActive
                    ? "bg-primary text-white"
                    : "text-gray-700 hover:bg-gray-100"
                )}
                data-testid={item.testId}
              >
                <Icon className="mr-3 text-sm" size={16} />
                {item.label}
                {item.badge && (
                  <span className="ml-auto bg-accent text-white text-xs px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <aside className="w-64 bg-white shadow-sm h-screen sticky top-16 overflow-y-auto" data-testid="sidebar">
      <nav className="mt-8">
        <SidebarSection title="Main" items={mainMenuItems} />
        <SidebarSection title="Communication" items={communicationItems} />
        <SidebarSection title="Settings" items={settingsItems} />
      </nav>
    </aside>
  );
}
