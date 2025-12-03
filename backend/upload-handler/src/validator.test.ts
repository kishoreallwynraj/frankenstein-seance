/**
 * Tests for FileValidator
 */

import { FileValidator } from './validator';

describe('FileValidator', () => {
  describe('validate', () => {
    it('should pass validation for valid file', () => {
      const errors = FileValidator.validate(
        'test.py',
        'text/x-python',
        1024,
        'print("hello world")'
      );

      expect(errors).toHaveLength(0);
    });

    it('should fail validation for missing filename', () => {
      const errors = FileValidator.validate(
        '',
        'text/plain',
        1024,
        'content'
      );

      expect(errors).toContainEqual({
        field: 'filename',
        message: 'Filename is required'
      });
    });

    it('should fail validation for path traversal attempt', () => {
      const errors = FileValidator.validate(
        '../../../etc/passwd',
        'text/plain',
        1024,
        'content'
      );

      expect(errors).toContainEqual({
        field: 'filename',
        message: 'Invalid filename: path traversal detected'
      });
    });

    it('should fail validation for invalid file extension', () => {
      const errors = FileValidator.validate(
        'test.exe',
        'application/octet-stream',
        1024,
        'content'
      );

      expect(errors.some(e => e.field === 'filename' && e.message.includes('Invalid file extension'))).toBe(true);
    });

    it('should fail validation for missing content type', () => {
      const errors = FileValidator.validate(
        'test.py',
        '',
        1024,
        'content'
      );

      expect(errors).toContainEqual({
        field: 'contentType',
        message: 'Content type is required'
      });
    });

    it('should fail validation for file size exceeding limit', () => {
      const errors = FileValidator.validate(
        'test.py',
        'text/plain',
        11 * 1024 * 1024, // 11MB
        'content'
      );

      expect(errors.some(e => e.field === 'fileSize' && e.message.includes('exceeds maximum'))).toBe(true);
    });

    it('should fail validation for zero file size', () => {
      const errors = FileValidator.validate(
        'test.py',
        'text/plain',
        0,
        'content'
      );

      expect(errors).toContainEqual({
        field: 'fileSize',
        message: 'File size must be greater than 0'
      });
    });

    it('should fail validation for empty content', () => {
      const errors = FileValidator.validate(
        'test.py',
        'text/plain',
        1024,
        ''
      );

      expect(errors).toContainEqual({
        field: 'fileContent',
        message: 'File content is required'
      });
    });
  });

  describe('getFileExtension', () => {
    it('should extract file extension', () => {
      expect(FileValidator.getFileExtension('test.py')).toBe('.py');
      expect(FileValidator.getFileExtension('test.js')).toBe('.js');
      expect(FileValidator.getFileExtension('test.tar.gz')).toBe('.gz');
    });

    it('should return empty string for no extension', () => {
      expect(FileValidator.getFileExtension('test')).toBe('');
    });

    it('should handle uppercase extensions', () => {
      expect(FileValidator.getFileExtension('test.PY')).toBe('.py');
    });
  });

  describe('isAllowedMimeType', () => {
    it('should allow text/plain', () => {
      expect(FileValidator.isAllowedMimeType('text/plain')).toBe(true);
    });

    it('should allow text/x-python', () => {
      expect(FileValidator.isAllowedMimeType('text/x-python')).toBe(true);
    });

    it('should allow any text/* type', () => {
      expect(FileValidator.isAllowedMimeType('text/anything')).toBe(true);
    });

    it('should handle content type with charset', () => {
      expect(FileValidator.isAllowedMimeType('text/plain; charset=utf-8')).toBe(true);
    });

    it('should reject binary types', () => {
      expect(FileValidator.isAllowedMimeType('application/octet-stream')).toBe(false);
    });
  });

  describe('detectMaliciousPatterns', () => {
    it('should detect binary content', () => {
      const patterns = FileValidator.detectMaliciousPatterns('test\x00content');
      expect(patterns).toContain('binary content');
    });

    it('should detect extremely long lines', () => {
      const longLine = 'a'.repeat(10001);
      const patterns = FileValidator.detectMaliciousPatterns(longLine);
      expect(patterns).toContain('extremely long lines');
    });

    it('should detect excessive nesting', () => {
      const deeplyNested = '{'.repeat(60) + '}'.repeat(60);
      const patterns = FileValidator.detectMaliciousPatterns(deeplyNested);
      expect(patterns).toContain('excessive nesting');
    });

    it('should return empty array for clean content', () => {
      const patterns = FileValidator.detectMaliciousPatterns('print("hello world")');
      expect(patterns).toHaveLength(0);
    });
  });

  describe('calculateMaxNesting', () => {
    it('should calculate nesting level correctly', () => {
      expect(FileValidator.calculateMaxNesting('{}')).toBe(1);
      expect(FileValidator.calculateMaxNesting('{{}}')).toBe(2);
      expect(FileValidator.calculateMaxNesting('{{{}}}')). toBe(3);
    });

    it('should handle mixed brackets', () => {
      expect(FileValidator.calculateMaxNesting('{[()]}')).toBe(3);
    });

    it('should handle unbalanced brackets', () => {
      expect(FileValidator.calculateMaxNesting('{{{')).toBe(3);
    });
  });

  describe('detectLanguage', () => {
    it('should detect Python', () => {
      expect(FileValidator.detectLanguage('test.py')).toBe('python');
    });

    it('should detect JavaScript', () => {
      expect(FileValidator.detectLanguage('test.js')).toBe('javascript');
    });

    it('should detect TypeScript', () => {
      expect(FileValidator.detectLanguage('test.ts')).toBe('typescript');
    });

    it('should detect C++', () => {
      expect(FileValidator.detectLanguage('test.cpp')).toBe('cpp');
      expect(FileValidator.detectLanguage('test.cc')).toBe('cpp');
    });

    it('should detect Rust', () => {
      expect(FileValidator.detectLanguage('test.rs')).toBe('rust');
    });

    it('should return unknown for unsupported extension', () => {
      expect(FileValidator.detectLanguage('test.xyz')).toBe('unknown');
    });
  });
});
