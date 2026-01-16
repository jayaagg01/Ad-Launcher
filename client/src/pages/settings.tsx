import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  useMetaAccounts, 
  useDeleteMetaAccount,
  useAvailableAdAccounts,
  useConnectAdAccount
} from "@/hooks/use-meta-accounts";
import { 
  SiFacebook 
} from "react-icons/si";
import { 
  Loader2, 
  Trash2, 
  Plus,
  RefreshCw,
  Link2,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function Settings() {
  const [location] = useLocation();
  const { toast } = useToast();
  const { data: metaAccounts, isLoading: isLoadingAccounts } = useMetaAccounts();
  const deleteMutation = useDeleteMetaAccount();
  const [showSelectDialog, setShowSelectDialog] = useState(false);
  const availableAccountsQuery = useAvailableAdAccounts();
  const connectMutation = useConnectAdAccount();
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("meta_connected") === "true") {
      toast({ 
        title: "Meta Connected", 
        description: "Now select which ad account to use" 
      });
      setShowSelectDialog(true);
      availableAccountsQuery.refetch();
      url.searchParams.delete("meta_connected");
      window.history.replaceState({}, "", url.pathname);
    }
    
    const metaError = url.searchParams.get("meta_error");
    if (metaError) {
      toast({ 
        title: "Connection Failed", 
        description: decodeURIComponent(metaError),
        variant: "destructive"
      });
      url.searchParams.delete("meta_error");
      window.history.replaceState({}, "", url.pathname);
    }
  }, [location]);

  const handleConnectMeta = async () => {
    setIsConnecting(true);
    try {
      const res = await fetch("/api/meta/login-url", { credentials: "include" });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || "Failed to get login URL");
      }
      const { url } = await res.json();
      window.location.href = url;
    } catch (error: any) {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to start connection",
        variant: "destructive"
      });
      setIsConnecting(false);
    }
  };

  const handleSelectAdAccount = (account: { id: string; name: string; account_id: string }) => {
    connectMutation.mutate(
      { adAccountId: account.id, adAccountName: account.name },
      {
        onSuccess: () => {
          setShowSelectDialog(false);
        }
      }
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900" data-testid="text-settings-title">Settings</h1>
          <p className="text-slate-500 mt-1">Manage your connected accounts and preferences</p>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <SiFacebook className="w-5 h-5 text-blue-600" />
                Meta Ads Accounts
              </CardTitle>
              <CardDescription>
                Connect your Facebook/Meta Ad accounts to sync campaigns
              </CardDescription>
            </div>
            <Button 
              onClick={handleConnectMeta}
              disabled={isConnecting}
              className="bg-blue-600 hover:bg-blue-700"
              data-testid="button-connect-meta"
            >
              {isConnecting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Plus className="w-4 h-4 mr-2" />
              )}
              Connect Account
            </Button>
          </CardHeader>
          <CardContent>
            {isLoadingAccounts ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
              </div>
            ) : metaAccounts?.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Link2 className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                <p>No Meta accounts connected yet.</p>
                <p className="text-sm">Click "Connect Account" to link your Facebook Ads account.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account Name</TableHead>
                    <TableHead>Account ID</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {metaAccounts?.map((account) => (
                    <TableRow key={account.id} data-testid={`row-meta-account-${account.id}`}>
                      <TableCell className="font-medium">{account.adAccountName}</TableCell>
                      <TableCell className="text-slate-500 font-mono text-sm">
                        {account.adAccountId}
                      </TableCell>
                      <TableCell>
                        {account.isActive ? (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            Inactive
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-slate-400 hover:text-red-600"
                          onClick={() => {
                            if (confirm("Disconnect this Meta account?")) {
                              deleteMutation.mutate(account.id);
                            }
                          }}
                          data-testid={`button-delete-meta-${account.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Dialog open={showSelectDialog} onOpenChange={setShowSelectDialog}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Select Ad Account</DialogTitle>
              <DialogDescription>
                Choose which Meta Ad account you want to connect
              </DialogDescription>
            </DialogHeader>
            
            <div className="py-4">
              {availableAccountsQuery.isLoading || availableAccountsQuery.isFetching ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                  <span className="ml-2 text-slate-500">Loading ad accounts...</span>
                </div>
              ) : availableAccountsQuery.isError ? (
                <div className="text-center py-8 text-red-500">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                  <p>{(availableAccountsQuery.error as Error).message}</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-4"
                    onClick={() => availableAccountsQuery.refetch()}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Retry
                  </Button>
                </div>
              ) : availableAccountsQuery.data?.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <p>No ad accounts found.</p>
                  <p className="text-sm">Make sure you have access to at least one Facebook Ads account.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {availableAccountsQuery.data?.map((account) => (
                    <div
                      key={account.id}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50 transition-colors"
                      data-testid={`select-ad-account-${account.account_id}`}
                    >
                      <div>
                        <p className="font-medium">{account.name}</p>
                        <p className="text-sm text-slate-500 font-mono">{account.id}</p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleSelectAdAccount(account)}
                        disabled={connectMutation.isPending}
                      >
                        {connectMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          "Connect"
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowSelectDialog(false)}>
                Cancel
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
