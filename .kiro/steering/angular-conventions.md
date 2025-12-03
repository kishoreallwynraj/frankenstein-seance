# Angular 17 Conventions

## Project Setup
- Use Angular 17 with standalone components
- Use TypeScript strict mode
- Use Angular CLI for scaffolding and builds

## Component Structure

### Standalone Components
Always use standalone components (Angular 17+):

```typescript
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Persona {
  name: string;
  era: string;
  response: string;
}

@Component({
  selector: 'app-persona-cards',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="personas-container">
      <div *ngFor="let persona of personas" class="persona-card">
        <h3>{{ persona.name }}</h3>
        <p class="era">{{ persona.era }}</p>
        <div class="response">{{ persona.response }}</div>
      </div>
    </div>
  `,
  styles: [`
    .persona-card {
      animation: fadeInGlow 0.5s ease-in;
    }
    
    @keyframes fadeInGlow {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `]
})
export class PersonaCardsComponent {
  @Input() personas: Persona[] = [];
  @Input() loading: boolean = false;
  
  @Output() personaClicked = new EventEmitter<Persona>();
  
  onPersonaClick(persona: Persona): void {
    this.personaClicked.emit(persona);
  }
}
```

## Web Components with Angular Elements

### Creating Custom Elements
```typescript
// main.ts
import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import { PersonaCardsComponent } from './app/persona-cards.component';

(async () => {
  const app = await createApplication({
    providers: []
  });
  
  const personaCardsElement = createCustomElement(PersonaCardsComponent, {
    injector: app.injector
  });
  
  customElements.define('angular-personas', personaCardsElement);
})();
```

### Component for Web Component Export
```typescript
import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'angular-personas',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="personas-wrapper">
      <div class="microfrontend-badge angular">
        <span class="framework-icon">🅰️</span>
        <span class="framework-name">Angular</span>
      </div>
      
      <div class="personas-grid">
        <div *ngFor="let persona of personas" 
             class="persona-card"
             [class.loading]="loading">
          <img [src]="persona.avatar" [alt]="persona.name" />
          <h3>{{ persona.name }}</h3>
          <p class="era">{{ persona.era }}</p>
          <div class="response" [innerHTML]="persona.response"></div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      position: relative;
    }
    
    .microfrontend-badge.angular {
      position: absolute;
      top: 12px;
      right: 12px;
      background: rgba(221, 0, 49, 0.15);
      border: 1px solid rgba(221, 0, 49, 0.4);
      color: #dd0031;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 11px;
      display: flex;
      align-items: center;
      gap: 6px;
      z-index: 100;
    }
  `]
})
export class PersonaCardsComponent implements OnInit, OnDestroy {
  @Input() 
  set personas(value: string | Persona[]) {
    if (typeof value === 'string') {
      try {
        this._personas = JSON.parse(value);
      } catch {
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
```

## Services
Use services for shared logic and state:

```typescript
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AnalysisService {
  private analysisState = new BehaviorSubject<Analysis | null>(null);
  
  analysis$: Observable<Analysis | null> = this.analysisState.asObservable();
  
  updateAnalysis(analysis: Analysis): void {
    this.analysisState.next(analysis);
  }
  
  clearAnalysis(): void {
    this.analysisState.next(null);
  }
}
```

## Dependency Injection
- Use `providedIn: 'root'` for singleton services
- Use constructor injection for dependencies
- Use `inject()` function in standalone components (Angular 14+)

```typescript
import { inject } from '@angular/core';
import { AnalysisService } from './analysis.service';

@Component({
  // ...
})
export class MyComponent {
  private analysisService = inject(AnalysisService);
  
  // Or traditional constructor injection
  constructor(private analysisService: AnalysisService) {}
}
```

## RxJS Patterns
- Use `async` pipe in templates to auto-subscribe
- Use `takeUntil` for cleanup
- Use operators for data transformation

```typescript
import { Subject, takeUntil } from 'rxjs';

export class MyComponent implements OnDestroy {
  private destroy$ = new Subject<void>();
  
  ngOnInit(): void {
    this.dataService.data$
      .pipe(takeUntil(this.destroy$))
      .subscribe(data => {
        console.log(data);
      });
  }
  
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

## Template Syntax
- Use `*ngIf` for conditionals
- Use `*ngFor` with `trackBy` for lists
- Use `[property]` for property binding
- Use `(event)` for event binding
- Use `[(ngModel)]` for two-way binding
- Use `async` pipe for observables

## Change Detection
- Use `OnPush` strategy for performance
- Use `ChangeDetectorRef` when needed

```typescript
import { ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  // ...
})
export class MyComponent {
  constructor(private cdr: ChangeDetectorRef) {}
  
  updateData(): void {
    // Manual change detection trigger
    this.cdr.markForCheck();
  }
}
```

## Signals (Angular 16+)
Use signals for reactive state:

```typescript
import { Component, signal, computed } from '@angular/core';

@Component({
  // ...
})
export class MyComponent {
  count = signal(0);
  doubled = computed(() => this.count() * 2);
  
  increment(): void {
    this.count.update(value => value + 1);
  }
}
```

## File Structure
```
src/
├── app/
│   ├── components/
│   │   └── persona-cards/
│   │       ├── persona-cards.component.ts
│   │       ├── persona-cards.component.html
│   │       ├── persona-cards.component.css
│   │       └── persona-cards.component.spec.ts
│   ├── services/
│   │   └── analysis.service.ts
│   └── models/
│       └── persona.model.ts
└── main.ts
```

## Best Practices
- Use standalone components
- Leverage dependency injection
- Use RxJS for async operations
- Implement proper cleanup in `ngOnDestroy`
- Use `OnPush` change detection for performance
- Use TypeScript strict mode
- Write unit tests for components and services
