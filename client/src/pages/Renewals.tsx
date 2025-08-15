import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Plus, RefreshCw, Calendar, AlertTriangle, CheckCircle, Clock } from "lucide-react";
import { z } from "zod";

const renewalFormSchema = z.object({
  associationId: z.string().min(1, "Association is required"),
  renewalYear: z.number().min(2024, "Invalid year"),
  dueDate: z.string().min(1, "Due date is required"),
});

type RenewalFormData = z.infer<typeof renewalFormSchema>;

export default function Renewals() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const form = useForm<RenewalFormData>({
    resolver: zodResolver(renewalFormSchema),
    defaultValues: {
      associationId: "",
      renewalYear: new Date().getFullYear() + 1,
      dueDate: "",
    },
  });

  const { data: associations } = useQuery({
    queryKey: ["/api/associations"],
    retry: false,
  });

  const { data: pendingRenewals, isLoading: pendingLoading } = useQuery({
    queryKey: ["/api/renewals/pending"],
    retry: false,
    enabled: user?.role === 'app_admin',
  });

  const createRenewalMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/renewals", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/renewals/pending"] });
      toast({
        title: "Success",
        description: "Renewal created successfully.",
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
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
        description: "Failed to create renewal.",
        variant: "destructive",
      });
    },
  });

  const completeRenewalMutation = useMutation({
    mutationFn: async (renewalId: string) => {
      await apiRequest("POST", `/api/renewals/${renewalId}/complete`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/renewals/pending"] });
      toast({
        title: "Success",
        description: "Renewal marked as completed.",
      });
    },
    onError: (error: any) => {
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
        description: "Failed to complete renewal.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RenewalFormData) => {
    const renewalData = {
      ...data,
      dueDate: new Date(data.dueDate),
    };
    createRenewalMutation.mutate(renewalData);
  };

  const getDaysUntilDue = (dueDate: string) => {
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getRenewalStatus = (dueDate: string, isCompleted: boolean) => {
    if (isCompleted) {
      return { status: 'completed', label: 'Completed', color: 'bg-secondary text-white' };
    }
    
    const daysUntilDue = getDaysUntilDue(dueDate);
    
    if (daysUntilDue < 0) {
      return { status: 'overdue', label: 'Overdue', color: 'bg-error text-white' };
    } else if (daysUntilDue <= 30) {
      return { status: 'due-soon', label: 'Due Soon', color: 'bg-accent text-white' };
    } else {
      return { status: 'pending', label: 'Pending', color: 'bg-gray-500 text-white' };
    }
  };

  const isAppAdmin = user?.role === 'app_admin';

  if (!isAppAdmin) {
    return (
      <div className="space-y-6" data-testid="renewals-page">
        <Card>
          <CardContent className="text-center py-8">
            <AlertTriangle className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Access Denied</h3>
            <p className="text-gray-500">Only App Admins can manage annual renewals.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="renewals-page">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-medium text-gray-900" data-testid="renewals-title">
          Annual Renewals Management
        </h1>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90" data-testid="create-renewal-button">
              <Plus className="mr-2 h-4 w-4" />
              Schedule Renewal
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Schedule New Renewal</DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="associationId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Association</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-association">
                            <SelectValue placeholder="Select Association" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {associations?.filter((assoc: any) => assoc.status === 'approved').map((association: any) => (
                            <SelectItem key={association.id} value={association.id}>
                              {association.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="renewalYear"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Renewal Year</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="2024"
                            max="2030"
                            {...field} 
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                            data-testid="input-renewal-year"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="dueDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Due Date</FormLabel>
                        <FormControl>
                          <Input 
                            type="date" 
                            {...field} 
                            data-testid="input-due-date"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsDialogOpen(false)}
                    data-testid="cancel-renewal-button"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createRenewalMutation.isPending}
                    data-testid="submit-renewal-button"
                  >
                    {createRenewalMutation.isPending ? "Scheduling..." : "Schedule Renewal"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Renewals Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card data-testid="stats-total-renewals">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <RefreshCw className="text-primary text-3xl" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Renewals</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {pendingLoading ? "..." : pendingRenewals?.length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="stats-due-soon">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Clock className="text-accent text-3xl" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Due Soon</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {pendingLoading ? "..." : 
                    pendingRenewals?.filter((renewal: any) => 
                      getDaysUntilDue(renewal.dueDate) <= 30 && getDaysUntilDue(renewal.dueDate) >= 0
                    ).length || 0
                  }
                </p>
              </div>
            </div>
            <div className="mt-4">
              <span className="text-sm text-accent">Within 30 days</span>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="stats-overdue">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <AlertTriangle className="text-error text-3xl" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Overdue</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {pendingLoading ? "..." : 
                    pendingRenewals?.filter((renewal: any) => 
                      getDaysUntilDue(renewal.dueDate) < 0
                    ).length || 0
                  }
                </p>
              </div>
            </div>
            <div className="mt-4">
              <span className="text-sm text-error">Past due date</span>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="stats-completed">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircle className="text-secondary text-3xl" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Completed</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {pendingLoading ? "..." : "0"}
                </p>
              </div>
            </div>
            <div className="mt-4">
              <span className="text-sm text-secondary">This year</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Renewals List */}
      <Card data-testid="pending-renewals-card">
        <CardHeader>
          <CardTitle>Pending Renewals</CardTitle>
        </CardHeader>
        <CardContent>
          {pendingLoading ? (
            <div>Loading renewals...</div>
          ) : !pendingRenewals || pendingRenewals.length === 0 ? (
            <div className="text-center py-8">
              <RefreshCw className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No pending renewals</h3>
              <p className="text-gray-500">All associations are up to date with their renewals.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Association
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Year
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Due Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Days Left
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {pendingRenewals.map((renewal: any) => {
                    const daysLeft = getDaysUntilDue(renewal.dueDate);
                    const status = getRenewalStatus(renewal.dueDate, renewal.isCompleted);
                    
                    return (
                      <tr key={renewal.id} data-testid={`renewal-${renewal.id}`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {renewal.association?.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            Reg: {renewal.association?.registrationNumber}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {renewal.renewalYear}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {new Date(renewal.dueDate).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {daysLeft >= 0 ? `${daysLeft} days` : `${Math.abs(daysLeft)} days overdue`}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge className={status.color}>
                            {status.label}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          {!renewal.isCompleted && (
                            <Button
                              size="sm"
                              className="bg-secondary hover:bg-secondary/90"
                              onClick={() => completeRenewalMutation.mutate(renewal.id)}
                              disabled={completeRenewalMutation.isPending}
                              data-testid={`complete-renewal-${renewal.id}`}
                            >
                              Mark Completed
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
