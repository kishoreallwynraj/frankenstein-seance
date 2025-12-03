import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PersonaCardComponent } from './persona-card.component';
import { Persona } from './types';

@Component({
  selector: 'angular-personas',
  standalone: true,
  imports: [CommonModule, PersonaCardComponent],
  template: `
    <div class="personas-wrapper">
      <div class="microfrontend-badge angular" title="These persona cards are built with Angular 17 and compiled to a Web Component">
        <span class="framework-icon">🅰️</span>
        <span class="framework-name">Angular</span>
      </div>
      
      <div class="personas-container">
        <div *ngIf="loading" class="loading-state">
          <div class="loading-spinner"></div>
          <p>Channeling the spirits of legendary programmers...</p>
        </div>
        
        <div *ngIf="!loading && personas.length === 0" class="empty-state">
          <p>No personas have been summoned yet.</p>
          <p class="hint">Upload code to begin the séance...</p>
        </div>
        
        <div *ngIf="!loading && personas.length > 0" class="personas-grid">
          <app-persona-card 
            *ngFor="let persona of personas; let i = index"
            [persona]="persona"
            [index]="i">
          </app-persona-card>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      position: relative;
    }
    
    .personas-wrapper {
      position: relative;
      min-height: 200px;
    }
    
    .microfrontend-badge {
      position: absolute;
      top: 12px;
      right: 12px;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 600;
      backdrop-filter: blur(10px);
      cursor: help;
      transition: all 0.3s ease;
      z-index: 100;
      background: rgba(221, 0, 49, 0.15);
      border: 1px solid rgba(221, 0, 49, 0.4);
      color: #dd0031;
    }
    
    .microfrontend-badge:hover {
      transform: scale(1.1);
      box-shadow: 0 4px 12px rgba(221, 0, 49, 0.3);
    }
    
    .framework-icon {
      font-size: 14px;
    }
    
    .personas-container {
      padding: 1rem;
    }
    
    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 3rem 1rem;
      color: rgba(100, 255, 100, 0.8);
      font-family: 'Courier New', monospace;
    }
    
    .loading-spinner {
      width: 50px;
      height: 50px;
      border: 3px solid rgba(100, 255, 100, 0.2);
      border-top-color: #00ff00;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-bottom: 1rem;
    }
    
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    
    .loading-state p {
      margin: 0.5rem 0;
      font-size: 1rem;
      text-align: center;
    }
    
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 3rem 1rem;
      color: rgba(100, 255, 100, 0.6);
      font-family: 'Courier New', monospace;
      text-align: center;
    }
    
    .empty-state p {
      margin: 0.5rem 0;
      font-size: 1rem;
    }
    
    .empty-state .hint {
      font-size: 0.875rem;
      font-style: italic;
      color: rgba(100, 255, 100, 0.4);
    }
    
    .personas-grid {
      display: grid;
      gap: 1.5rem;
      grid-template-columns: 1fr;
    }
    
    @media (min-width: 768px) {
      .personas-grid {
        grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      }
    }
  `]
})
export class PersonaCardsComponent implements OnInit, OnDestroy {
  @Input()
  set personas(value: string | Persona[]) {
    if (typeof value === 'string') {
      try {
        this._personas = value ? JSON.parse(value) : [];
      } catch (e) {
        console.error('Failed to parse personas:', e);
        this._personas = [];
      }
    } else {
      this._personas = value || [];
    }
  }
  
  get personas(): Persona[] {
    return this._personas;
  }
  
  private _personas: Persona[] = [];
  
  @Input()
  set loading(value: string | boolean) {
    this._loading = value === 'true' || value === true;
  }
  
  get loading(): boolean {
    return this._loading;
  }
  
  private _loading: boolean = false;
  
  ngOnInit(): void {
    console.log('Angular Personas component initialized');
  }
  
  ngOnDestroy(): void {
    console.log('Angular Personas component destroyed');
  }
}
