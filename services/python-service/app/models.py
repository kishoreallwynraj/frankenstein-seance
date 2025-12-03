"""Data models for the Python analysis service."""
from pydantic import BaseModel, Field, field_validator
from typing import List, Optional


class Issue(BaseModel):
    """Represents a code issue identified during analysis."""
    type: str
    description: str
    severity: str = Field(..., pattern="^(low|medium|high|critical)$")
    line_number: Optional[int] = None


class AnalysisRequest(BaseModel):
    """Request model for code analysis."""
    code: str = Field(..., min_length=1, max_length=1000000)
    language: str
    issues: List[Issue] = []
    
    @field_validator('language')
    @classmethod
    def validate_language(cls, v):
        """Validate that the language is supported."""
        allowed = ['python', 'javascript', 'java', 'c', 'cpp', 'rust', 'go']
        if v.lower() not in allowed:
            raise ValueError(f'Language must be one of {allowed}')
        return v.lower()


class AnalysisResponse(BaseModel):
    """Response model for code analysis results."""
    service: str = "python"
    insights: List[str]
    suggestions: List[str]
    code_example: Optional[str] = None
