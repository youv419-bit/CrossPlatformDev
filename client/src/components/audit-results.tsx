import { useState } from "react";
import { Calendar, BarChart, Download, Plus, ChevronDown, ChevronRight, CheckCircle, AlertTriangle, XCircle, Globe, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { PDPAuditResults } from "@shared/schema";

interface AuditResultsProps {
  results: PDPAuditResults & { id?: number };
  websiteUrl: string;
  onNewAudit: () => void;
}

export default function AuditResults({ results, websiteUrl, onNewAudit }: AuditResultsProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [openPages, setOpenPages] = useState<Record<string, boolean>>({ homepage: true, product: true });

  const toggleSection = (pageType: string, criterionId: string) => {
    const key = `${pageType}-${criterionId}`;
    setOpenSections(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const togglePage = (pageType: string) => {
    setOpenPages(prev => ({
      ...prev,
      [pageType]: !prev[pageType]
    }));
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'partial':
        return <AlertTriangle className="h-4 w-4 text-amber-600" />;
      case 'fail':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string, score: number) => {
    const className = status === 'pass' ? 'bg-green-100 text-green-800' :
                    status === 'partial' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800';
    
    return (
      <Badge className={className}>
        {status.toUpperCase()} ({score}%)
      </Badge>
    );
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'medium':
        return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'low':
        return 'text-gray-600 bg-gray-50 border-gray-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handleExportPDF = () => {
    console.log('Export PDF clicked, audit ID:', results.id);
    if (results.id) {
      window.open(`/api/audits/${results.id}/export/pdf`, '_blank');
    } else {
      console.error('No audit ID available for PDF export');
      alert('Unable to export PDF: Audit ID not found. Please try generating a new audit.');
    }
  };

  const handleExportWord = () => {
    console.log('Export Word clicked, audit ID:', results.id);
    if (results.id) {
      window.open(`/api/audits/${results.id}/export/docx`, '_blank');
    } else {
      console.error('No audit ID available for Word export');
      alert('Unable to export Word document: Audit ID not found.');
    }
  };

  const handleExportFixReport = () => {
    console.log('Export Fix Report clicked, audit ID:', results.id);
    if (results.id) {
      window.open(`/api/audits/${results.id}/export/fix-report-pdf`, '_blank');
    } else {
      console.error('No audit ID available for Fix Report export');
      alert('Unable to export Fix Report: Audit ID not found.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">PDP Audit Results</h2>
            <p className="text-gray-600">
              Analysis completed for: <span className="font-semibold">{results.websiteUrl}</span>
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Audit Date: {formatDate(results.createdAt)}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={onNewAudit} variant="outline" className="gap-2" data-testid="button-new-audit">
              <Plus className="h-4 w-4" />
              New Audit
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="gap-2" data-testid="button-export">
                  <Download className="h-4 w-4" />
                  Export Report
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={handleExportPDF} data-testid="menu-export-pdf">
                  <Download className="h-4 w-4 mr-2" />
                  Export as PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleExportWord} data-testid="menu-export-word">
                  <Download className="h-4 w-4 mr-2" />
                  Export as Word
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleExportFixReport} data-testid="menu-export-fix-report">
                  <Download className="h-4 w-4 mr-2" />
                  CRO Fix Report (PDF)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Overall Score Card */}
      <Card>
        <CardContent className="p-6">
          <div className="grid md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600 mb-2">{results.overallScore}%</div>
              <div className="text-sm text-gray-600">Overall Score</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600 mb-2">{results.pages.length}</div>
              <div className="text-sm text-gray-600">Pages Analyzed</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-amber-600 mb-2">{results.topIssues.length}</div>
              <div className="text-sm text-gray-600">Priority Issues</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600 mb-2">20</div>
              <div className="text-sm text-gray-600">PDP Criteria</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Executive Summary */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
            <BarChart className="mr-2 h-5 w-5 text-blue-600" />
            Executive Summary
          </h3>
          <p className="text-gray-700 leading-relaxed">{results.executiveSummary}</p>
        </CardContent>
      </Card>

      {/* Top Issues */}
      {results.topIssues.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <AlertTriangle className="mr-2 h-5 w-5 text-red-600" />
              Top Priority Issues
            </h3>
            <div className="space-y-4">
              {results.topIssues.map((issue, index) => (
                <div key={index} className={`p-4 rounded-lg border ${getImpactColor(issue.impact)}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">{issue.criterion}</h4>
                      <p className="text-sm text-gray-700 mb-2">{issue.description}</p>
                      <p className="text-sm font-medium">
                        <span className="text-green-700">Recommendation:</span> {issue.recommendation}
                      </p>
                    </div>
                    <Badge className={`ml-4 ${getImpactColor(issue.impact)} border-0`}>
                      {issue.impact.toUpperCase()}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Page Analysis Details */}
      <div className="space-y-4">
        <h3 className="text-xl font-semibold text-gray-900">Detailed Page Analysis</h3>
        
        {results.pages.map((page, pageIndex) => (
          <Card key={pageIndex}>
            <CardContent className="p-6">
              <Collapsible 
                open={openPages[page.pageType]} 
                onOpenChange={() => togglePage(page.pageType)}
              >
                <CollapsibleTrigger className="flex items-center justify-between w-full text-left">
                  <div className="flex items-center">
                    {page.pageType === 'homepage' ? (
                      <Globe className="mr-3 h-5 w-5 text-blue-600" />
                    ) : (
                      <Package className="mr-3 h-5 w-5 text-green-600" />
                    )}
                    <div>
                      <h4 className="text-lg font-semibold text-gray-900 capitalize">
                        {page.pageType} Page Analysis
                      </h4>
                      <p className="text-sm text-gray-600">Score: {page.pageScore}%</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Badge className={
                      page.pageScore >= 80 ? 'bg-green-100 text-green-800' :
                      page.pageScore >= 60 ? 'bg-amber-100 text-amber-800' :
                      'bg-red-100 text-red-800'
                    }>
                      {page.pageScore}%
                    </Badge>
                    {openPages[page.pageType] ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </div>
                </CollapsibleTrigger>
                
                <CollapsibleContent className="mt-4 space-y-3">
                  <div className="text-sm text-gray-600 mb-4">
                    <p><strong>Page URL:</strong> {page.pageUrl}</p>
                    <p><strong>Page Title:</strong> {page.pageTitle}</p>
                  </div>
                  
                  <div className="space-y-3">
                    {page.criteria.map((criterion, criterionIndex) => (
                      <div key={criterionIndex} className="border border-gray-200 rounded-lg">
                        <Collapsible
                          open={openSections[`${page.pageType}-${criterion.id}`]}
                          onOpenChange={() => toggleSection(page.pageType, criterion.id)}
                        >
                          <CollapsibleTrigger className="flex items-center justify-between w-full p-4 text-left hover:bg-gray-50">
                            <div className="flex items-center space-x-3">
                              {getStatusIcon(criterion.status)}
                              <div>
                                <h5 className="font-medium text-gray-900">{criterion.name}</h5>
                                <p className="text-sm text-gray-500">Weight: {criterion.weight}</p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-3">
                              {getStatusBadge(criterion.status, criterion.score)}
                              {openSections[`${page.pageType}-${criterion.id}`] ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </div>
                          </CollapsibleTrigger>
                          
                          <CollapsibleContent className="px-4 pb-4 border-t border-gray-100">
                            <div className="pt-3 space-y-3">
                              <p className="text-sm text-gray-700">{criterion.description}</p>
                              
                              {criterion.findings.length > 0 && (
                                <div>
                                  <h6 className="text-sm font-medium text-gray-900 mb-1">Findings:</h6>
                                  <ul className="text-sm text-gray-700 space-y-1">
                                    {criterion.findings.map((finding, findingIndex) => (
                                      <li key={findingIndex} className="flex items-start">
                                        <span className="text-gray-400 mr-2">•</span>
                                        {finding}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              
                              {criterion.recommendations.length > 0 && (
                                <div>
                                  <h6 className="text-sm font-medium text-green-700 mb-1">Recommendations:</h6>
                                  <ul className="text-sm text-green-700 space-y-1">
                                    {criterion.recommendations.map((rec, recIndex) => (
                                      <li key={recIndex} className="flex items-start">
                                        <span className="text-green-400 mr-2">→</span>
                                        {rec}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              
                              <div className="text-xs text-gray-500 mt-2">
                                <strong>Detection Method:</strong> {criterion.detectMethod}
                              </div>
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      </div>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Scoring Summary */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Audit Summary</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Score Breakdown</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Weighted Score:</span>
                  <span className="font-medium">{results.totalWeightedScore} / {results.maxPossibleScore}</span>
                </div>
                <div className="flex justify-between">
                  <span>Overall Performance:</span>
                  <span className="font-medium">{results.overallScore}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Pages Analyzed:</span>
                  <span className="font-medium">{results.pages.length}</span>
                </div>
              </div>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Next Steps</h4>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>• Focus on high-impact criteria first</li>
                <li>• Address critical issues before partial ones</li>
                <li>• Implement changes incrementally</li>
                <li>• Re-audit after improvements</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}