import { eq, desc, asc, lt, gt, and, sql, count } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  clinicalAssessments,
  ultrasoundAnalyses,
  chatMessages,
  sentimentLogs,
  sessions,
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
  type Session,
  type InsertSession,
} from "@shared/schema";
import bcrypt from "bcryptjs";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  createUser(user: { name: string; email: string; password: string; preferredLanguage?: string }): Promise<User>;
  createGoogleUser(user: { name: string; email: string; googleId: string; preferredLanguage?: string }): Promise<User>;
  setUserPassword(id: number, password: string): Promise<User | undefined>;
  skipPasswordSetup(id: number): Promise<User | undefined>;
  linkGoogleId(id: number, googleId: string): Promise<User | undefined>;
  completeOnboarding(id: number): Promise<User | undefined>;
  updateUserLanguage(id: number, language: string): Promise<User | undefined>;

  createSession(session: InsertSession): Promise<Session>;
  getSessionByToken(token: string): Promise<Session | undefined>;
  deleteSession(token: string): Promise<void>;
  deleteUserSessions(userId: number): Promise<void>;
  deleteExpiredSessions(): Promise<number>;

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
  getSentimentSummary(userId: number): Promise<{ positive: number; neutral: number; negative: number; total: number; recentLogs: SentimentLog[] }>;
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

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.googleId, googleId));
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
      needsPasswordSetup: false,
    }).returning();
    return user;
  }

  async createGoogleUser(userData: { name: string; email: string; googleId: string; preferredLanguage?: string }): Promise<User> {
    const [user] = await db.insert(users).values({
      name: userData.name,
      email: userData.email,
      googleId: userData.googleId,
      passwordHash: null,
      preferredLanguage: userData.preferredLanguage || "en",
      onboardingCompleted: false,
      needsPasswordSetup: false,
    }).returning();
    return user;
  }

  async setUserPassword(id: number, password: string): Promise<User | undefined> {
    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await db.update(users).set({
      passwordHash,
      needsPasswordSetup: false,
    }).where(eq(users.id, id)).returning();
    return user;
  }

  async skipPasswordSetup(id: number): Promise<User | undefined> {
    const [user] = await db.update(users).set({
      needsPasswordSetup: false,
    }).where(eq(users.id, id)).returning();
    return user;
  }

  async completeOnboarding(id: number): Promise<User | undefined> {
    const [user] = await db.update(users).set({
      onboardingCompleted: true,
    }).where(eq(users.id, id)).returning();
    return user;
  }

  async linkGoogleId(id: number, googleId: string): Promise<User | undefined> {
    const [user] = await db.update(users).set({ googleId }).where(eq(users.id, id)).returning();
    return user;
  }

  async updateUserLanguage(id: number, language: string): Promise<User | undefined> {
    const [user] = await db.update(users).set({ preferredLanguage: language }).where(eq(users.id, id)).returning();
    return user;
  }

  async createSession(sessionData: InsertSession): Promise<Session> {
    const [session] = await db.insert(sessions).values(sessionData).returning();
    return session;
  }

  async getSessionByToken(token: string): Promise<Session | undefined> {
    const [session] = await db.select().from(sessions)
      .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())));
    return session;
  }

  async deleteSession(token: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.token, token));
  }

  async deleteUserSessions(userId: number): Promise<void> {
    await db.delete(sessions).where(eq(sessions.userId, userId));
  }

  async deleteExpiredSessions(): Promise<number> {
    const result = await db.delete(sessions).where(lt(sessions.expiresAt, new Date())).returning();
    return result.length;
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

  async getSentimentSummary(userId: number): Promise<{ positive: number; neutral: number; negative: number; total: number; recentLogs: SentimentLog[] }> {
    const counts = await db.select({
      sentiment: sentimentLogs.sentiment,
      count: count(),
    }).from(sentimentLogs)
      .where(eq(sentimentLogs.userId, userId))
      .groupBy(sentimentLogs.sentiment);

    let positive = 0, neutral = 0, negative = 0;
    for (const row of counts) {
      if (row.sentiment === 'Positive') positive = Number(row.count);
      else if (row.sentiment === 'Neutral') neutral = Number(row.count);
      else if (row.sentiment === 'Negative') negative = Number(row.count);
    }

    const recentLogs = await db.select().from(sentimentLogs)
      .where(eq(sentimentLogs.userId, userId))
      .orderBy(desc(sentimentLogs.createdAt))
      .limit(10);

    return { positive, neutral, negative, total: positive + neutral + negative, recentLogs };
  }
}

export const storage = new DatabaseStorage();
