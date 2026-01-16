import { Link, useRoute } from "wouter";
import { useAdSet } from "@/hooks/use-ad-sets";
import { useCampaign } from "@/hooks/use-campaigns";
import { useAds, useCreateAd, useUpdateAd, useDeleteAd } from "@/hooks/use-ads";
import { useGenerateAdCopy } from "@/hooks/use-ai";
import DashboardLayout from "@/components/layout";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { Loader2, ArrowLeft, Plus, MoreHorizontal, Trash2, Edit2, Play, Pause, Image as ImageIcon, Video, Sparkles } from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertAdSchema, type InsertAd } from "@shared/routes";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function AdSetDetails() {
  const [match, params] = useRoute("/ad-sets/:id");
  const adSetId = parseInt(params?.id || "0");
  
  const { data: adSet, isLoading: adSetLoading } = useAdSet(adSetId);
  const { data: campaign } = useCampaign(adSet?.campaignId || 0);
  const { data: ads, isLoading: adsLoading } = useAds(adSetId);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  
  const currency = campaign?.currency || "USD";

  if (adSetLoading) {
    return (
      <DashboardLayout>
        <div className="h-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
      </DashboardLayout>
    );
  }

  if (!adSet) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <h2 className="text-2xl font-bold">Ad Set Not Found</h2>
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
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Link href="/campaigns" className="hover:text-blue-600 transition-colors">Campaigns</Link>
            <span>/</span>
            <Link href={`/campaigns/${adSet.campaignId}`} className="hover:text-blue-600 transition-colors">Campaign Details</Link>
            <span>/</span>
            <span className="text-slate-900 font-medium">{adSet.name}</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <Link href={`/campaigns/${adSet.campaignId}`}>
                  <Button variant="ghost" size="icon" className="h-8 w-8 -ml-2 text-slate-400">
                    <ArrowLeft className="w-5 h-5" />
                  </Button>
                </Link>
                <h1 className="text-3xl font-display font-bold text-slate-900">{adSet.name}</h1>
                <StatusBadge status={adSet.status} />
              </div>
              <p className="text-slate-500 mt-1 ml-9">Budget: {formatCurrency(adSet.dailyBudget, currency)}/day</p>
            </div>
            <CreateAdDialog 
              adSetId={adSet.id} 
              open={isCreateOpen} 
              onOpenChange={setIsCreateOpen} 
            />
          </div>
        </div>

        {/* Ads Grid */}
        <div>
          <h2 className="text-xl font-semibold mb-4 text-slate-900">Ads</h2>
          {adsLoading ? (
             <div className="flex justify-center py-12">
               <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
             </div>
          ) : ads?.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 border-dashed rounded-xl p-12 text-center">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm border border-slate-100">
                <ImageIcon className="w-6 h-6 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900">No ads created yet</h3>
              <p className="text-slate-500 mt-1 mb-4">Create your first ad creative to launch this ad set.</p>
              <Button onClick={() => setIsCreateOpen(true)} className="bg-blue-600">
                Create Ad
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {ads?.map((ad) => (
                <AdCard key={ad.id} ad={ad} adSetId={adSet.id} />
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

function AdCard({ ad, adSetId }: { ad: any, adSetId: number }) {
  const updateMutation = useUpdateAd();
  const deleteMutation = useDeleteAd();

  const toggleStatus = () => {
    const newStatus = ad.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    updateMutation.mutate({ id: ad.id, status: newStatus });
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow group">
      {/* Preview Area */}
      <div className="aspect-video bg-slate-100 relative group-hover:opacity-95 transition-opacity">
        {ad.creativeType === 'VIDEO' ? (
          <div className="w-full h-full flex items-center justify-center bg-slate-900">
            <Video className="w-12 h-12 text-slate-500" />
          </div>
        ) : (
          <img 
            src={ad.creativeUrl} 
            alt={ad.name} 
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1557683316-973673baf926?w=800&h=600&fit=crop"; 
            }}
          />
        )}
        <div className="absolute top-3 right-3">
          <StatusBadge status={ad.status} />
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-bold text-slate-900 line-clamp-1">{ad.name}</h3>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-6 w-6 -mr-2 text-slate-400">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={toggleStatus}>
                {ad.status === 'ACTIVE' ? 'Pause' : 'Activate'}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                className="text-red-600"
                onClick={() => {
                  if(confirm("Delete this ad?")) deleteMutation.mutate({ id: ad.id, adSetId });
                }}
              >
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        
        <p className="text-sm font-medium text-blue-600 mb-1">{ad.headline || "No headline"}</p>
        <p className="text-sm text-slate-500 line-clamp-2">{ad.primaryText || "No primary text"}</p>
        
        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
          <span>{ad.creativeType}</span>
          <span>ID: {ad.id}</span>
        </div>
      </div>
    </div>
  );
}

function CreateAdDialog({ adSetId, open, onOpenChange }: { adSetId: number, open: boolean, onOpenChange: (open: boolean) => void }) {
  const createMutation = useCreateAd();
  const generateAdCopyMutation = useGenerateAdCopy();
  const [productDescription, setProductDescription] = useState("");
  const [showAiPanel, setShowAiPanel] = useState(false);
  
  const form = useForm<InsertAd>({
    resolver: zodResolver(insertAdSchema),
    defaultValues: {
      name: "",
      adSetId: adSetId,
      creativeType: "IMAGE",
      creativeUrl: "",
      headline: "",
      primaryText: "",
      status: "PAUSED"
    }
  });

  const handleGenerateAdCopy = async () => {
    if (!productDescription.trim()) return;
    
    const result = await generateAdCopyMutation.mutateAsync({
      productDescription,
    });
    
    if (result) {
      form.setValue("headline", result.headline);
      form.setValue("primaryText", result.primaryText);
      setShowAiPanel(false);
    }
  };

  const onSubmit = (data: InsertAd) => {
    createMutation.mutate({
      ...data,
      adSetId: Number(adSetId)
    }, {
      onSuccess: () => {
        onOpenChange(false);
        form.reset();
        setProductDescription("");
        setShowAiPanel(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="bg-blue-600 shadow-lg shadow-blue-600/20" data-testid="button-create-ad">
          <Plus className="w-4 h-4 mr-2" /> Create Ad
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Ad</DialogTitle>
          <DialogDescription>Design your ad creative and copy.</DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ad Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Hero Image Variant A" {...field} data-testid="input-ad-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="creativeType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Format</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-creative-type">
                          <SelectValue placeholder="Select format" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="IMAGE">Single Image</SelectItem>
                        <SelectItem value="VIDEO">Video</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="creativeUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Image URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://..." {...field} data-testid="input-creative-url" />
                    </FormControl>
                    <p className="text-[10px] text-slate-500">Paste a URL for this demo.</p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  <span className="text-sm font-medium text-purple-700">AI Ad Copy Generator</span>
                </div>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setShowAiPanel(!showAiPanel)}
                  className="text-purple-600 hover:text-purple-700"
                  data-testid="button-toggle-ai-panel"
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
                      placeholder="E.g., 'An online fitness coaching platform that offers personalized workout plans...'"
                      value={productDescription}
                      onChange={(e) => setProductDescription(e.target.value)}
                      className="resize-none h-20 text-sm"
                      data-testid="input-ai-product-description"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={generateAdCopyMutation.isPending || !productDescription.trim()}
                    onClick={handleGenerateAdCopy}
                    className="bg-purple-600 hover:bg-purple-700 w-full"
                    data-testid="button-generate-ad-copy"
                  >
                    {generateAdCopyMutation.isPending ? (
                      <>
                        <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 mr-2" />
                        Generate Ad Copy
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>

            <FormField
              control={form.control}
              name="headline"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Headline</FormLabel>
                  <FormControl>
                    <Input placeholder="Chat with us today" {...field} value={field.value || ''} data-testid="input-headline" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="primaryText"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Primary Text</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Tell people what your ad is about..." 
                      className="resize-none h-24"
                      {...field} 
                      value={field.value || ''}
                      data-testid="input-primary-text"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="bg-blue-600" data-testid="button-submit-ad">
                {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Publish Ad
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
