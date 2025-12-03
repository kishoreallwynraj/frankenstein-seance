import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Persona } from './types';

@Component({
  selector: 'app-persona-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="persona-card" [style.animation-delay]="animationDelay">
      <div class="persona-header">
        <div class="persona-avatar" [class]="'avatar-' + getAvatarClass()">
          {{ getInitials() }}
        </div>
        <div class="persona-info">
          <h3 class="persona-name">{{ persona.name }}</h3>
          <p class="persona-era">{{ persona.era }} • {{ persona.language }}</p>
        </div>
      </div>
      
      <div class="persona-response">
        <p [innerHTML]="formatResponse()"></p>
      </div>
      
      <div *ngIf="persona.codeExample" class="code-example">
        <div class="code-header">Code Example</div>
        <pre><code [innerHTML]="highlightCode()"></code></pre>
      </div>
    </div>
  `,
  styles: [`
    .persona-card {
      background: rgba(20, 20, 30, 0.8);
      border: 1px solid rgba(100, 255, 100, 0.3);
      border-radius: 12px;
      padding: 1.5rem;
      margin-bottom: 1.5rem;
      animation: fadeInGlow 0.8s ease-out forwards;
      opacity: 0;
      box-shadow: 0 4px 20px rgba(0, 255, 0, 0.1);
      transition: all 0.3s ease;
    }
    
    .persona-card:hover {
      border-color: rgba(100, 255, 100, 0.6);
      box-shadow: 0 6px 30px rgba(0, 255, 0, 0.2);
      transform: translateY(-2px);
    }
    
    @keyframes fadeInGlow {
      from {
        opacity: 0;
        transform: translateY(20px);
        box-shadow: 0 0 0 rgba(0, 255, 0, 0);
      }
      to {
        opacity: 1;
        transform: translateY(0);
        box-shadow: 0 4px 20px rgba(0, 255, 0, 0.1);
      }
    }
    
    .persona-header {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1rem;
      padding-bottom: 1rem;
      border-bottom: 1px solid rgba(100, 255, 100, 0.2);
    }
    
    .persona-avatar {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.5rem;
      font-weight: bold;
      color: #fff;
      flex-shrink: 0;
      border: 2px solid rgba(100, 255, 100, 0.4);
    }
    
    .avatar-hopper { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
    .avatar-ritchie { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }
    .avatar-stroustrup { background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); }
    .avatar-rossum { background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%); }
    .avatar-hoare { background: linear-gradient(135deg, #fa709a 0%, #fee140 100%); }
    
    .persona-info {
      flex: 1;
    }
    
    .persona-name {
      margin: 0;
      font-size: 1.25rem;
      color: #00ff00;
      font-family: 'Courier New', monospace;
      text-shadow: 0 0 10px rgba(0, 255, 0, 0.5);
    }
    
    .persona-era {
      margin: 0.25rem 0 0 0;
      font-size: 0.875rem;
      color: rgba(100, 255, 100, 0.7);
      font-family: 'Courier New', monospace;
    }
    
    .persona-response {
      color: rgba(200, 255, 200, 0.9);
      line-height: 1.6;
      font-family: 'Courier New', monospace;
      font-size: 0.95rem;
    }
    
    .persona-response p {
      margin: 0;
    }
    
    .code-example {
      margin-top: 1rem;
      background: rgba(0, 0, 0, 0.4);
      border: 1px solid rgba(100, 255, 100, 0.2);
      border-radius: 8px;
      overflow: hidden;
    }
    
    .code-header {
      background: rgba(0, 255, 0, 0.1);
      padding: 0.5rem 1rem;
      font-size: 0.75rem;
      color: #00ff00;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 1px;
      font-family: 'Courier New', monospace;
    }
    
    .code-example pre {
      margin: 0;
      padding: 1rem;
      overflow-x: auto;
    }
    
    .code-example code {
      font-family: 'Courier New', monospace;
      font-size: 0.875rem;
      color: #00ff00;
      line-height: 1.5;
    }
  `]
})
export class PersonaCardComponent {
  @Input() persona!: Persona;
  @Input() index: number = 0;

  get animationDelay(): string {
    return `${this.index * 0.2}s`;
  }

  getInitials(): string {
    if (!this.persona || !this.persona.name) return '??';
    return this.persona.name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  }

  getAvatarClass(): string {
    if (!this.persona || !this.persona.name) return 'hopper';
    const name = this.persona.name.toLowerCase();
    if (name.includes('hopper')) return 'hopper';
    if (name.includes('ritchie')) return 'ritchie';
    if (name.includes('stroustrup')) return 'stroustrup';
    if (name.includes('rossum')) return 'rossum';
    if (name.includes('hoare')) return 'hoare';
    return 'hopper';
  }

  formatResponse(): string {
    if (!this.persona || !this.persona.response) return '';
    // Simple formatting - preserve line breaks
    return this.persona.response.replace(/\n/g, '<br>');
  }

  highlightCode(): string {
    if (!this.persona.codeExample) return '';

    let code = this.persona.codeExample;

    // Remove ALL broken HTML/style fragments from Bedrock's output
    code = code.replace(/#[0-9a-fA-F]{6};[^>]*>/g, ''); // Remove #f1fa8c;...>
    code = code.replace(/"color:\s*#[0-9a-fA-F]{6};[^>]*>/g, ''); // Remove "color: #...>
    
    // Remove any remaining HTML tags
    code = this.stripHtml(code);

    // Escape HTML special characters
    code = this.escapeHtml(code);

    // Keywords
    const keywords = ['function', 'const', 'let', 'var', 'if', 'else', 'for', 'while',
      'return', 'class', 'def', 'import', 'from', 'async', 'await',
      'fn', 'pub', 'struct', 'impl', 'use'];

    keywords.forEach(keyword => {
      const regex = new RegExp(`\\b(${keyword})\\b`, 'g');
      code = code.replace(regex, '<span style="color: #ff79c6;">$1</span>');
    });

    // Strings
    code = code.replace(/(['"`])(.*?)\1/g, '<span style="color: #f1fa8c;">$1$2$1</span>');

    // Comments
    code = code.replace(/(\/\/.*$)/gm, '<span style="color: #6272a4;">$1</span>');
    code = code.replace(/(#.*$)/gm, '<span style="color: #6272a4;">$1</span>');

    return code;
  }

  private stripHtml(text: string): string {
    // Remove HTML tags but keep the text content
    const div = document.createElement('div');
    div.innerHTML = text;
    return div.textContent || div.innerText || '';
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}
