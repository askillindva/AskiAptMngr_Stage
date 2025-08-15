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
import { insertMessageSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Badge } from "@/components/ui/badge";
import { Plus, MessageSquare, Mail, Calendar, Megaphone, User, Users } from "lucide-react";
import { z } from "zod";

type MessageFormData = z.infer<typeof insertMessageSchema>;

export default function Communications() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedAssociation, setSelectedAssociation] = useState<string>("");

  const form = useForm<MessageFormData>({
    resolver: zodResolver(insertMessageSchema),
    defaultValues: {
      associationId: "",
      recipientId: undefined,
      subject: "",
      content: "",
      messageType: "general",
      eventId: undefined,
      isToAllMembers: false,
    },
  });

  const { data: associations } = useQuery({
    queryKey: ["/api/associations"],
    retry: false,
  });

  const { data: messages, isLoading } = useQuery({
    queryKey: ["/api/associations", selectedAssociation, "messages"],
    enabled: !!selectedAssociation,
    retry: false,
  });

  const { data: members } = useQuery({
    queryKey: ["/api/associations", selectedAssociation, "members"],
    enabled: !!selectedAssociation,
    retry: false,
  });

  const { data: events } = useQuery({
    queryKey: ["/api/associations", selectedAssociation, "events"],
    enabled: !!selectedAssociation,
    retry: false,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: MessageFormData) => {
      await apiRequest("POST", "/api/messages", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associations", selectedAssociation, "messages"] });
      toast({
        title: "Success",
        description: "Message sent successfully.",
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
        description: "Failed to send message.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: MessageFormData) => {
    // If sending to all members, set isToAllMembers to true and remove recipientId
    if (data.isToAllMembers) {
      data.recipientId = undefined;
    }
    
    sendMessageMutation.mutate(data);
  };

  const getMessageTypeIcon = (type: string) => {
    switch (type) {
      case 'announcement':
        return <Megaphone className="h-4 w-4" />;
      case 'event':
        return <Calendar className="h-4 w-4" />;
      case 'maintenance':
        return <MessageSquare className="h-4 w-4" />;
      default:
        return <Mail className="h-4 w-4" />;
    }
  };

  const getMessageTypeBadge = (type: string) => {
    switch (type) {
      case 'announcement':
        return <Badge className="bg-accent text-white">Announcement</Badge>;
      case 'event':
        return <Badge className="bg-secondary text-white">Event</Badge>;
      case 'maintenance':
        return <Badge className="bg-primary text-white">Maintenance</Badge>;
      default:
        return <Badge variant="outline">General</Badge>;
    }
  };

  const canSendMessages = user?.role === 'apt_admin' || user?.role === 'app_admin';

  return (
    <div className="space-y-6" data-testid="communications-page">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-medium text-gray-900" data-testid="communications-title">
          Communications Center
        </h1>
        
        {canSendMessages && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90" data-testid="compose-message-button">
                <Plus className="mr-2 h-4 w-4" />
                Compose Message
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-screen overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Compose New Message</DialogTitle>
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

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="messageType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Message Type</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-message-type">
                                <SelectValue placeholder="Select Type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="general">General</SelectItem>
                              <SelectItem value="announcement">Announcement</SelectItem>
                              <SelectItem value="event">Event</SelectItem>
                              <SelectItem value="maintenance">Maintenance</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="eventId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Related Event (Optional)</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value || ""}>
                            <FormControl>
                              <SelectTrigger data-testid="select-event">
                                <SelectValue placeholder="Select Event" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="">No Event</SelectItem>
                              {events?.map((event: any) => (
                                <SelectItem key={event.id} value={event.id}>
                                  {event.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="isToAllMembers"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                          <FormControl>
                            <input
                              type="checkbox"
                              checked={field.value}
                              onChange={field.onChange}
                              className="rounded"
                              data-testid="checkbox-all-members"
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Send to All Members</FormLabel>
                          </div>
                        </FormItem>
                      )}
                    />

                    {!form.watch("isToAllMembers") && (
                      <FormField
                        control={form.control}
                        name="recipientId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Recipient</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ""}>
                              <FormControl>
                                <SelectTrigger data-testid="select-recipient">
                                  <SelectValue placeholder="Select Recipient" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {members?.map((member: any) => (
                                  <SelectItem key={member.userId} value={member.userId}>
                                    {member.user?.firstName} {member.user?.lastName} - {member.apartmentNumber}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>

                  <FormField
                    control={form.control}
                    name="subject"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Subject</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Message subject" 
                            {...field} 
                            data-testid="input-subject"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Message Content</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter your message content here..." 
                            rows={6}
                            {...field} 
                            data-testid="input-content"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end space-x-4 pt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setIsDialogOpen(false)}
                      data-testid="cancel-message-button"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={sendMessageMutation.isPending}
                      data-testid="send-message-button"
                    >
                      {sendMessageMutation.isPending ? "Sending..." : "Send Message"}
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
              <SelectValue placeholder="Choose an association to view messages" />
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

      {/* Mock Email Integration Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card data-testid="email-integration-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Mail className="h-5 w-5" />
              <span>Email Integration (Mock)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Maintenance Update</span>
                <span className="text-xs text-gray-500">2h ago</span>
              </div>
              <p className="text-sm text-gray-600">Elevator maintenance scheduled for tomorrow...</p>
              <div className="mt-2">
                <Badge className="bg-secondary text-white">Sent to All</Badge>
              </div>
            </div>
            
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Event Reminder</span>
                <span className="text-xs text-gray-500">1d ago</span>
              </div>
              <p className="text-sm text-gray-600">Ganesh Chaturthi celebration details...</p>
              <div className="mt-2">
                <Badge className="bg-accent text-white">Event</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Messages List */}
        <Card className="lg:col-span-2" data-testid="messages-card">
          <CardHeader>
            <CardTitle>Messages</CardTitle>
          </CardHeader>
          <CardContent>
            {selectedAssociation ? (
              <>
                {isLoading ? (
                  <div>Loading messages...</div>
                ) : !messages || messages.length === 0 ? (
                  <div className="text-center py-8">
                    <MessageSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No messages found</h3>
                    <p className="text-gray-500">Start a conversation by composing your first message.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {messages.map((message: any) => (
                      <div 
                        key={message.id} 
                        className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow"
                        data-testid={`message-${message.id}`}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-2">
                            {getMessageTypeIcon(message.messageType)}
                            <h4 className="font-medium text-gray-900">{message.subject}</h4>
                          </div>
                          <div className="flex items-center space-x-2">
                            {getMessageTypeBadge(message.messageType)}
                            <span className="text-xs text-gray-500">
                              {new Date(message.sentAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-3">{message.content}</p>
                        
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <div className="flex items-center space-x-4">
                            <span>
                              From: {message.sender?.firstName} {message.sender?.lastName}
                            </span>
                            {message.isToAllMembers ? (
                              <div className="flex items-center space-x-1">
                                <Users className="h-3 w-3" />
                                <span>All Members</span>
                              </div>
                            ) : message.recipient ? (
                              <div className="flex items-center space-x-1">
                                <User className="h-3 w-3" />
                                <span>{message.recipient.firstName} {message.recipient.lastName}</span>
                              </div>
                            ) : null}
                          </div>
                          {!message.readAt && user?.id === message.recipientId && (
                            <Badge variant="secondary" className="text-xs">Unread</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8 text-gray-500">
                Select an association to view messages
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
