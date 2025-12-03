export interface Synthesis {
  summary: string;
  commonThemes: string[];
  uniqueInsights: string[];
  codeExample?: string;
  finalVerdict: string;
}

export interface Recommendation {
  priority: number;
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high' | 'critical';
}

export interface ResultsPanelProps {
  synthesis?: string;
  recommendations?: string;
  loading?: string | boolean;
}
