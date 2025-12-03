/**
 * Client for calling polyglot analysis services
 */

import { Issue, PolyglotServiceResponse, PolyglotServiceConfig } from '../types';

export class PolyglotClient {
  private config: PolyglotServiceConfig;

  constructor(config: PolyglotServiceConfig) {
    this.config = config;
  }

  /**
   * Call all polyglot services in parallel
   */
  async analyzeWithAllServices(
    code: string,
    language: string,
    issues: Issue[]
  ): Promise<PolyglotServiceResponse[]> {
    const services = [
      { name: 'python', url: this.config.pythonServiceUrl },
      { name: 'nodejs', url: this.config.nodejsServiceUrl },
      { name: 'rust', url: this.config.rustServiceUrl }
    ];

    const results = await Promise.allSettled(
      services.map(service => this.callService(service.url, code, language, issues))
    );

    // Return only successful results
    return results
      .filter((r): r is PromiseFulfilledResult<PolyglotServiceResponse> => r.status === 'fulfilled')
      .map(r => r.value);
  }

  /**
   * Call individual polyglot service
   */
  private async callService(
    serviceUrl: string,
    code: string,
    language: string,
    issues: Issue[]
  ): Promise<PolyglotServiceResponse> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    try {
      const response = await fetch(`${serviceUrl}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          code,
          language,
          issues
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`Service returned ${response.status}`);
      }

      const data = await response.json();
      
      // Log the response for debugging
      console.log(`Polyglot service response from ${serviceUrl}:`, JSON.stringify(data, null, 2));
      
      return data as PolyglotServiceResponse;
    } catch (error) {
      console.error(`Failed to call service ${serviceUrl}:`, error);
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Call Python service
   */
  async callPythonService(
    code: string,
    language: string,
    issues: Issue[]
  ): Promise<PolyglotServiceResponse> {
    return this.callService(this.config.pythonServiceUrl, code, language, issues);
  }

  /**
   * Call Node.js service
   */
  async callNodejsService(
    code: string,
    language: string,
    issues: Issue[]
  ): Promise<PolyglotServiceResponse> {
    return this.callService(this.config.nodejsServiceUrl, code, language, issues);
  }

  /**
   * Call Rust service
   */
  async callRustService(
    code: string,
    language: string,
    issues: Issue[]
  ): Promise<PolyglotServiceResponse> {
    return this.callService(this.config.rustServiceUrl, code, language, issues);
  }
}
