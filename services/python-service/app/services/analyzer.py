"""Code analyzer service using AST, pylint, mypy, and bandit."""
import ast
import subprocess
import json
import tempfile
import os
from typing import List, Dict, Any, Optional
from ..models import Issue, AnalysisResponse


class CodeAnalyzer:
    """Analyzes code using multiple static analysis tools."""
    
    def __init__(self):
        """Initialize the code analyzer."""
        pass
    
    async def analyze(self, code: str, issues: List[Issue]) -> AnalysisResponse:
        """
        Analyze code from Python perspective.
        
        Args:
            code: The source code to analyze
            issues: Pre-identified issues from initial analysis
            
        Returns:
            AnalysisResponse with insights and suggestions
        """
        insights = []
        suggestions = []
        
        # AST-based analysis
        ast_insights = self._analyze_ast(code)
        insights.extend(ast_insights)
        
        # Run pylint for code quality
        pylint_results = self._run_pylint(code)
        if pylint_results:
            insights.extend(pylint_results)
        
        # Run mypy for type checking
        mypy_results = self._run_mypy(code)
        if mypy_results:
            insights.extend(mypy_results)
        
        # Run bandit for security scanning
        bandit_results = self._run_bandit(code)
        if bandit_results:
            insights.extend(bandit_results)
        
        # Generate Python-specific suggestions
        suggestions = self._generate_suggestions(code, issues)
        
        # Generate code example if applicable
        code_example = self._generate_code_example(code, suggestions)
        
        response = AnalysisResponse(
            insights=insights[:10],  # Limit to top 10 insights
            suggestions=suggestions[:5],  # Limit to top 5 suggestions
            code_example=code_example
        )
        
        # Log analysis summary for debugging
        import logging
        logger = logging.getLogger(__name__)
        logger.info(f"Analysis complete: {len(response.insights)} insights, {len(response.suggestions)} suggestions")
        logger.info(f"Insights: {response.insights}")
        logger.info(f"Suggestions: {response.suggestions}")
        
        return response
    
    def _analyze_ast(self, code: str) -> List[str]:
        """Analyze code using Python AST."""
        insights = []
        
        try:
            tree = ast.parse(code)
            
            # Count different node types
            function_count = 0
            class_count = 0
            loop_count = 0
            nested_loops = 0
            
            for node in ast.walk(tree):
                if isinstance(node, ast.FunctionDef):
                    function_count += 1
                    insights.append(f"Found function: {node.name}")
                    
                    # Check for too many arguments
                    if len(node.args.args) > 5:
                        insights.append(
                            f"Function '{node.name}' has {len(node.args.args)} parameters. "
                            "Consider reducing complexity."
                        )
                
                elif isinstance(node, ast.ClassDef):
                    class_count += 1
                    insights.append(f"Found class: {node.name}")
                
                elif isinstance(node, (ast.For, ast.While)):
                    loop_count += 1
                    # Check for nested loops
                    for child in ast.walk(node):
                        if child != node and isinstance(child, (ast.For, ast.While)):
                            nested_loops += 1
                            insights.append(
                                "Detected nested loop - consider list comprehension or optimization"
                            )
                            break
            
            # Summary insights
            if function_count > 0:
                insights.append(f"Code contains {function_count} function(s)")
            if class_count > 0:
                insights.append(f"Code contains {class_count} class(es)")
            if loop_count > 0:
                insights.append(f"Code contains {loop_count} loop(s)")
                
        except SyntaxError as e:
            insights.append(f"Syntax error detected: {str(e)}")
        except Exception as e:
            insights.append(f"AST analysis error: {str(e)}")
        
        return insights
    
    def _run_pylint(self, code: str) -> List[str]:
        """Run pylint on code."""
        insights = []
        
        try:
            # Write code to temp file
            with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
                f.write(code)
                temp_file = f.name
            
            try:
                # Run pylint
                result = subprocess.run(
                    ['pylint', '--output-format=json', '--disable=C0114,C0115,C0116', temp_file],
                    capture_output=True,
                    text=True,
                    timeout=5
                )
                
                if result.stdout:
                    pylint_issues = json.loads(result.stdout)
                    for issue in pylint_issues[:5]:  # Limit to 5 issues
                        insights.append(
                            f"Pylint: {issue.get('message', 'Unknown issue')} "
                            f"(line {issue.get('line', '?')})"
                        )
            finally:
                # Clean up temp file
                os.unlink(temp_file)
                
        except subprocess.TimeoutExpired:
            insights.append("Pylint analysis timed out")
        except Exception as e:
            # Pylint not critical, just log
            pass
        
        return insights
    
    def _run_mypy(self, code: str) -> List[str]:
        """Run mypy type checker."""
        insights = []
        
        try:
            # Write code to temp file
            with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
                f.write(code)
                temp_file = f.name
            
            try:
                # Run mypy
                result = subprocess.run(
                    ['mypy', '--no-error-summary', temp_file],
                    capture_output=True,
                    text=True,
                    timeout=5
                )
                
                if result.stdout:
                    lines = result.stdout.strip().split('\n')
                    for line in lines[:3]:  # Limit to 3 issues
                        if line and ':' in line:
                            insights.append(f"Mypy: {line.split(':', 2)[-1].strip()}")
            finally:
                # Clean up temp file
                os.unlink(temp_file)
                
        except subprocess.TimeoutExpired:
            insights.append("Mypy analysis timed out")
        except Exception as e:
            # Mypy not critical, just log
            pass
        
        return insights
    
    def _run_bandit(self, code: str) -> List[str]:
        """Run bandit security scanner."""
        insights = []
        
        try:
            # Write code to temp file
            with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
                f.write(code)
                temp_file = f.name
            
            try:
                # Run bandit
                result = subprocess.run(
                    ['bandit', '-f', 'json', temp_file],
                    capture_output=True,
                    text=True,
                    timeout=5
                )
                
                if result.stdout:
                    bandit_data = json.loads(result.stdout)
                    for issue in bandit_data.get('results', [])[:3]:  # Limit to 3 issues
                        insights.append(
                            f"Security: {issue.get('issue_text', 'Unknown issue')} "
                            f"(line {issue.get('line_number', '?')})"
                        )
            finally:
                # Clean up temp file
                os.unlink(temp_file)
                
        except subprocess.TimeoutExpired:
            insights.append("Bandit analysis timed out")
        except Exception as e:
            # Bandit not critical, just log
            pass
        
        return insights
    
    def _generate_suggestions(self, code: str, issues: List[Issue]) -> List[str]:
        """Generate Python-specific suggestions."""
        suggestions = []
        
        # Check for common Python patterns
        if 'print(' in code:
            suggestions.append("Consider using a proper logging library instead of print statements")
        
        if 'except:' in code or 'except Exception:' in code:
            suggestions.append("Use specific exception types instead of catching all exceptions")
        
        if code.count('for ') > 2:
            suggestions.append("Consider using list comprehensions for simpler iterations")
        
        if 'global ' in code:
            suggestions.append("Avoid global variables; use function parameters or class attributes")
        
        if '__init__' in code and 'self.' in code:
            suggestions.append("Consider using dataclasses for simple data containers")
        
        # Check for type hints
        if 'def ' in code and '->' not in code:
            suggestions.append("Add type hints to improve code clarity and enable static type checking")
        
        return suggestions
    
    def _generate_code_example(self, code: str, suggestions: List[str]) -> Optional[str]:
        """Generate a code example based on suggestions."""
        if not suggestions:
            return None
        
        # Generate example for most common suggestion
        if any('list comprehension' in s.lower() for s in suggestions):
            return """# Instead of:
result = []
for item in items:
    if condition(item):
        result.append(transform(item))

# Use list comprehension:
result = [transform(item) for item in items if condition(item)]"""
        
        if any('logging' in s.lower() for s in suggestions):
            return """# Instead of print statements:
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

logger.info("Processing started")
logger.error("An error occurred")"""
        
        if any('type hint' in s.lower() for s in suggestions):
            return """# Add type hints:
def process_data(items: list[str]) -> dict[str, int]:
    result: dict[str, int] = {}
    for item in items:
        result[item] = len(item)
    return result"""
        
        return None
