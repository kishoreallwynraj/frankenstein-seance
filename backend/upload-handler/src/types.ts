/**
 * Type definitions for upload handler
 */

export interface UploadRequest {
  filename: string;
  contentType: string;
  fileContent: string; // Base64 encoded
  language?: string;
}

export interface UploadResponse {
  fileId: string;
  filename: string;
  s3Url: string;
  s3Key: string;
  fileSize: number;
  contentType: string;
  language: string;
  uploadedAt: string;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface ErrorResponse {
  error: string;
  details?: ValidationError[];
}

export const ALLOWED_EXTENSIONS = [
  '.py', '.js', '.ts', '.java', '.c', '.cpp', '.cc', '.h', '.hpp',
  '.rs', '.go', '.rb', '.php', '.swift', '.kt', '.cs', '.scala'
];

export const ALLOWED_MIME_TYPES = [
  'text/plain',
  'text/x-python',
  'text/x-java-source',
  'text/x-c',
  'text/x-c++',
  'text/x-rust',
  'text/x-go',
  'application/javascript',
  'application/typescript',
  'application/x-javascript',
  'application/x-typescript'
];

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export const LANGUAGE_MAP: Record<string, string> = {
  '.py': 'python',
  '.js': 'javascript',
  '.ts': 'typescript',
  '.java': 'java',
  '.c': 'c',
  '.cpp': 'cpp',
  '.cc': 'cpp',
  '.h': 'c',
  '.hpp': 'cpp',
  '.rs': 'rust',
  '.go': 'go',
  '.rb': 'ruby',
  '.php': 'php',
  '.swift': 'swift',
  '.kt': 'kotlin',
  '.cs': 'csharp',
  '.scala': 'scala'
};
