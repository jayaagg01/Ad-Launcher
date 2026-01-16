import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";
import { 
    campaigns, adSets, ads, metaAccounts, leads,
    type Campaign, type InsertCampaign,
    type AdSet, type InsertAdSet,
    type Ad, type InsertAd,
    type MetaAccount, type InsertMetaAccount,
    type Lead, type InsertLead
} from "@shared/schema";
import { authStorage, type IAuthStorage } from "./replit_integrations/auth/storage";

export interface IStorage extends IAuthStorage {
    // Meta Accounts
    getMetaAccounts(userId: string): Promise<MetaAccount[]>;
    getMetaAccount(id: number): Promise<MetaAccount | undefined>;
    getMetaAccountByAdAccountId(userId: string, adAccountId: string): Promise<MetaAccount | undefined>;
    createMetaAccount(account: InsertMetaAccount): Promise<MetaAccount>;
    updateMetaAccount(id: number, updates: Partial<InsertMetaAccount>): Promise<MetaAccount | undefined>;
    deleteMetaAccount(id: number): Promise<void>;

    // Campaigns
    getCampaigns(userId: string): Promise<Campaign[]>;
    getCampaign(id: number): Promise<Campaign | undefined>;
    createCampaign(campaign: InsertCampaign): Promise<Campaign>;
    updateCampaign(id: number, campaign: Partial<InsertCampaign>): Promise<Campaign | undefined>;
    deleteCampaign(id: number): Promise<void>;

    // Ad Sets
    getAdSets(campaignId: number): Promise<AdSet[]>;
    getAdSet(id: number): Promise<AdSet | undefined>;
    createAdSet(adSet: InsertAdSet): Promise<AdSet>;
    updateAdSet(id: number, adSet: Partial<InsertAdSet>): Promise<AdSet | undefined>;
    deleteAdSet(id: number): Promise<void>;

    // Ads
    getAds(adSetId: number): Promise<Ad[]>;
    getAd(id: number): Promise<Ad | undefined>;
    createAd(ad: InsertAd): Promise<Ad>;
    updateAd(id: number, ad: Partial<InsertAd>): Promise<Ad | undefined>;
    deleteAd(id: number): Promise<void>;

    // Leads
    getLeadsByCampaign(campaignId: number): Promise<Lead[]>;
    getLeadsByAdSet(adSetId: number): Promise<Lead[]>;
    getLeadsByAd(adId: number): Promise<Lead[]>;
    getLead(id: number): Promise<Lead | undefined>;
    createLead(lead: InsertLead): Promise<Lead>;
    deleteLead(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
    // Auth methods delegation
    getUser = authStorage.getUser.bind(authStorage);
    upsertUser = authStorage.upsertUser.bind(authStorage);

    // Meta Accounts
    async getMetaAccounts(userId: string): Promise<MetaAccount[]> {
        return await db.select().from(metaAccounts).where(eq(metaAccounts.userId, userId));
    }

    async getMetaAccount(id: number): Promise<MetaAccount | undefined> {
        const [account] = await db.select().from(metaAccounts).where(eq(metaAccounts.id, id));
        return account;
    }

    async getMetaAccountByAdAccountId(userId: string, adAccountId: string): Promise<MetaAccount | undefined> {
        const [account] = await db.select().from(metaAccounts)
            .where(and(eq(metaAccounts.userId, userId), eq(metaAccounts.adAccountId, adAccountId)));
        return account;
    }

    async createMetaAccount(account: InsertMetaAccount): Promise<MetaAccount> {
        const [newAccount] = await db.insert(metaAccounts).values(account).returning();
        return newAccount;
    }

    async updateMetaAccount(id: number, updates: Partial<InsertMetaAccount>): Promise<MetaAccount | undefined> {
        const [updated] = await db.update(metaAccounts).set(updates).where(eq(metaAccounts.id, id)).returning();
        return updated;
    }

    async deleteMetaAccount(id: number): Promise<void> {
        await db.delete(metaAccounts).where(eq(metaAccounts.id, id));
    }

    // Campaigns
    async getCampaigns(userId: string): Promise<Campaign[]> {
        return await db.select().from(campaigns).where(eq(campaigns.userId, userId));
    }

    async getCampaign(id: number): Promise<Campaign | undefined> {
        const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, id));
        return campaign;
    }

    async createCampaign(campaign: InsertCampaign): Promise<Campaign> {
        const [newCampaign] = await db.insert(campaigns).values(campaign).returning();
        return newCampaign;
    }

    async updateCampaign(id: number, updates: Partial<InsertCampaign>): Promise<Campaign | undefined> {
        const [updated] = await db.update(campaigns).set(updates).where(eq(campaigns.id, id)).returning();
        return updated;
    }

    async deleteCampaign(id: number): Promise<void> {
        await db.delete(campaigns).where(eq(campaigns.id, id));
    }

    // Ad Sets
    async getAdSets(campaignId: number): Promise<AdSet[]> {
        return await db.select().from(adSets).where(eq(adSets.campaignId, campaignId));
    }

    async getAdSet(id: number): Promise<AdSet | undefined> {
        const [adSet] = await db.select().from(adSets).where(eq(adSets.id, id));
        return adSet;
    }

    async createAdSet(adSet: InsertAdSet): Promise<AdSet> {
        const [newAdSet] = await db.insert(adSets).values(adSet).returning();
        return newAdSet;
    }

    async updateAdSet(id: number, updates: Partial<InsertAdSet>): Promise<AdSet | undefined> {
        const [updated] = await db.update(adSets).set(updates).where(eq(adSets.id, id)).returning();
        return updated;
    }

    async deleteAdSet(id: number): Promise<void> {
        await db.delete(adSets).where(eq(adSets.id, id));
    }

    // Ads
    async getAds(adSetId: number): Promise<Ad[]> {
        return await db.select().from(ads).where(eq(ads.adSetId, adSetId));
    }

    async getAd(id: number): Promise<Ad | undefined> {
        const [ad] = await db.select().from(ads).where(eq(ads.id, id));
        return ad;
    }

    async createAd(ad: InsertAd): Promise<Ad> {
        const [newAd] = await db.insert(ads).values(ad).returning();
        return newAd;
    }

    async updateAd(id: number, updates: Partial<InsertAd>): Promise<Ad | undefined> {
        const [updated] = await db.update(ads).set(updates).where(eq(ads.id, id)).returning();
        return updated;
    }

    async deleteAd(id: number): Promise<void> {
        await db.delete(ads).where(eq(ads.id, id));
    }

    // Leads
    async getLeadsByCampaign(campaignId: number): Promise<Lead[]> {
        return await db.select().from(leads)
            .where(eq(leads.campaignId, campaignId))
            .orderBy(desc(leads.createdAt));
    }

    async getLeadsByAdSet(adSetId: number): Promise<Lead[]> {
        return await db.select().from(leads)
            .where(eq(leads.adSetId, adSetId))
            .orderBy(desc(leads.createdAt));
    }

    async getLeadsByAd(adId: number): Promise<Lead[]> {
        return await db.select().from(leads)
            .where(eq(leads.adId, adId))
            .orderBy(desc(leads.createdAt));
    }

    async getLead(id: number): Promise<Lead | undefined> {
        const [lead] = await db.select().from(leads).where(eq(leads.id, id));
        return lead;
    }

    async createLead(lead: InsertLead): Promise<Lead> {
        const [newLead] = await db.insert(leads).values(lead).returning();
        return newLead;
    }

    async deleteLead(id: number): Promise<void> {
        await db.delete(leads).where(eq(leads.id, id));
    }
}

export const storage = new DatabaseStorage();
