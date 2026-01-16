import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useSyncCampaign() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (campaignId: number) => {
      const url = buildUrl(api.campaigns.sync.path, { id: campaignId });
      const res = await fetch(url, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || "Failed to sync campaign");
      }
      return res.json();
    },
    onSuccess: (_, campaignId) => {
      queryClient.invalidateQueries({ queryKey: [api.campaigns.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.campaigns.get.path, campaignId] });
      toast({ 
        title: "Synced", 
        description: "Campaign synced to Meta successfully" 
      });
    },
    onError: (error) => {
      toast({ 
        title: "Sync Failed", 
        description: error instanceof Error ? error.message : "Failed to sync campaign",
        variant: "destructive"
      });
    },
  });
}
