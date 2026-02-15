import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, real, json, boolean, serial, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  googleId: text("google_id").unique(),
  needsPasswordSetup: boolean("needs_password_setup").default(false),
  preferredLanguage: text("preferred_language").default("en"),
  onboardingCompleted: boolean("onboarding_completed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
}).extend({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const setupPasswordSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Password must be at least 6 characters"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const clinicalAssessments = pgTable("clinical_assessments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  age: integer("age").notNull(),
  weight: real("weight").notNull(),
  height: real("height").notNull(),
  bmi: real("bmi"),
  cycleRegularity: text("cycle_regularity").notNull(),
  cycleLength: integer("cycle_length"),
  hairGrowth: boolean("hair_growth").default(false),
  pimples: boolean("pimples").default(false),
  hairLoss: boolean("hair_loss").default(false),
  weightGain: boolean("weight_gain").default(false),
  skinDarkening: boolean("skin_darkening").default(false),
  marriageStatus: integer("marriage_status"),
  fastFood: boolean("fast_food").default(false),
  hasPcos: boolean("has_pcos"),
  confidence: real("confidence"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_clinical_user_id").on(table.userId),
  index("idx_clinical_created_at").on(table.createdAt),
]);

export const insertClinicalAssessmentSchema = createInsertSchema(clinicalAssessments).omit({
  id: true,
  bmi: true,
  hasPcos: true,
  confidence: true,
  createdAt: true,
}).extend({
  hairGrowth: z.boolean().default(false),
  pimples: z.boolean().default(false),
  hairLoss: z.boolean().default(false),
  weightGain: z.boolean().default(false),
  skinDarkening: z.boolean().default(false),
  fastFood: z.boolean().default(false),
  marriageStatus: z.number().optional(),
  userId: z.number().optional().nullable(),
});

export type InsertClinicalAssessment = z.infer<typeof insertClinicalAssessmentSchema>;
export type ClinicalAssessment = typeof clinicalAssessments.$inferSelect;

export const ultrasoundAnalyses = pgTable("ultrasound_analyses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  assessmentId: integer("assessment_id"),
  originalImagePath: text("original_image_path").notNull(),
  processedImagePath: text("processed_image_path"),
  hasPcos: boolean("has_pcos"),
  confidence: real("confidence"),
  follicleCount: integer("follicle_count").default(0),
  follicles: json("follicles").$type<Array<{
    center: [number, number];
    radius: number;
    darkness: number;
    method: string;
  }>>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUltrasoundAnalysisSchema = createInsertSchema(ultrasoundAnalyses).omit({
  id: true,
  processedImagePath: true,
  hasPcos: true,
  confidence: true,
  follicleCount: true,
  follicles: true,
  createdAt: true,
});

export type InsertUltrasoundAnalysis = z.infer<typeof insertUltrasoundAnalysisSchema>;
export type UltrasoundAnalysis = typeof ultrasoundAnalyses.$inferSelect;

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  sessionId: varchar("session_id").notNull(),
  assessmentId: integer("assessment_id"),
  role: text("role").notNull(),
  content: text("content").notNull(),
  retrievedContext: json("retrieved_context").$type<Array<{
    source: string;
    content: string;
    relevance: number;
  }>>(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_chat_user_id").on(table.userId),
  index("idx_chat_session_id").on(table.sessionId),
]);

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_sessions_token").on(table.token),
  index("idx_sessions_expires_at").on(table.expiresAt),
]);

export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
});

export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessions.$inferSelect;

export const sentimentLogs = pgTable("sentiment_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  message: text("message").notNull(),
  sentiment: text("sentiment").notNull(),
  confidence: real("confidence"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_sentiment_user_id").on(table.userId),
]);

export const insertSentimentLogSchema = createInsertSchema(sentimentLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertSentimentLog = z.infer<typeof insertSentimentLogSchema>;
export type SentimentLog = typeof sentimentLogs.$inferSelect;
