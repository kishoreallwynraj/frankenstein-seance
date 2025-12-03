use crate::models::{AnalysisResponse, Issue};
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
        
        // Try to parse as Rust code
        if let Ok(syntax) = parse_str::<File>(code) {
            insights.push("Successfully parsed as Rust code".to_string());
            
            // Analyze the AST
            for item in &syntax.items {
                match item {
                    Item::Fn(func) => {
                        let func_name = func.sig.ident.to_string();
                        insights.push(format!("Found function: {}", func_name));
                        
                        // Check for unsafe blocks
                        if func.sig.unsafety.is_some() {
                            suggestions.push(format!(
                                "Function '{}' uses unsafe code. Consider if this is necessary and document safety invariants.",
                                func_name
                            ));
                        }
                        
                        // Check for async functions
                        if func.sig.asyncness.is_some() {
                            insights.push(format!("Function '{}' is async", func_name));
                        }
                    }
                    Item::Struct(s) => {
                        insights.push(format!("Found struct: {}", s.ident));
                    }
                    Item::Enum(e) => {
                        insights.push(format!("Found enum: {}", e.ident));
                    }
                    Item::Impl(_) => {
                        insights.push("Found implementation block".to_string());
                    }
                    _ => {}
                }
            }
            
            // Memory safety analysis
            self.analyze_memory_safety(code, &mut suggestions);
            
            // Ownership pattern analysis
            self.analyze_ownership_patterns(code, &mut suggestions);
            
        } else {
            // Not Rust code, provide general systems programming insights
            insights.push("Code is not valid Rust syntax".to_string());
            self.provide_general_insights(code, issues, &mut insights, &mut suggestions);
        }
        
        // Analyze based on reported issues
        self.analyze_issues(issues, &mut suggestions);
        
        Ok(AnalysisResponse {
            service: "rust".to_string(),
            insights,
            suggestions,
            code_example: None,
        })
    }
    
    fn analyze_memory_safety(&self, code: &str, suggestions: &mut Vec<String>) {
        // Check for common memory safety patterns
        if code.contains("clone()") {
            suggestions.push(
                "Consider using references (&) instead of cloning to avoid unnecessary memory allocations.".to_string()
            );
        }
        
        if code.contains("unwrap()") {
            suggestions.push(
                "Avoid using unwrap(). Use proper error handling with match, if let, or the ? operator.".to_string()
            );
        }
        
        if code.contains("expect(") {
            suggestions.push(
                "Consider using Result and ? operator for better error propagation instead of expect().".to_string()
            );
        }
        
        if code.contains("Box::new") {
            suggestions.push(
                "Using Box for heap allocation. Ensure this is necessary for your use case.".to_string()
            );
        }
        
        if code.contains("Rc<") || code.contains("Arc<") {
            suggestions.push(
                "Using reference counting. Consider if ownership can be simplified to avoid runtime overhead.".to_string()
            );
        }
    }
    
    fn analyze_ownership_patterns(&self, code: &str, suggestions: &mut Vec<String>) {
        // Check for ownership and borrowing patterns
        if code.contains("&mut") {
            suggestions.push(
                "Using mutable references. Ensure you're following Rust's borrowing rules (one mutable reference OR multiple immutable references).".to_string()
            );
        }
        
        if code.contains("'static") {
            suggestions.push(
                "Using 'static lifetime. Ensure this is necessary and not overly restrictive.".to_string()
            );
        }
        
        if code.contains("unsafe") {
            suggestions.push(
                "Unsafe code detected. Document all safety invariants and consider if safe alternatives exist.".to_string()
            );
        }
        
        if code.contains("RefCell") || code.contains("Cell") {
            suggestions.push(
                "Using interior mutability. Ensure this is the right pattern for your use case.".to_string()
            );
        }
    }
    
    fn provide_general_insights(
        &self,
        code: &str,
        issues: &[Issue],
        insights: &mut Vec<String>,
        suggestions: &mut Vec<String>,
    ) {
        // Provide Rust perspective on common issues
        for issue in issues {
            match issue.issue_type.as_str() {
                "memory_leak" => {
                    insights.push("Memory leak detected".to_string());
                    suggestions.push(
                        "In Rust, memory leaks are prevented by the ownership system. Consider using RAII (Resource Acquisition Is Initialization) pattern.".to_string()
                    );
                }
                "null_pointer" => {
                    insights.push("Null pointer issue detected".to_string());
                    suggestions.push(
                        "Rust eliminates null pointer errors using the Option<T> type. Use Some(value) and None instead of null.".to_string()
                    );
                }
                "race_condition" | "concurrency" => {
                    insights.push("Concurrency issue detected".to_string());
                    suggestions.push(
                        "Rust's ownership system prevents data races at compile time. Use Arc<Mutex<T>> for shared mutable state across threads.".to_string()
                    );
                }
                "buffer_overflow" => {
                    insights.push("Buffer overflow risk detected".to_string());
                    suggestions.push(
                        "Rust prevents buffer overflows through bounds checking. Use Vec<T> or slices with safe indexing.".to_string()
                    );
                }
                "use_after_free" => {
                    insights.push("Use-after-free issue detected".to_string());
                    suggestions.push(
                        "Rust's borrow checker prevents use-after-free errors at compile time through lifetime tracking.".to_string()
                    );
                }
                _ => {}
            }
        }
        
        // General systems programming insights
        if code.contains("malloc") || code.contains("free") {
            suggestions.push(
                "Manual memory management detected. Rust uses automatic memory management through ownership and RAII.".to_string()
            );
        }
        
        if code.contains("pthread") || code.contains("thread") {
            suggestions.push(
                "Threading detected. Rust provides fearless concurrency with std::thread and async/await.".to_string()
            );
        }
    }
    
    fn analyze_issues(&self, issues: &[Issue], suggestions: &mut Vec<String>) {
        let critical_count = issues.iter().filter(|i| i.severity == "critical").count();
        let high_count = issues.iter().filter(|i| i.severity == "high").count();
        
        if critical_count > 0 || high_count > 0 {
            suggestions.push(format!(
                "Found {} critical and {} high severity issues. Rust's type system and borrow checker can prevent many of these at compile time.",
                critical_count, high_count
            ));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[tokio::test]
    async fn test_analyze_rust_code() {
        let analyzer = CodeAnalyzer::new();
        let code = r#"
            fn main() {
                println!("Hello, world!");
            }
        "#;
        
        let result = analyzer.analyze(code, &[]).await;
        assert!(result.is_ok());
        
        let response = result.unwrap();
        assert_eq!(response.service, "rust");
        assert!(!response.insights.is_empty());
    }
    
    #[tokio::test]
    async fn test_analyze_unsafe_code() {
        let analyzer = CodeAnalyzer::new();
        let code = r#"
            unsafe fn dangerous() {
                let x = 5;
            }
        "#;
        
        let result = analyzer.analyze(code, &[]).await;
        assert!(result.is_ok());
        
        let response = result.unwrap();
        assert!(response.suggestions.iter().any(|s| s.contains("unsafe")));
    }
    
    #[tokio::test]
    async fn test_analyze_non_rust_code() {
        let analyzer = CodeAnalyzer::new();
        let code = "function hello() { console.log('world'); }";
        
        let result = analyzer.analyze(code, &[]).await;
        assert!(result.is_ok());
        
        let response = result.unwrap();
        assert_eq!(response.service, "rust");
    }
}
