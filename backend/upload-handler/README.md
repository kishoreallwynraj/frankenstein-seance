# Upload Handler Lambda Function

Lambda function to handle file uploads for Frankenstein's Séance.

## Features

- File upload validation (type, size, content)
- S3 upload with encryption
- Language detection from file extension
- Malicious content detection
- Comprehensive error handling
- Full test coverage

## Environment Variables

- `S3_BUCKET_NAME` - S3 bucket for storing uploaded files
- `AWS_REGION` - AWS region (default: us-east-1)

## File Validation

### Allowed Extensions
- Python: `.py`
- JavaScript/TypeScript: `.js`, `.ts`
- Java: `.java`
- C/C++: `.c`, `.cpp`, `.cc`, `.h`, `.hpp`
- Rust: `.rs`
- Go: `.go`
- Ruby: `.rb`
- PHP: `.php`
- Swift: `.swift`
- Kotlin: `.kt`
- C#: `.cs`
- Scala: `.scala`

### Size Limits
- Maximum file size: 10MB

### Security Checks
- Path traversal detection
- Binary content detection
- Excessive nesting detection
- Long line detection

## API

### Request

```json
{
  "filename": "test.py",
  "contentType": "text/x-python",
  "fileContent": "base64-encoded-content",
  "language": "python" // optional
}
```

### Response (Success)

```json
{
  "fileId": "uuid",
  "filename": "test.py",
  "s3Url": "s3://bucket/uploads/2024-01-01/uuid/test.py",
  "s3Key": "uploads/2024-01-01/uuid/test.py",
  "fileSize": 1024,
  "contentType": "text/x-python",
  "language": "python",
  "uploadedAt": "2024-01-01T12:00:00.000Z"
}
```

### Response (Error)

```json
{
  "error": "Validation failed",
  "details": [
    {
      "field": "filename",
      "message": "Invalid file extension"
    }
  ]
}
```

## Development

### Install Dependencies

```bash
npm install
```

### Build

```bash
npm run build
```

### Run Tests

```bash
npm test
```

### Run Tests with Coverage

```bash
npm test -- --coverage
```

### Lint

```bash
npm run lint
```

## Deployment

The function is deployed as part of the CDK stack. See `infrastructure/` directory.

## S3 Structure

Files are organized by date and file ID:

```
uploads/
  2024-01-01/
    uuid-1/
      test.py
    uuid-2/
      app.js
  2024-01-02/
    uuid-3/
      main.rs
```

## IAM Permissions Required

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:PutObjectAcl"
      ],
      "Resource": "arn:aws:s3:::bucket-name/uploads/*"
    }
  ]
}
```

## Testing

The function includes comprehensive unit tests covering:
- File validation
- S3 upload
- Error handling
- CORS handling
- Language detection
- Security checks

Run tests with:
```bash
npm test
```

## Error Codes

- `400` - Bad Request (validation failed)
- `405` - Method Not Allowed
- `500` - Internal Server Error
