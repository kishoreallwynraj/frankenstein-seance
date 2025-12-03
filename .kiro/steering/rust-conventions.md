# Rust Conventions

## Project Setup
- Use Rust 1.70+
- Use Axum for web framework
- Use Tokio for async runtime
- Use Serde for serialization
- Use cargo-watch for development

## Project Structure
```
service/
├── src/
│   ├── main.rs
│   ├── routes.rs
│   ├── models.rs
│   ├── services/
│   │   └── analyzer.rs
│   └── utils/
│       └── helpers.rs
├── tests/
│   └── analyzer_test.rs
├── Cargo.toml
└── Dockerfile
```

## Axum Application

### Basic Setup
```rust
use axum::{
    Router,
    routing::{get, post},
    http::StatusCode,
    Json,
};
use tower_http::cors::CorsLayer;
use std::net::SocketAddr;

#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/analyze", post(analyze_code))
        .route("/health", get(health_check))
        .layer(CorsLayer::permissive());
    
    let addr = SocketAddr::from(([0, 0, 0, 0], 8003));
    println!("Listening on {}", addr);
    
    axum::Server::bind(&addr)
        .serve(app.into_make_service())
        .await
        .unwrap();
}
```

### Models with Serde
```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize)]
pub struct Issue {
    #[serde(rename = "type")]
    pub issue_type: String,
    pub description: String,
    pub severity: Severity,
    pub line_number: Option<u32>,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Severity {
    Low,
    Medium,
    High,
    Critical,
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
    pub code_example: Option<String>,
}
```

### Handlers
```rust
use axum::{Json, http::StatusCode};

async fn analyze_code(
    Json(request): Json<AnalysisRequest>,
) -> Result<Json<AnalysisResponse>, (StatusCode, String)> {
    let analyzer = CodeAnalyzer::new();
    
    match analyzer.analyze(&request.code, &request.issues).await {
        Ok(result) => Ok(Json(result)),
        Err(e) => Err((
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Analysis failed: {}", e)
        )),
    }
}

async fn health_check() -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "status": "healthy",
        "service": "rust-analysis"
    }))
}
```

## Code Analysis

### Analyzer Service
```rust
use syn::{parse_str, File, Item};

pub struct CodeAnalyzer;

impl CodeAnalyzer {
    pub fn new() -> Self {
        Self
    }
    
    pub async fn analyze(
        &self,
        code: &str,
        issues: &[Issue],
    ) -> Result<AnalysisResponse, Box<dyn std::error::Error>> {
        let mut insights = Vec::new();
        let mut suggestions = Vec::new();
        
        // Parse Rust code with syn
        if let Ok(syntax) = parse_str::<File>(code) {
            for item in syntax.items {
                match item {
                    Item::Fn(func) => {
                        insights.push(format!("Found function: {}", func.sig.ident));
                        
                        // Check for unsafe blocks
                        if func.sig.unsafety.is_some() {
                            suggestions.push(
                                "Consider if unsafe block is necessary".to_string()
                            );
                        }
                    }
                    Item::Struct(s) => {
                        insights.push(format!("Found struct: {}", s.ident));
                    }
                    _ => {}
                }
            }
        }
        
        // Memory safety analysis
        self.analyze_memory_safety(code, &mut suggestions);
        
        Ok(AnalysisResponse {
            service: "rust".to_string(),
            insights,
            suggestions,
            code_example: None,
        })
    }
    
    fn analyze_memory_safety(&self, code: &str, suggestions: &mut Vec<String>) {
        if code.contains("clone()") {
            suggestions.push(
                "Consider using references instead of cloning".to_string()
            );
        }
        
        if code.contains("unwrap()") {
            suggestions.push(
                "Avoid unwrap(), use proper error handling".to_string()
            );
        }
    }
}
```

## Error Handling

### Custom Error Types
```rust
use thiserror::Error;

#[derive(Error, Debug)]
pub enum AnalysisError {
    #[error("Parse error: {0}")]
    ParseError(String),
    
    #[error("Invalid code: {0}")]
    InvalidCode(String),
    
    #[error("Internal error: {0}")]
    InternalError(String),
}

impl From<AnalysisError> for (StatusCode, String) {
    fn from(err: AnalysisError) -> Self {
        match err {
            AnalysisError::ParseError(msg) | AnalysisError::InvalidCode(msg) => {
                (StatusCode::BAD_REQUEST, msg)
            }
            AnalysisError::InternalError(msg) => {
                (StatusCode::INTERNAL_SERVER_ERROR, msg)
            }
        }
    }
}
```

### Result Type
```rust
pub type Result<T> = std::result::Result<T, AnalysisError>;

pub async fn analyze_code(code: &str) -> Result<AnalysisResponse> {
    if code.is_empty() {
        return Err(AnalysisError::InvalidCode("Code is empty".to_string()));
    }
    
    // Analysis logic
    Ok(AnalysisResponse {
        service: "rust".to_string(),
        insights: vec![],
        suggestions: vec![],
        code_example: None,
    })
}
```

## Async Patterns
```rust
use tokio::task;

async fn process_multiple(items: Vec<String>) -> Vec<Result<Data>> {
    let tasks: Vec<_> = items
        .into_iter()
        .map(|item| task::spawn(async move { fetch_data(item).await }))
        .collect();
    
    let mut results = Vec::new();
    for task in tasks {
        if let Ok(result) = task.await {
            results.push(result);
        }
    }
    
    results
}

async fn fetch_data(url: String) -> Result<Data> {
    let client = reqwest::Client::new();
    let response = client.get(&url).send().await?;
    let data = response.json().await?;
    Ok(data)
}
```

## Testing
```rust
#[cfg(test)]
mod tests {
    use super::*;
    
    #[tokio::test]
    async fn test_analyzer() {
        let analyzer = CodeAnalyzer::new();
        let code = "fn main() { println!(\"Hello\"); }";
        let result = analyzer.analyze(code, &[]).await;
        
        assert!(result.is_ok());
        let response = result.unwrap();
        assert_eq!(response.service, "rust");
    }
    
    #[test]
    fn test_memory_safety_analysis() {
        let analyzer = CodeAnalyzer::new();
        let mut suggestions = Vec::new();
        analyzer.analyze_memory_safety("x.unwrap()", &mut suggestions);
        
        assert!(!suggestions.is_empty());
    }
}
```

## Ownership and Borrowing
```rust
// Prefer borrowing over ownership transfer
fn process_data(data: &str) -> String {
    data.to_uppercase()
}

// Use lifetimes when necessary
fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() { x } else { y }
}

// Use smart pointers when needed
use std::rc::Rc;
use std::sync::Arc;

let shared = Arc::new(data);  // Thread-safe reference counting
let clone = Arc::clone(&shared);
```

## Pattern Matching
```rust
match result {
    Ok(value) => println!("Success: {}", value),
    Err(e) => eprintln!("Error: {}", e),
}

// if let for single pattern
if let Some(value) = option {
    println!("Got: {}", value);
}

// Match guards
match number {
    n if n < 0 => println!("Negative"),
    n if n > 0 => println!("Positive"),
    _ => println!("Zero"),
}
```

## Traits
```rust
pub trait Analyzer {
    fn analyze(&self, code: &str) -> Result<AnalysisResponse>;
}

impl Analyzer for CodeAnalyzer {
    fn analyze(&self, code: &str) -> Result<AnalysisResponse> {
        // Implementation
    }
}

// Trait bounds
fn process<T: Analyzer>(analyzer: T, code: &str) -> Result<AnalysisResponse> {
    analyzer.analyze(code)
}
```

## Best Practices
- Use ownership system properly
- Avoid unnecessary clones
- Use references when possible
- Handle errors with Result/Option
- Avoid unwrap() in production
- Use pattern matching
- Write comprehensive tests
- Use clippy for linting
- Use rustfmt for formatting
- Document public APIs
- Use strong typing
- Prefer iterators over loops
