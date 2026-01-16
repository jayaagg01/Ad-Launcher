import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useMetaAccounts() {
  return useQuery({
    queryKey: [api.metaAccounts.list.path],
    queryFn: async () => {
      const res = await fetch(api.metaAccounts.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch Meta accounts");
      return api.metaAccounts.list.responses[200].parse(await res.json());
    },
  });
}

export function useMetaAccount(id: number) {
  return useQuery({
    queryKey: [api.metaAccounts.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.metaAccounts.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch Meta account");
      return api.metaAccounts.get.responses[200].parse(await res.json());
    },
    enabled: !!id && !isNaN(id),
  });
}

export function useDeleteMetaAccount() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.metaAccounts.delete.path, { id });
      const res = await fetch(url, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed to disconnect Meta account");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.metaAccounts.list.path] });
      toast({ title: "Disconnected", description: "Meta account removed successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "Failed to disconnect",
        variant: "destructive"
      });
    },
  });
}

export function useMetaLoginUrl() {
  return useQuery({
    queryKey: ["/api/meta/login-url"],
    queryFn: async () => {
      const res = await fetch("/api/meta/login-url", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to get login URL");
      return res.json() as Promise<{ url: string }>;
    },
    enabled: false,
  });
}

export function useAvailableAdAccounts() {
  return useQuery({
    queryKey: [api.metaAccounts.availableAccounts.path],
    queryFn: async () => {
      const res = await fetch(api.metaAccounts.availableAccounts.path, { credentials: "include" });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || "Failed to fetch available ad accounts");
      }
      return res.json() as Promise<Array<{ id: string; name: string; account_id: string; currency?: string }>>;
    },
    enabled: false,
    retry: false,
  });
}

export function useConnectAdAccount() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: { adAccountId: string; adAccountName: string }) => {
      const res = await fetch(api.metaAccounts.connect.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || "Failed to connect ad account");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.metaAccounts.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.metaAccounts.availableAccounts.path] });
      toast({ title: "Connected", description: "Ad account connected successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "Failed to connect",
        variant: "destructive"
      });
    },
  });
}
