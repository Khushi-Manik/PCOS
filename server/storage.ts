import { eq, desc, asc } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  clinicalAssessments,
  ultrasoundAnalyses,
  chatMessages,
  sentimentLogs,
  type User,
  type InsertUser,
  type ClinicalAssessment,
  type InsertClinicalAssessment,
  type UltrasoundAnalysis,
  type InsertUltrasoundAnalysis,
  type ChatMessage,
  type InsertChatMessage,
  type SentimentLog,
  type InsertSentimentLog,
} from "@shared/schema";
import bcrypt from "bcryptjs";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: { name: string; email: string; password: string; preferredLanguage?: string }): Promise<User>;
  updateUserLanguage(id: number, language: string): Promise<User | undefined>;

  getClinicalAssessment(id: number): Promise<ClinicalAssessment | undefined>;
  getRecentAssessments(limit?: number, userId?: number): Promise<ClinicalAssessment[]>;
  createClinicalAssessment(assessment: InsertClinicalAssessment): Promise<ClinicalAssessment>;
  updateClinicalAssessment(id: number, assessment: Partial<ClinicalAssessment>): Promise<ClinicalAssessment | undefined>;

  getUltrasoundAnalysis(id: number): Promise<UltrasoundAnalysis | undefined>;
  createUltrasoundAnalysis(analysis: InsertUltrasoundAnalysis): Promise<UltrasoundAnalysis>;
  updateUltrasoundAnalysis(id: number, analysis: Partial<UltrasoundAnalysis>): Promise<UltrasoundAnalysis | undefined>;

  getChatMessages(sessionId: string): Promise<ChatMessage[]>;
  getChatMessagesByUser(userId: number): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;

  createSentimentLog(log: InsertSentimentLog): Promise<SentimentLog>;
  getSentimentLogs(userId: number): Promise<SentimentLog[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: { name: string; email: string; password: string; preferredLanguage?: string }): Promise<User> {
    const passwordHash = await bcrypt.hash(userData.password, 10);
    const [user] = await db.insert(users).values({
      name: userData.name,
      email: userData.email,
      passwordHash,
      preferredLanguage: userData.preferredLanguage || "en",
      onboardingCompleted: false,
    }).returning();
    return user;
  }

  async updateUserLanguage(id: number, language: string): Promise<User | undefined> {
    const [user] = await db.update(users).set({ preferredLanguage: language }).where(eq(users.id, id)).returning();
    return user;
  }

  async getClinicalAssessment(id: number): Promise<ClinicalAssessment | undefined> {
    const [assessment] = await db.select().from(clinicalAssessments).where(eq(clinicalAssessments.id, id));
    return assessment;
  }

  async getRecentAssessments(limit: number = 10, userId?: number): Promise<ClinicalAssessment[]> {
    if (userId) {
      return db.select().from(clinicalAssessments)
        .where(eq(clinicalAssessments.userId, userId))
        .orderBy(desc(clinicalAssessments.createdAt))
        .limit(limit);
    }
    return db.select().from(clinicalAssessments)
      .orderBy(desc(clinicalAssessments.createdAt))
      .limit(limit);
  }

  async createClinicalAssessment(insertAssessment: InsertClinicalAssessment): Promise<ClinicalAssessment> {
    const bmi = insertAssessment.weight / Math.pow(insertAssessment.height / 100, 2);
    const [assessment] = await db.insert(clinicalAssessments).values({
      ...insertAssessment,
      bmi: parseFloat(bmi.toFixed(2)),
    }).returning();
    return assessment;
  }

  async updateClinicalAssessment(id: number, updates: Partial<ClinicalAssessment>): Promise<ClinicalAssessment | undefined> {
    const [assessment] = await db.update(clinicalAssessments).set(updates).where(eq(clinicalAssessments.id, id)).returning();
    return assessment;
  }

  async getUltrasoundAnalysis(id: number): Promise<UltrasoundAnalysis | undefined> {
    const [analysis] = await db.select().from(ultrasoundAnalyses).where(eq(ultrasoundAnalyses.id, id));
    return analysis;
  }

  async createUltrasoundAnalysis(insertAnalysis: InsertUltrasoundAnalysis): Promise<UltrasoundAnalysis> {
    const [analysis] = await db.insert(ultrasoundAnalyses).values(insertAnalysis).returning();
    return analysis;
  }

  async updateUltrasoundAnalysis(id: number, updates: Partial<UltrasoundAnalysis>): Promise<UltrasoundAnalysis | undefined> {
    const [analysis] = await db.update(ultrasoundAnalyses).set(updates).where(eq(ultrasoundAnalyses.id, id)).returning();
    return analysis;
  }

  async getChatMessages(sessionId: string): Promise<ChatMessage[]> {
    return db.select().from(chatMessages)
      .where(eq(chatMessages.sessionId, sessionId))
      .orderBy(asc(chatMessages.createdAt));
  }

  async getChatMessagesByUser(userId: number): Promise<ChatMessage[]> {
    return db.select().from(chatMessages)
      .where(eq(chatMessages.userId, userId))
      .orderBy(asc(chatMessages.createdAt));
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const [message] = await db.insert(chatMessages).values(insertMessage).returning();
    return message;
  }

  async createSentimentLog(insertLog: InsertSentimentLog): Promise<SentimentLog> {
    const [log] = await db.insert(sentimentLogs).values(insertLog).returning();
    return log;
  }

  async getSentimentLogs(userId: number): Promise<SentimentLog[]> {
    return db.select().from(sentimentLogs)
      .where(eq(sentimentLogs.userId, userId))
      .orderBy(desc(sentimentLogs.createdAt));
  }
}

export const storage = new DatabaseStorage();
