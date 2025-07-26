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
  const [selectedScreenshots, setSelectedScreenshots] = useState<File[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const { toast } = useToast();

  const form = useForm<AuditRequest>({
    resolver: zodResolver(auditRequestSchema),
    defaultValues: {
      websiteUrl: "",
      businessContext: "",
    },
  });

  const handleScreenshotSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const validFiles = files.filter(file => {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: `${file.name} is too large. Please select files smaller than 10MB`,
          variant: "destructive",
        });
        return false;
      }
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid file type",
          description: `${file.name} is not an image file`,
          variant: "destructive",
        });
        return false;
      }
      return true;
    });
    
    setSelectedScreenshots(prev => [...prev, ...validFiles].slice(0, 5)); // Max 5 screenshots
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const validFiles = files.filter(file => {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: `${file.name} is too large. Please select files smaller than 10MB`,
          variant: "destructive",
        });
        return false;
      }
      
      const validTypes = ['.pdf', '.docx', '.pptx'];
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
      if (!validTypes.includes(fileExtension)) {
        toast({
          title: "Invalid file type",
          description: `${file.name} must be PDF, Word, or PowerPoint format`,
          variant: "destructive",
        });
        return false;
      }
      return true;
    });
    
    setSelectedFiles(prev => [...prev, ...validFiles].slice(0, 3)); // Max 3 files
  };

  const removeScreenshot = (index: number) => {
    setSelectedScreenshots(prev => prev.filter((_, i) => i !== index));
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: AuditRequest, useUltimate: boolean = false) => {
    setIsSubmitting(true);
    onAuditStart(data.websiteUrl);

    try {
      const formData = new FormData();
      formData.append("websiteUrl", data.websiteUrl);
      if (data.businessContext) {
        formData.append("businessContext", data.businessContext);
      }
      // Add multiple screenshots
      selectedScreenshots.forEach(file => {
        formData.append("screenshot", file);
      });
      
      // Add multiple files (PDF/Word/PowerPoint)
      selectedFiles.forEach(file => {
        formData.append("files", file);
      });

      const endpoint = useUltimate ? "/api/audits/ultimate" : "/api/audits";
      const response = await fetch(endpoint, {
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
        title: `${useUltimate ? 'Ultimate' : 'Standard'} Audit Complete!`,
        description: `Your ${useUltimate ? 'pixel-perfect browser-based' : 'comprehensive'} CRO audit has been generated successfully.`,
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
                    {selectedScreenshots.length > 0 
                      ? `${selectedScreenshots.length} screenshot(s) selected` 
                      : "Upload screenshots for visual analysis (up to 5)"}
                  </p>
                  <p className="text-sm text-gray-500 mb-4">Supports PNG, JPG up to 10MB each</p>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleScreenshotSelect}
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

              {/* File Upload Section */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  <Image className="mr-2 h-4 w-4 text-primary inline" />
                  Document Analysis <span className="text-gray-600 font-normal">(Optional)</span>
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary transition-colors">
                  <CloudUpload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-600 mb-2">
                    {selectedFiles.length > 0 
                      ? `${selectedFiles.length} file(s) selected for analysis` 
                      : "Upload PDF, Word, or PowerPoint files for content analysis (up to 3)"}
                  </p>
                  <p className="text-sm text-gray-500 mb-4">Supports .pdf, .docx, .pptx up to 10MB each</p>
                  <input
                    type="file"
                    accept=".pdf,.docx,.pptx"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('file-upload')?.click()}
                    className="mr-2"
                  >
                    Choose Files
                  </Button>
                </div>
                
                {/* Display selected files */}
                {selectedFiles.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-sm font-medium text-gray-700">Selected Files:</p>
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                        <span className="text-sm text-gray-600">{file.name}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFile(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Display selected screenshots */}
                {selectedScreenshots.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-sm font-medium text-gray-700">Selected Screenshots:</p>
                    {selectedScreenshots.map((file, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                        <span className="text-sm text-gray-600">{file.name}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeScreenshot(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 space-y-3">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 text-lg font-semibold bg-primary hover:bg-blue-700 transform hover:scale-[1.02] transition-all duration-200"
                  onClick={() => form.handleSubmit((data) => onSubmit(data, false))()}
                >
                  <Search className="mr-3 h-5 w-5" />
                  {isSubmitting ? "Generating Standard Audit..." : "Generate Standard CRO Audit"}
                </Button>

                <Button
                  type="button"
                  disabled={isSubmitting}
                  className="w-full py-4 text-lg font-semibold bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white transform hover:scale-[1.02] transition-all duration-200"
                  onClick={() => form.handleSubmit((data) => onSubmit(data, true))()}
                >
                  <Bot className="mr-3 h-5 w-5" />
                  {isSubmitting ? "Capturing Real Browser Screenshots..." : "Launch Ultimate Audit (Real Browser Analysis)"}
                </Button>
                
                <p className="text-xs text-gray-500 text-center">
                  Ultimate Audit uses real browser rendering for pixel-perfect analysis across all devices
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
