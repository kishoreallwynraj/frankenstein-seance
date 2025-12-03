"""Unit tests for the code analyzer."""
import pytest
from app.services.analyzer import CodeAnalyzer
from app.models import Issue, AnalysisResponse


@pytest.fixture
def analyzer():
    """Create a CodeAnalyzer instance."""
    return CodeAnalyzer()


@pytest.mark.asyncio
async def test_analyze_simple_code(analyzer):
    """Test analyzing simple Python code."""
    code = """
def hello():
    print("Hello, world!")
"""
    result = await analyzer.analyze(code, [])
    
    assert isinstance(result, AnalysisResponse)
    assert result.service == "python"
    assert isinstance(result.insights, list)
    assert isinstance(result.suggestions, list)
    assert len(result.insights) > 0


@pytest.mark.asyncio
async def test_analyze_with_issues(analyzer):
    """Test analyzing code with pre-identified issues."""
    code = """
def process_data(x, y, z):
    result = []
    for item in x:
        if item > 0:
            result.append(item * 2)
    return result
"""
    issues = [
        Issue(
            type="performance",
            description="Nested loop detected",
            severity="medium",
            line_number=4
        )
    ]
    
    result = await analyzer.analyze(code, issues)
    
    assert result.service == "python"
    assert len(result.insights) > 0
    assert len(result.suggestions) > 0


@pytest.mark.asyncio
async def test_analyze_with_syntax_error(analyzer):
    """Test analyzing code with syntax errors."""
    code = """
def broken_function(
    print("This is broken")
"""
    result = await analyzer.analyze(code, [])
    
    assert result.service == "python"
    assert any("syntax error" in insight.lower() for insight in result.insights)


@pytest.mark.asyncio
async def test_analyze_detects_print_statements(analyzer):
    """Test that analyzer detects print statements."""
    code = """
def main():
    print("Debug message")
    print("Another message")
"""
    result = await analyzer.analyze(code, [])
    
    assert any("logging" in suggestion.lower() for suggestion in result.suggestions)


@pytest.mark.asyncio
async def test_analyze_detects_nested_loops(analyzer):
    """Test that analyzer detects nested loops."""
    code = """
def process():
    for i in range(10):
        for j in range(10):
            print(i * j)
"""
    result = await analyzer.analyze(code, [])
    
    assert any("nested loop" in insight.lower() for insight in result.insights)


@pytest.mark.asyncio
async def test_analyze_detects_functions_and_classes(analyzer):
    """Test that analyzer detects functions and classes."""
    code = """
class MyClass:
    def method_one(self):
        pass
    
    def method_two(self):
        pass

def standalone_function():
    pass
"""
    result = await analyzer.analyze(code, [])
    
    assert any("function" in insight.lower() for insight in result.insights)
    assert any("class" in insight.lower() for insight in result.insights)


@pytest.mark.asyncio
async def test_analyze_generates_code_example(analyzer):
    """Test that analyzer generates code examples when appropriate."""
    code = """
result = []
for item in items:
    if item > 0:
        result.append(item * 2)
"""
    result = await analyzer.analyze(code, [])
    
    # Should suggest list comprehension and provide example
    if any("comprehension" in suggestion.lower() for suggestion in result.suggestions):
        assert result.code_example is not None
        assert "comprehension" in result.code_example.lower()


@pytest.mark.asyncio
async def test_analyze_limits_results(analyzer):
    """Test that analyzer limits the number of insights and suggestions."""
    # Create code with many potential issues
    code = """
def func1(): print("1")
def func2(): print("2")
def func3(): print("3")
def func4(): print("4")
def func5(): print("5")
def func6(): print("6")
def func7(): print("7")
def func8(): print("8")
def func9(): print("9")
def func10(): print("10")
def func11(): print("11")
def func12(): print("12")
"""
    result = await analyzer.analyze(code, [])
    
    # Should limit insights and suggestions
    assert len(result.insights) <= 10
    assert len(result.suggestions) <= 5


@pytest.mark.asyncio
async def test_analyze_empty_code(analyzer):
    """Test analyzing empty code."""
    code = ""
    result = await analyzer.analyze(code, [])
    
    assert result.service == "python"
    assert isinstance(result.insights, list)
    assert isinstance(result.suggestions, list)
