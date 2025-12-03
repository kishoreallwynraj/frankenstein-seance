export interface Persona {
  name: string;
  era: string;
  language: string;
  response: string;
  codeExample?: string;
  avatar?: string;
}

export interface PersonaCardProps {
  persona: Persona;
  index: number;
}
