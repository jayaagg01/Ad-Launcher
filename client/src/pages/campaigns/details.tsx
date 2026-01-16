import { Link, useRoute } from "wouter";
import { useCampaign, useUpdateCampaign } from "@/hooks/use-campaigns";
import { useAdSets, useCreateAdSet, useUpdateAdSet, useDeleteAdSet } from "@/hooks/use-ad-sets";
import { useMetaAccounts } from "@/hooks/use-meta-accounts";
import { useSyncCampaign, useSyncAdSet } from "@/hooks/use-sync";
import { useGenerateAudience } from "@/hooks/use-ai";
import { useLeadsByCampaign, useCreateLead, useDeleteLead } from "@/hooks/use-leads";
import DashboardLayout from "@/components/layout";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, ArrowLeft, Plus, MoreHorizontal, Edit2, Trash2, Play, Pause, RefreshCw, CheckCircle2, AlertCircle, Cloud, Sparkles, Users, MapPin, Target, DollarSign, Phone, Mail, User } from "lucide-react";
import { SiFacebook } from "react-icons/si";
import { formatCurrency, getCurrencyLabel, getCurrencySymbol } from "@/lib/currency";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertAdSetSchema, type InsertAdSet } from "@shared/routes";
import { useState } from "react";
import { format } from "date-fns";

export default function CampaignDetails() {
  const [match, params] = useRoute("/campaigns/:id");
  const campaignId = parseInt(params?.id || "0");
  
  const { data: campaign, isLoading: campaignLoading } = useCampaign(campaignId);
  const { data: adSets, isLoading: adSetsLoading } = useAdSets(campaignId);
  const { data: leads, isLoading: leadsLoading } = useLeadsByCampaign(campaignId);
  const { data: metaAccounts } = useMetaAccounts();
  const updateCampaignMutation = useUpdateCampaign();
  const syncMutation = useSyncCampaign();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isLeadDialogOpen, setIsLeadDialogOpen] = useState(false);

  const handleMetaAccountChange = (accountId: string) => {
    updateCampaignMutation.mutate({ 
      id: campaignId, 
      metaAccountId: accountId === "none" ? undefined : parseInt(accountId)
    } as any);
  };

  const handleSync = () => {
    syncMutation.mutate(campaignId);
  };

  const selectedMetaAccount = metaAccounts?.find(a => a.id === campaign?.metaAccountId);
  const syncStatusBadge = () => {
    if (!campaign) return null;
    switch (campaign.syncStatus) {
      case 'SYNCED':
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Synced
          </Badge>
        );
      case 'SYNC_FAILED':
        return (
          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
            <AlertCircle className="w-3 h-3 mr-1" />
            Sync Failed
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200">
            <Cloud className="w-3 h-3 mr-1" />
            Not Synced
          </Badge>
        );
    }
  };

  if (campaignLoading) {
    return (
      <DashboardLayout>
        <div className="h-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
      </DashboardLayout>
    );
  }

  if (!campaign) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <h2 className="text-2xl font-bold">Campaign Not Found</h2>
          <Button asChild className="mt-4">
            <Link href="/campaigns">Back to Campaigns</Link>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Breadcrumbs & Header */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Link href="/campaigns" className="hover:text-blue-600 transition-colors">Campaigns</Link>
            <span>/</span>
            <span className="text-slate-900 font-medium">{campaign.name}</span>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <Link href="/campaigns">
                  <Button variant="ghost" size="icon" className="h-8 w-8 -ml-2 text-slate-400">
                    <ArrowLeft className="w-5 h-5" />
                  </Button>
                </Link>
                <h1 className="text-3xl font-display font-bold text-slate-900">{campaign.name}</h1>
                <StatusBadge status={campaign.status} />
              </div>
              <p className="text-slate-500 mt-1 ml-9">Objective: {campaign.objective}</p>
            </div>
            <CreateAdSetDialog 
              campaignId={campaign.id}
              currency={campaign.currency}
              open={isCreateOpen} 
              onOpenChange={setIsCreateOpen} 
            />
          </div>
        </div>

        {/* Meta Sync Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <SiFacebook className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">Meta Ads Sync</h3>
                <p className="text-sm text-slate-500">
                  {selectedMetaAccount 
                    ? `Connected to: ${selectedMetaAccount.adAccountName}` 
                    : "Select a Meta account to sync this campaign"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {syncStatusBadge()}
              <Select 
                value={campaign?.metaAccountId?.toString() || "none"} 
                onValueChange={handleMetaAccountChange}
              >
                <SelectTrigger className="w-[200px]" data-testid="select-meta-account">
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No account</SelectItem>
                  {metaAccounts?.map((account) => (
                    <SelectItem key={account.id} value={account.id.toString()}>
                      {account.adAccountName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={handleSync}
                disabled={!campaign?.metaAccountId || syncMutation.isPending}
                className="bg-blue-600"
                data-testid="button-sync-meta"
              >
                {syncMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-2" />
                )}
                Sync to Meta
              </Button>
            </div>
          </div>
          {!metaAccounts?.length && (
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
              No Meta accounts connected. <Link href="/settings" className="underline font-medium">Connect an account</Link> in Settings first.
            </div>
          )}
        </div>

        {/* Stats Cards (Mock) */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm">
            <p className="text-sm font-medium text-slate-500 mb-1">Total Ad Sets</p>
            <p className="text-2xl font-bold text-slate-900">{adSets?.length || 0}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm">
            <p className="text-sm font-medium text-slate-500 mb-1">Total Budget</p>
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(adSets?.reduce((acc, curr) => acc + curr.dailyBudget, 0) || 0, campaign.currency)}/day
            </p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm">
            <p className="text-sm font-medium text-slate-500 mb-1">Reach (Est)</p>
            <p className="text-2xl font-bold text-slate-900">12.5k</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm">
            <p className="text-sm font-medium text-slate-500 mb-1">Spend</p>
            <p className="text-2xl font-bold text-slate-900">{formatCurrency(24500, campaign.currency)}</p>
          </div>
        </div>

        {/* Ad Sets List */}
        <div>
          <h2 className="text-xl font-semibold mb-4 text-slate-900">Ad Sets</h2>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Ad Set Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Budget</TableHead>
                  <TableHead>Targeting</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {adSetsLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500" />
                    </TableCell>
                  </TableRow>
                ) : adSets?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-slate-500">
                      No ad sets found. Create one to define your audience.
                    </TableCell>
                  </TableRow>
                ) : (
                  adSets?.map((adSet) => (
                    <AdSetRow key={adSet.id} adSet={adSet} campaignId={campaign.id} currency={campaign.currency} />
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Leads & Conversions Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-900">Leads & Conversions</h2>
            <CreateLeadDialog 
              campaignId={campaign.id}
              currency={campaign.currency}
              open={isLeadDialogOpen}
              onOpenChange={setIsLeadDialogOpen}
            />
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leadsLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500" />
                    </TableCell>
                  </TableRow>
                ) : leads?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                      No leads or conversions tracked yet. Add one to start tracking results.
                    </TableCell>
                  </TableRow>
                ) : (
                  leads?.map((lead) => (
                    <LeadRow key={lead.id} lead={lead} />
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function AdSetRow({ adSet, campaignId, currency }: { adSet: any, campaignId: number, currency: string }) {
  const updateMutation = useUpdateAdSet();
  const deleteMutation = useDeleteAdSet();
  const syncMutation = useSyncAdSet();

  const toggleStatus = () => {
    const newStatus = adSet.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    updateMutation.mutate({ id: adSet.id, status: newStatus });
  };

  const handleSync = () => {
    syncMutation.mutate({ adSetId: adSet.id, campaignId });
  };

  const syncStatusBadge = () => {
    switch (adSet.syncStatus) {
      case 'SYNCED':
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Synced
          </Badge>
        );
      case 'SYNC_FAILED':
        return (
          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
            <AlertCircle className="w-3 h-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200">
            <Cloud className="w-3 h-3 mr-1" />
            Not Synced
          </Badge>
        );
    }
  };

  return (
    <TableRow className="group hover:bg-slate-50 transition-colors">
      <TableCell className="font-medium">
        <div className="flex items-center gap-2">
          <Link href={`/ad-sets/${adSet.id}`} className="text-slate-900 hover:text-blue-600 transition-colors">
            {adSet.name}
          </Link>
          {syncStatusBadge()}
        </div>
      </TableCell>
      <TableCell>
        <StatusBadge status={adSet.status} />
      </TableCell>
      <TableCell className="text-slate-600">{formatCurrency(adSet.dailyBudget, currency)}/day</TableCell>
      <TableCell className="text-slate-500 text-sm max-w-[200px] truncate">
        {JSON.stringify(adSet.targeting)}
      </TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleSync}
            disabled={syncMutation.isPending}
            data-testid={`button-sync-adset-${adSet.id}`}
          >
            {syncMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            <span className="ml-1">Sync</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onClick={toggleStatus}>
                {adSet.status === 'ACTIVE' ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
                {adSet.status === 'ACTIVE' ? 'Pause' : 'Activate'}
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/ad-sets/${adSet.id}`}>
                  <div className="flex items-center w-full cursor-pointer">
                    <Edit2 className="mr-2 h-4 w-4" /> Edit Ads
                  </div>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                className="text-red-600 focus:text-red-600"
                onClick={() => {
                  if(confirm("Are you sure? This will delete all ads within this set.")) {
                    deleteMutation.mutate({ id: adSet.id, campaignId });
                  }
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  );
}

function CreateAdSetDialog({ campaignId, currency, open, onOpenChange }: { campaignId: number, currency: string, open: boolean, onOpenChange: (open: boolean) => void }) {
  const createMutation = useCreateAdSet();
  const generateAudienceMutation = useGenerateAudience();
  const [productDescription, setProductDescription] = useState("");
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [generatedAudience, setGeneratedAudience] = useState<{
    ageMin: number;
    ageMax: number;
    gender: string;
    locations: string[];
    interests: string[];
    summary: string;
  } | null>(null);
  
  const form = useForm<InsertAdSet>({
    resolver: zodResolver(insertAdSetSchema),
    defaultValues: {
      name: "",
      campaignId: campaignId,
      dailyBudget: 2000,
      status: "PAUSED",
      targeting: { age: "18-65", location: "US" },
      targetingAgeMin: 18,
      targetingAgeMax: 65,
      targetingGender: "ALL",
      targetingLocations: ["US"],
      targetingInterests: [],
    }
  });

  const handleGenerateAudience = async () => {
    if (!productDescription.trim()) return;
    
    const result = await generateAudienceMutation.mutateAsync({
      productDescription,
    });
    
    if (result) {
      setGeneratedAudience(result);
      form.setValue("targetingAgeMin", result.ageMin);
      form.setValue("targetingAgeMax", result.ageMax);
      form.setValue("targetingGender", result.gender);
      form.setValue("targetingLocations", result.locations);
      form.setValue("targetingInterests", result.interests);
      form.setValue("targeting", {
        age_min: result.ageMin,
        age_max: result.ageMax,
        gender: result.gender,
        locations: result.locations,
        interests: result.interests,
      });
      setShowAiPanel(false);
    }
  };

  const onSubmit = (data: InsertAdSet) => {
    createMutation.mutate({
      ...data,
      campaignId: Number(campaignId), 
      dailyBudget: Number(data.dailyBudget)
    }, {
      onSuccess: () => {
        onOpenChange(false);
        form.reset();
        setProductDescription("");
        setGeneratedAudience(null);
        setShowAiPanel(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="bg-blue-600 shadow-lg shadow-blue-600/20" data-testid="button-create-adset">
          <Plus className="w-4 h-4 mr-2" /> Create Ad Set
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Ad Set</DialogTitle>
          <DialogDescription>Define your audience and budget.</DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ad Set Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. US 18-35 Tech Interests" {...field} data-testid="input-adset-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dailyBudget"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Daily Budget ({getCurrencyLabel(currency)})</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="2000" {...field} onChange={e => field.onChange(parseInt(e.target.value))} data-testid="input-daily-budget" />
                  </FormControl>
                  <p className="text-xs text-slate-500">Enter amount in {getCurrencyLabel(currency)} (e.g., 2000 = {getCurrencySymbol(currency)}20.00)</p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  <span className="text-sm font-medium text-purple-700">AI Audience Generator</span>
                </div>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setShowAiPanel(!showAiPanel)}
                  className="text-purple-600 hover:text-purple-700"
                  data-testid="button-toggle-ai-audience"
                >
                  {showAiPanel ? "Hide" : "Use AI"}
                </Button>
              </div>
              
              {showAiPanel && (
                <div className="space-y-3 mt-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 mb-1 block">
                      Describe your product or service
                    </label>
                    <Textarea
                      placeholder="E.g., 'A mobile app for budget tracking and personal finance management targeting young professionals...'"
                      value={productDescription}
                      onChange={(e) => setProductDescription(e.target.value)}
                      className="resize-none h-20 text-sm"
                      data-testid="input-ai-audience-description"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={generateAudienceMutation.isPending || !productDescription.trim()}
                    onClick={handleGenerateAudience}
                    className="bg-purple-600 hover:bg-purple-700 w-full"
                    data-testid="button-generate-audience"
                  >
                    {generateAudienceMutation.isPending ? (
                      <>
                        <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 mr-2" />
                        Generate Audience
                      </>
                    )}
                  </Button>
                </div>
              )}

              {generatedAudience && (
                <div className="mt-4 space-y-3 border-t border-purple-200 pt-4">
                  <p className="text-xs font-medium text-purple-700">AI-Generated Audience:</p>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-start gap-2">
                      <Users className="w-4 h-4 text-slate-500 mt-0.5" />
                      <div>
                        <p className="font-medium text-slate-700">Age & Gender</p>
                        <p className="text-slate-500">{generatedAudience.ageMin}-{generatedAudience.ageMax}, {generatedAudience.gender}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-slate-500 mt-0.5" />
                      <div>
                        <p className="font-medium text-slate-700">Locations</p>
                        <p className="text-slate-500">{generatedAudience.locations.join(", ")}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Target className="w-4 h-4 text-slate-500 mt-0.5" />
                    <div>
                      <p className="font-medium text-slate-700">Interests</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {generatedAudience.interests.map((interest, i) => (
                          <Badge key={i} variant="secondary" className="text-xs">{interest}</Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 italic bg-white/50 p-2 rounded">{generatedAudience.summary}</p>
                </div>
              )}
            </div>

            {!generatedAudience && (
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 text-sm text-slate-600">
                <p className="font-medium mb-1">Default Targeting Applied:</p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Location: United States</li>
                  <li>Age: 18-65+</li>
                  <li>Detailed Targeting: Automatic</li>
                </ul>
                <p className="mt-2 text-xs italic">Use AI above to generate optimized targeting!</p>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="bg-blue-600" data-testid="button-submit-adset">
                {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Create Ad Set
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function LeadRow({ lead }: { lead: any }) {
  const deleteMutation = useDeleteLead();

  const getTypeBadge = () => {
    switch (lead.type) {
      case 'CONVERSION':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Conversion</Badge>;
      case 'PURCHASE':
        return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">Purchase</Badge>;
      default:
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Lead</Badge>;
    }
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <TableRow className="group hover:bg-slate-50 transition-colors">
      <TableCell>{getTypeBadge()}</TableCell>
      <TableCell>
        <div className="flex flex-col gap-1">
          {lead.name && (
            <span className="flex items-center gap-1 text-sm text-slate-900">
              <User className="w-3 h-3 text-slate-400" /> {lead.name}
            </span>
          )}
          {lead.email && (
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Mail className="w-3 h-3" /> {lead.email}
            </span>
          )}
          {lead.phone && (
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Phone className="w-3 h-3" /> {lead.phone}
            </span>
          )}
          {!lead.name && !lead.email && !lead.phone && (
            <span className="text-slate-400">—</span>
          )}
        </div>
      </TableCell>
      <TableCell>
        {lead.value ? (
          <span className="flex items-center gap-1 text-green-600 font-medium">
            <DollarSign className="w-3 h-3" />
            {formatCurrency(lead.value, lead.currency || "USD")}
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </TableCell>
      <TableCell>
        <Badge variant="secondary" className="text-xs">
          {lead.source || "Manual"}
        </Badge>
      </TableCell>
      <TableCell className="text-sm text-slate-500">
        {formatDate(lead.createdAt)}
      </TableCell>
      <TableCell className="text-right">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-slate-400"
          onClick={() => {
            if (confirm("Are you sure you want to delete this lead?")) {
              deleteMutation.mutate(lead.id);
            }
          }}
          data-testid={`button-delete-lead-${lead.id}`}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </TableCell>
    </TableRow>
  );
}

function CreateLeadDialog({ 
  campaignId, 
  currency, 
  open, 
  onOpenChange 
}: { 
  campaignId: number; 
  currency: string; 
  open: boolean; 
  onOpenChange: (open: boolean) => void;
}) {
  const createMutation = useCreateLead();
  
  const form = useForm({
    defaultValues: {
      type: "LEAD",
      name: "",
      email: "",
      phone: "",
      value: 0,
      source: "MANUAL",
    }
  });

  const onSubmit = (data: any) => {
    createMutation.mutate({
      campaignId,
      type: data.type,
      name: data.name || undefined,
      email: data.email || undefined,
      phone: data.phone || undefined,
      value: data.value ? Number(data.value) : undefined,
      currency: currency,
      source: data.source,
    }, {
      onSuccess: () => {
        onOpenChange(false);
        form.reset();
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="bg-blue-600 shadow-lg shadow-blue-600/20" data-testid="button-add-lead">
          <Plus className="w-4 h-4 mr-2" /> Add Lead
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Lead or Conversion</DialogTitle>
          <DialogDescription>Track a new lead, conversion, or purchase for this campaign.</DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-lead-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="LEAD">Lead</SelectItem>
                      <SelectItem value="CONVERSION">Conversion</SelectItem>
                      <SelectItem value="PURCHASE">Purchase</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name (optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="John Doe" {...field} data-testid="input-lead-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email (optional)</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="john@example.com" {...field} data-testid="input-lead-email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone (optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="+1 555-0123" {...field} data-testid="input-lead-phone" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="value"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Value ({getCurrencyLabel(currency)})</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      placeholder="5000" 
                      {...field} 
                      onChange={e => field.onChange(parseInt(e.target.value) || 0)} 
                      data-testid="input-lead-value" 
                    />
                  </FormControl>
                  <p className="text-xs text-slate-500">Enter in {getCurrencyLabel(currency)} (e.g., 5000 = {getCurrencySymbol(currency)}50.00)</p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="source"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Source</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-lead-source">
                        <SelectValue placeholder="Select source" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="MANUAL">Manual</SelectItem>
                      <SelectItem value="META">Meta Ads</SelectItem>
                      <SelectItem value="WEBHOOK">Webhook</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="bg-blue-600" data-testid="button-submit-lead">
                {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Add Lead
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
