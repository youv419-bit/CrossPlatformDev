import { useState } from "react";
import { ChartLine, History, User, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import AuditForm from "@/components/audit-form";
import AuditResults from "@/components/audit-results";
import LoadingState from "@/components/loading-state";
import type { PDPAuditResults as AuditResultsType } from "@shared/schema";

export default function Home() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [currentView, setCurrentView] = useState<'form' | 'loading' | 'results'>('form');
  const [auditResults, setAuditResults] = useState<AuditResultsType | null>(null);
  const [auditedUrl, setAuditedUrl] = useState<string>("");

  const handleAuditStart = (url: string) => {
    setAuditedUrl(url);
    setCurrentView('loading');
  };

  const handleAuditComplete = (results: AuditResultsType & { id?: number }) => {
    setAuditResults(results);
    setCurrentView('results');
  };

  const handleNewAudit = () => {
    setCurrentView('form');
    setAuditResults(null);
    setAuditedUrl("");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 sticky top-0 z-50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 cro-gradient rounded-xl flex items-center justify-center glow-effect shadow-lg">
                <ChartLine className="text-white text-xl" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gradient">CRO Audit Pro</h1>
                <p className="text-xs text-muted-foreground">AI-Powered Conversion Optimization</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              {!authLoading && !isAuthenticated ? (
                <>
                  <Link href="/pricing">
                    <Button variant="ghost" className="text-muted-foreground hover:text-foreground hover:bg-primary/10">
                      <CreditCard className="mr-2 h-4 w-4" />
                      Pricing
                    </Button>
                  </Link>
                  <Button 
                    className="cro-gradient text-white hover:opacity-90 glow-effect shadow-lg"
                    onClick={() => window.location.href = '/api/login'}
                  >
                    Sign In
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/history">
                    <Button variant="ghost" className="text-muted-foreground hover:text-foreground hover:bg-primary/10">
                      <History className="mr-2 h-4 w-4" />
                      History
                    </Button>
                  </Link>
                  <Link href="/pricing">
                    <Button variant="ghost" className="text-muted-foreground hover:text-foreground hover:bg-primary/10">
                      <CreditCard className="mr-2 h-4 w-4" />
                      Upgrade
                    </Button>
                  </Link>
                  <Button 
                    className="cro-gradient text-white hover:opacity-90 glow-effect shadow-lg"
                    onClick={() => window.location.href = '/api/logout'}
                  >
                    <User className="mr-2 h-4 w-4" />
                    {user?.email || 'Account'}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content with Hero Pattern */}
      <main className="relative hero-pattern">
        <div className="max-w-7xl mx-auto px-6 py-12">
          {currentView === 'form' && (
            <div className="space-y-12">
              {/* Hero Section */}
              <div className="text-center space-y-6 py-8">
                <div className="inline-block">
                  <span className="px-4 py-2 bg-primary/10 border border-primary/30 rounded-full text-sm text-primary font-medium">
                    Product Detail Page Analysis
                  </span>
                </div>
                <h2 className="text-5xl md:text-6xl font-bold text-foreground leading-tight">
                  Optimize Your
                  <br />
                  <span className="text-gradient">Conversion Rate</span>
                </h2>
                <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                  AI-powered analysis of your website's product pages. Get actionable insights to boost conversions and revenue.
                </p>
              </div>

              <AuditForm 
                onAuditStart={handleAuditStart}
                onAuditComplete={handleAuditComplete}
              />
            </div>
          )}
          
          {currentView === 'loading' && (
            <LoadingState />
          )}
          
          {currentView === 'results' && auditResults && (
            <AuditResults 
              results={auditResults}
              websiteUrl={auditedUrl}
              onNewAudit={handleNewAudit}
            />
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-card border-t border-border mt-16">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 cro-gradient rounded-lg flex items-center justify-center glow-effect">
                  <ChartLine className="text-primary-foreground text-lg" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">CRO Audit Pro</h3>
                  <p className="text-sm text-muted-foreground">Professional Conversion Optimization</p>
                </div>
              </div>
              <p className="text-muted-foreground mb-4 max-w-md">
                Advanced AI-powered CRO audits that help businesses optimize their conversion rates and maximize revenue potential.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-foreground">Features</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">20-Point PDP Analysis</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">AI-Powered Insights</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Export Reports</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Mobile Optimization</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-foreground">Support</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">Documentation</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Contact Support</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">FAQ</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Tutorials</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border mt-8 pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2024 CRO Audit Pro. All rights reserved. | Privacy Policy | Terms of Service</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
