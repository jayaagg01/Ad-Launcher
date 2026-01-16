import { useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

interface AudienceInput {
  productDescription: string;
  targetMarket?: string;
  campaignObjective?: string;
}

interface AudienceResult {
  ageMin: number;
  ageMax: number;
  gender: string;
  locations: string[];
  interests: string[];
  summary: string;
}

interface AdCopyInput {
  productDescription: string;
  targetAudience?: string;
  tone?: string;
  callToAction?: string;
}

interface AdCopyResult {
  headline: string;
  primaryText: string;
  callToAction: string;
  variations?: Array<{
    headline: string;
    primaryText: string;
  }>;
}

export function useGenerateAudience() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (input: AudienceInput): Promise<AudienceResult> => {
      const res = await fetch(api.ai.generateAudience.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to generate audience");
      }
      return res.json();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate audience",
        variant: "destructive",
      });
    },
  });
}

export function useGenerateAdCopy() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (input: AdCopyInput): Promise<AdCopyResult> => {
      const res = await fetch(api.ai.generateAdCopy.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to generate ad copy");
      }
      return res.json();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate ad copy",
        variant: "destructive",
      });
    },
  });
}
