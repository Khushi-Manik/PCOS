import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, real, json, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Clinical Assessment Schema
export const clinicalAssessments = pgTable("clinical_assessments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Patient Information
  age: integer("age").notNull(),
  weight: real("weight").notNull(), // in kg
  height: real("height").notNull(), // in cm
  bmi: real("bmi"),
  
  // Menstrual Information
  cycleLength: integer("cycle_length"), // in days
  cycleRegularity: text("cycle_regularity").notNull(), // regular/irregular
  
  // Hormonal Markers
  fsh: real("fsh"), // FSH levels
  lh: real("lh"), // LH levels
  tsh: real("tsh"), // TSH levels
  amh: real("amh"), // AMH levels
  prl: real("prl"), // Prolactin levels
  vitD3: real("vit_d3"), // Vitamin D3 levels
  
  // Metabolic Markers
  fastingBloodSugar: real("fasting_blood_sugar"),
  hba1c: real("hba1c"),
  totalCholesterol: real("total_cholesterol"),
  hdl: real("hdl"),
  ldl: real("ldl"),
  triglycerides: real("triglycerides"),
  
  // Clinical Signs
  hirsutism: boolean("hirsutism").default(false),
  acne: boolean("acne").default(false),
  hairLoss: boolean("hairLoss").default(false),
  weightGain: boolean("weight_gain").default(false),
  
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
