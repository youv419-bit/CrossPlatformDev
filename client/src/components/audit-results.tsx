import { useState } from "react";
import { Calendar, BarChart, Share, Download, Plus, Rocket, ClipboardList, ChevronDown, ChevronRight, CheckCircle, AlertTriangle, XCircle, Lightbulb, FileText, Presentation, File } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { AuditResults, AuditSection } from "@shared/schema";

interface AuditResultsProps {
  results: AuditResults & { id?: number };
  websiteUrl: string;
  onNewAudit: () => void;
}

export default function AuditResults({ results, websiteUrl, onNewAudit }: AuditResultsProps) {
  const [openSections, setOpenSections] = useState<Record<number, boolean>>({});

  // Handle both Standard and Ultimate audit result formats
  const sections = results.sections || (results as any).aiAnalysis?.sections || [];
  const topRecommendations = results.topRecommendations || (results as any).aiAnalysis?.topRecommendations || [];
  
  // Extract scores from either format
  const overallScore = results.overallScore || (results as any).scores?.overall * 10 || 75;
  const mobileScore = results.mobileScore || (results as any).scores?.mobile * 10 || 70;
  const priorityIssues = results.priorityIssues || (results as any).criticalFindings?.mobileIssues?.length || 0;
  const estimatedImpact = results.estimatedImpact || "15-25%";

  const toggleSection = (index: number) => {
    setOpenSections(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'good':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'needs_attention':
        return <AlertTriangle className="h-4 w-4 text-amber-600" />;
      case 'critical':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'good':
        return <Badge className="cro-status-good">Good</Badge>;
      case 'needs_attention':
        return <Badge className="cro-status-warning">Needs Attention</Badge>;
      case 'critical':
        return <Badge className="cro-status-critical">Critical</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handleExportPDF = () => {
    if (results.id) {
      window.open(`/api/audits/${results.id}/export/pdf`, '_blank');
    }
  };

  const handleExportPPT = () => {
    if (results.id) {
      window.open(`/api/audits/${results.id}/export/ppt`, '_blank');
    }
  };

  const handleExportDOCX = () => {
    if (results.id) {
      window.open(`/api/audits/${results.id}/export/docx`, '_blank');
    }
  };

  return (
    <div>
      {/* Results Header */}
      <Card className="mb-8">
        <CardContent className="p-8">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">CRO Audit Results</h2>
              <p className="text-gray-600 mb-4">Audit completed for: {websiteUrl}</p>
              <div className="flex items-center space-x-6 text-sm">
                <div className="flex items-center text-green-600">
                  <CheckCircle className="mr-2 h-4 w-4" />
                  <span className="font-medium">Audit Complete</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <Calendar className="mr-2 h-4 w-4" />
                  <span>{formatDate(new Date())}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <BarChart className="mr-2 h-4 w-4" />
                  <span>{results.sections?.length || (results as any).aiAnalysis?.sections?.length || 0} Sections Analyzed</span>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button variant="outline">
                <Share className="mr-2 h-4 w-4" />
                Share
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button>
                    <Download className="mr-2 h-4 w-4" />
                    Export Report
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={handleExportPDF}>
                    <FileText className="mr-2 h-4 w-4" />
                    Download PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleExportPPT}>
                    <Presentation className="mr-2 h-4 w-4" />
                    Download PowerPoint
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleExportDOCX}>
                    <File className="mr-2 h-4 w-4" />
                    Download Word Doc
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Overview Cards */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-gray-900">Overall Score</h3>
              <BarChart className="h-5 w-5 text-yellow-500" />
            </div>
            <div className="text-2xl font-bold text-primary mb-1">{overallScore}/100</div>
            <p className="text-sm text-gray-600">
              {overallScore >= 80 ? "Excellent" : overallScore >= 60 ? "Good potential" : "Needs improvement"}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-gray-900">Priority Issues</h3>
              <AlertTriangle className="h-5 w-5 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-600 mb-1">{priorityIssues}</div>
            <p className="text-sm text-gray-600">High-impact fixes needed</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-gray-900">Mobile Score</h3>
              <BarChart className="h-5 w-5 text-blue-500" />
            </div>
            <div className="text-2xl font-bold text-green-600 mb-1">{mobileScore}/100</div>
            <p className="text-sm text-gray-600">
              {mobileScore >= 80 ? "Mobile ready" : "Needs mobile work"}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-gray-900">Est. Impact</h3>
              <BarChart className="h-5 w-5 text-green-500" />
            </div>
            <div className="text-2xl font-bold text-green-600 mb-1">{estimatedImpact}</div>
            <p className="text-sm text-gray-600">Potential conversion lift</p>
          </CardContent>
        </Card>
      </div>

      {/* Audit Sections */}
      <div className="space-y-6">
        {sections.map((section, index) => (
          <Collapsible key={index} open={openSections[index]} onOpenChange={() => toggleSection(index)}>
            <Card className="cro-section-card">
              <CollapsibleTrigger asChild>
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-sm">{index + 1}</span>
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900">{section.title}</h3>
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusBadge(section.status)}
                      {openSections[index] ? (
                        <ChevronDown className="h-4 w-4 text-gray-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  </div>
                </div>
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="p-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-3">Key Findings</h4>
                      <ul className="space-y-2 text-sm">
                        {section.findings.map((finding, findingIndex) => (
                          <li key={findingIndex} className="flex items-start space-x-2">
                            {getStatusIcon(section.status)}
                            <span>{finding}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-3">Recommendations</h4>
                      <ul className="space-y-2 text-sm">
                        {section.recommendations.map((rec, recIndex) => (
                          <li key={recIndex} className="flex items-start space-x-2">
                            <Lightbulb className="h-4 w-4 text-yellow-500 mt-0.5 flex-shrink-0" />
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  {section.expectedImpact && (
                    <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-center space-x-2 mb-2">
                        <BarChart className="h-4 w-4 text-primary" />
                        <span className="font-medium text-primary">Expected Impact</span>
                      </div>
                      <p className="text-sm text-gray-700">{section.expectedImpact}</p>
                    </div>
                  )}
                </div>
              </CollapsibleContent>
            </Card>
          </Collapsible>
        ))}

        {/* Top 5 Recommendations */}
        <Card className="cro-gradient text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                <Rocket className="text-white h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold">Top 5 Immediate Recommendations</h3>
            </div>
            
            <div className="space-y-4">
              {topRecommendations.map((rec, index) => (
                <div key={index} className="bg-white bg-opacity-10 rounded-lg p-4 backdrop-blur-sm">
                  <div className="flex items-start space-x-4">
                    <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="font-bold text-sm">{index + 1}</span>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-2">{rec.title}</h4>
                      <p className="text-sm text-blue-100 mb-2">{rec.description}</p>
                      <div className="flex items-center space-x-4 text-xs">
                        <span className="bg-white bg-opacity-20 px-2 py-1 rounded">
                          <Calendar className="inline mr-1 h-3 w-3" />{rec.timeEstimate}
                        </span>
                        <span className="bg-white bg-opacity-20 px-2 py-1 rounded">
                          <BarChart className="inline mr-1 h-3 w-3" />{rec.impact} Impact
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Executive Summary */}
        <Card className="bg-gray-900 text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                <ClipboardList className="text-white h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold">Executive Summary</h3>
            </div>
            <div className="prose prose-invert">
              <p className="text-gray-300 leading-relaxed">
                {results.executiveSummary}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Panel */}
      <Card className="mt-8">
        <CardContent className="p-8 text-center">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Ready to Implement These Changes?</h3>
          <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
            Get personalized implementation guidance or schedule a consultation with our CRO experts to maximize your conversion potential.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button>
              <Calendar className="mr-2 h-4 w-4" />
              Schedule Consultation
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Download Full Report
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={handleExportPDF}>
                  <FileText className="mr-2 h-4 w-4" />
                  PDF Report
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleExportPPT}>
                  <Presentation className="mr-2 h-4 w-4" />
                  PowerPoint Presentation
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleExportDOCX}>
                  <File className="mr-2 h-4 w-4" />
                  Word Document
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button 
              onClick={onNewAudit}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Plus className="mr-2 h-4 w-4" />
              Run Another Audit
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
