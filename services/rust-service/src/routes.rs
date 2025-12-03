use axum::{http::StatusCode, Json};
use crate::models::{AnalysisRequest, AnalysisResponse, HealthResponse};
use crate::services::analyzer::CodeAnalyzer;

pub async fn analyze_code(
    Json(request): Json<AnalysisRequest>,
) -> Result<Json<AnalysisResponse>, (StatusCode, String)> {
    tracing::info!("Analyzing {} code", request.language);
    
    // Check if this service should handle this language
    let rust_languages = vec!["rust", "rs"];
    if !rust_languages.contains(&request.language.to_lowercase().as_str()) {
        tracing::info!("Skipping analysis - this is {} code, not Rust", request.language);
        return Ok(Json(AnalysisResponse {
            service: "rust".to_string(),
            insights: vec![format!("Skipping Rust analysis - this is {} code", request.language)],
            suggestions: vec![],
            code_example: None,
        }));
    }
    
    let analyzer = CodeAnalyzer::new();
    
    match analyzer.analyze(&request.code, &request.issues).await {
        Ok(result) => {
            tracing::info!("Analysis completed successfully");
            Ok(Json(result))
        }
        Err(e) => {
            tracing::error!("Analysis failed: {}", e);
            Err((
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("Analysis failed: {}", e),
            ))
        }
    }
}

pub async fn health_check() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "healthy".to_string(),
        service: "rust-analysis".to_string(),
    })
}
