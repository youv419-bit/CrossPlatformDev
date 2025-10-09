import { useQuery } from "@tanstack/react-query";
import { ChartLine, Calendar, BarChart, Download, ArrowLeft, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FileText, Presentation, File } from "lucide-react";
import { Link } from "wouter";
import type { Audit } from "@shared/schema";

export default function AuditHistory() {
  const { data: audits, isLoading } = useQuery({
    queryKey: ['/api/audits'],
    queryFn: async () => {
      const response = await fetch('/api/audits');
      if (!response.ok) throw new Error('Failed to fetch audits');
      return response.json() as Promise<Audit[]>;
    }
  });

  const handleExportPDF = (auditId: number) => {
    window.open(`/api/audits/${auditId}/export/pdf`, '_blank');
  };

  const handleExportPPT = (auditId: number) => {
    window.open(`/api/audits/${auditId}/export/ppt`, '_blank');
  };

  const handleExportDOCX = (auditId: number) => {
    window.open(`/api/audits/${auditId}/export/docx`, '_blank');
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getScoreColor = (score: number | null) => {
    if (!score) return 'text-muted-foreground';
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    return 'text-red-400';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-card/50 backdrop-blur-lg border-b border-border">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center space-x-3">
              <Link href="/">
                <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Home
                </Button>
              </Link>
              <div className="w-10 h-10 cro-gradient rounded-lg flex items-center justify-center glow-effect">
                <ChartLine className="text-primary-foreground text-lg" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">Audit History</h1>
                <p className="text-sm text-muted-foreground">Your CRO audit reports</p>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <div className="w-16 h-16 cro-gradient rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse glow-effect">
                <BarChart className="text-primary-foreground h-8 w-8" />
              </div>
              <p className="text-muted-foreground">Loading your audit history...</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card/50 backdrop-blur-lg border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center space-x-3">
            <Link href="/">
              <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
              </Button>
            </Link>
            <div className="w-10 h-10 cro-gradient rounded-lg flex items-center justify-center glow-effect">
              <ChartLine className="text-primary-foreground text-lg" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Audit History</h1>
              <p className="text-sm text-muted-foreground">Your CRO audit reports</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {!audits || audits.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-6">
              <BarChart className="text-muted-foreground h-8 w-8" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-3">No Audits Yet</h3>
            <p className="text-muted-foreground mb-6">You haven't run any CRO audits yet. Start by analyzing your first website!</p>
            <Link href="/">
              <Button className="cro-gradient text-primary-foreground hover:opacity-90 glow-effect">
                <ChartLine className="mr-2 h-4 w-4" />
                Run Your First Audit
              </Button>
            </Link>
          </div>
        ) : (
          <div>
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-foreground mb-2">Your CRO Audits</h2>
              <p className="text-muted-foreground">View and download your previous conversion optimization reports</p>
            </div>

            <div className="grid gap-6">
              {audits.map((audit) => (
                <Card key={audit.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900 truncate">
                            {audit.websiteUrl.replace(/https?:\/\//, '')}
                          </h3>
                          {audit.overallScore && (
                            <Badge 
                              variant="outline" 
                              className={`${getScoreColor(audit.overallScore)} border-current`}
                            >
                              {audit.overallScore}/100
                            </Badge>
                          )}
                        </div>
                        
                        <div className="flex items-center space-x-6 text-sm text-gray-600 mb-3">
                          <div className="flex items-center">
                            <Calendar className="mr-1 h-4 w-4" />
                            {formatDate(audit.createdAt)}
                          </div>
                          {audit.priorityIssues && (
                            <div className="flex items-center">
                              <span className="text-amber-600">⚠️</span>
                              <span className="ml-1">{audit.priorityIssues} priority issues</span>
                            </div>
                          )}
                          {audit.estimatedImpact && (
                            <div className="flex items-center">
                              <BarChart className="mr-1 h-4 w-4 text-green-600" />
                              <span className="text-green-600">{audit.estimatedImpact} impact</span>
                            </div>
                          )}
                        </div>

                        {audit.businessContext && (
                          <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                            Context: {audit.businessContext}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center space-x-2 ml-4">
                        <Button variant="outline" size="sm">
                          <Eye className="mr-2 h-4 w-4" />
                          View Report
                        </Button>
                        
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="sm">
                              <Download className="mr-2 h-4 w-4" />
                              Export
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => handleExportPDF(audit.id)}>
                              <FileText className="mr-2 h-4 w-4" />
                              PDF Report
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleExportPPT(audit.id)}>
                              <Presentation className="mr-2 h-4 w-4" />
                              PowerPoint
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleExportDOCX(audit.id)}>
                              <File className="mr-2 h-4 w-4" />
                              Word Document
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    {audit.mobileScore !== null && (
                      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">Mobile Score:</span>
                          <span className={`font-medium ${getScoreColor(audit.mobileScore)}`}>
                            {audit.mobileScore}/100
                          </span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}