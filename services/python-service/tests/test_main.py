"""Integration tests for the FastAPI application."""
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint():
    """Test the health check endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "python-analysis"


def test_root_endpoint():
    """Test the root endpoint."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "service" in data
    assert "endpoints" in data


def test_analyze_endpoint_success():
    """Test successful code analysis."""
    response = client.post("/analyze", json={
        "code": "def hello(): print('world')",
        "language": "python",
        "issues": []
    })
    
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "python"
    assert isinstance(data["insights"], list)
    assert isinstance(data["suggestions"], list)


def test_analyze_endpoint_with_issues():
    """Test code analysis with pre-identified issues."""
    response = client.post("/analyze", json={
        "code": "def process(): pass",
        "language": "python",
        "issues": [
            {
                "type": "performance",
                "description": "Slow operation",
                "severity": "medium",
                "line_number": 1
            }
        ]
    })
    
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "python"


def test_analyze_endpoint_missing_code():
    """Test analysis with missing code field."""
    response = client.post("/analyze", json={
        "language": "python",
        "issues": []
    })
    
    assert response.status_code == 422  # Validation error


def test_analyze_endpoint_invalid_language():
    """Test analysis with invalid language."""
    response = client.post("/analyze", json={
        "code": "def hello(): pass",
        "language": "invalid_language",
        "issues": []
    })
    
    assert response.status_code == 422  # Validation error


def test_analyze_endpoint_empty_code():
    """Test analysis with empty code."""
    response = client.post("/analyze", json={
        "code": "",
        "language": "python",
        "issues": []
    })
    
    # Empty code should fail validation (min_length=1)
    assert response.status_code == 422


def test_analyze_endpoint_complex_code():
    """Test analysis with more complex code."""
    code = """
class Calculator:
    def add(self, a, b):
        return a + b
    
    def multiply(self, a, b):
        result = 0
        for i in range(b):
            result += a
        return result

def main():
    calc = Calculator()
    print(calc.add(2, 3))
    print(calc.multiply(2, 3))
"""
    
    response = client.post("/analyze", json={
        "code": code,
        "language": "python",
        "issues": []
    })
    
    assert response.status_code == 200
    data = response.json()
    assert len(data["insights"]) > 0
    # Should detect class and functions
    assert any("class" in insight.lower() for insight in data["insights"])


def test_analyze_with_type_hints():
    """Test analysis of code with type hints."""
    code = """
def greet(name: str) -> str:
    return f"Hello, {name}"
"""
    response = client.post("/analyze", json={
        "code": code,
        "language": "python",
        "issues": []
    })
    
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "python"
