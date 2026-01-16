import { Link, useRoute } from "wouter";
import { useCampaign, useUpdateCampaign } from "@/hooks/use-campaigns";
import { useAdSets, useCreateAdSet, useUpdateAdSet, useDeleteAdSet } from "@/hooks/use-ad-sets";
import { useMetaAccounts } from "@/hooks/use-meta-accounts";
import { useSyncCampaign, useSyncAdSet } from "@/hooks/use-sync";
import DashboardLayout from "@/components/layout";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, Plus, MoreHorizontal, Edit2, Trash2, Play, Pause, RefreshCw, CheckCircle2, AlertCircle, Cloud } from "lucide-react";
import { SiFacebook } from "react-icons/si";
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
  const { data: metaAccounts } = useMetaAccounts();
  const updateCampaignMutation = useUpdateCampaign();
  const syncMutation = useSyncCampaign();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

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
                  <Button variant="ghost" size="icon" className="h-8 w-8 -ml-2 text-slate-400 hover:text-slate-900">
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
                className="bg-blue-600 hover:bg-blue-700"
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
              ${adSets?.reduce((acc, curr) => acc + curr.dailyBudget, 0) / 100 || 0}/day
            </p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm">
            <p className="text-sm font-medium text-slate-500 mb-1">Reach (Est)</p>
            <p className="text-2xl font-bold text-slate-900">12.5k</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm">
            <p className="text-sm font-medium text-slate-500 mb-1">Spend</p>
            <p className="text-2xl font-bold text-slate-900">$245.00</p>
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
                    <AdSetRow key={adSet.id} adSet={adSet} campaignId={campaign.id} />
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

function AdSetRow({ adSet, campaignId }: { adSet: any, campaignId: number }) {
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
      <TableCell className="text-slate-600">${adSet.dailyBudget / 100}/day</TableCell>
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
              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-slate-600">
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

function CreateAdSetDialog({ campaignId, open, onOpenChange }: { campaignId: number, open: boolean, onOpenChange: (open: boolean) => void }) {
  const createMutation = useCreateAdSet();
  
  const form = useForm<InsertAdSet>({
    resolver: zodResolver(insertAdSetSchema),
    defaultValues: {
      name: "",
      campaignId: campaignId,
      dailyBudget: 2000,
      status: "PAUSED",
      targeting: { age: "18-65", location: "US" }
    }
  });

  const onSubmit = (data: InsertAdSet) => {
    // Ensure numeric coercion if needed, though zodResolver handles types well usually
    createMutation.mutate({
      ...data,
      campaignId: Number(campaignId), 
      dailyBudget: Number(data.dailyBudget)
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
        <Button className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/20">
          <Plus className="w-4 h-4 mr-2" /> Create Ad Set
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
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
                    <Input placeholder="e.g. US 18-35 Tech Interests" {...field} />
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
                  <FormLabel>Daily Budget (Cents)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="2000" {...field} onChange={e => field.onChange(parseInt(e.target.value))} />
                  </FormControl>
                  <p className="text-xs text-slate-500">Enter amount in cents (e.g., 2000 = $20.00)</p>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Simplified targeting UI for this demo */}
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 text-sm text-slate-600">
              <p className="font-medium mb-1">Default Targeting Applied:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>Location: United States</li>
                <li>Age: 18-65+</li>
                <li>Detailed Targeting: Automatic</li>
              </ul>
              <p className="mt-2 text-xs italic">Advanced targeting controls coming soon.</p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="bg-blue-600 hover:bg-blue-700">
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
