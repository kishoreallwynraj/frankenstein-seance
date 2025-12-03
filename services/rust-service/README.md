# Rust Analysis Service

A Rust-based microservice that provides systems programming perspective on code analysis, focusing on memory safety, ownership patterns, and concurrency.

## Features

- **Memory Safety Analysis**: Detects potential memory safety issues and suggests Rust's ownership-based solutions
- **Ownership Pattern Analysis**: Analyzes borrowing, lifetimes, and ownership patterns
- **Concurrency Insights**: Provides fearless concurrency recommendations
- **AST Parsing**: Uses `syn` crate to parse and analyze Rust code
- **Cross-Language Insights**: Provides Rust perspective on code written in other languages

## Technology Stack

- **Framework**: Axum (async web framework)
- **Runtime**: Tokio (async runtime)
- **Parsing**: syn (Rust parser)
- **Serialization**: serde + serde_json

## API Endpoints

### POST /analyze

Analyzes code from a Rust/systems programming perspective.

**Request:**
```json
{
  "code": "fn main() { println!(\"Hello\"); }",
  "language": "rust",
  "issues": [
    {
      "type": "memory_leak",
      "description": "Potential memory leak",
      "severity": "high",
      "lineNumber": 5
    }
  ]
}
```

**Response:**
```json
{
  "service": "rust",
  "insights": [
    "Successfully parsed as Rust code",
    "Found function: main"
  ],
  "suggestions": [
    "In Rust, memory leaks are prevented by the ownership system...",
    "Consider using RAII pattern..."
  ],
  "codeExample": null
}
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "service": "rust-analysis"
}
```

## Development

### Prerequisites

- Rust 1.75 or later
- Cargo

### Running Locally

```bash
# Install dependencies and run
cargo run

# Run with logging
RUST_LOG=debug cargo run

# Run tests
cargo test

# Run tests with output
cargo test -- --nocapture
```

The service will start on `http://localhost:8003`.

### Building

```bash
# Development build
cargo build

# Release build
cargo build --release
```

### Docker

```bash
# Build image
docker build -t rust-analysis-service .

# Run container
docker run -p 8003:8003 rust-analysis-service
```

## Analysis Capabilities

### Rust Code Analysis

When analyzing Rust code, the service:
- Parses the AST using the `syn` crate
- Identifies functions, structs, enums, and implementations
- Detects unsafe code blocks
- Analyzes async functions
- Checks for common anti-patterns (unwrap, clone, etc.)

### Cross-Language Analysis

When analyzing non-Rust code, the service provides:
- Memory safety insights from Rust's perspective
- Ownership and borrowing recommendations
- Concurrency safety suggestions
- Comparisons to Rust's approach to common problems

### Issue-Specific Analysis

The service provides targeted suggestions for:
- **Memory leaks**: RAII and ownership patterns
- **Null pointers**: Option<T> type
- **Race conditions**: Arc<Mutex<T>> and fearless concurrency
- **Buffer overflows**: Bounds checking and safe indexing
- **Use-after-free**: Borrow checker and lifetime tracking

## Testing

```bash
# Run all tests
cargo test

# Run specific test
cargo test test_analyze_rust_code

# Run with output
cargo test -- --nocapture --test-threads=1
```

## Integration with Orchestrator

The orchestrator calls this service as part of the polyglot analysis pipeline:

```typescript
const response = await fetch('http://rust-service:8003/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    code: userCode,
    language: detectedLanguage,
    issues: identifiedIssues
  })
});
```

## Error Handling

The service returns appropriate HTTP status codes:
- `200 OK`: Successful analysis
- `500 Internal Server Error`: Analysis failed

Errors are logged using the `tracing` crate for debugging.

## Performance

- Async/await for non-blocking I/O
- Efficient AST parsing with `syn`
- Minimal memory allocations
- Fast startup time

## Future Enhancements

- [ ] More detailed lifetime analysis
- [ ] Borrow checker simulation for other languages
- [ ] Performance profiling suggestions
- [ ] Unsafe code audit recommendations
- [ ] Macro expansion analysis
- [ ] Trait bound suggestions
