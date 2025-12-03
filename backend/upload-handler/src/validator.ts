/**
 * File validation utilities
 */

import {
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
  ValidationError
} from './types';

export class FileValidator {
  /**
   * Validate file upload request
   */
  static validate(
    filename: string,
    contentType: string,
    fileSize: number,
    fileContent: string
  ): ValidationError[] {
    const errors: ValidationError[] = [];

    // Validate filename
    if (!filename || filename.trim().length === 0) {
      errors.push({
        field: 'filename',
        message: 'Filename is required'
      });
    } else {
      // Check for path traversal attempts
      if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
        errors.push({
          field: 'filename',
          message: 'Invalid filename: path traversal detected'
        });
      }

      // Check file extension
      const extension = this.getFileExtension(filename);
      if (!ALLOWED_EXTENSIONS.includes(extension)) {
        errors.push({
          field: 'filename',
          message: `Invalid file extension. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`
        });
      }
    }

    // Validate content type
    if (!contentType || contentType.trim().length === 0) {
      errors.push({
        field: 'contentType',
        message: 'Content type is required'
      });
    } else if (!this.isAllowedMimeType(contentType)) {
      errors.push({
        field: 'contentType',
        message: `Invalid content type. Allowed: ${ALLOWED_MIME_TYPES.join(', ')}`
      });
    }

    // Validate file size
    if (fileSize <= 0) {
      errors.push({
        field: 'fileSize',
        message: 'File size must be greater than 0'
      });
    } else if (fileSize > MAX_FILE_SIZE) {
      errors.push({
        field: 'fileSize',
        message: `File size exceeds maximum allowed size of ${MAX_FILE_SIZE / 1024 / 1024}MB`
      });
    }

    // Validate file content
    if (!fileContent || fileContent.trim().length === 0) {
      errors.push({
        field: 'fileContent',
        message: 'File content is required'
      });
    } else {
      // Check for malicious patterns
      const maliciousPatterns = this.detectMaliciousPatterns(fileContent);
      if (maliciousPatterns.length > 0) {
        errors.push({
          field: 'fileContent',
          message: `Potentially malicious content detected: ${maliciousPatterns.join(', ')}`
        });
      }
    }

    return errors;
  }

  /**
   * Get file extension from filename
   */
  static getFileExtension(filename: string): string {
    const lastDot = filename.lastIndexOf('.');
    if (lastDot === -1) return '';
    return filename.substring(lastDot).toLowerCase();
  }

  /**
   * Check if MIME type is allowed
   */
  static isAllowedMimeType(contentType: string): boolean {
    const baseType = contentType.split(';')[0].trim().toLowerCase();
    return ALLOWED_MIME_TYPES.includes(baseType) || baseType.startsWith('text/');
  }

  /**
   * Detect potentially malicious patterns in code
   */
  static detectMaliciousPatterns(content: string): string[] {
    const patterns: string[] = [];

    // Check for executable content
    if (content.includes('\x00') || content.includes('\xFF\xFE')) {
      patterns.push('binary content');
    }

    // Check for extremely long lines (potential buffer overflow attempts)
    const lines = content.split('\n');
    if (lines.some(line => line.length > 10000)) {
      patterns.push('extremely long lines');
    }

    // Check for excessive nesting (potential DoS)
    const maxNesting = this.calculateMaxNesting(content);
    if (maxNesting > 50) {
      patterns.push('excessive nesting');
    }

    return patterns;
  }

  /**
   * Calculate maximum nesting level in code
   */
  static calculateMaxNesting(content: string): number {
    let maxNesting = 0;
    let currentNesting = 0;

    for (const char of content) {
      if (char === '{' || char === '[' || char === '(') {
        currentNesting++;
        maxNesting = Math.max(maxNesting, currentNesting);
      } else if (char === '}' || char === ']' || char === ')') {
        currentNesting = Math.max(0, currentNesting - 1);
      }
    }

    return maxNesting;
  }

  /**
   * Detect language from file extension
   */
  static detectLanguage(filename: string): string {
    const extension = this.getFileExtension(filename);
    const languageMap: Record<string, string> = {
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

    return languageMap[extension] || 'unknown';
  }
}
