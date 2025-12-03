export interface SampleCode {
  id: string | number;  // API returns number
  title: string;
  description: string;
  language: string;
  issue_type: string;  // API uses snake_case
  code_content: string;  // API uses code_content, not code
  expected_issues?: any[];
}

export interface FileUploadEvent {
  file: File;
  filename: string;
  language: string;
  code: string;
}

export interface SampleSelectedEvent {
  sample: SampleCode;
  language: string;
  code: string;
}
