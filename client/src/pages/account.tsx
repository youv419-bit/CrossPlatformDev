import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "wouter";
import { User, CreditCard, Calendar, CheckCircle, XCircle, Loader2, TrendingUp, Clock, Zap, Crown, ArrowRight, AlertCircle } from "lucide-react";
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
  const usedAudits = Math.max(0, usage?.auditsUsed || 0);
  const maxAudits = planLimits?.auditsPerMonth === -1 
    ? 'Unlimited' 
    : typeof planLimits?.auditsPerMonth === 'number' 
      ? planLimits.auditsPerMonth 
      : 1;
  const remainingAudits = typeof maxAudits === 'number' ? Math.max(0, maxAudits - usedAudits) : 'Unlimited';
  
  const isActive = subscription?.status === 'active' && !subscription?.cancelAtPeriodEnd;
  const isCanceling = subscription?.cancelAtPeriodEnd;
  
  const statusConfig = {
    active: { label: 'Active', color: 'bg-green-500/10 text-green-500 border-green-500/20', icon: CheckCircle },
    canceling: { label: 'Canceling', color: 'bg-orange-500/10 text-orange-500 border-orange-500/20', icon: AlertCircle },
    free: { label: 'Free Plan', color: 'bg-blue-500/10 text-blue-500 border-blue-500/20', icon: User },
  };
  
  const currentStatus = isCanceling ? statusConfig.canceling : isActive ? statusConfig.active : statusConfig.free;
  const StatusIcon = currentStatus.icon;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 sticky top-0 z-50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/">
              <h1 className="text-xl sm:text-2xl font-bold text-gradient cursor-pointer">CRO Audit Pro</h1>
            </Link>
            <div className="flex items-center gap-2 sm:gap-3">
              <Link href="/" className="hidden sm:block">
                <Button variant="ghost" className="text-muted-foreground hover:text-foreground hover:bg-primary/10" data-testid="button-back-home">
                  Back to Home
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
                onClick={() => window.location.href = '/api/logout'}
                data-testid="button-sign-out"
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative hero-pattern">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          {/* Page Header */}
          <div className="mb-8 sm:mb-12">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-3xl sm:text-4xl font-bold text-foreground">Account Dashboard</h2>
                <p className="text-muted-foreground mt-2">Welcome back, {user?.firstName || 'there'}!</p>
              </div>
              <Badge className={`${currentStatus.color} border px-4 py-2 text-sm font-semibold w-fit`}>
                <StatusIcon className="mr-2 h-4 w-4" />
                {currentStatus.label}
              </Badge>
            </div>
          </div>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground font-medium">Current Plan</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{currentPlan}</p>
                  </div>
                  {currentPlan === 'AGENCY' ? (
                    <Crown className="h-8 w-8 text-yellow-500" />
                  ) : currentPlan === 'PRO' ? (
                    <Zap className="h-8 w-8 text-primary" />
                  ) : (
                    <User className="h-8 w-8 text-blue-500" />
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/30">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground font-medium">Audits Used</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{usedAudits}</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/30">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground font-medium">Remaining</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{remainingAudits}</p>
                  </div>
                  <Clock className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/30">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground font-medium">Monthly Cost</p>
                    <p className="text-2xl font-bold text-foreground mt-1">£{planLimits?.price || 0}</p>
                  </div>
                  <CreditCard className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Left Column - Profile & Subscription */}
            <div className="lg:col-span-2 space-y-6">
              {/* Usage & Progress Card */}
              <Card className="border-primary/30">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center">
                      <TrendingUp className="mr-2 h-5 w-5 text-primary" />
                      Usage This Month
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    {typeof maxAudits === 'number' && maxAudits > 0
                      ? `You've used ${usedAudits} of ${maxAudits} ${maxAudits === 1 ? 'audit' : 'audits'}. Resets on the 1st of next month.`
                      : typeof maxAudits === 'number' && maxAudits === 0
                      ? `You've used ${usedAudits} ${usedAudits === 1 ? 'audit' : 'audits'} this month.`
                      : `You have unlimited audits. No monthly limits!`
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {typeof maxAudits === 'number' && (
                    <>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground font-medium">Progress</span>
                          <span className="font-bold text-foreground">
                            {maxAudits > 0 ? Math.round((usedAudits / maxAudits) * 100) : 0}%
                          </span>
                        </div>
                        <div className="w-full bg-primary/10 rounded-full h-3">
                          <div
                            className="bg-gradient-to-r from-primary to-primary/60 h-3 rounded-full transition-all duration-500"
                            style={{ width: maxAudits > 0 ? `${Math.min((usedAudits / maxAudits) * 100, 100)}%` : '0%' }}
                          />
                        </div>
                      </div>
                      
                      {typeof maxAudits === 'number' && maxAudits > 0 && usedAudits >= maxAudits && currentPlan !== 'AGENCY' && (
                        <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-4">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="h-5 w-5 text-orange-500 mt-0.5" />
                            <div>
                              <p className="font-semibold text-orange-500">Limit Reached</p>
                              <p className="text-sm text-muted-foreground mt-1">
                                You've used all your audits this month. Upgrade to continue analyzing.
                              </p>
                              <Link href="/pricing">
                                <Button size="sm" className="mt-3 cro-gradient text-white" data-testid="button-upgrade-now-limit-reached">
                                  Upgrade Now <ArrowRight className="ml-2 h-4 w-4" />
                                </Button>
                              </Link>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {typeof maxAudits === 'number' && maxAudits > 0 && usedAudits < maxAudits && usedAudits >= maxAudits * 0.8 && currentPlan !== 'AGENCY' && (
                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                          <div className="flex items-start gap-3">
                            <Zap className="h-5 w-5 text-blue-500 mt-0.5" />
                            <div>
                              <p className="font-semibold text-foreground">Running Low</p>
                              <p className="text-sm text-muted-foreground mt-1">
                                You have {remainingAudits} {typeof remainingAudits === 'number' && remainingAudits === 1 ? 'audit' : 'audits'} remaining. 
                                {currentPlan === 'FREE' && ' Upgrade to PRO for 5x more audits.'}
                                {currentPlan === 'PRO' && ' Upgrade to AGENCY for unlimited audits.'}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  
                  {typeof maxAudits !== 'number' && (
                    <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/20 rounded-lg p-6 text-center">
                      <Crown className="h-12 w-12 text-yellow-500 mx-auto mb-3" />
                      <p className="font-bold text-lg text-foreground">Unlimited Access</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Run as many audits as you need with your AGENCY plan!
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Subscription Details */}
              <Card className="border-primary/30">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <CreditCard className="mr-2 h-5 w-5 text-primary" />
                    Subscription Details
                  </CardTitle>
                  <CardDescription>Manage your plan and billing</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
                      <p className="text-xs text-muted-foreground font-medium uppercase">Plan</p>
                      <p className="text-xl font-bold text-foreground mt-1">{currentPlan}</p>
                    </div>
                    <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
                      <p className="text-xs text-muted-foreground font-medium uppercase">Billing</p>
                      <p className="text-xl font-bold text-foreground mt-1">£{planLimits?.price || 0}/mo</p>
                    </div>
                  </div>

                  {subscription?.currentPeriodEnd && (
                    <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-foreground">
                        {subscription.cancelAtPeriodEnd ? '⚠️ Cancels on' : 'Renews on'}{' '}
                        <strong>{new Date(subscription.currentPeriodEnd).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</strong>
                      </span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    {currentPlan === 'FREE' && (
                      <Link href="/pricing" className="flex-1">
                        <Button className="w-full cro-gradient text-white hover:opacity-90" data-testid="button-upgrade">
                          <Zap className="mr-2 h-4 w-4" />
                          Upgrade Plan
                        </Button>
                      </Link>
                    )}
                    {currentPlan !== 'FREE' && !subscription?.cancelAtPeriodEnd && (
                      <>
                        <Link href="/pricing" className="flex-1">
                          <Button variant="outline" className="w-full border-primary/30 hover:bg-primary/10" data-testid="button-change-plan">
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
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Reactivate Subscription
                        </Button>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Profile & Quick Actions */}
            <div className="space-y-6">
              {/* Profile Info */}
              <Card className="border-primary/30">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <User className="mr-2 h-5 w-5 text-primary" />
                    Profile
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4 pb-4 border-b border-border/50">
                    <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center text-2xl font-bold text-white">
                      {user.firstName?.[0]}{user.lastName?.[0]}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground text-lg">
                        {user.firstName} {user.lastName}
                      </p>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <div className="space-y-3 pt-2">
                    <div>
                      <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Member Since</p>
                      <p className="text-sm text-foreground">{subscription?.createdAt ? new Date(subscription.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Recently joined'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Account Status</p>
                      <Badge className={`${currentStatus.color} border text-xs`}>
                        <StatusIcon className="mr-1 h-3 w-3" />
                        {currentStatus.label}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card className="border-primary/30">
                <CardHeader>
                  <CardTitle className="text-base">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Link href="/">
                    <Button variant="outline" className="w-full justify-start border-primary/30 hover:bg-primary/10" data-testid="button-new-audit">
                      <Zap className="mr-2 h-4 w-4" />
                      Run New Audit
                    </Button>
                  </Link>
                  <Link href="/pricing">
                    <Button variant="outline" className="w-full justify-start border-primary/30 hover:bg-primary/10" data-testid="button-view-plans">
                      <CreditCard className="mr-2 h-4 w-4" />
                      View All Plans
                    </Button>
                  </Link>
                  {currentPlan !== 'FREE' && (
                    <a
                      href="https://billing.stripe.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                    >
                      <Button variant="outline" className="w-full justify-start border-primary/30 hover:bg-primary/10" data-testid="button-billing-portal">
                        <Calendar className="mr-2 h-4 w-4" />
                        Billing Portal
                      </Button>
                    </a>
                  )}
                </CardContent>
              </Card>

              {/* Upgrade CTA (if on Free/PRO) */}
              {currentPlan !== 'AGENCY' && (
                <Card className="border-primary/30 bg-gradient-to-br from-primary/10 to-transparent">
                  <CardContent className="p-6 text-center">
                    {currentPlan === 'FREE' ? (
                      <>
                        <Zap className="h-10 w-10 text-primary mx-auto mb-3" />
                        <h3 className="font-bold text-foreground mb-2">Ready to Scale?</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          Upgrade to PRO for 5x more audits and priority support.
                        </p>
                        <Link href="/pricing">
                          <Button className="w-full cro-gradient text-white" data-testid="button-upgrade-to-pro">
                            Upgrade to PRO
                          </Button>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Crown className="h-10 w-10 text-yellow-500 mx-auto mb-3" />
                        <h3 className="font-bold text-foreground mb-2">Go Unlimited</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          Upgrade to AGENCY for unlimited audits and dedicated support.
                        </p>
                        <Link href="/pricing">
                          <Button className="w-full cro-gradient text-white" data-testid="button-upgrade-to-agency">
                            Upgrade to AGENCY
                          </Button>
                        </Link>
                      </>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
