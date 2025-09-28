import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Globe, Building, Search, BarChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { auditRequestSchema, type AuditRequest, type PDPAuditResults } from "@shared/schema";

interface AuditFormProps {
  onAuditStart: (url: string) => void;
  onAuditComplete: (results: PDPAuditResults) => void;
}

export default function AuditForm({ onAuditStart, onAuditComplete }: AuditFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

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
      {/* Hero Section */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Product Detail Page (PDP) Audit</h2>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Get comprehensive analysis of your website's homepage and product pages against 20 essential PDP criteria to improve conversion rates.
        </p>
      </div>

      {/* Form Card */}
      <Card className="max-w-3xl mx-auto mb-12">
        <CardContent className="p-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              {/* Website URL */}
              <FormField
                control={form.control}
                name="websiteUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center text-sm font-semibold text-gray-900">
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
                    <FormLabel className="flex items-center text-sm font-semibold text-gray-900">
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
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <h4 className="text-sm font-semibold text-blue-900 mb-2 flex items-center">
                  <BarChart className="mr-2 h-4 w-4" />
                  What We'll Analyze
                </h4>
                <div className="text-sm text-blue-800 space-y-1">
                  <p>• <strong>Homepage Analysis:</strong> Overall structure and conversion elements</p>
                  <p>• <strong>Product Page Analysis:</strong> 20 essential PDP criteria including:</p>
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
                className="w-full text-lg py-3 bg-primary hover:bg-primary/90 disabled:opacity-50"
                data-testid="button-generate-audit"
              >
                {isSubmitting ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Analyzing Website...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <Search className="mr-2 h-5 w-5" />
                    Generate PDP Audit
                  </div>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Features Section */}
      <div className="text-center">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Technical Analysis Features</h3>
        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <div className="p-4">
            <BarChart className="h-8 w-8 text-primary mx-auto mb-2" />
            <h4 className="font-semibold text-gray-900">20-Point PDP Analysis</h4>
            <p className="text-sm text-gray-600">Comprehensive evaluation against industry best practices</p>
          </div>
          <div className="p-4">
            <Globe className="h-8 w-8 text-primary mx-auto mb-2" />
            <h4 className="font-semibold text-gray-900">Auto Page Discovery</h4>
            <p className="text-sm text-gray-600">Automatically finds and analyzes your key pages</p>
          </div>
          <div className="p-4">
            <Building className="h-8 w-8 text-primary mx-auto mb-2" />
            <h4 className="font-semibold text-gray-900">Actionable Insights</h4>
            <p className="text-sm text-gray-600">Get specific recommendations to improve conversions</p>
          </div>
        </div>
      </div>
    </div>
  );
}