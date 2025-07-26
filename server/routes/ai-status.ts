// AI Provider Status API
import { Express } from 'express';
import { multiAI } from '../services/ai-providers';

export function registerAIStatusRoutes(app: Express) {
  // Get available AI providers
  app.get('/api/ai/status', (req, res) => {
    const availableProviders = multiAI.getAvailableProviders();
    const bestProvider = multiAI.getBestProvider();
    
    const providerInfo = {
      claude: {
        name: 'Anthropic Claude',
        description: 'Most reliable and detailed analysis',
        available: availableProviders.includes('claude'),
        recommended: true
      },
      gemini: {
        name: 'Google Gemini',
        description: 'Fast and cost-effective analysis',
        available: availableProviders.includes('gemini'),
        recommended: true
      },
      openai: {
        name: 'OpenAI GPT-4',
        description: 'Comprehensive analysis (may have quota limits)',
        available: availableProviders.includes('openai'),
        recommended: false
      }
    };

    res.json({
      bestProvider,
      availableProviders,
      providerInfo,
      hasAnyProvider: availableProviders.length > 0
    });
  });
}