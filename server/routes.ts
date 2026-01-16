import type { Express } from "express";
import { createServer, type Server } from "http";
import { randomBytes } from "crypto";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { authStorage } from "./replit_integrations/auth/storage";
import { MetaApiService, mapObjectiveToMeta, mapStatusToMeta } from "./services/metaApi";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

async function seedDatabase(userId: string) {
  const existingCampaigns = await storage.getCampaigns(userId);
  if (existingCampaigns.length === 0) {
    const campaign = await storage.createCampaign({
      userId,
      name: "Summer Sale 2025",
      objective: "OUTCOME_SALES",
      status: "ACTIVE"
    });
    
    const adSet = await storage.createAdSet({
      campaignId: campaign.id,
      name: "US - 18-65 - Interests: Shopping",
      dailyBudget: 2000, // $20.00
      status: "ACTIVE",
      targeting: { age_min: 18, age_max: 65, geo_locations: { countries: ['US'] } }
    });

    await storage.createAd({
      adSetId: adSet.id,
      name: "Carousel Ad Variant A",
      creativeType: "IMAGE",
      creativeUrl: "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=800&q=80",
      headline: "Best Deals of the Season",
      primaryText: "Shop now and save up to 50% on selected items.",
      status: "ACTIVE"
    });
    
    console.log("Seeded database for user", userId);
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Auth
  await setupAuth(app);
  registerAuthRoutes(app);

  // Hook into auth flow to seed data for new users
  // We can't easily hook into the passport callback here without modifying replitAuth.ts
  // So we'll add a middleware that checks/seeds on the first dashboard load or campaigns list
  
  // === Campaigns ===
  app.get(api.campaigns.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    // Auto-seed for demo purposes
    await seedDatabase(userId);
    
    const campaigns = await storage.getCampaigns(userId);
    res.json(campaigns);
  });

  app.get(api.campaigns.get.path, isAuthenticated, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const userId = req.user.claims.sub;
    const campaign = await storage.getCampaign(id);
    if (!campaign) {
      return res.status(404).json({ message: "Campaign not found" });
    }
    if (campaign.userId !== userId) {
      return res.status(403).json({ message: "Access denied" });
    }
    res.json(campaign);
  });

  app.post(api.campaigns.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.campaigns.create.input.parse(req.body);
      const userId = req.user.claims.sub;
      // Force the userId to be the authenticated user
      const campaign = await storage.createCampaign({ ...input, userId });
      res.status(201).json(campaign);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  app.patch(api.campaigns.update.path, isAuthenticated, async (req: any, res) => {
      try {
          const id = parseInt(req.params.id);
          const userId = req.user.claims.sub;
          const existingCampaign = await storage.getCampaign(id);
          if (!existingCampaign) return res.status(404).json({message: "Campaign not found"});
          if (existingCampaign.userId !== userId) {
            return res.status(403).json({ message: "Access denied" });
          }
          const input = api.campaigns.update.input.parse(req.body);
          const campaign = await storage.updateCampaign(id, input);
          res.json(campaign);
      } catch (err) {
        if (err instanceof z.ZodError) {
            return res.status(400).json({
              message: err.errors[0].message,
              field: err.errors[0].path.join("."),
            });
        }
        throw err;
      }
  });

  app.delete(api.campaigns.delete.path, isAuthenticated, async (req: any, res) => {
      const id = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      const campaign = await storage.getCampaign(id);
      if (!campaign) return res.status(404).json({message: "Campaign not found"});
      if (campaign.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      await storage.deleteCampaign(id);
      res.status(204).send();
  });


  // === Ad Sets ===
  // Helper to verify campaign ownership
  async function verifyCampaignOwnership(campaignId: number, userId: string) {
    const campaign = await storage.getCampaign(campaignId);
    if (!campaign) return { error: "Campaign not found", status: 404 };
    if (campaign.userId !== userId) return { error: "Access denied", status: 403 };
    return { campaign };
  }

  // Helper to verify ad set ownership via campaign
  async function verifyAdSetOwnership(adSetId: number, userId: string) {
    const adSet = await storage.getAdSet(adSetId);
    if (!adSet) return { error: "Ad Set not found", status: 404 };
    const result = await verifyCampaignOwnership(adSet.campaignId, userId);
    if (result.error) return result;
    return { adSet, campaign: result.campaign };
  }

  app.get(api.adSets.list.path, isAuthenticated, async (req: any, res) => {
    const campaignId = parseInt(req.params.campaignId);
    const userId = req.user.claims.sub;
    const result = await verifyCampaignOwnership(campaignId, userId);
    if (result.error) return res.status(result.status!).json({ message: result.error });
    const adSets = await storage.getAdSets(campaignId);
    res.json(adSets);
  });

  app.get(api.adSets.get.path, isAuthenticated, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const userId = req.user.claims.sub;
    const result = await verifyAdSetOwnership(id, userId);
    if (result.error) return res.status(result.status!).json({ message: result.error });
    res.json(result.adSet);
  });

  app.post(api.adSets.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.adSets.create.input.parse(req.body);
      const userId = req.user.claims.sub;
      const result = await verifyCampaignOwnership(input.campaignId, userId);
      if (result.error) return res.status(result.status!).json({ message: result.error });
      const adSet = await storage.createAdSet(input);
      res.status(201).json(adSet);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  app.patch(api.adSets.update.path, isAuthenticated, async (req: any, res) => {
      try {
          const id = parseInt(req.params.id);
          const userId = req.user.claims.sub;
          const result = await verifyAdSetOwnership(id, userId);
          if (result.error) return res.status(result.status!).json({ message: result.error });
          const input = api.adSets.update.input.parse(req.body);
          const adSet = await storage.updateAdSet(id, input);
          res.json(adSet);
      } catch (err) {
        if (err instanceof z.ZodError) {
            return res.status(400).json({
              message: err.errors[0].message,
              field: err.errors[0].path.join("."),
            });
        }
        throw err;
      }
  });

  app.delete(api.adSets.delete.path, isAuthenticated, async (req: any, res) => {
      const id = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      const result = await verifyAdSetOwnership(id, userId);
      if (result.error) return res.status(result.status!).json({ message: result.error });
      
      // Delete all ads belonging to this ad set first (due to foreign key constraint)
      const ads = await storage.getAds(id);
      for (const ad of ads) {
        await storage.deleteAd(ad.id);
      }
      
      await storage.deleteAdSet(id);
      res.status(204).send();
  });


  // === Ads ===
  // Helper to verify ad ownership via ad set and campaign
  async function verifyAdOwnership(adId: number, userId: string) {
    const ad = await storage.getAd(adId);
    if (!ad) return { error: "Ad not found", status: 404 };
    const result = await verifyAdSetOwnership(ad.adSetId, userId);
    if (result.error) return result;
    return { ad, adSet: result.adSet, campaign: result.campaign };
  }

  app.get(api.ads.list.path, isAuthenticated, async (req: any, res) => {
    const adSetId = parseInt(req.params.adSetId);
    const userId = req.user.claims.sub;
    const result = await verifyAdSetOwnership(adSetId, userId);
    if (result.error) return res.status(result.status!).json({ message: result.error });
    const ads = await storage.getAds(adSetId);
    res.json(ads);
  });

  app.get(api.ads.get.path, isAuthenticated, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const userId = req.user.claims.sub;
    const result = await verifyAdOwnership(id, userId);
    if (result.error) return res.status(result.status!).json({ message: result.error });
    res.json(result.ad);
  });

  app.post(api.ads.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.ads.create.input.parse(req.body);
      const userId = req.user.claims.sub;
      const result = await verifyAdSetOwnership(input.adSetId, userId);
      if (result.error) return res.status(result.status!).json({ message: result.error });
      const ad = await storage.createAd(input);
      res.status(201).json(ad);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  app.patch(api.ads.update.path, isAuthenticated, async (req: any, res) => {
      try {
          const id = parseInt(req.params.id);
          const userId = req.user.claims.sub;
          const result = await verifyAdOwnership(id, userId);
          if (result.error) return res.status(result.status!).json({ message: result.error });
          const input = api.ads.update.input.parse(req.body);
          const ad = await storage.updateAd(id, input);
          res.json(ad);
      } catch (err) {
        if (err instanceof z.ZodError) {
            return res.status(400).json({
              message: err.errors[0].message,
              field: err.errors[0].path.join("."),
            });
        }
        throw err;
      }
  });

  app.delete(api.ads.delete.path, isAuthenticated, async (req: any, res) => {
      const id = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      const result = await verifyAdOwnership(id, userId);
      if (result.error) return res.status(result.status!).json({ message: result.error });
      await storage.deleteAd(id);
      res.status(204).send();
  });


  // === Meta Accounts ===
  app.get(api.metaAccounts.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const accounts = await storage.getMetaAccounts(userId);
    res.json(accounts);
  });

  app.get(api.metaAccounts.get.path, isAuthenticated, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const userId = req.user.claims.sub;
    const account = await storage.getMetaAccount(id);
    if (!account) {
      return res.status(404).json({ message: "Meta account not found" });
    }
    if (account.userId !== userId) {
      return res.status(403).json({ message: "Access denied" });
    }
    res.json(account);
  });

  app.delete(api.metaAccounts.delete.path, isAuthenticated, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const userId = req.user.claims.sub;
    const account = await storage.getMetaAccount(id);
    if (!account) {
      return res.status(404).json({ message: "Meta account not found" });
    }
    if (account.userId !== userId) {
      return res.status(403).json({ message: "Access denied" });
    }
    await storage.deleteMetaAccount(id);
    res.status(204).send();
  });

  // Meta OAuth callback - exchange code for token and save account
  app.get('/api/meta/callback', isAuthenticated, async (req: any, res) => {
    try {
      const { code, state } = req.query;
      if (!code) {
        return res.status(400).json({ message: "Missing authorization code" });
      }

      // Validate OAuth state to prevent CSRF
      const expectedState = req.session.metaOAuthState;
      if (!state || !expectedState || state !== expectedState) {
        console.error('OAuth state mismatch:', { received: state, expected: expectedState });
        return res.redirect('/settings?meta_error=' + encodeURIComponent('Invalid OAuth state. Please try again.'));
      }
      
      // Clear state after validation
      delete req.session.metaOAuthState;

      const userId = req.user.claims.sub;
      const protocol = req.headers['x-forwarded-proto'] || req.protocol;
      const redirectUri = `${protocol}://${req.hostname}/api/meta/callback`;

      const tokenResult = await MetaApiService.exchangeCodeForToken(code as string, redirectUri);
      const longLivedToken = await MetaApiService.getLongLivedToken(tokenResult.access_token);
      const userInfo = await MetaApiService.getUserInfo(longLivedToken.access_token);

      req.session.metaAccessToken = longLivedToken.access_token;
      req.session.metaUserId = userInfo.id;
      req.session.metaTokenExpiresAt = longLivedToken.expires_in 
        ? new Date(Date.now() + longLivedToken.expires_in * 1000) 
        : null;

      res.redirect('/settings?meta_connected=true');
    } catch (error: any) {
      console.error('Meta OAuth callback error:', error);
      res.redirect('/settings?meta_error=' + encodeURIComponent(error.message || 'Failed to connect'));
    }
  });

  // Get Meta login URL
  app.get('/api/meta/login-url', isAuthenticated, async (req: any, res) => {
    const appId = process.env.META_APP_ID;
    if (!appId) {
      return res.status(400).json({ message: "META_APP_ID not configured" });
    }

    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    const redirectUri = `${protocol}://${req.hostname}/api/meta/callback`;
    
    // Generate and store OAuth state for CSRF protection
    const state = randomBytes(32).toString('hex');
    req.session.metaOAuthState = state;
    
    const scopes = [
      'ads_management',
      'ads_read',
      'business_management',
      'public_profile'
    ].join(',');

    const url = `https://www.facebook.com/v21.0/dialog/oauth?client_id=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scopes}&response_type=code&state=${state}`;
    
    res.json({ url });
  });

  // Get available ad accounts after Meta OAuth
  app.get(api.metaAccounts.availableAccounts.path, isAuthenticated, async (req: any, res) => {
    try {
      const accessToken = req.session.metaAccessToken;
      if (!accessToken) {
        return res.status(400).json({ message: "Not connected to Meta. Please connect first." });
      }

      const accounts = await MetaApiService.getAdAccounts(accessToken);
      res.json(accounts);
    } catch (error: any) {
      console.error('Error fetching ad accounts:', error);
      res.status(500).json({ message: error.message || 'Failed to fetch ad accounts' });
    }
  });

  // Connect a specific ad account
  app.post(api.metaAccounts.connect.path, isAuthenticated, async (req: any, res) => {
    try {
      const { adAccountId, adAccountName } = req.body;
      const userId = req.user.claims.sub;
      const accessToken = req.session.metaAccessToken;
      const metaUserId = req.session.metaUserId;
      const sessionTokenExpiresAt = req.session.metaTokenExpiresAt;
      
      // Convert tokenExpiresAt to proper Date object if it exists
      const tokenExpiresAt = sessionTokenExpiresAt 
        ? new Date(sessionTokenExpiresAt) 
        : null;

      if (!accessToken || !metaUserId) {
        return res.status(400).json({ message: "Not connected to Meta. Please connect first." });
      }

      const existing = await storage.getMetaAccountByAdAccountId(userId, adAccountId);
      if (existing) {
        const updated = await storage.updateMetaAccount(existing.id, {
          accessToken,
          tokenExpiresAt,
          isActive: true,
        });
        return res.status(200).json(updated);
      }

      const account = await storage.createMetaAccount({
        userId,
        metaUserId,
        adAccountId,
        adAccountName,
        accessToken,
        tokenExpiresAt,
        isActive: true,
      });

      res.status(201).json(account);
    } catch (error: any) {
      console.error('Error connecting ad account:', error);
      res.status(500).json({ message: error.message || 'Failed to connect ad account' });
    }
  });

  // === Campaign Sync ===
  app.post(api.campaigns.sync.path, isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      const campaign = await storage.getCampaign(id);
      
      if (!campaign) {
        return res.status(404).json({ message: "Campaign not found" });
      }

      // Verify campaign ownership
      if (campaign.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      if (!campaign.metaAccountId) {
        return res.status(400).json({ message: "No Meta account linked to this campaign. Please select a Meta account first." });
      }

      const metaAccount = await storage.getMetaAccount(campaign.metaAccountId);
      if (!metaAccount) {
        return res.status(400).json({ message: "Meta account not found" });
      }

      // Verify Meta account belongs to the same user
      if (metaAccount.userId !== userId) {
        return res.status(403).json({ message: "Access denied to Meta account" });
      }

      const metaApi = new MetaApiService(metaAccount.accessToken, metaAccount.adAccountId);

      if (campaign.metaCampaignId) {
        await metaApi.updateCampaign(campaign.metaCampaignId, {
          name: campaign.name,
          status: mapStatusToMeta(campaign.status),
        });
      } else {
        const result = await metaApi.createCampaign({
          name: campaign.name,
          objective: mapObjectiveToMeta(campaign.objective),
          status: mapStatusToMeta(campaign.status),
          special_ad_categories: [],
          is_adset_budget_sharing_enabled: false,
        });
        
        await storage.updateCampaign(id, {
          metaCampaignId: result.id,
          syncStatus: 'SYNCED',
        } as any);
      }

      const updatedCampaign = await storage.updateCampaign(id, {
        syncStatus: 'SYNCED',
      } as any);

      res.json(updatedCampaign);
    } catch (error: any) {
      console.error('Error syncing campaign:', error);
      
      await storage.updateCampaign(parseInt(req.params.id), {
        syncStatus: 'SYNC_FAILED',
      } as any);
      
      res.status(400).json({ message: error.message || 'Failed to sync campaign to Meta' });
    }
  });

  // === Ad Set Sync ===
  app.post(api.adSets.sync.path, isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      const adSet = await storage.getAdSet(id);
      
      if (!adSet) {
        return res.status(404).json({ message: "Ad Set not found" });
      }

      // Verify ad set ownership through parent campaign
      const campaign = await storage.getCampaign(adSet.campaignId);
      if (!campaign || campaign.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      if (!campaign.metaAccountId) {
        return res.status(400).json({ message: "No Meta account linked to this campaign. Please select a Meta account first." });
      }

      // Campaign must be synced first
      if (!campaign.metaCampaignId) {
        return res.status(400).json({ message: "Campaign must be synced to Meta first." });
      }

      const metaAccount = await storage.getMetaAccount(campaign.metaAccountId);
      if (!metaAccount) {
        return res.status(400).json({ message: "Meta account not found" });
      }

      // Verify Meta account belongs to the same user
      if (metaAccount.userId !== userId) {
        return res.status(403).json({ message: "Access denied to Meta account" });
      }

      const metaApi = new MetaApiService(metaAccount.accessToken, metaAccount.adAccountId);

      // Build targeting object
      const targeting: Record<string, any> = {};
      if (adSet.targetingAgeMin || adSet.targetingAgeMax) {
        targeting.age_min = adSet.targetingAgeMin || 18;
        targeting.age_max = adSet.targetingAgeMax || 65;
      }
      if (adSet.targetingGender) {
        targeting.genders = adSet.targetingGender === 'MALE' ? [1] : adSet.targetingGender === 'FEMALE' ? [2] : [1, 2];
      }
      // Meta API requires at least one location - use ad set locations or default to US
      targeting.geo_locations = {
        countries: adSet.targetingLocations && adSet.targetingLocations.length > 0 
          ? adSet.targetingLocations 
          : ['US'],
      };
      // Meta requires targeting_automation with advantage_audience flag
      targeting.targeting_automation = {
        advantage_audience: 0, // 0 = disabled, 1 = enabled
      };

      // Daily budget is already stored in smallest currency unit (cents for USD, paise for INR)
      // Meta API expects budget in the smallest currency unit of the ad account
      const dailyBudgetSmallestUnit = adSet.dailyBudget || 0;

      if (adSet.metaAdSetId) {
        await metaApi.updateAdSet(adSet.metaAdSetId, {
          name: adSet.name,
          status: mapStatusToMeta(adSet.status),
          daily_budget: dailyBudgetSmallestUnit,
          targeting,
        });
      } else {
        const result = await metaApi.createAdSet({
          name: adSet.name,
          campaign_id: campaign.metaCampaignId,
          daily_budget: dailyBudgetSmallestUnit,
          billing_event: 'IMPRESSIONS',
          optimization_goal: adSet.optimizationGoal || 'LINK_CLICKS',
          bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
          targeting,
          status: mapStatusToMeta(adSet.status),
        });
        
        await storage.updateAdSet(id, {
          metaAdSetId: result.id,
          syncStatus: 'SYNCED',
        } as any);
      }

      const updatedAdSet = await storage.updateAdSet(id, {
        syncStatus: 'SYNCED',
      } as any);

      res.json(updatedAdSet);
    } catch (error: any) {
      console.error('Error syncing ad set:', error);
      
      await storage.updateAdSet(parseInt(req.params.id), {
        syncStatus: 'SYNC_FAILED',
      } as any);
      
      res.status(400).json({ message: error.message || 'Failed to sync ad set to Meta' });
    }
  });

  // === Leads ===
  app.get(api.leads.listByCampaign.path, isAuthenticated, async (req: any, res) => {
    const campaignId = parseInt(req.params.campaignId);
    const userId = req.user.claims.sub;
    
    const campaign = await storage.getCampaign(campaignId);
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    if (campaign.userId !== userId) return res.status(403).json({ message: "Access denied" });
    
    const leads = await storage.getLeadsByCampaign(campaignId);
    res.json(leads);
  });

  app.get(api.leads.listByAdSet.path, isAuthenticated, async (req: any, res) => {
    const adSetId = parseInt(req.params.adSetId);
    const userId = req.user.claims.sub;
    
    const adSet = await storage.getAdSet(adSetId);
    if (!adSet) return res.status(404).json({ message: "Ad set not found" });
    
    const campaign = await storage.getCampaign(adSet.campaignId);
    if (!campaign || campaign.userId !== userId) return res.status(403).json({ message: "Access denied" });
    
    const leads = await storage.getLeadsByAdSet(adSetId);
    res.json(leads);
  });

  app.get(api.leads.get.path, isAuthenticated, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const lead = await storage.getLead(id);
    if (!lead) return res.status(404).json({ message: "Lead not found" });
    res.json(lead);
  });

  app.post(api.leads.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.leads.create.input.parse(req.body);
      const lead = await storage.createLead(input);
      res.status(201).json(lead);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  app.delete(api.leads.delete.path, isAuthenticated, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const lead = await storage.getLead(id);
    if (!lead) return res.status(404).json({ message: "Lead not found" });
    await storage.deleteLead(id);
    res.status(204).send();
  });

  // === AI Generation ===
  app.post(api.ai.generateAudience.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.ai.generateAudience.input.parse(req.body);
      
      const prompt = `You are an expert Facebook/Meta ads targeting specialist. Based on the following product/service description, generate the ideal target audience parameters.

Product/Service: ${input.productDescription}
${input.targetMarket ? `Target Market: ${input.targetMarket}` : ''}
${input.campaignObjective ? `Campaign Objective: ${input.campaignObjective}` : ''}

Respond with a JSON object containing:
- ageMin: minimum age (18-65)
- ageMax: maximum age (18-65)
- gender: "ALL", "MALE", or "FEMALE"
- locations: array of 2-letter country codes (e.g., ["US", "CA", "GB"])
- interests: array of 5-10 interest keywords that would work well for Facebook targeting
- summary: a brief explanation of why this audience would be effective

Respond only with valid JSON, no additional text.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        max_tokens: 1000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return res.status(500).json({ message: "No content returned from AI" });
      }

      const audienceData = JSON.parse(content);
      res.json(audienceData);
    } catch (err: any) {
      console.error("Error generating audience:", err);
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      const errorMessage = err?.error?.message || err?.message || "Failed to generate audience";
      res.status(500).json({ message: errorMessage });
    }
  });

  app.post(api.ai.generateAdCopy.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.ai.generateAdCopy.input.parse(req.body);
      
      const prompt = `You are an expert Facebook/Meta ads copywriter. Create compelling ad copy for the following:

Product/Service: ${input.productDescription}
${input.targetAudience ? `Target Audience: ${input.targetAudience}` : ''}
${input.tone ? `Tone: ${input.tone}` : 'Tone: Professional and engaging'}
${input.callToAction ? `Preferred Call to Action: ${input.callToAction}` : ''}

Respond with a JSON object containing:
- headline: a compelling headline (max 40 characters)
- primaryText: the main ad copy (max 125 characters for best engagement)
- callToAction: one of "LEARN_MORE", "SHOP_NOW", "SIGN_UP", "CONTACT_US", "GET_OFFER", "DOWNLOAD"
- variations: array of 2 alternative versions, each with headline and primaryText

Respond only with valid JSON, no additional text.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        max_tokens: 1000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return res.status(500).json({ message: "No content returned from AI" });
      }

      const adCopyData = JSON.parse(content);
      res.json(adCopyData);
    } catch (err: any) {
      console.error("Error generating ad copy:", err);
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      const errorMessage = err?.error?.message || err?.message || "Failed to generate ad copy";
      res.status(500).json({ message: errorMessage });
    }
  });

  return httpServer;
}
