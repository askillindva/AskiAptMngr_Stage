import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import {
  insertAssociationSchema,
  insertExpenseSchema,
  insertEventSchema,
  insertContactSchema,
  insertMemberSchema,
  insertMessageSchema,
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Object storage routes for protected file uploading
  app.get("/objects/:objectPath(*)", isAuthenticated, async (req, res) => {
    const userId = req.user?.claims?.sub;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    res.json({ uploadURL });
  });

  // Association routes
  app.post("/api/associations", isAuthenticated, async (req: any, res) => {
    try {
      const associationData = insertAssociationSchema.parse(req.body);
      const association = await storage.createAssociation(associationData);
      res.status(201).json(association);
    } catch (error) {
      console.error("Error creating association:", error);
      res.status(500).json({ message: "Failed to create association" });
    }
  });

  app.get("/api/associations", isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      
      if (user?.role === 'app_admin') {
        const associations = await storage.getAssociations();
        res.json(associations);
      } else {
        const associations = await storage.getUserAssociations(req.user.claims.sub);
        res.json(associations);
      }
    } catch (error) {
      console.error("Error fetching associations:", error);
      res.status(500).json({ message: "Failed to fetch associations" });
    }
  });

  app.get("/api/associations/pending", isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      
      if (user?.role !== 'app_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const pendingAssociations = await storage.getPendingAssociations();
      res.json(pendingAssociations);
    } catch (error) {
      console.error("Error fetching pending associations:", error);
      res.status(500).json({ message: "Failed to fetch pending associations" });
    }
  });

  app.post("/api/associations/:id/approve", isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      
      if (user?.role !== 'app_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const { adminUserIds } = req.body;
      const associationId = req.params.id;

      const association = await storage.approveAssociation(associationId, req.user.claims.sub);
      
      if (adminUserIds && adminUserIds.length > 0) {
        await storage.assignAssociationAdmins(associationId, adminUserIds, req.user.claims.sub);
      }

      res.json(association);
    } catch (error) {
      console.error("Error approving association:", error);
      res.status(500).json({ message: "Failed to approve association" });
    }
  });

  app.post("/api/associations/:id/reject", isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      
      if (user?.role !== 'app_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const success = await storage.rejectAssociation(req.params.id);
      res.json({ success });
    } catch (error) {
      console.error("Error rejecting association:", error);
      res.status(500).json({ message: "Failed to reject association" });
    }
  });

  // Member routes
  app.post("/api/members", isAuthenticated, async (req: any, res) => {
    try {
      const memberData = insertMemberSchema.parse({
        ...req.body,
        userId: req.user.claims.sub,
      });
      const member = await storage.enrollMember(memberData);
      res.status(201).json(member);
    } catch (error) {
      console.error("Error enrolling member:", error);
      res.status(500).json({ message: "Failed to enroll member" });
    }
  });

  app.get("/api/associations/:id/members", isAuthenticated, async (req: any, res) => {
    try {
      const members = await storage.getAssociationMembers(req.params.id);
      res.json(members);
    } catch (error) {
      console.error("Error fetching members:", error);
      res.status(500).json({ message: "Failed to fetch members" });
    }
  });

  // Expense routes
  app.post("/api/expenses", isAuthenticated, async (req: any, res) => {
    try {
      const expenseData = insertExpenseSchema.parse({
        ...req.body,
        submittedBy: req.user.claims.sub,
      });
      const expense = await storage.createExpense(expenseData);
      res.status(201).json(expense);
    } catch (error) {
      console.error("Error creating expense:", error);
      res.status(500).json({ message: "Failed to create expense" });
    }
  });

  app.get("/api/associations/:id/expenses", isAuthenticated, async (req: any, res) => {
    try {
      const expenses = await storage.getExpenses(req.params.id);
      res.json(expenses);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      res.status(500).json({ message: "Failed to fetch expenses" });
    }
  });

  app.post("/api/expenses/:id/approve", isAuthenticated, async (req: any, res) => {
    try {
      const expense = await storage.approveExpense(req.params.id, req.user.claims.sub);
      res.json(expense);
    } catch (error) {
      console.error("Error approving expense:", error);
      res.status(500).json({ message: "Failed to approve expense" });
    }
  });

  app.put("/api/receipts", isAuthenticated, async (req, res) => {
    if (!req.body.receiptURL) {
      return res.status(400).json({ error: "receiptURL is required" });
    }

    const userId = (req as any).user?.claims?.sub;

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.receiptURL,
        {
          owner: userId,
          visibility: "private",
        },
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting receipt:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Event routes
  app.post("/api/events", isAuthenticated, async (req: any, res) => {
    try {
      const eventData = insertEventSchema.parse({
        ...req.body,
        createdBy: req.user.claims.sub,
      });
      const event = await storage.createEvent(eventData);
      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ message: "Failed to create event" });
    }
  });

  app.get("/api/associations/:id/events", isAuthenticated, async (req: any, res) => {
    try {
      const events = await storage.getEvents(req.params.id);
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  // Contact routes
  app.post("/api/contacts", isAuthenticated, async (req: any, res) => {
    try {
      const contactData = insertContactSchema.parse({
        ...req.body,
        createdBy: req.user.claims.sub,
      });
      const contact = await storage.createContact(contactData);
      res.status(201).json(contact);
    } catch (error) {
      console.error("Error creating contact:", error);
      res.status(500).json({ message: "Failed to create contact" });
    }
  });

  app.get("/api/associations/:id/contacts", isAuthenticated, async (req: any, res) => {
    try {
      const contacts = await storage.getContacts(req.params.id);
      res.json(contacts);
    } catch (error) {
      console.error("Error fetching contacts:", error);
      res.status(500).json({ message: "Failed to fetch contacts" });
    }
  });

  app.put("/api/contacts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const contact = await storage.updateContact(req.params.id, req.body);
      res.json(contact);
    } catch (error) {
      console.error("Error updating contact:", error);
      res.status(500).json({ message: "Failed to update contact" });
    }
  });

  app.delete("/api/contacts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const success = await storage.deleteContact(req.params.id);
      res.json({ success });
    } catch (error) {
      console.error("Error deleting contact:", error);
      res.status(500).json({ message: "Failed to delete contact" });
    }
  });

  // Message routes
  app.post("/api/messages", isAuthenticated, async (req: any, res) => {
    try {
      const messageData = insertMessageSchema.parse({
        ...req.body,
        senderId: req.user.claims.sub,
      });
      const message = await storage.sendMessage(messageData);
      res.status(201).json(message);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  app.get("/api/associations/:id/messages", isAuthenticated, async (req: any, res) => {
    try {
      const messages = await storage.getMessages(req.params.id, req.user.claims.sub);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/stats", isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      
      if (user?.role !== 'app_admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Mock UPI endpoint
  app.post("/api/upi/initiate", isAuthenticated, async (req: any, res) => {
    try {
      const { amount, recipientUPI, description } = req.body;
      
      // Mock UPI transaction
      const transactionId = `UPI${Date.now()}${Math.random().toString(36).substr(2, 9)}`;
      
      // Simulate processing delay
      setTimeout(() => {
        res.json({
          transactionId,
          status: 'success',
          message: 'UPI payment initiated successfully',
          amount,
          recipientUPI,
          description,
        });
      }, 1000);
    } catch (error) {
      console.error("Error initiating UPI payment:", error);
      res.status(500).json({ message: "Failed to initiate UPI payment" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
