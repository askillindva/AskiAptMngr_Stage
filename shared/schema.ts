import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  decimal,
  integer,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Enums
export const userRoleEnum = pgEnum('user_role', ['app_admin', 'apt_admin', 'member']);
export const associationStatusEnum = pgEnum('association_status', ['pending', 'approved', 'rejected']);
export const expenseCategoryEnum = pgEnum('expense_category', ['maintenance', 'utilities', 'event', 'security', 'other']);
export const expenseStatusEnum = pgEnum('expense_status', ['pending', 'approved', 'rejected']);
export const messageTypeEnum = pgEnum('message_type', ['announcement', 'event', 'maintenance', 'general']);

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: userRoleEnum("role").default('member'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Apartment Associations
export const associations = pgTable("associations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  registrationNumber: varchar("registration_number").notNull().unique(),
  address: text("address").notNull(),
  city: varchar("city").notNull(),
  state: varchar("state").notNull(),
  pincode: varchar("pincode").notNull(),
  contactEmail: varchar("contact_email").notNull(),
  contactPhone: varchar("contact_phone"),
  totalUnits: integer("total_units"),
  bankAccountNumber: varchar("bank_account_number"),
  bankIfscCode: varchar("bank_ifsc_code"),
  bankName: varchar("bank_name"),
  status: associationStatusEnum("status").default('pending'),
  approvedAt: timestamp("approved_at"),
  approvedBy: varchar("approved_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Association Admins (3 per association)
export const associationAdmins = pgTable("association_admins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  associationId: varchar("association_id").references(() => associations.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  assignedAt: timestamp("assigned_at").defaultNow(),
  assignedBy: varchar("assigned_by").references(() => users.id),
  isActive: boolean("is_active").default(true),
});

// Association Members
export const members = pgTable("members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  associationId: varchar("association_id").references(() => associations.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  apartmentNumber: varchar("apartment_number").notNull(),
  building: varchar("building"),
  floor: varchar("floor"),
  phone: varchar("phone"),
  isOwner: boolean("is_owner").default(true),
  enrolledAt: timestamp("enrolled_at").defaultNow(),
  isActive: boolean("is_active").default(true),
});

// Expenses
export const expenses = pgTable("expenses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  associationId: varchar("association_id").references(() => associations.id).notNull(),
  submittedBy: varchar("submitted_by").references(() => users.id).notNull(),
  description: text("description").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  category: expenseCategoryEnum("category").notNull(),
  expenseDate: timestamp("expense_date").notNull(),
  receiptUrl: varchar("receipt_url"),
  status: expenseStatusEnum("status").default('pending'),
  approvedBy: varchar("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
  eventId: varchar("event_id"),
  upiTransactionId: varchar("upi_transaction_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Events
export const events = pgTable("events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  associationId: varchar("association_id").references(() => associations.id).notNull(),
  name: varchar("name").notNull(),
  description: text("description"),
  eventDate: timestamp("event_date").notNull(),
  budget: decimal("budget", { precision: 10, scale: 2 }),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Contacts for maintenance
export const contacts = pgTable("contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  associationId: varchar("association_id").references(() => associations.id).notNull(),
  name: varchar("name").notNull(),
  service: varchar("service").notNull(),
  phone: varchar("phone").notNull(),
  email: varchar("email"),
  address: text("address"),
  notes: text("notes"),
  isActive: boolean("is_active").default(true),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Communications/Messages
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  associationId: varchar("association_id").references(() => associations.id).notNull(),
  senderId: varchar("sender_id").references(() => users.id).notNull(),
  recipientId: varchar("recipient_id").references(() => users.id),
  subject: varchar("subject").notNull(),
  content: text("content").notNull(),
  messageType: messageTypeEnum("message_type").default('general'),
  eventId: varchar("event_id").references(() => events.id),
  isToAllMembers: boolean("is_to_all_members").default(false),
  sentAt: timestamp("sent_at").defaultNow(),
  readAt: timestamp("read_at"),
});

// Annual Renewals
export const renewals = pgTable("renewals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  associationId: varchar("association_id").references(() => associations.id).notNull(),
  renewalYear: integer("renewal_year").notNull(),
  dueDate: timestamp("due_date").notNull(),
  isCompleted: boolean("is_completed").default(false),
  completedAt: timestamp("completed_at"),
  completedBy: varchar("completed_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  associationAdmins: many(associationAdmins),
  members: many(members),
  expenses: many(expenses),
  events: many(events),
  contacts: many(contacts),
  sentMessages: many(messages, { relationName: "sender" }),
  receivedMessages: many(messages, { relationName: "recipient" }),
}));

export const associationsRelations = relations(associations, ({ many, one }) => ({
  admins: many(associationAdmins),
  members: many(members),
  expenses: many(expenses),
  events: many(events),
  contacts: many(contacts),
  messages: many(messages),
  renewals: many(renewals),
  approver: one(users, {
    fields: [associations.approvedBy],
    references: [users.id],
  }),
}));

export const associationAdminsRelations = relations(associationAdmins, ({ one }) => ({
  association: one(associations, {
    fields: [associationAdmins.associationId],
    references: [associations.id],
  }),
  user: one(users, {
    fields: [associationAdmins.userId],
    references: [users.id],
  }),
  assigner: one(users, {
    fields: [associationAdmins.assignedBy],
    references: [users.id],
  }),
}));

export const membersRelations = relations(members, ({ one }) => ({
  association: one(associations, {
    fields: [members.associationId],
    references: [associations.id],
  }),
  user: one(users, {
    fields: [members.userId],
    references: [users.id],
  }),
}));

export const expensesRelations = relations(expenses, ({ one }) => ({
  association: one(associations, {
    fields: [expenses.associationId],
    references: [associations.id],
  }),
  submitter: one(users, {
    fields: [expenses.submittedBy],
    references: [users.id],
  }),
  approver: one(users, {
    fields: [expenses.approvedBy],
    references: [users.id],
  }),
  event: one(events, {
    fields: [expenses.eventId],
    references: [events.id],
  }),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  association: one(associations, {
    fields: [events.associationId],
    references: [associations.id],
  }),
  creator: one(users, {
    fields: [events.createdBy],
    references: [users.id],
  }),
  expenses: many(expenses),
  messages: many(messages),
}));

export const contactsRelations = relations(contacts, ({ one }) => ({
  association: one(associations, {
    fields: [contacts.associationId],
    references: [associations.id],
  }),
  creator: one(users, {
    fields: [contacts.createdBy],
    references: [users.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  association: one(associations, {
    fields: [messages.associationId],
    references: [associations.id],
  }),
  sender: one(users, {
    fields: [messages.senderId],
    references: [users.id],
    relationName: "sender",
  }),
  recipient: one(users, {
    fields: [messages.recipientId],
    references: [users.id],
    relationName: "recipient",
  }),
  event: one(events, {
    fields: [messages.eventId],
    references: [events.id],
  }),
}));

export const renewalsRelations = relations(renewals, ({ one }) => ({
  association: one(associations, {
    fields: [renewals.associationId],
    references: [associations.id],
  }),
  completedByUser: one(users, {
    fields: [renewals.completedBy],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertAssociationSchema = createInsertSchema(associations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  status: true,
  approvedAt: true,
  approvedBy: true,
});

export const insertExpenseSchema = createInsertSchema(expenses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  status: true,
  approvedBy: true,
  approvedAt: true,
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertContactSchema = createInsertSchema(contacts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMemberSchema = createInsertSchema(members).omit({
  id: true,
  enrolledAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  sentAt: true,
  readAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Association = typeof associations.$inferSelect;
export type InsertAssociation = z.infer<typeof insertAssociationSchema>;
export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Contact = typeof contacts.$inferSelect;
export type InsertContact = z.infer<typeof insertContactSchema>;
export type Member = typeof members.$inferSelect;
export type InsertMember = z.infer<typeof insertMemberSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type AssociationAdmin = typeof associationAdmins.$inferSelect;
export type Renewal = typeof renewals.$inferSelect;
