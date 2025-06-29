import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Globe, Building, Image, Search, Gauge, Bot, Download, CloudUpload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { auditRequestSchema, type AuditRequest, type AuditResults } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

interface AuditFormProps {
  onAuditStart: (url: string) => void;
  onAuditComplete: (results: AuditResults) => void;
}

export default function AuditForm({ onAuditStart, onAuditComplete }: AuditFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();

  const form = useForm<AuditRequest>({
    resolver: zodResolver(auditRequestSchema),
    defaultValues: {
      websiteUrl: "",
      businessContext: "",
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select a file smaller than 10MB",
          variant: "destructive",
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const onSubmit = async (data: AuditRequest) => {
    setIsSubmitting(true);
    onAuditStart(data.websiteUrl);

    try {
      const formData = new FormData();
      formData.append("websiteUrl", data.websiteUrl);
      if (data.businessContext) {
        formData.append("businessContext", data.businessContext);
      }
      if (selectedFile) {
        formData.append("screenshot", selectedFile);
      }

      const response = await fetch("/api/audits", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to generate audit");
      }

      const results = await response.json();
      onAuditComplete(results);
      
      toast({
        title: "Audit Complete!",
        description: "Your CRO audit has been generated successfully.",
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
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Comprehensive CRO Website Audit</h2>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Get expert-level conversion rate optimization insights for your website. Our AI-powered audit analyzes 11 critical areas to boost your conversions.
        </p>
      </div>

      {/* Form Card */}
      <Card className="max-w-4xl mx-auto mb-12">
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
                        placeholder="https://example.com"
                        {...field}
                        className="text-gray-900"
                      />
                    </FormControl>
                    <FormDescription>
                      Enter the complete URL of the website you want to audit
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
                      Business Context <span className="text-gray-600 font-normal">(Optional)</span>
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe your business, target audience, main conversion goals, or any specific areas of concern..."
                        rows={4}
                        className="text-gray-900 resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Additional context helps provide more targeted recommendations
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Screenshot Upload */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  <Image className="mr-2 h-4 w-4 text-primary inline" />
                  Screenshot Analysis <span className="text-gray-600 font-normal">(Optional)</span>
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary transition-colors">
                  <CloudUpload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-600 mb-2">
                    {selectedFile ? selectedFile.name : "Upload a screenshot for visual analysis"}
                  </p>
                  <p className="text-sm text-gray-500 mb-4">Supports PNG, JPG up to 10MB</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="screenshot-upload"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('screenshot-upload')?.click()}
                  >
                    Choose File
                  </Button>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-4">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 text-lg font-semibold bg-primary hover:bg-blue-700 transform hover:scale-[1.02] transition-all duration-200"
                >
                  <Search className="mr-3 h-5 w-5" />
                  {isSubmitting ? "Generating Audit..." : "Generate CRO Audit"}
                </Button>
                <p className="text-sm text-gray-500 text-center mt-3">
                  Audit typically takes 30-60 seconds to complete
                </p>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Features Grid */}
      <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
        <Card className="text-center p-6">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Gauge className="text-primary text-xl h-6 w-6" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">11-Point Analysis</h3>
          <p className="text-sm text-gray-600">Comprehensive audit covering all critical CRO elements</p>
        </Card>
        
        <Card className="text-center p-6">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Bot className="text-green-600 text-xl h-6 w-6" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">AI-Powered Insights</h3>
          <p className="text-sm text-gray-600">Expert-level recommendations using advanced AI analysis</p>
        </Card>
        
        <Card className="text-center p-6">
          <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Download className="text-purple-600 text-xl h-6 w-6" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">Export Ready</h3>
          <p className="text-sm text-gray-600">Professional reports ready for stakeholder sharing</p>
        </Card>
      </div>
    </div>
  );
}
