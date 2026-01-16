import { pgTable, text, serial, integer, boolean, timestamp, jsonb, varchar } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./models/auth";

export * from "./models/auth";

// === TABLE DEFINITIONS ===

// Meta Ad Accounts - stores connected Facebook/Meta ad accounts per user
export const metaAccounts = pgTable("meta_accounts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  metaUserId: text("meta_user_id").notNull(), // Facebook user ID
  adAccountId: text("ad_account_id").notNull(), // act_xxxxx format
  adAccountName: text("ad_account_name").notNull(),
  accessToken: text("access_token").notNull(), // Encrypted long-lived token
  tokenExpiresAt: timestamp("token_expires_at"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const campaigns = pgTable("campaigns", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  metaAccountId: integer("meta_account_id").references(() => metaAccounts.id), // Which Meta account to sync to
  metaCampaignId: text("meta_campaign_id"), // Meta's campaign ID after sync
  name: text("name").notNull(),
  objective: text("objective").notNull(), // e.g., 'OUTCOME_TRAFFIC', 'OUTCOME_SALES'
  status: text("status").notNull().default("PAUSED"), // 'ACTIVE', 'PAUSED', 'ARCHIVED'
  currency: text("currency").notNull().default("USD"), // 'USD', 'INR'
  syncStatus: text("sync_status").default("NOT_SYNCED"), // 'NOT_SYNCED', 'SYNCED', 'SYNC_FAILED'
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const adSets = pgTable("ad_sets", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").notNull().references(() => campaigns.id),
  metaAdSetId: text("meta_ad_set_id"), // Meta's ad set ID after sync
  name: text("name").notNull(),
  targeting: jsonb("targeting").$type<Record<string, any>>().default({}), // Age, location, interests
  targetingAgeMin: integer("targeting_age_min").default(18),
  targetingAgeMax: integer("targeting_age_max").default(65),
  targetingGender: text("targeting_gender").default("ALL"), // 'MALE', 'FEMALE', 'ALL'
  targetingLocations: text("targeting_locations").array().default([]), // Country codes
  targetingInterests: text("targeting_interests").array().default([]), // Interest keywords
  optimizationGoal: text("optimization_goal").default("LINK_CLICKS"), // 'LINK_CLICKS', 'IMPRESSIONS', 'CONVERSIONS'
  dailyBudget: integer("daily_budget").notNull(), // In smallest currency unit (cents/paise)
  status: text("status").notNull().default("PAUSED"),
  syncStatus: text("sync_status").default("NOT_SYNCED"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const ads = pgTable("ads", {
  id: serial("id").primaryKey(),
  adSetId: integer("ad_set_id").notNull().references(() => adSets.id),
  metaAdId: text("meta_ad_id"), // Meta's ad ID after sync
  name: text("name").notNull(),
  creativeType: text("creative_type").notNull().default("IMAGE"), // 'IMAGE', 'VIDEO'
  creativeUrl: text("creative_url").notNull(),
  headline: text("headline"),
  primaryText: text("primary_text"),
  callToAction: text("call_to_action").default("LEARN_MORE"),
  destinationUrl: text("destination_url"),
  status: text("status").notNull().default("PAUSED"),
  syncStatus: text("sync_status").default("NOT_SYNCED"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Leads and Conversions tracking
export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").references(() => campaigns.id),
  adSetId: integer("ad_set_id").references(() => adSets.id),
  adId: integer("ad_id").references(() => ads.id),
  type: text("type").notNull().default("LEAD"), // 'LEAD', 'CONVERSION', 'PURCHASE'
  name: text("name"),
  email: text("email"),
  phone: text("phone"),
  value: integer("value"), // Revenue value in smallest currency unit
  currency: text("currency").default("USD"),
  source: text("source"), // 'META', 'MANUAL', 'WEBHOOK'
  externalId: text("external_id"), // ID from Meta or other sources
  metadata: jsonb("metadata").$type<Record<string, any>>().default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===

export const metaAccountsRelations = relations(metaAccounts, ({ one, many }) => ({
  user: one(users, {
    fields: [metaAccounts.userId],
    references: [users.id],
  }),
  campaigns: many(campaigns),
}));

export const campaignsRelations = relations(campaigns, ({ many, one }) => ({
  adSets: many(adSets),
  user: one(users, {
    fields: [campaigns.userId],
    references: [users.id],
  }),
  metaAccount: one(metaAccounts, {
    fields: [campaigns.metaAccountId],
    references: [metaAccounts.id],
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

export const insertMetaAccountSchema = createInsertSchema(metaAccounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCampaignSchema = createInsertSchema(campaigns).omit({ 
  id: true, 
  userId: true,
  createdAt: true, 
  updatedAt: true,
  lastSyncAt: true,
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

export const insertLeadSchema = createInsertSchema(leads).omit({ 
  id: true, 
  createdAt: true,
});

// === EXPLICIT TYPES ===

export type MetaAccount = typeof metaAccounts.$inferSelect;
export type InsertMetaAccount = z.infer<typeof insertMetaAccountSchema>;

export type Campaign = typeof campaigns.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;

export type AdSet = typeof adSets.$inferSelect;
export type InsertAdSet = z.infer<typeof insertAdSetSchema>;

export type Ad = typeof ads.$inferSelect;
export type InsertAd = z.infer<typeof insertAdSchema>;

export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;
