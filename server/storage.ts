import {
  users,
  associations,
  associationAdmins,
  members,
  expenses,
  events,
  contacts,
  messages,
  renewals,
  type User,
  type UpsertUser,
  type Association,
  type InsertAssociation,
  type Expense,
  type InsertExpense,
  type Event,
  type InsertEvent,
  type Contact,
  type InsertContact,
  type Member,
  type InsertMember,
  type Message,
  type InsertMessage,
  type AssociationAdmin,
  type Renewal,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, count, sum } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Association operations
  createAssociation(association: InsertAssociation): Promise<Association>;
  getAssociation(id: string): Promise<Association | undefined>;
  getAssociations(): Promise<Association[]>;
  getPendingAssociations(): Promise<Association[]>;
  approveAssociation(id: string, approvedBy: string): Promise<Association>;
  rejectAssociation(id: string): Promise<boolean>;

  // Association Admin operations
  assignAssociationAdmins(associationId: string, userIds: string[], assignedBy: string): Promise<AssociationAdmin[]>;
  getAssociationAdmins(associationId: string): Promise<AssociationAdmin[]>;
  getUserAssociations(userId: string): Promise<Association[]>;

  // Member operations
  enrollMember(member: InsertMember): Promise<Member>;
  getAssociationMembers(associationId: string): Promise<Member[]>;
  getMemberByUserId(userId: string, associationId: string): Promise<Member | undefined>;

  // Expense operations
  createExpense(expense: InsertExpense): Promise<Expense>;
  getExpenses(associationId: string): Promise<Expense[]>;
  getExpense(id: string): Promise<Expense | undefined>;
  approveExpense(id: string, approvedBy: string): Promise<Expense>;
  rejectExpense(id: string): Promise<Expense>;

  // Event operations
  createEvent(event: InsertEvent): Promise<Event>;
  getEvents(associationId: string): Promise<Event[]>;
  getEvent(id: string): Promise<Event | undefined>;

  // Contact operations
  createContact(contact: InsertContact): Promise<Contact>;
  getContacts(associationId: string): Promise<Contact[]>;
  updateContact(id: string, updates: Partial<Contact>): Promise<Contact>;
  deleteContact(id: string): Promise<boolean>;

  // Message operations
  sendMessage(message: InsertMessage): Promise<Message>;
  getMessages(associationId: string, userId?: string): Promise<Message[]>;
  markMessageAsRead(id: string): Promise<Message>;

  // Dashboard stats
  getDashboardStats(): Promise<{
    totalAssociations: number;
    activeMembers: number;
    totalExpenses: string;
    renewalsDue: number;
  }>;

  // Renewal operations
  createRenewal(associationId: string, renewalYear: number, dueDate: Date): Promise<Renewal>;
  getPendingRenewals(): Promise<Renewal[]>;
  completeRenewal(id: string, completedBy: string): Promise<Renewal>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Association operations
  async createAssociation(association: InsertAssociation): Promise<Association> {
    const [newAssociation] = await db
      .insert(associations)
      .values(association)
      .returning();
    return newAssociation;
  }

  async getAssociation(id: string): Promise<Association | undefined> {
    const [association] = await db
      .select()
      .from(associations)
      .where(eq(associations.id, id));
    return association;
  }

  async getAssociations(): Promise<Association[]> {
    return await db
      .select()
      .from(associations)
      .orderBy(desc(associations.createdAt));
  }

  async getPendingAssociations(): Promise<Association[]> {
    return await db
      .select()
      .from(associations)
      .where(eq(associations.status, 'pending'))
      .orderBy(desc(associations.createdAt));
  }

  async approveAssociation(id: string, approvedBy: string): Promise<Association> {
    const [updatedAssociation] = await db
      .update(associations)
      .set({
        status: 'approved',
        approvedBy,
        approvedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(associations.id, id))
      .returning();
    return updatedAssociation;
  }

  async rejectAssociation(id: string): Promise<boolean> {
    const result = await db
      .update(associations)
      .set({
        status: 'rejected',
        updatedAt: new Date(),
      })
      .where(eq(associations.id, id));
    return result.rowCount > 0;
  }

  // Association Admin operations
  async assignAssociationAdmins(associationId: string, userIds: string[], assignedBy: string): Promise<AssociationAdmin[]> {
    const adminRecords = userIds.map(userId => ({
      associationId,
      userId,
      assignedBy,
    }));

    return await db
      .insert(associationAdmins)
      .values(adminRecords)
      .returning();
  }

  async getAssociationAdmins(associationId: string): Promise<AssociationAdmin[]> {
    return await db
      .select()
      .from(associationAdmins)
      .where(and(
        eq(associationAdmins.associationId, associationId),
        eq(associationAdmins.isActive, true)
      ));
  }

  async getUserAssociations(userId: string): Promise<Association[]> {
    const userAssociations = await db
      .select({
        association: associations,
      })
      .from(associationAdmins)
      .innerJoin(associations, eq(associationAdmins.associationId, associations.id))
      .where(and(
        eq(associationAdmins.userId, userId),
        eq(associationAdmins.isActive, true),
        eq(associations.status, 'approved')
      ));

    return userAssociations.map(ua => ua.association);
  }

  // Member operations
  async enrollMember(member: InsertMember): Promise<Member> {
    const [newMember] = await db
      .insert(members)
      .values(member)
      .returning();
    return newMember;
  }

  async getAssociationMembers(associationId: string): Promise<Member[]> {
    return await db
      .select()
      .from(members)
      .where(and(
        eq(members.associationId, associationId),
        eq(members.isActive, true)
      ));
  }

  async getMemberByUserId(userId: string, associationId: string): Promise<Member | undefined> {
    const [member] = await db
      .select()
      .from(members)
      .where(and(
        eq(members.userId, userId),
        eq(members.associationId, associationId),
        eq(members.isActive, true)
      ));
    return member;
  }

  // Expense operations
  async createExpense(expense: InsertExpense): Promise<Expense> {
    const [newExpense] = await db
      .insert(expenses)
      .values(expense)
      .returning();
    return newExpense;
  }

  async getExpenses(associationId: string): Promise<Expense[]> {
    return await db
      .select()
      .from(expenses)
      .where(eq(expenses.associationId, associationId))
      .orderBy(desc(expenses.createdAt));
  }

  async getExpense(id: string): Promise<Expense | undefined> {
    const [expense] = await db
      .select()
      .from(expenses)
      .where(eq(expenses.id, id));
    return expense;
  }

  async approveExpense(id: string, approvedBy: string): Promise<Expense> {
    const [updatedExpense] = await db
      .update(expenses)
      .set({
        status: 'approved',
        approvedBy,
        approvedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(expenses.id, id))
      .returning();
    return updatedExpense;
  }

  async rejectExpense(id: string): Promise<Expense> {
    const [updatedExpense] = await db
      .update(expenses)
      .set({
        status: 'rejected',
        updatedAt: new Date(),
      })
      .where(eq(expenses.id, id))
      .returning();
    return updatedExpense;
  }

  // Event operations
  async createEvent(event: InsertEvent): Promise<Event> {
    const [newEvent] = await db
      .insert(events)
      .values(event)
      .returning();
    return newEvent;
  }

  async getEvents(associationId: string): Promise<Event[]> {
    return await db
      .select()
      .from(events)
      .where(and(
        eq(events.associationId, associationId),
        eq(events.isActive, true)
      ))
      .orderBy(desc(events.eventDate));
  }

  async getEvent(id: string): Promise<Event | undefined> {
    const [event] = await db
      .select()
      .from(events)
      .where(eq(events.id, id));
    return event;
  }

  // Contact operations
  async createContact(contact: InsertContact): Promise<Contact> {
    const [newContact] = await db
      .insert(contacts)
      .values(contact)
      .returning();
    return newContact;
  }

  async getContacts(associationId: string): Promise<Contact[]> {
    return await db
      .select()
      .from(contacts)
      .where(and(
        eq(contacts.associationId, associationId),
        eq(contacts.isActive, true)
      ))
      .orderBy(desc(contacts.createdAt));
  }

  async updateContact(id: string, updates: Partial<Contact>): Promise<Contact> {
    const [updatedContact] = await db
      .update(contacts)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(contacts.id, id))
      .returning();
    return updatedContact;
  }

  async deleteContact(id: string): Promise<boolean> {
    const result = await db
      .update(contacts)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(contacts.id, id));
    return result.rowCount > 0;
  }

  // Message operations
  async sendMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db
      .insert(messages)
      .values(message)
      .returning();
    return newMessage;
  }

  async getMessages(associationId: string, userId?: string): Promise<Message[]> {
    const conditions = [eq(messages.associationId, associationId)];
    
    if (userId) {
      conditions.push(eq(messages.recipientId, userId));
    }

    return await db
      .select()
      .from(messages)
      .where(and(...conditions))
      .orderBy(desc(messages.sentAt));
  }

  async markMessageAsRead(id: string): Promise<Message> {
    const [updatedMessage] = await db
      .update(messages)
      .set({
        readAt: new Date(),
      })
      .where(eq(messages.id, id))
      .returning();
    return updatedMessage;
  }

  // Dashboard stats
  async getDashboardStats(): Promise<{
    totalAssociations: number;
    activeMembers: number;
    totalExpenses: string;
    renewalsDue: number;
  }> {
    const [associationCount] = await db
      .select({ count: count() })
      .from(associations)
      .where(eq(associations.status, 'approved'));

    const [memberCount] = await db
      .select({ count: count() })
      .from(members)
      .where(eq(members.isActive, true));

    const [expenseSum] = await db
      .select({ total: sum(expenses.amount) })
      .from(expenses)
      .where(eq(expenses.status, 'approved'));

    const [renewalCount] = await db
      .select({ count: count() })
      .from(renewals)
      .where(eq(renewals.isCompleted, false));

    return {
      totalAssociations: associationCount.count || 0,
      activeMembers: memberCount.count || 0,
      totalExpenses: expenseSum.total || '0',
      renewalsDue: renewalCount.count || 0,
    };
  }

  // Renewal operations
  async createRenewal(associationId: string, renewalYear: number, dueDate: Date): Promise<Renewal> {
    const [renewal] = await db
      .insert(renewals)
      .values({
        associationId,
        renewalYear,
        dueDate,
      })
      .returning();
    return renewal;
  }

  async getPendingRenewals(): Promise<Renewal[]> {
    return await db
      .select()
      .from(renewals)
      .where(eq(renewals.isCompleted, false))
      .orderBy(renewals.dueDate);
  }

  async completeRenewal(id: string, completedBy: string): Promise<Renewal> {
    const [updatedRenewal] = await db
      .update(renewals)
      .set({
        isCompleted: true,
        completedBy,
        completedAt: new Date(),
      })
      .where(eq(renewals.id, id))
      .returning();
    return updatedRenewal;
  }
}

export const storage = new DatabaseStorage();
