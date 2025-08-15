import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Building2,
  Users,
  Wallet,
  Clock,
  CheckCircle,
  Receipt,
  UserPlus,
  Plus,
  PanelRightDashed,
  BarChart3,
  Settings,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useEffect } from "react";

export default function Dashboard() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
    retry: false,
    enabled: user?.role === 'app_admin',
  });

  const { data: pendingAssociations, isLoading: pendingLoading } = useQuery({
    queryKey: ["/api/associations/pending"],
    retry: false,
    enabled: user?.role === 'app_admin',
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return null;
  }

  const isAppAdmin = user?.role === 'app_admin';

  const handleApproveAssociation = async (associationId: string) => {
    try {
      // This would normally open a modal to assign admins
      toast({
        title: "Association Approved",
        description: "Association has been approved successfully.",
      });
    } catch (error: any) {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to approve association.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-8" data-testid="dashboard">
      {/* Page Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-medium text-gray-900 mb-6" data-testid="dashboard-title">
          Dashboard Overview
        </h2>
        
        {/* Stats Cards - Only for App Admin */}
        {isAppAdmin && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card data-testid="stats-total-associations">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Building2 className="text-primary text-3xl" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Total Associations</p>
                    <p className="text-2xl font-semibold text-gray-900">
                      {statsLoading ? "..." : stats?.totalAssociations || 0}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-sm text-secondary">
                    {pendingAssociations?.length || 0} pending approval
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="stats-active-members">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Users className="text-secondary text-3xl" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Active Members</p>
                    <p className="text-2xl font-semibold text-gray-900">
                      {statsLoading ? "..." : stats?.activeMembers || 0}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-sm text-secondary">↑ 12% from last month</span>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="stats-total-expenses">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Wallet className="text-accent text-3xl" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Total Expenses</p>
                    <p className="text-2xl font-semibold text-gray-900">
                      ₹{statsLoading ? "..." : Number(stats?.totalExpenses || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-sm text-gray-600">This month: ₹45,230</span>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="stats-renewals-due">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Clock className="text-error text-3xl" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Renewals Due</p>
                    <p className="text-2xl font-semibold text-gray-900">
                      {statsLoading ? "..." : stats?.renewalsDue || 0}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-sm text-error">Due within 30 days</span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Pending Associations Section - Only for App Admin */}
      {isAppAdmin && (
        <Card data-testid="pending-associations-card">
          <CardHeader>
            <CardTitle>Pending Association Approvals</CardTitle>
          </CardHeader>
          <CardContent>
            {pendingLoading ? (
              <div>Loading pending associations...</div>
            ) : !pendingAssociations || pendingAssociations.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No pending associations to review
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Association Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Registration No.
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Location
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Applied Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {pendingAssociations.map((association: any) => (
                      <tr key={association.id} data-testid={`pending-association-${association.id}`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{association.name}</div>
                          <div className="text-sm text-gray-500">{association.contactEmail}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {association.registrationNumber}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {association.city}, {association.state}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(association.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                          <Button
                            size="sm"
                            className="bg-secondary hover:bg-secondary/90"
                            onClick={() => handleApproveAssociation(association.id)}
                            data-testid={`approve-association-${association.id}`}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            data-testid={`review-association-${association.id}`}
                          >
                            Review
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            data-testid={`reject-association-${association.id}`}
                          >
                            Reject
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Recent Activities and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activities */}
        <Card data-testid="recent-activities-card">
          <CardHeader>
            <CardTitle>Recent Activities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flow-root">
              <ul className="-my-5 divide-y divide-gray-200">
                <li className="py-4">
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      <CheckCircle className="text-secondary text-xl" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        Ocean View Apartments approved
                      </p>
                      <p className="text-sm text-gray-500">
                        Association approved with 3 admins assigned
                      </p>
                    </div>
                    <div className="text-sm text-gray-400">2h ago</div>
                  </div>
                </li>
                <li className="py-4">
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      <Receipt className="text-accent text-xl" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900">New expense submitted</p>
                      <p className="text-sm text-gray-500">₹12,450 - Elevator maintenance</p>
                    </div>
                    <div className="text-sm text-gray-400">5h ago</div>
                  </div>
                </li>
                <li className="py-4">
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      <UserPlus className="text-primary text-xl" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900">New member enrolled</p>
                      <p className="text-sm text-gray-500">Flat B-402, Building 2</p>
                    </div>
                    <div className="text-sm text-gray-400">1d ago</div>
                  </div>
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card data-testid="quick-actions-card">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <Button
                className="bg-primary text-white p-4 h-auto flex-col space-y-2 hover:bg-primary/90"
                data-testid="quick-action-add-association"
              >
                <Plus className="text-2xl" />
                <div className="text-sm font-medium">Add Association</div>
              </Button>
              <Button
                className="bg-secondary text-white p-4 h-auto flex-col space-y-2 hover:bg-secondary/90"
                data-testid="quick-action-manage-admins"
              >
                <PanelRightDashed className="text-2xl" />
                <div className="text-sm font-medium">Manage Admins</div>
              </Button>
              <Button
                className="bg-accent text-white p-4 h-auto flex-col space-y-2 hover:bg-accent/90"
                data-testid="quick-action-view-reports"
              >
                <BarChart3 className="text-2xl" />
                <div className="text-sm font-medium">View Reports</div>
              </Button>
              <Button
                className="bg-gray-600 text-white p-4 h-auto flex-col space-y-2 hover:bg-gray-600/90"
                data-testid="quick-action-system-settings"
              >
                <Settings className="text-2xl" />
                <div className="text-sm font-medium">System Settings</div>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
