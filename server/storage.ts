import {
  type User,
  type InsertUser,
  type ClinicalAssessment,
  type InsertClinicalAssessment,
  type UltrasoundAnalysis,
  type InsertUltrasoundAnalysis,
  type ChatMessage,
  type InsertChatMessage
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Clinical Assessments
  getClinicalAssessment(id: string): Promise<ClinicalAssessment | undefined>;
  getRecentAssessments(limit?: number): Promise<ClinicalAssessment[]>;
  createClinicalAssessment(assessment: InsertClinicalAssessment): Promise<ClinicalAssessment>;
  updateClinicalAssessment(id: string, assessment: Partial<ClinicalAssessment>): Promise<ClinicalAssessment | undefined>;

  // Ultrasound Analyses
  getUltrasoundAnalysis(id: string): Promise<UltrasoundAnalysis | undefined>;
  createUltrasoundAnalysis(analysis: InsertUltrasoundAnalysis): Promise<UltrasoundAnalysis>;
  updateUltrasoundAnalysis(id: string, analysis: Partial<UltrasoundAnalysis>): Promise<UltrasoundAnalysis | undefined>;

  // Chat Messages
  getChatMessages(sessionId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private clinicalAssessments: Map<string, ClinicalAssessment>;
  private ultrasoundAnalyses: Map<string, UltrasoundAnalysis>;
  private chatMessages: Map<string, ChatMessage>;

  constructor() {
    this.users = new Map();
    this.clinicalAssessments = new Map();
    this.ultrasoundAnalyses = new Map();
    this.chatMessages = new Map();
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Clinical Assessments
  async getClinicalAssessment(id: string): Promise<ClinicalAssessment | undefined> {
    return this.clinicalAssessments.get(id);
  }

  async getRecentAssessments(limit: number = 10): Promise<ClinicalAssessment[]> {
    const assessments = Array.from(this.clinicalAssessments.values());
    return assessments
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      })
      .slice(0, limit);
  }

  async createClinicalAssessment(insertAssessment: InsertClinicalAssessment): Promise<ClinicalAssessment> {
    const id = randomUUID();
    const bmi = insertAssessment.weight / Math.pow(insertAssessment.height / 100, 2);
    const assessment: ClinicalAssessment = {
      ...insertAssessment,
      id,
      bmi: parseFloat(bmi.toFixed(2)),
      hasPcos: null,
      confidence: null,
      createdAt: new Date(),
    };
    this.clinicalAssessments.set(id, assessment);
    return assessment;
  }

  async updateClinicalAssessment(id: string, updates: Partial<ClinicalAssessment>): Promise<ClinicalAssessment | undefined> {
    const existing = this.clinicalAssessments.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...updates };
    this.clinicalAssessments.set(id, updated);
    return updated;
  }

  // Ultrasound Analyses
  async getUltrasoundAnalysis(id: string): Promise<UltrasoundAnalysis | undefined> {
    return this.ultrasoundAnalyses.get(id);
  }

  async createUltrasoundAnalysis(insertAnalysis: InsertUltrasoundAnalysis): Promise<UltrasoundAnalysis> {
    const id = randomUUID();
    const analysis: UltrasoundAnalysis = {
      ...insertAnalysis,
      id,
      processedImagePath: null,
      hasPcos: null,
      confidence: null,
      follicleCount: 0,
      follicles: null,
      createdAt: new Date(),
    };
    this.ultrasoundAnalyses.set(id, analysis);
    return analysis;
  }

  async updateUltrasoundAnalysis(id: string, updates: Partial<UltrasoundAnalysis>): Promise<UltrasoundAnalysis | undefined> {
    const existing = this.ultrasoundAnalyses.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...updates };
    this.ultrasoundAnalyses.set(id, updated);
    return updated;
  }

  // Chat Messages
  async getChatMessages(sessionId: string): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter(msg => msg.sessionId === sessionId)
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeA - timeB;
      });
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const message: ChatMessage = {
      ...insertMessage,
      id,
      createdAt: new Date(),
    };
    this.chatMessages.set(id, message);
    return message;
  }
}

export const storage = new MemStorage();
