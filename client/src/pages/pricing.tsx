import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Check, X, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export default function Pricing() {
  const { user, isAuthenticated, subscription } = useAuth();
  const { toast } = useToast();
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);

  const handleCheckout = async (plan: string) => {
    if (!isAuthenticated) {
      window.location.href = '/api/login';
      return;
    }

    setCheckoutLoading(plan);
    try {
      const response = await apiRequest('POST', '/api/create-checkout-session', { plan });
      const data = await response.json();
      
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error('No checkout URL returned');
      }
    } catch (error: any) {
      toast({
        title: "Checkout Error",
        description: error.message || "Failed to start checkout. Please try again.",
        variant: "destructive",
      });
      setCheckoutLoading(null);
    }
  };

  const plans = [
    {
      id: "FREE",
      name: "Free",
      price: "£0",
      period: "",
      badge: "🆓 FREE",
      description: "Perfect for testing your first product page",
      features: [
        { name: "1 analysis per month", included: true },
        { name: "Product pages only (PDPs)", included: true },
        { name: "See what's broken", included: true },
        { name: "Category scores", included: true },
        { name: "Revenue leak estimate", included: true },
        { name: "Full fix instructions", included: false },
        { name: "PDF reports", included: false },
        { name: "Historical tracking", included: false },
      ],
      buttonText: "Get Started Free",
      buttonVariant: "outline" as const,
      popular: false,
    },
    {
      id: "PRO",
      name: "Pro",
      price: "£29",
      period: "/month",
      badge: "💎 PRO",
      description: "For brands serious about conversion",
      features: [
        { name: "5 analyses per month", included: true },
        { name: "Analyze ANY page type", included: true, subtext: "PDPs, Landing pages, Homepage" },
        { name: "Full fix instructions for every issue", included: true },
        { name: "Priority roadmap (quick wins first)", included: true },
        { name: "Copy templates & examples", included: true },
        { name: "PDF reports (share with team)", included: true },
        { name: "Historical tracking (month-over-month)", included: true },
        { name: "White-label reports", included: false },
        { name: "API access", included: false },
      ],
      buttonText: "Start 7-Day Free Trial",
      buttonVariant: "default" as const,
      popular: true,
    },
    {
      id: "AGENCY",
      name: "Agency",
      price: "£149",
      period: "/month",
      badge: "🏢 AGENCY",
      description: "For agencies & brands with multiple sites",
      features: [
        { name: "Unlimited analyses", included: true },
        { name: "Analyze ANY page type", included: true },
        { name: "Competitor benchmarking (5 sites)", included: true },
        { name: "White-label reports (your branding)", included: true },
        { name: "API access (bulk checking)", included: true },
        { name: "Custom checklist builder", included: true },
        { name: "Priority Slack support", included: true },
        { name: "Full fix instructions", included: true },
        { name: "Historical tracking", included: true },
      ],
      buttonText: "Book Demo",
      buttonVariant: "default" as const,
      popular: false,
    },
  ];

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
              {!isAuthenticated && (
                <Button
                  className="cro-gradient text-white hover:opacity-90 glow-effect shadow-lg"
                  onClick={() => window.location.href = '/api/login'}
                >
                  Sign In
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative hero-pattern">
        <div className="max-w-7xl mx-auto px-6 py-16">
          {/* Hero Section */}
          <div className="text-center space-y-6 mb-16">
            <h2 className="text-5xl md:text-6xl font-bold text-foreground leading-tight">
              Choose Your <span className="text-gradient">Plan</span>
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Start with a free analysis, upgrade when you're ready to scale
            </p>
          </div>

          {/* Pricing Cards */}
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {plans.map((plan) => (
              <Card
                key={plan.id}
                className={`relative ${
                  plan.popular
                    ? "border-primary shadow-2xl shadow-primary/20 scale-105"
                    : "border-primary/30 hover:border-primary/60"
                } transition-all`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-white px-4 py-1 rounded-full text-sm font-semibold">
                    Most Popular
                  </div>
                )}
                <CardHeader className="pb-8">
                  <div className="text-2xl mb-2">{plan.badge}</div>
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-foreground">{plan.price}</span>
                    <span className="text-muted-foreground ml-1">{plan.period}</span>
                  </div>
                  <CardDescription className="mt-3 text-base">{plan.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <ul className="space-y-3">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start space-x-3">
                        {feature.included ? (
                          <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                        ) : (
                          <X className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <span className={feature.included ? "text-foreground" : "text-muted-foreground line-through"}>
                            {feature.name}
                          </span>
                          {'subtext' in feature && feature.subtext && (
                            <div className="text-sm text-muted-foreground mt-1">{feature.subtext}</div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                  <Button
                    className={`w-full py-6 font-semibold rounded-xl ${
                      plan.buttonVariant === "default"
                        ? "cro-gradient text-white hover:opacity-90 glow-effect shadow-xl"
                        : "border-primary/50 hover:bg-primary/10"
                    }`}
                    variant={plan.buttonVariant}
                    data-testid={`button-select-${plan.id.toLowerCase()}`}
                    disabled={checkoutLoading !== null || (subscription?.plan === plan.id && plan.id !== "FREE")}
                    onClick={() => {
                      if (!isAuthenticated) {
                        window.location.href = '/api/login';
                      } else if (plan.id === "FREE") {
                        window.location.href = '/';
                      } else if (plan.id === "PRO") {
                        handleCheckout('PRO');
                      } else if (plan.id === "AGENCY") {
                        handleCheckout('AGENCY');
                      }
                    }}
                  >
                    {checkoutLoading === plan.id ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Loading...
                      </>
                    ) : subscription?.plan === plan.id && plan.id !== "FREE" ? (
                      "Current Plan"
                    ) : (
                      plan.buttonText
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* FAQ Section */}
          <div className="mt-20 text-center max-w-4xl mx-auto">
            <h3 className="text-3xl font-bold text-foreground mb-8">Frequently Asked Questions</h3>
            <div className="grid md:grid-cols-2 gap-6 text-left">
              <div className="bg-card p-6 rounded-xl border border-primary/30">
                <h4 className="font-semibold text-foreground mb-2">Can I change plans anytime?</h4>
                <p className="text-muted-foreground">Yes! Upgrade or downgrade your plan at any time. Changes take effect immediately.</p>
              </div>
              <div className="bg-card p-6 rounded-xl border border-primary/30">
                <h4 className="font-semibold text-foreground mb-2">What payment methods do you accept?</h4>
                <p className="text-muted-foreground">We accept all major credit cards, debit cards, and digital payment methods through Stripe.</p>
              </div>
              <div className="bg-card p-6 rounded-xl border border-primary/30">
                <h4 className="font-semibold text-foreground mb-2">Is there a free trial?</h4>
                <p className="text-muted-foreground">The FREE plan is always free with 1 analysis per month. Pro includes a 7-day free trial.</p>
              </div>
              <div className="bg-card p-6 rounded-xl border border-primary/30">
                <h4 className="font-semibold text-foreground mb-2">What happens after I reach my limit?</h4>
                <p className="text-muted-foreground">You can upgrade to a higher tier anytime, or wait until next month when your limit resets.</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-card border-t border-border mt-16">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="text-center text-muted-foreground">
            <p>&copy; 2024 CRO Audit Pro. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
