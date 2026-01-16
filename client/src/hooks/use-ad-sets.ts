import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertAdSet } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useAdSets(campaignId: number) {
  return useQuery({
    queryKey: [api.adSets.list.path, campaignId],
    queryFn: async () => {
      const url = buildUrl(api.adSets.list.path, { campaignId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch ad sets");
      return api.adSets.list.responses[200].parse(await res.json());
    },
    enabled: !!campaignId && !isNaN(campaignId),
  });
}

export function useAdSet(id: number) {
  return useQuery({
    queryKey: [api.adSets.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.adSets.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch ad set");
      return api.adSets.get.responses[200].parse(await res.json());
    },
    enabled: !!id && !isNaN(id),
  });
}

export function useCreateAdSet() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertAdSet) => {
      const res = await fetch(api.adSets.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create ad set");
      return api.adSets.create.responses[201].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.adSets.list.path, data.campaignId] });
      toast({ title: "Success", description: "Ad Set created successfully" });
    },
  });
}

export function useUpdateAdSet() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & Partial<InsertAdSet>) => {
      const url = buildUrl(api.adSets.update.path, { id });
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update ad set");
      return api.adSets.update.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.adSets.list.path, data.campaignId] });
      queryClient.invalidateQueries({ queryKey: [api.adSets.get.path, data.id] });
      toast({ title: "Success", description: "Ad Set updated" });
    },
  });
}

export function useDeleteAdSet() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, campaignId }: { id: number, campaignId: number }) => {
      const url = buildUrl(api.adSets.delete.path, { id });
      const res = await fetch(url, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed to delete ad set");
      return campaignId;
    },
    onSuccess: (campaignId) => {
      queryClient.invalidateQueries({ queryKey: [api.adSets.list.path, campaignId] });
      toast({ title: "Deleted", description: "Ad Set removed successfully" });
    },
  });
}
