import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, real, json, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Clinical Assessment Schema - 13 Core Parameters
export const clinicalAssessments = pgTable("clinical_assessments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Core 13 Parameters for PCOS Prediction
  age: integer("age").notNull(), // Age (yrs)
  weight: real("weight").notNull(), // Weight (Kg)
  height: real("height").notNull(), // Height (Cm)
  bmi: real("bmi"), // BMI (calculated)
  cycleRegularity: text("cycle_regularity").notNull(), // Cycle (R/I)
  cycleLength: integer("cycle_length"), // Cycle length (days)
  hairGrowth: boolean("hair_growth").default(false), // hair growth (Y/N) - Hirsutism
  pimples: boolean("pimples").default(false), // Pimples (Y/N)
  hairLoss: boolean("hair_loss").default(false), // Hair loss (Y/N)
  weightGain: boolean("weight_gain").default(false), // Weight gain (Y/N)
  skinDarkening: boolean("skin_darkening").default(false), // Skin darkening (Y/N)
  marriageStatus: integer("marriage_status"), // Marriage Status (Yrs)
  fastFood: boolean("fast_food").default(false), // Fast food (Y/N)
  
  // Prediction Results
  hasPcos: boolean("has_pcos"),
  confidence: real("confidence"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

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
});

export type InsertClinicalAssessment = z.infer<typeof insertClinicalAssessmentSchema>;
export type ClinicalAssessment = typeof clinicalAssessments.$inferSelect;

// Ultrasound Analysis Schema
export const ultrasoundAnalyses = pgTable("ultrasound_analyses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  assessmentId: varchar("assessment_id"),
  
  // Image Information
  originalImagePath: text("original_image_path").notNull(),
  processedImagePath: text("processed_image_path"),
  
  // CNN Classification Results
  hasPcos: boolean("has_pcos"),
  confidence: real("confidence"),
  
  // Follicle Detection Results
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

// Chat Messages Schema
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull(),
  assessmentId: varchar("assessment_id"), // Link to clinical assessment for context
  
  role: text("role").notNull(), // user or assistant
  content: text("content").notNull(),
  
  // RAG Context
  retrievedContext: json("retrieved_context").$type<Array<{
    source: string;
    content: string;
    relevance: number;
  }>>(),
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;

// Users (keeping the existing user schema)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
