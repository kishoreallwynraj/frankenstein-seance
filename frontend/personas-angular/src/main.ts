import '@angular/compiler';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
import { createCustomElement } from '@angular/elements';
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { PersonaCardsComponent } from './persona-cards.component';
import 'zone.js';

// Create a module to bootstrap the component
@NgModule({
  imports: [BrowserModule, PersonaCardsComponent]
})
class AppModule {
  ngDoBootstrap() {}
}

// Bootstrap the module and register custom element
platformBrowserDynamic()
  .bootstrapModule(AppModule)
  .then(moduleRef => {
    // Get the injector from the module reference
    const injector = moduleRef.injector;
    
    // Create custom element
    const personaCardsElement = createCustomElement(PersonaCardsComponent, {
      injector: injector
    });
    
    // Define custom element
    if (!customElements.get('angular-personas')) {
      customElements.define('angular-personas', personaCardsElement);
      console.log('Angular Personas Web Component registered successfully');
    }
  })
  .catch(err => console.error('Failed to bootstrap Angular Personas:', err));
