import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertLead, type Lead } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useLeadsByCampaign(campaignId: number) {
  return useQuery({
    queryKey: [api.leads.listByCampaign.path, campaignId],
    queryFn: async () => {
      const url = buildUrl(api.leads.listByCampaign.path, { campaignId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch leads");
      return res.json() as Promise<Lead[]>;
    },
    enabled: !!campaignId && !isNaN(campaignId),
  });
}

export function useLeadsByAdSet(adSetId: number) {
  return useQuery({
    queryKey: [api.leads.listByAdSet.path, adSetId],
    queryFn: async () => {
      const url = buildUrl(api.leads.listByAdSet.path, { adSetId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch leads");
      return res.json() as Promise<Lead[]>;
    },
    enabled: !!adSetId && !isNaN(adSetId),
  });
}

export function useCreateLead() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertLead) => {
      const res = await fetch(api.leads.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to create lead");
      }
      return res.json() as Promise<Lead>;
    },
    onSuccess: (lead) => {
      if (lead.campaignId) {
        queryClient.invalidateQueries({ queryKey: [api.leads.listByCampaign.path, lead.campaignId] });
      }
      if (lead.adSetId) {
        queryClient.invalidateQueries({ queryKey: [api.leads.listByAdSet.path, lead.adSetId] });
      }
      toast({ title: "Success", description: "Lead added successfully" });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create lead",
        variant: "destructive",
      });
    },
  });
}

export function useDeleteLead() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.leads.delete.path, { id });
      const res = await fetch(url, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed to delete lead");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.leads.listByCampaign.path] });
      queryClient.invalidateQueries({ queryKey: [api.leads.listByAdSet.path] });
      toast({ title: "Deleted", description: "Lead removed successfully" });
    },
  });
}
