use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize)]
pub struct Issue {
    #[serde(rename = "type")]
    pub issue_type: String,
    pub description: String,
    pub severity: String,
    #[serde(rename = "lineNumber")]
    pub line_number: Option<u32>,
}

#[derive(Debug, Deserialize)]
pub struct AnalysisRequest {
    pub code: String,
    pub language: String,
    pub issues: Vec<Issue>,
}

#[derive(Debug, Serialize)]
pub struct AnalysisResponse {
    pub service: String,
    pub insights: Vec<String>,
    pub suggestions: Vec<String>,
    #[serde(rename = "codeExample")]
    pub code_example: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct HealthResponse {
    pub status: String,
    pub service: String,
}
