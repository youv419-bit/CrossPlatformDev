import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Globe, Building, Search, BarChart, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { auditRequestSchema, type AuditRequest, type PDPAuditResults } from "@shared/schema";

interface AuditFormProps {
  onAuditStart: (url: string) => void;
  onAuditComplete: (results: PDPAuditResults) => void;
}

export default function AuditForm({ onAuditStart, onAuditComplete }: AuditFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const form = useForm<AuditRequest>({
    resolver: zodResolver(auditRequestSchema),
    defaultValues: {
      websiteUrl: "",
      businessContext: "",
    },
  });

  const onSubmit = async (data: AuditRequest) => {
    setIsSubmitting(true);
    onAuditStart(data.websiteUrl);

    try {
      const response = await fetch("/api/audits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        
        // Special handling for authentication errors
        if (response.status === 401) {
          toast({
            title: "Authentication Required",
            description: "Please sign in to generate audit reports.",
            variant: "destructive",
            action: (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => window.location.href = '/api/login'}
                className="gap-2"
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </Button>
            ),
          });
          setIsSubmitting(false);
          return;
        }
        
        throw new Error(errorData.message || "Failed to generate audit");
      }

      const results = await response.json();
      onAuditComplete(results);
      
      toast({
        title: "PDP Audit Complete!",
        description: "Your Product Detail Page audit has been generated successfully.",
      });
    } catch (error) {
      console.error("Error generating audit:", error);
      toast({
        title: "Audit Failed",
        description: (error as Error).message || "Failed to generate audit. Please try again.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      {/* Login Notice for Unauthenticated Users */}
      {!authLoading && !isAuthenticated && (
        <div className="max-w-4xl mx-auto mb-6 p-4 bg-primary/10 border border-primary/30 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <LogIn className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium text-foreground">Sign in required</p>
                <p className="text-xs text-muted-foreground">Please sign in to generate CRO audit reports</p>
              </div>
            </div>
            <Button 
              variant="default"
              size="sm"
              onClick={() => window.location.href = '/api/login'}
              className="cro-gradient text-white"
            >
              <LogIn className="mr-2 h-4 w-4" />
              Sign In
            </Button>
          </div>
        </div>
      )}
      
      {/* Form Card */}
      <Card className="max-w-4xl mx-auto mb-16 border-primary/30 shadow-2xl glow-effect">
        <CardContent className="p-10">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              {/* Website URL */}
              <FormField
                control={form.control}
                name="websiteUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center text-sm font-semibold text-foreground">
                      <Globe className="mr-2 h-4 w-4 text-primary" />
                      Website URL
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="https://example.com"
                        className="text-lg py-3"
                        data-testid="input-website-url"
                      />
                    </FormControl>
                    <FormDescription>
                      Enter the main website URL. We'll automatically find your homepage and product pages for analysis.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Business Context */}
              <FormField
                control={form.control}
                name="businessContext"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center text-sm font-semibold text-foreground">
                      <Building className="mr-2 h-4 w-4 text-primary" />
                      Business Context (Optional)
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Describe your business, target audience, products, or specific goals..."
                        className="min-h-[100px]"
                        data-testid="textarea-business-context"
                      />
                    </FormControl>
                    <FormDescription>
                      Tell us about your business to get more targeted recommendations.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Audit Coverage Info */}
              <div className="bg-primary/10 p-4 rounded-lg border border-primary/30">
                <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center">
                  <BarChart className="mr-2 h-4 w-4 text-primary" />
                  What We'll Analyze
                </h4>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p>• <strong className="text-foreground">Homepage Analysis:</strong> Overall structure and conversion elements</p>
                  <p>• <strong className="text-foreground">Product Page Analysis:</strong> 20 essential PDP criteria including:</p>
                  <div className="ml-4 mt-2 grid grid-cols-2 gap-1 text-xs">
                    <span>✓ Product titles & pricing</span>
                    <span>✓ Call-to-action placement</span>
                    <span>✓ Media gallery quality</span>
                    <span>✓ Social proof & reviews</span>
                    <span>✓ Shipping & returns info</span>
                    <span>✓ Mobile optimization</span>
                    <span>✓ Payment trust signals</span>
                    <span>✓ Performance metrics</span>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full text-lg py-6 cro-gradient text-white hover:opacity-90 disabled:opacity-50 glow-effect shadow-xl font-semibold rounded-xl"
                data-testid="button-generate-audit"
              >
                {isSubmitting ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current mr-3"></div>
                    Analyzing Website...
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    <Search className="mr-3 h-5 w-5" />
                    Generate Free PDP Audit
                  </div>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Features Grid */}
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h3 className="text-3xl font-bold text-foreground mb-3">Powered by Advanced Analysis</h3>
          <p className="text-muted-foreground">Everything you need to optimize your conversion rate</p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          <div className="group p-8 bg-card rounded-2xl border border-primary/30 hover:border-primary/60 transition-all hover:shadow-2xl hover:shadow-primary/20">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary/20 transition-all">
              <BarChart className="h-8 w-8 text-primary" />
            </div>
            <h4 className="font-bold text-foreground text-xl mb-3">20-Point PDP Analysis</h4>
            <p className="text-muted-foreground leading-relaxed">Comprehensive evaluation against industry best practices and conversion optimization standards</p>
          </div>
          <div className="group p-8 bg-card rounded-2xl border border-primary/30 hover:border-primary/60 transition-all hover:shadow-2xl hover:shadow-primary/20">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary/20 transition-all">
              <Globe className="h-8 w-8 text-primary" />
            </div>
            <h4 className="font-bold text-foreground text-xl mb-3">Smart Page Discovery</h4>
            <p className="text-muted-foreground leading-relaxed">AI automatically finds and analyzes your most important pages for maximum impact</p>
          </div>
          <div className="group p-8 bg-card rounded-2xl border border-primary/30 hover:border-primary/60 transition-all hover:shadow-2xl hover:shadow-primary/20">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary/20 transition-all">
              <Building className="h-8 w-8 text-primary" />
            </div>
            <h4 className="font-bold text-foreground text-xl mb-3">Actionable Insights</h4>
            <p className="text-muted-foreground leading-relaxed">Get specific, implementable recommendations to boost your revenue today</p>
          </div>
        </div>
      </div>
    </div>
  );
}