import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "wouter";
import { User, CreditCard, Calendar, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { PLAN_LIMITS } from "@shared/schema";

export default function Account() {
  const { user, subscription, usage, isLoading } = useAuth();
  const { toast } = useToast();
  const [canceling, setCanceling] = useState(false);

  const handleCancelSubscription = async () => {
    if (!confirm('Are you sure you want to cancel your subscription? You will retain access until the end of your billing period.')) {
      return;
    }

    setCanceling(true);
    try {
      const response = await apiRequest('POST', '/api/cancel-subscription', {});
      const data = await response.json();
      
      toast({
        title: "Subscription Canceled",
        description: data.message || "Your subscription will be canceled at the end of the billing period.",
      });

      window.location.reload();
    } catch (error: any) {
      toast({
        title: "Cancellation Error",
        description: error.message || "Failed to cancel subscription. Please try again.",
        variant: "destructive",
      });
    } finally {
      setCanceling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    window.location.href = '/api/login';
    return null;
  }

  const currentPlan = subscription?.plan || 'FREE';
  const planLimits = PLAN_LIMITS[currentPlan as keyof typeof PLAN_LIMITS];
  const usedAudits = usage?.auditsUsed || 0;
  const maxAudits = planLimits?.auditsPerMonth === -1 ? 'Unlimited' : planLimits?.auditsPerMonth || 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 sticky top-0 z-50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/">
              <h1 className="text-2xl font-bold text-gradient cursor-pointer">CRO Audit Pro</h1>
            </Link>
            <div className="flex items-center space-x-3">
              <Link href="/">
                <Button variant="ghost" className="text-muted-foreground hover:text-foreground hover:bg-primary/10">
                  Back to Home
                </Button>
              </Link>
              <Button
                variant="ghost"
                className="text-muted-foreground hover:text-foreground"
                onClick={() => window.location.href = '/api/logout'}
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative hero-pattern">
        <div className="max-w-5xl mx-auto px-6 py-12">
          {/* Page Title */}
          <div className="mb-8">
            <h2 className="text-4xl font-bold text-foreground">Account Settings</h2>
            <p className="text-muted-foreground mt-2">Manage your subscription and account details</p>
          </div>

          <div className="grid gap-6">
            {/* User Info Card */}
            <Card className="border-primary/30">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="mr-2 h-5 w-5 text-primary" />
                  Profile Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Name</p>
                  <p className="text-foreground font-medium">
                    {user.firstName} {user.lastName}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="text-foreground font-medium">{user.email}</p>
                </div>
              </CardContent>
            </Card>

            {/* Subscription Card */}
            <Card className="border-primary/30">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CreditCard className="mr-2 h-5 w-5 text-primary" />
                  Subscription
                </CardTitle>
                <CardDescription>Your current plan and billing information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-primary/5 rounded-lg border border-primary/20">
                  <div>
                    <p className="text-sm text-muted-foreground">Current Plan</p>
                    <p className="text-2xl font-bold text-foreground">{currentPlan}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      £{planLimits?.price || 0}/month
                    </p>
                  </div>
                  {subscription?.status === 'active' && !subscription?.cancelAtPeriodEnd ? (
                    <CheckCircle className="h-8 w-8 text-green-500" />
                  ) : (
                    <XCircle className="h-8 w-8 text-red-500" />
                  )}
                </div>

                {subscription?.currentPeriodEnd && (
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>
                      {subscription.cancelAtPeriodEnd ? 'Cancels on' : 'Renews on'}{' '}
                      {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                    </span>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Audits Used This Month</span>
                    <span className="font-medium text-foreground">
                      {usedAudits} / {maxAudits}
                    </span>
                  </div>
                  {typeof maxAudits === 'number' && (
                    <div className="w-full bg-primary/10 rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ width: `${Math.min((usedAudits / maxAudits) * 100, 100)}%` }}
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  {currentPlan === 'FREE' && (
                    <Link href="/pricing" className="flex-1">
                      <Button className="w-full cro-gradient text-white hover:opacity-90" data-testid="button-upgrade">
                        Upgrade Plan
                      </Button>
                    </Link>
                  )}
                  {currentPlan !== 'FREE' && !subscription?.cancelAtPeriodEnd && (
                    <>
                      <Link href="/pricing" className="flex-1">
                        <Button variant="outline" className="w-full" data-testid="button-change-plan">
                          Change Plan
                        </Button>
                      </Link>
                      <Button
                        variant="destructive"
                        className="flex-1"
                        onClick={handleCancelSubscription}
                        disabled={canceling}
                        data-testid="button-cancel-subscription"
                      >
                        {canceling ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Canceling...
                          </>
                        ) : (
                          'Cancel Subscription'
                        )}
                      </Button>
                    </>
                  )}
                  {subscription?.cancelAtPeriodEnd && (
                    <Link href="/pricing" className="flex-1">
                      <Button className="w-full cro-gradient text-white hover:opacity-90" data-testid="button-reactivate">
                        Reactivate Subscription
                      </Button>
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Billing History Card */}
            <Card className="border-primary/30">
              <CardHeader>
                <CardTitle>Billing History</CardTitle>
                <CardDescription>View your past invoices and payments</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground text-center py-8">
                  Billing history will appear here once you have active subscriptions.
                  <br />
                  You can also manage your billing through the{' '}
                  <a
                    href="https://billing.stripe.com/p/login/test_7sIcOIgAJgLobC0000"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    Stripe Customer Portal
                  </a>
                  .
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
