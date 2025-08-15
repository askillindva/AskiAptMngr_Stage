import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertExpenseSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ObjectUploader } from "@/components/ObjectUploader";
import { Plus, Receipt, Calendar, DollarSign, Building2 } from "lucide-react";
import { z } from "zod";
import type { UploadResult } from "@uppy/core";

const expenseFormSchema = insertExpenseSchema.extend({
  expenseDate: z.string(),
  amount: z.string(),
});

type ExpenseFormData = z.infer<typeof expenseFormSchema>;

export default function Expenses() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedAssociation, setSelectedAssociation] = useState<string>("");

  const form = useForm<ExpenseFormData>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      associationId: "",
      description: "",
      amount: "",
      category: "maintenance",
      expenseDate: new Date().toISOString().split('T')[0],
    },
  });

  const { data: associations } = useQuery({
    queryKey: ["/api/associations"],
    retry: false,
  });

  const { data: expenses, isLoading } = useQuery({
    queryKey: ["/api/associations", selectedAssociation, "expenses"],
    enabled: !!selectedAssociation,
    retry: false,
  });

  const createExpenseMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/expenses", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associations", selectedAssociation, "expenses"] });
      toast({
        title: "Success",
        description: "Expense created successfully.",
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create expense.",
        variant: "destructive",
      });
    },
  });

  const approveExpenseMutation = useMutation({
    mutationFn: async (expenseId: string) => {
      await apiRequest("POST", `/api/expenses/${expenseId}/approve`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associations", selectedAssociation, "expenses"] });
      toast({
        title: "Success",
        description: "Expense approved successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to approve expense.",
        variant: "destructive",
      });
    },
  });

  const handleGetUploadParameters = async () => {
    const response = await apiRequest("POST", "/api/objects/upload", {});
    const data = await response.json();
    return {
      method: "PUT" as const,
      url: data.uploadURL,
    };
  };

  const handleUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful.length > 0) {
      const uploadURL = result.successful[0].uploadURL;
      try {
        const response = await apiRequest("PUT", "/api/receipts", { receiptURL: uploadURL });
        const data = await response.json();
        form.setValue("receiptUrl", data.objectPath);
        toast({
          title: "Success",
          description: "Receipt uploaded successfully.",
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to process receipt upload.",
          variant: "destructive",
        });
      }
    }
  };

  const onSubmit = (data: ExpenseFormData) => {
    const expenseData = {
      ...data,
      amount: parseFloat(data.amount),
      expenseDate: new Date(data.expenseDate),
    };
    createExpenseMutation.mutate(expenseData);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-secondary text-white">Approved</Badge>;
      case 'pending':
        return <Badge className="bg-accent text-white">Pending</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'maintenance':
        return '🔧';
      case 'utilities':
        return '💡';
      case 'event':
        return '🎉';
      case 'security':
        return '🛡️';
      default:
        return '📄';
    }
  };

  const handleUPITransfer = async (expense: any) => {
    try {
      const response = await apiRequest("POST", "/api/upi/initiate", {
        amount: expense.amount,
        recipientUPI: "maintenance@example.upi",
        description: expense.description,
      });
      
      const result = await response.json();
      toast({
        title: "UPI Transfer Initiated",
        description: `Transaction ID: ${result.transactionId}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to initiate UPI transfer.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6" data-testid="expenses-page">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-medium text-gray-900" data-testid="expenses-title">
          Expense Management
        </h1>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90" data-testid="add-expense-button">
              <Plus className="mr-2 h-4 w-4" />
              Add Expense
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-screen overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Expense</DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                            {associations?.map((association: any) => (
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
                  
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-category">
                              <SelectValue placeholder="Select Category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="maintenance">Maintenance</SelectItem>
                            <SelectItem value="utilities">Utilities</SelectItem>
                            <SelectItem value="event">Event</SelectItem>
                            <SelectItem value="security">Security</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter expense description" 
                          {...field} 
                          data-testid="input-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Amount (₹)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01"
                            placeholder="0.00" 
                            {...field} 
                            data-testid="input-amount"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="expenseDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date</FormLabel>
                        <FormControl>
                          <Input 
                            type="date" 
                            {...field} 
                            data-testid="input-date"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div>
                  <Label>Receipt Upload</Label>
                  <div className="mt-2">
                    <ObjectUploader
                      maxNumberOfFiles={1}
                      maxFileSize={10485760}
                      onGetUploadParameters={handleGetUploadParameters}
                      onComplete={handleUploadComplete}
                      buttonClassName="w-full"
                    >
                      <div className="flex items-center gap-2 justify-center p-4 border-2 border-dashed border-gray-300 rounded-md">
                        <Receipt className="h-5 w-5" />
                        <span>Upload Receipt</span>
                      </div>
                    </ObjectUploader>
                  </div>
                </div>

                <div className="flex justify-end space-x-4 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsDialogOpen(false)}
                    data-testid="cancel-expense-button"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createExpenseMutation.isPending}
                    data-testid="submit-expense-button"
                  >
                    {createExpenseMutation.isPending ? "Saving..." : "Save Expense"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Association Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Select Association</CardTitle>
        </CardHeader>
        <CardContent>
          <Select onValueChange={setSelectedAssociation} value={selectedAssociation}>
            <SelectTrigger className="w-full" data-testid="association-selector">
              <SelectValue placeholder="Choose an association to view expenses" />
            </SelectTrigger>
            <SelectContent>
              {associations?.map((association: any) => (
                <SelectItem key={association.id} value={association.id}>
                  {association.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Expenses List */}
      {selectedAssociation && (
        <>
          {isLoading ? (
            <div>Loading expenses...</div>
          ) : !expenses || expenses.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Receipt className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No expenses found</h3>
                <p className="text-gray-500">Add your first expense to get started.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {expenses.map((expense: any) => (
                <Card key={expense.id} className="hover:shadow-md transition-shadow" data-testid={`expense-card-${expense.id}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg">{getCategoryIcon(expense.category)}</span>
                        <div>
                          <CardTitle className="text-lg">{expense.description}</CardTitle>
                          <p className="text-sm text-gray-500 capitalize">{expense.category}</p>
                        </div>
                      </div>
                      {getStatusBadge(expense.status)}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Amount:</span>
                      <span className="text-lg font-semibold text-gray-900">₹{expense.amount}</span>
                    </div>
                    
                    <div className="flex items-center text-sm text-gray-600">
                      <Calendar className="mr-2 h-4 w-4" />
                      {new Date(expense.expenseDate).toLocaleDateString()}
                    </div>
                    
                    {expense.receiptUrl && (
                      <div className="text-sm text-gray-600">
                        <a 
                          href={expense.receiptUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          View Receipt
                        </a>
                      </div>
                    )}
                    
                    <div className="text-xs text-gray-500">
                      Submitted: {new Date(expense.createdAt).toLocaleDateString()}
                    </div>

                    {/* Actions */}
                    <div className="pt-3 space-y-2">
                      {expense.status === 'pending' && user?.role === 'apt_admin' && (
                        <Button
                          size="sm"
                          className="w-full bg-secondary hover:bg-secondary/90"
                          onClick={() => approveExpenseMutation.mutate(expense.id)}
                          disabled={approveExpenseMutation.isPending}
                          data-testid={`approve-expense-${expense.id}`}
                        >
                          Approve Expense
                        </Button>
                      )}
                      
                      {expense.status === 'approved' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={() => handleUPITransfer(expense)}
                          data-testid={`upi-transfer-${expense.id}`}
                        >
                          <DollarSign className="mr-2 h-4 w-4" />
                          Initiate UPI Transfer
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
