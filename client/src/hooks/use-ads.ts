import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertAd } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useAds(adSetId: number) {
  return useQuery({
    queryKey: [api.ads.list.path, adSetId],
    queryFn: async () => {
      const url = buildUrl(api.ads.list.path, { adSetId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch ads");
      return api.ads.list.responses[200].parse(await res.json());
    },
    enabled: !!adSetId && !isNaN(adSetId),
  });
}

export function useCreateAd() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertAd) => {
      const res = await fetch(api.ads.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create ad");
      return api.ads.create.responses[201].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.ads.list.path, data.adSetId] });
      toast({ title: "Success", description: "Ad created successfully" });
    },
  });
}

export function useUpdateAd() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & Partial<InsertAd>) => {
      const url = buildUrl(api.ads.update.path, { id });
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update ad");
      return api.ads.update.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.ads.list.path, data.adSetId] });
      toast({ title: "Success", description: "Ad updated" });
    },
  });
}

export function useDeleteAd() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, adSetId }: { id: number, adSetId: number }) => {
      const url = buildUrl(api.ads.delete.path, { id });
      const res = await fetch(url, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed to delete ad");
      return adSetId;
    },
    onSuccess: (adSetId) => {
      queryClient.invalidateQueries({ queryKey: [api.ads.list.path, adSetId] });
      toast({ title: "Deleted", description: "Ad removed successfully" });
    },
  });
}
