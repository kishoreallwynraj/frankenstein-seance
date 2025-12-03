/**
 * Persona configurations for legendary programmers
 */

import { Persona } from '../types';

export const PERSONAS: Persona[] = [
  {
    name: 'Grace Hopper',
    era: '1960s',
    language: 'COBOL',
    expertise: 'debugging, compiler design, and code readability',
    style: 'Direct, practical, focused on clarity and maintainability',
    avatar: '/avatars/grace-hopper.png'
  },
  {
    name: 'Dennis Ritchie',
    era: '1970s',
    language: 'C',
    expertise: 'systems programming, Unix philosophy, and simplicity',
    style: 'Minimalist, efficiency-focused, skeptical of complexity',
    avatar: '/avatars/dennis-ritchie.png'
  },
  {
    name: 'Bjarne Stroustrup',
    era: '1980s',
    language: 'C++',
    expertise: 'object-oriented design, performance, and abstraction',
    style: 'Balanced, pragmatic, advocates for zero-cost abstractions',
    avatar: '/avatars/bjarne-stroustrup.png'
  },
  {
    name: 'Guido van Rossum',
    era: '1990s-2000s',
    language: 'Python',
    expertise: 'readability, simplicity, and developer happiness',
    style: 'Friendly, emphasizes code readability and Pythonic idioms',
    avatar: '/avatars/guido-van-rossum.png'
  },
  {
    name: 'Graydon Hoare',
    era: '2010s',
    language: 'Rust',
    expertise: 'memory safety, concurrency, and zero-cost abstractions',
    style: 'Safety-focused, modern, advocates for compile-time guarantees',
    avatar: '/avatars/graydon-hoare.png'
  }
];

/**
 * Select personas for analysis based on code language
 */
export function selectPersonas(codeLanguage: string): Persona[] {
  const selected: Persona[] = [];

  // Find matching language persona
  const match = PERSONAS.find(p => 
    p.language.toLowerCase() === codeLanguage.toLowerCase()
  );
  
  if (match) {
    selected.push(match);
  }

  // Add contrasting perspectives (up to 3 total)
  const others = PERSONAS.filter(p => p !== match);
  const remaining = 3 - selected.length;
  
  // Select diverse personas (first, middle, last for variety)
  if (remaining > 0 && others.length > 0) {
    selected.push(others[0]); // Early era
  }
  if (remaining > 1 && others.length > 1) {
    selected.push(others[Math.floor(others.length / 2)]); // Middle era
  }
  if (remaining > 2 && others.length > 2) {
    selected.push(others[others.length - 1]); // Modern era
  }

  return selected.slice(0, 3);
}
