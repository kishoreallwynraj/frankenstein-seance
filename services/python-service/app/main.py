"""FastAPI application for Python code analysis."""
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging

from .models import AnalysisRequest, AnalysisResponse
from .services.analyzer import CodeAnalyzer

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="Python Analysis Service",
    version="1.0.0",
    description="Python code analysis service using AST, pylint, mypy, and bandit"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize analyzer
analyzer = CodeAnalyzer()


class AnalysisError(Exception):
    """Custom exception for analysis errors."""
    pass


@app.exception_handler(AnalysisError)
async def analysis_error_handler(request, exc):
    """Handle analysis-specific errors."""
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"error": str(exc)}
    )


@app.exception_handler(Exception)
async def general_error_handler(request, exc):
    """Handle general errors."""
    logger.error(f"Unexpected error: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"error": "Internal server error"}
    )


@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_code(request: AnalysisRequest):
    """
    Analyze code from Python perspective.
    
    Args:
        request: Analysis request with code and metadata
        
    Returns:
        Analysis response with insights and suggestions
        
    Raises:
        HTTPException: If analysis fails
    """
    logger.info(f"Analyzing {request.language} code ({len(request.code)} chars)")
    
    # Check if this service should handle this language
    python_languages = ['python', 'py']
    if request.language.lower() not in python_languages:
        logger.info(f"Skipping analysis - this is {request.language} code, not Python")
        return AnalysisResponse(
            service="python",
            insights=[f"Skipping Python analysis - this is {request.language} code"],
            suggestions=[],
            code_example=None
        )
    
    try:
        result = await analyzer.analyze(request.code, request.issues)
        logger.info("Analysis completed successfully")
        return result
    except ValueError as e:
        logger.error(f"Validation error: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"Analysis failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Analysis failed: {str(e)}"
        )


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "python-analysis",
        "version": "1.0.0"
    }


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "service": "Python Analysis Service",
        "version": "1.0.0",
        "endpoints": {
            "analyze": "POST /analyze",
            "health": "GET /health"
        }
    }
