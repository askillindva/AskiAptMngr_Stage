import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Building2 } from "lucide-react";

export default function Header() {
  const { user } = useAuth();

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'app_admin':
        return 'App Admin';
      case 'apt_admin':
        return 'Apt Admin';
      case 'member':
        return 'Member';
      default:
        return 'User';
    }
  };

  const getRoleColor = (role?: string) => {
    switch (role) {
      case 'app_admin':
        return 'bg-secondary text-white';
      case 'apt_admin':
        return 'bg-primary text-white';
      case 'member':
        return 'bg-accent text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50" data-testid="header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center">
              <Building2 className="text-primary text-2xl mr-2" data-testid="logo-icon" />
              <h1 className="text-xl font-medium text-gray-900" data-testid="app-title">Aski Apt Mngr</h1>
            </div>
            <nav className="hidden md:ml-8 md:flex md:space-x-8">
              <a href="#dashboard" className="text-primary font-medium px-3 py-2 text-sm border-b-2 border-primary" data-testid="nav-dashboard">Dashboard</a>
              <a href="#associations" className="text-gray-600 hover:text-gray-900 px-3 py-2 text-sm" data-testid="nav-associations">Associations</a>
              <a href="#expenses" className="text-gray-600 hover:text-gray-900 px-3 py-2 text-sm" data-testid="nav-expenses">Expenses</a>
              <a href="#contacts" className="text-gray-600 hover:text-gray-900 px-3 py-2 text-sm" data-testid="nav-contacts">Contacts</a>
              <a href="#communications" className="text-gray-600 hover:text-gray-900 px-3 py-2 text-sm" data-testid="nav-communications">Communications</a>
            </nav>
          </div>
          <div className="flex items-center space-x-4">
            <div className={`px-3 py-1 rounded-full text-xs font-medium ${getRoleColor(user?.role)}`} data-testid="user-role-badge">
              {getRoleBadge(user?.role)}
            </div>
            <div className="relative">
              <Button
                variant="ghost"
                className="flex items-center text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-primary p-0"
                onClick={() => window.location.href = '/api/logout'}
                data-testid="user-avatar-button"
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user?.profileImageUrl || undefined} />
                  <AvatarFallback>
                    {user?.firstName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
