import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, AlertCircle } from "lucide-react";

interface AIProvider {
  name: string;
  description: string;
  available: boolean;
  recommended: boolean;
}

interface AIStatus {
  bestProvider: string | null;
  availableProviders: string[];
  providerInfo: Record<string, AIProvider>;
  hasAnyProvider: boolean;
}

export default function AIProviderStatus() {
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/ai/status')
      .then(res => res.json())
      .then(data => {
        setAiStatus(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch AI status:', err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="animate-pulse">Checking AI providers...</div>
        </CardContent>
      </Card>
    );
  }

  if (!aiStatus) {
    return null;
  }

  const getProviderIcon = (available: boolean, recommended: boolean) => {
    if (available && recommended) {
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    } else if (available) {
      return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    } else {
      return <XCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getProviderBadge = (available: boolean, recommended: boolean, isBest: boolean) => {
    if (isBest) {
      return <Badge className="bg-green-100 text-green-800">Active</Badge>;
    } else if (available && recommended) {
      return <Badge className="bg-blue-100 text-blue-800">Available</Badge>;
    } else if (available) {
      return <Badge variant="secondary">Limited</Badge>;
    } else {
      return <Badge variant="outline">Unavailable</Badge>;
    }
  };

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center text-lg">
          AI Analysis Status
          {aiStatus.hasAnyProvider ? (
            <CheckCircle className="ml-2 h-5 w-5 text-green-500" />
          ) : (
            <XCircle className="ml-2 h-5 w-5 text-red-500" />
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <p className="text-sm text-green-600 mb-4 font-medium">
            ✅ Using <strong>Technical Audit Engine</strong> - No AI required for reliable CRO analysis
          </p>
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
            <h4 className="font-medium text-green-800 mb-2">Non-AI Technical Analysis</h4>
            <ul className="text-sm text-green-700 space-y-1">
              <li>• Real website HTML/CSS analysis</li>
              <li>• Performance metrics calculation</li>
              <li>• SEO foundation assessment</li>
              <li>• Mobile responsiveness testing</li>
              <li>• CRO best practices evaluation</li>
            </ul>
          </div>
          
          {aiStatus.hasAnyProvider && (
            <details className="text-sm">
              <summary className="cursor-pointer text-gray-600 hover:text-gray-800">View available AI providers (not currently used)</summary>
              <div className="mt-3 grid gap-3">
                {Object.entries(aiStatus.providerInfo).map(([key, provider]) => {
                  const isBest = key === aiStatus.bestProvider;
                  return (
                    <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        {getProviderIcon(provider.available, provider.recommended)}
                        <div>
                          <div className="font-medium">{provider.name}</div>
                          <div className="text-sm text-gray-500">{provider.description}</div>
                        </div>
                      </div>
                      {getProviderBadge(provider.available, provider.recommended, isBest)}
                    </div>
                  );
                })}
              </div>
            </details>
          )}
          
          {!aiStatus.hasAnyProvider && (
            <div className="text-center py-4">
              <XCircle className="mx-auto h-8 w-8 text-red-500 mb-2" />
              <p className="text-sm text-gray-600">No AI providers configured</p>
              <p className="text-xs text-gray-500 mt-1">
                Technical audit engine works independently without AI
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}