# Python Analysis Service

A FastAPI-based microservice for analyzing Python code using multiple static analysis tools.

## Technology Stack

- **FastAPI 0.104.1** - Modern, fast web framework for building APIs
- **Uvicorn 0.24.0** - Lightning-fast ASGI server with standard extras
- **Pydantic 2.5.0** - Data validation using Python type annotations
- **Pylint 3.0.2** - Code quality and style checker
- **Mypy 1.7.0** - Static type checker for Python
- **Bandit 1.7.5** - Security issue scanner for Python code
- **Pytest 7.4.3** - Testing framework
- **Pytest-asyncio 0.21.1** - Async test support for FastAPI
- **httpx 0.25.1** - Modern HTTP client for testing API endpoints

## Features

- **AST Analysis**: Parse and analyze Python code structure
- **Pylint Integration**: Code quality checks
- **Mypy Integration**: Static type checking
- **Bandit Integration**: Security vulnerability scanning
- **RESTful API**: Simple HTTP interface
- **Docker Support**: Containerized deployment

## Installation

### Local Development

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the service
uvicorn app.main:app --reload --port 8001
```

### Docker

```bash
# Build the image
docker build -t python-analysis-service .

# Run the container
docker run -p 8001:8001 python-analysis-service
```

## API Endpoints

### POST /analyze

Analyze Python code and return insights and suggestions.

**Request:**
```json
{
  "code": "def hello(): print('world')",
  "language": "python",
  "issues": []
}
```

**Response:**
```json
{
  "service": "python",
  "insights": [
    "Found function: hello",
    "Pylint: Missing docstring (line 1)"
  ],
  "suggestions": [
    "Consider using a proper logging library instead of print statements",
    "Add type hints to improve code clarity"
  ],
  "code_example": "# Example code..."
}
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "service": "python-analysis",
  "version": "1.0.0"
}
```

## Analysis Tools

### AST Parser
- Detects functions, classes, and loops
- Identifies nested loops
- Counts code complexity metrics

### Pylint
- Code quality checks
- PEP 8 compliance
- Common anti-patterns

### Mypy
- Static type checking
- Type hint validation
- Type inference issues

### Bandit
- Security vulnerability scanning
- Common security issues
- Best practice violations

## Testing

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=app --cov-report=html

# Run specific test file
pytest tests/test_analyzer.py
```

## Configuration

The service runs on port 8001 by default. Configure via environment variables:

- `PORT`: Service port (default: 8001)
- `LOG_LEVEL`: Logging level (default: INFO)

## Integration

This service is part of the Frankenstein's Séance polyglot architecture. It's called by the orchestrator Lambda function to provide Python-specific code analysis.

### Example Integration

```python
import httpx

async def analyze_with_python_service(code: str):
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "http://python-service:8001/analyze",
            json={
                "code": code,
                "language": "python",
                "issues": []
            }
        )
        return response.json()
```

## Architecture

```
┌─────────────────────────────────────┐
│     FastAPI Application             │
│  ┌───────────────────────────────┐  │
│  │  POST /analyze                │  │
│  │  GET /health                  │  │
│  └───────────────────────────────┘  │
│              ↓                       │
│  ┌───────────────────────────────┐  │
│  │    CodeAnalyzer Service       │  │
│  │  - AST Analysis               │  │
│  │  - Pylint Runner              │  │
│  │  - Mypy Runner                │  │
│  │  - Bandit Runner              │  │
│  └───────────────────────────────┘  │
└─────────────────────────────────────┘
```

## Error Handling

The service includes comprehensive error handling:

- **400 Bad Request**: Invalid input data
- **422 Unprocessable Entity**: Validation errors
- **500 Internal Server Error**: Analysis failures

All errors are logged with full context for debugging.

## Performance

- Analysis typically completes in < 2 seconds
- Timeout protection on external tools (5 seconds)
- Results limited to top 10 insights and 5 suggestions
- Efficient AST parsing with Python's built-in `ast` module

## License

Part of the Frankenstein's Séance project.
