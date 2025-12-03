# Python + FastAPI Conventions

## Project Setup
- Use Python 3.11+
- Use FastAPI for web framework
- Use Pydantic for data validation
- Use uvicorn as ASGI server
- Use pytest for testing

## Project Structure
```
service/
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── models.py
│   ├── services/
│   │   └── analyzer.py
│   └── utils/
│       └── helpers.py
├── tests/
│   └── test_analyzer.py
├── requirements.txt
└── Dockerfile
```

## FastAPI Application

### Basic Setup
```python
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional

app = FastAPI(
    title="Python Analysis Service",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### Models with Pydantic
```python
from pydantic import BaseModel, Field, validator
from typing import List, Optional

class Issue(BaseModel):
    type: str
    description: str
    severity: str = Field(..., pattern="^(low|medium|high|critical)$")
    line_number: Optional[int] = None

class AnalysisRequest(BaseModel):
    code: str = Field(..., min_length=1, max_length=1000000)
    language: str
    issues: List[Issue] = []
    
    @validator('language')
    def validate_language(cls, v):
        allowed = ['python', 'javascript', 'java', 'c', 'cpp', 'rust', 'go']
        if v.lower() not in allowed:
            raise ValueError(f'Language must be one of {allowed}')
        return v.lower()

class AnalysisResponse(BaseModel):
    service: str = "python"
    insights: List[str]
    suggestions: List[str]
    code_example: Optional[str] = None
```

### Endpoints
```python
@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_code(request: AnalysisRequest):
    """
    Analyze code from Python perspective.
    
    Args:
        request: Analysis request with code and metadata
        
    Returns:
        Analysis response with insights and suggestions
    """
    try:
        analyzer = CodeAnalyzer()
        result = await analyzer.analyze(request.code, request.issues)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "python-analysis"}
```

## Code Analysis

### AST Parsing
```python
import ast
from typing import List, Dict

class CodeAnalyzer:
    def analyze(self, code: str, issues: List[Issue]) -> AnalysisResponse:
        """Analyze Python code using AST."""
        try:
            tree = ast.parse(code)
            insights = []
            suggestions = []
            
            # Analyze AST
            for node in ast.walk(tree):
                if isinstance(node, ast.FunctionDef):
                    insights.append(f"Found function: {node.name}")
                    
                if isinstance(node, ast.For):
                    # Check for nested loops
                    suggestions.append("Consider list comprehension")
            
            return AnalysisResponse(
                insights=insights,
                suggestions=suggestions
            )
        except SyntaxError as e:
            raise ValueError(f"Invalid Python syntax: {e}")
```

### Static Analysis Tools
```python
import subprocess
import json

def run_pylint(code: str) -> List[Dict]:
    """Run pylint on code."""
    # Write code to temp file
    with open('/tmp/code.py', 'w') as f:
        f.write(code)
    
    # Run pylint
    result = subprocess.run(
        ['pylint', '--output-format=json', '/tmp/code.py'],
        capture_output=True,
        text=True
    )
    
    return json.loads(result.stdout)

def run_mypy(code: str) -> List[str]:
    """Run mypy type checker."""
    # Similar implementation
    pass
```

## Async Patterns
```python
import asyncio
from typing import List

async def fetch_data(url: str) -> dict:
    """Async data fetching."""
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        return response.json()

async def process_multiple(items: List[str]) -> List[dict]:
    """Process multiple items concurrently."""
    tasks = [fetch_data(item) for item in items]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    return [r for r in results if not isinstance(r, Exception)]
```

## Error Handling
```python
from fastapi import HTTPException, status
from fastapi.responses import JSONResponse

class AnalysisError(Exception):
    """Custom exception for analysis errors."""
    pass

@app.exception_handler(AnalysisError)
async def analysis_error_handler(request, exc):
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"error": str(exc)}
    )

@app.exception_handler(Exception)
async def general_error_handler(request, exc):
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"error": "Internal server error"}
    )
```

## Testing
```python
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_analyze_endpoint():
    """Test analysis endpoint."""
    response = client.post("/analyze", json={
        "code": "def hello(): print('world')",
        "language": "python",
        "issues": []
    })
    
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "python"
    assert isinstance(data["insights"], list)

@pytest.mark.asyncio
async def test_analyzer():
    """Test analyzer logic."""
    analyzer = CodeAnalyzer()
    result = await analyzer.analyze("x = 1", [])
    assert result.service == "python"
```

## Logging
```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

logger = logging.getLogger(__name__)

@app.post("/analyze")
async def analyze_code(request: AnalysisRequest):
    logger.info(f"Analyzing {request.language} code")
    try:
        result = await analyzer.analyze(request.code)
        logger.info("Analysis completed successfully")
        return result
    except Exception as e:
        logger.error(f"Analysis failed: {e}", exc_info=True)
        raise
```

## Best Practices
- Use type hints everywhere
- Use Pydantic for validation
- Use async/await for I/O operations
- Write comprehensive tests
- Use proper logging
- Handle errors gracefully
- Follow PEP 8 style guide
- Use virtual environments
- Pin dependencies in requirements.txt
