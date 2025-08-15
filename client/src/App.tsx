import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import Layout from "@/components/Layout";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import Associations from "@/pages/Associations";
import Expenses from "@/pages/Expenses";
import Contacts from "@/pages/Contacts";
import Communications from "@/pages/Communications";
import Events from "@/pages/Events";
import Renewals from "@/pages/Renewals";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/" component={() => <Layout><Dashboard /></Layout>} />
          <Route path="/associations" component={() => <Layout><Associations /></Layout>} />
          <Route path="/expenses" component={() => <Layout><Expenses /></Layout>} />
          <Route path="/contacts" component={() => <Layout><Contacts /></Layout>} />
          <Route path="/communications" component={() => <Layout><Communications /></Layout>} />
          <Route path="/events" component={() => <Layout><Events /></Layout>} />
          <Route path="/renewals" component={() => <Layout><Renewals /></Layout>} />
        </>
      )}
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
