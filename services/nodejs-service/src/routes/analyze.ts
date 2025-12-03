import { Router, Request, Response } from 'express';
import { AnalysisRequest, AnalysisResponse } from '../models/types';
import { CodeAnalyzer } from '../services/analyzer';

const router = Router();
const analyzer = new CodeAnalyzer();

router.post('/analyze', async (req: Request, res: Response): Promise<void> => {
  try {
    const request: AnalysisRequest = req.body;
    
    // Validation
    if (!request.code || !request.language) {
      res.status(400).json({ 
        error: 'Missing required fields: code, language' 
      });
      return;
    }
    
    if (typeof request.code !== 'string' || request.code.trim().length === 0) {
      res.status(400).json({
        error: 'Code must be a non-empty string'
      });
      return;
    }
    
    if (!Array.isArray(request.issues)) {
      request.issues = [];
    }
    
    // Check if this service should handle this language
    const jsLanguages = ['javascript', 'js', 'typescript', 'ts', 'node', 'nodejs'];
    if (!jsLanguages.includes(request.language.toLowerCase())) {
      console.log(`Skipping analysis - this is ${request.language} code, not JavaScript/TypeScript`);
      res.json({
        service: 'nodejs',
        insights: [`Skipping Node.js analysis - this is ${request.language} code`],
        suggestions: [],
        code_example: null
      });
      return;
    }
    
    const result: AnalysisResponse = await analyzer.analyze(
      request.code,
      request.issues
    );
    
    res.json(result);
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ 
      error: 'Analysis failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.get('/health', (_req: Request, res: Response) => {
  res.json({ 
    status: 'healthy', 
    service: 'nodejs-analysis',
    timestamp: new Date().toISOString()
  });
});

export default router;
