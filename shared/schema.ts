import { pgTable, text, serial, integer, boolean, timestamp, jsonb, varchar } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./models/auth";

export * from "./models/auth";

// === TABLE DEFINITIONS ===

export const campaigns = pgTable("campaigns", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  objective: text("objective").notNull(), // e.g., 'OUTCOME_TRAFFIC', 'OUTCOME_SALES'
  status: text("status").notNull().default("PAUSED"), // 'ACTIVE', 'PAUSED', 'ARCHIVED'
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const adSets = pgTable("ad_sets", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").notNull().references(() => campaigns.id),
  name: text("name").notNull(),
  targeting: jsonb("targeting").$type<Record<string, any>>().default({}), // Age, location, interests
  dailyBudget: integer("daily_budget").notNull(), // In cents
  status: text("status").notNull().default("PAUSED"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const ads = pgTable("ads", {
  id: serial("id").primaryKey(),
  adSetId: integer("ad_set_id").notNull().references(() => adSets.id),
  name: text("name").notNull(),
  creativeType: text("creative_type").notNull().default("IMAGE"), // 'IMAGE', 'VIDEO'
  creativeUrl: text("creative_url").notNull(),
  headline: text("headline"),
  primaryText: text("primary_text"),
  status: text("status").notNull().default("PAUSED"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// === RELATIONS ===

export const campaignsRelations = relations(campaigns, ({ many, one }) => ({
  adSets: many(adSets),
  user: one(users, {
    fields: [campaigns.userId],
    references: [users.id],
  }),
}));

export const adSetsRelations = relations(adSets, ({ one, many }) => ({
  campaign: one(campaigns, {
    fields: [adSets.campaignId],
    references: [campaigns.id],
  }),
  ads: many(ads),
}));

export const adsRelations = relations(ads, ({ one }) => ({
  adSet: one(adSets, {
    fields: [ads.adSetId],
    references: [adSets.id],
  }),
}));

// === INSERTS ===

export const insertCampaignSchema = createInsertSchema(campaigns).omit({ 
  id: true, 
  userId: true,
  createdAt: true, 
  updatedAt: true 
});

export const insertAdSetSchema = createInsertSchema(adSets).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
});

export const insertAdSchema = createInsertSchema(ads).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
});

// === EXPLICIT TYPES ===

export type Campaign = typeof campaigns.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;

export type AdSet = typeof adSets.$inferSelect;
export type InsertAdSet = z.infer<typeof insertAdSetSchema>;

export type Ad = typeof ads.$inferSelect;
export type InsertAd = z.infer<typeof insertAdSchema>;
