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
        {aiStatus.hasAnyProvider ? (
          <div className="space-y-3">
            <p className="text-sm text-gray-600 mb-4">
              Using <strong>{aiStatus.providerInfo[aiStatus.bestProvider!]?.name}</strong> for website analysis
            </p>
            
            <div className="grid gap-3">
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
          </div>
        ) : (
          <div className="text-center py-4">
            <XCircle className="mx-auto h-8 w-8 text-red-500 mb-2" />
            <p className="text-sm text-gray-600">No AI providers configured</p>
            <p className="text-xs text-gray-500 mt-1">
              Add ANTHROPIC_API_KEY, GEMINI_API_KEY, or OPENAI_API_KEY to enable real analysis
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}