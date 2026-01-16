import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import LandingPage from "@/pages/landing";
import CampaignsList from "@/pages/campaigns/list";
import CampaignDetails from "@/pages/campaigns/details";
import AdSetDetails from "@/pages/ad-sets/details";
import Settings from "@/pages/settings";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

// Wrapper for protected routes
function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    window.location.href = "/api/login";
    return null;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      
      {/* Protected Routes */}
      <Route path="/campaigns">
        {() => <ProtectedRoute component={CampaignsList} />}
      </Route>
      <Route path="/campaigns/:id">
        {() => <ProtectedRoute component={CampaignDetails} />}
      </Route>
      <Route path="/ad-sets/:id">
        {() => <ProtectedRoute component={AdSetDetails} />}
      </Route>
      <Route path="/settings">
        {() => <ProtectedRoute component={Settings} />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
