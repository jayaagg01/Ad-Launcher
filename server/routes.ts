import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { authStorage } from "./replit_integrations/auth/storage";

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

  app.get(api.campaigns.get.path, isAuthenticated, async (req, res) => {
    const id = parseInt(req.params.id);
    const campaign = await storage.getCampaign(id);
    if (!campaign) {
      return res.status(404).json({ message: "Campaign not found" });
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

  app.patch(api.campaigns.update.path, isAuthenticated, async (req, res) => {
      try {
          const id = parseInt(req.params.id);
          const input = api.campaigns.update.input.parse(req.body);
          const campaign = await storage.updateCampaign(id, input);
          if (!campaign) return res.status(404).json({message: "Campaign not found"});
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

  app.delete(api.campaigns.delete.path, isAuthenticated, async (req, res) => {
      const id = parseInt(req.params.id);
      await storage.deleteCampaign(id);
      res.status(204).send();
  });


  // === Ad Sets ===
  app.get(api.adSets.list.path, isAuthenticated, async (req, res) => {
    const campaignId = parseInt(req.params.campaignId);
    const adSets = await storage.getAdSets(campaignId);
    res.json(adSets);
  });

  app.get(api.adSets.get.path, isAuthenticated, async (req, res) => {
    const id = parseInt(req.params.id);
    const adSet = await storage.getAdSet(id);
    if (!adSet) {
      return res.status(404).json({ message: "Ad Set not found" });
    }
    res.json(adSet);
  });

  app.post(api.adSets.create.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.adSets.create.input.parse(req.body);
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

  app.patch(api.adSets.update.path, isAuthenticated, async (req, res) => {
      try {
          const id = parseInt(req.params.id);
          const input = api.adSets.update.input.parse(req.body);
          const adSet = await storage.updateAdSet(id, input);
          if (!adSet) return res.status(404).json({message: "Ad Set not found"});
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

  app.delete(api.adSets.delete.path, isAuthenticated, async (req, res) => {
      const id = parseInt(req.params.id);
      await storage.deleteAdSet(id);
      res.status(204).send();
  });


  // === Ads ===
  app.get(api.ads.list.path, isAuthenticated, async (req, res) => {
    const adSetId = parseInt(req.params.adSetId);
    const ads = await storage.getAds(adSetId);
    res.json(ads);
  });

  app.get(api.ads.get.path, isAuthenticated, async (req, res) => {
    const id = parseInt(req.params.id);
    const ad = await storage.getAd(id);
    if (!ad) {
      return res.status(404).json({ message: "Ad not found" });
    }
    res.json(ad);
  });

  app.post(api.ads.create.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.ads.create.input.parse(req.body);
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

    app.patch(api.ads.update.path, isAuthenticated, async (req, res) => {
      try {
          const id = parseInt(req.params.id);
          const input = api.ads.update.input.parse(req.body);
          const ad = await storage.updateAd(id, input);
          if (!ad) return res.status(404).json({message: "Ad not found"});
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

  app.delete(api.ads.delete.path, isAuthenticated, async (req, res) => {
      const id = parseInt(req.params.id);
      await storage.deleteAd(id);
      res.status(204).send();
  });


  return httpServer;
}
