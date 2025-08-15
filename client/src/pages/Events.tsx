import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertEventSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Plus, Calendar, DollarSign, Users, MapPin } from "lucide-react";
import { z } from "zod";

const eventFormSchema = insertEventSchema.extend({
  eventDate: z.string(),
  budget: z.string().optional(),
});

type EventFormData = z.infer<typeof eventFormSchema>;

export default function Events() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedAssociation, setSelectedAssociation] = useState<string>("");

  const form = useForm<EventFormData>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      associationId: "",
      name: "",
      description: "",
      eventDate: new Date().toISOString().split('T')[0],
      budget: "",
    },
  });

  const { data: associations } = useQuery({
    queryKey: ["/api/associations"],
    retry: false,
  });

  const { data: events, isLoading } = useQuery({
    queryKey: ["/api/associations", selectedAssociation, "events"],
    enabled: !!selectedAssociation,
    retry: false,
  });

  const { data: expenses } = useQuery({
    queryKey: ["/api/associations", selectedAssociation, "expenses"],
    enabled: !!selectedAssociation,
    retry: false,
  });

  const createEventMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/events", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associations", selectedAssociation, "events"] });
      toast({
        title: "Success",
        description: "Event created successfully.",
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
        description: "Failed to create event.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EventFormData) => {
    const eventData = {
      ...data,
      eventDate: new Date(data.eventDate),
      budget: data.budget ? parseFloat(data.budget) : undefined,
    };
    createEventMutation.mutate(eventData);
  };

  const getEventIcon = (eventName: string) => {
    const lowerName = eventName.toLowerCase();
    if (lowerName.includes('ganesh') || lowerName.includes('festival')) return '🎉';
    if (lowerName.includes('independence') || lowerName.includes('republic')) return '🇮🇳';
    if (lowerName.includes('diwali') || lowerName.includes('holi')) return '🪔';
    if (lowerName.includes('christmas')) return '🎄';
    if (lowerName.includes('meeting') || lowerName.includes('agm')) return '📋';
    if (lowerName.includes('maintenance') || lowerName.includes('cleaning')) return '🧹';
    return '📅';
  };

  const getEventExpenses = (eventId: string) => {
    if (!expenses) return [];
    return expenses.filter((expense: any) => expense.eventId === eventId);
  };

  const getTotalEventExpenses = (eventId: string) => {
    const eventExpenses = getEventExpenses(eventId);
    return eventExpenses.reduce((total: number, expense: any) => 
      total + parseFloat(expense.amount || 0), 0
    );
  };

  const canCreateEvents = user?.role === 'apt_admin' || user?.role === 'app_admin';

  return (
    <div className="space-y-6" data-testid="events-page">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-medium text-gray-900" data-testid="events-title">
          Events Management
        </h1>
        
        {canCreateEvents && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90" data-testid="create-event-button">
                <Plus className="mr-2 h-4 w-4" />
                Create Event
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-screen overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Event</DialogTitle>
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
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Event Name</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Ganesh Chaturthi Celebration" 
                            {...field} 
                            data-testid="input-event-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Event details, activities, and schedule..." 
                            rows={4}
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
                      name="eventDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Event Date</FormLabel>
                          <FormControl>
                            <Input 
                              type="date" 
                              {...field} 
                              data-testid="input-event-date"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="budget"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Budget (₹)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01"
                              placeholder="50000.00" 
                              {...field} 
                              data-testid="input-budget"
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
                      data-testid="cancel-event-button"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createEventMutation.isPending}
                      data-testid="submit-event-button"
                    >
                      {createEventMutation.isPending ? "Creating..." : "Create Event"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Association Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Select Association</CardTitle>
        </CardHeader>
        <CardContent>
          <Select onValueChange={setSelectedAssociation} value={selectedAssociation}>
            <SelectTrigger className="w-full" data-testid="association-selector">
              <SelectValue placeholder="Choose an association to view events" />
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

      {/* Events List */}
      {selectedAssociation && (
        <>
          {isLoading ? (
            <div>Loading events...</div>
          ) : !events || events.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No events found</h3>
                <p className="text-gray-500">Create your first event to get started.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event: any) => {
                const eventExpenses = getEventExpenses(event.id);
                const totalExpenses = getTotalEventExpenses(event.id);
                const remainingBudget = event.budget ? parseFloat(event.budget) - totalExpenses : null;
                
                return (
                  <Card key={event.id} className="hover:shadow-md transition-shadow" data-testid={`event-card-${event.id}`}>
                    <CardHeader>
                      <div className="flex items-start space-x-3">
                        <span className="text-2xl">{getEventIcon(event.name)}</span>
                        <div className="flex-1">
                          <CardTitle className="text-lg">{event.name}</CardTitle>
                          <div className="flex items-center text-sm text-gray-500 mt-1">
                            <Calendar className="mr-1 h-3 w-3" />
                            {new Date(event.eventDate).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {event.description && (
                        <p className="text-sm text-gray-600">{event.description}</p>
                      )}
                      
                      {/* Budget Information */}
                      {event.budget && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-600">Budget:</span>
                            <span className="font-medium">₹{parseFloat(event.budget).toLocaleString()}</span>
                          </div>
                          
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-600">Spent:</span>
                            <span className="font-medium text-accent">₹{totalExpenses.toLocaleString()}</span>
                          </div>
                          
                          {remainingBudget !== null && (
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-600">Remaining:</span>
                              <span className={`font-medium ${remainingBudget >= 0 ? 'text-secondary' : 'text-error'}`}>
                                ₹{remainingBudget.toLocaleString()}
                              </span>
                            </div>
                          )}
                          
                          {/* Budget Progress Bar */}
                          {event.budget && (
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className={`h-2 rounded-full ${
                                  totalExpenses > parseFloat(event.budget) ? 'bg-error' : 'bg-secondary'
                                }`}
                                style={{ 
                                  width: `${Math.min((totalExpenses / parseFloat(event.budget)) * 100, 100)}%` 
                                }}
                              ></div>
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Event Stats */}
                      <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-100">
                        <div className="text-center">
                          <div className="text-lg font-semibold text-gray-900">{eventExpenses.length}</div>
                          <div className="text-xs text-gray-500">Expenses</div>
                        </div>
                        <div className="text-center">
                          <div className="text-lg font-semibold text-gray-900">
                            {event.isActive ? 'Active' : 'Completed'}
                          </div>
                          <div className="text-xs text-gray-500">Status</div>
                        </div>
                      </div>
                      
                      <div className="text-xs text-gray-500">
                        Created: {new Date(event.createdAt).toLocaleDateString()}
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="space-y-2 pt-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={() => {
                            // This would typically navigate to event details or expenses filtered by event
                            toast({
                              title: "Event Details",
                              description: `Viewing expenses for ${event.name}`,
                            });
                          }}
                          data-testid={`view-expenses-${event.id}`}
                        >
                          <DollarSign className="mr-2 h-4 w-4" />
                          View Expenses
                        </Button>
                        
                        {canCreateEvents && (
                          <Button
                            size="sm"
                            className="w-full bg-secondary hover:bg-secondary/90"
                            onClick={() => {
                              // This would open a communication modal for event-related messages
                              toast({
                                title: "Send Communication",
                                description: `Opening communication for ${event.name}`,
                              });
                            }}
                            data-testid={`send-communication-${event.id}`}
                          >
                            <Users className="mr-2 h-4 w-4" />
                            Send Communication
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
