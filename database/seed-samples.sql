-- Seed script for sample_codes table
-- Populates the database with pre-built code samples for demos

-- Clear existing samples (optional - comment out if you want to keep existing data)
-- TRUNCATE TABLE sample_codes RESTART IDENTITY CASCADE;

-- ============================================================================
-- PYTHON SAMPLES
-- ============================================================================

-- Memory Leak Example (Python)
INSERT INTO sample_codes (title, description, language, issue_type, code_content, expected_issues)
VALUES (
    'Memory Leak - Unclosed File Handle',
    'Python code that opens a file but never closes it, leading to resource leaks',
    'python',
    'memory_leak',
    'def read_config():
    # Opens file but never closes it
    f = open("config.txt")
    data = f.read()
    return data

def process_files(file_list):
    results = []
    for filename in file_list:
        # Multiple unclosed file handles
        f = open(filename)
        results.append(f.read())
    return results

# Usage
config = read_config()
data = process_files(["file1.txt", "file2.txt", "file3.txt"])',
    '{
        "issues": [
            {
                "type": "memory_leak",
                "severity": "high",
                "line": 3,
                "description": "File handle opened but never closed"
            },
            {
                "type": "memory_leak",
                "severity": "high",
                "line": 10,
                "description": "Multiple file handles opened in loop without closing"
            }
        ],
        "expected_personas": ["Grace Hopper", "Guido van Rossum"],
        "key_recommendations": [
            "Use context managers (with statement)",
            "Implement proper resource cleanup",
            "Use try-finally blocks"
        ]
    }'::jsonb
);

-- Performance Issue Example (Python)
INSERT INTO sample_codes (title, description, language, issue_type, code_content, expected_issues)
VALUES (
    'Performance Issue - O(n²) Algorithm',
    'Inefficient nested loop causing quadratic time complexity',
    'python',
    'performance',
    'def find_duplicates(numbers):
    duplicates = []
    # O(n²) nested loop
    for i in range(len(numbers)):
        for j in range(i + 1, len(numbers)):
            if numbers[i] == numbers[j]:
                if numbers[i] not in duplicates:
                    duplicates.append(numbers[i])
    return duplicates

def remove_duplicates(items):
    result = []
    # Another O(n²) operation
    for item in items:
        if item not in result:
            result.append(item)
    return result

# Usage with large dataset
large_list = list(range(10000)) * 2
dupes = find_duplicates(large_list)
unique = remove_duplicates(large_list)',
    '{
        "issues": [
            {
                "type": "performance",
                "severity": "high",
                "line": 4,
                "description": "Nested loops create O(n²) time complexity"
            },
            {
                "type": "performance",
                "severity": "medium",
                "line": 14,
                "description": "List membership check in loop is O(n)"
            }
        ],
        "expected_personas": ["Dennis Ritchie", "Guido van Rossum", "Graydon Hoare"],
        "key_recommendations": [
            "Use set for O(1) lookups",
            "Use dictionary/hash table for duplicate detection",
            "Consider using built-in functions like set()"
        ]
    }'::jsonb
);

-- Legacy Code Example (Python)
INSERT INTO sample_codes (title, description, language, issue_type, code_content, expected_issues)
VALUES (
    'Legacy Code - Old Python Patterns',
    'Python 2 style code that should be modernized',
    'python',
    'legacy',
    '# Old-style string formatting
def format_message(name, age):
    return "Hello, %s! You are %d years old." % (name, age)

# Not using list comprehensions
def get_even_numbers(numbers):
    result = []
    for num in numbers:
        if num % 2 == 0:
            result.append(num)
    return result

# Old-style class definition
class Person:
    def __init__(self, name):
        self.name = name
    
    def __repr__(self):
        return "Person: %s" % self.name

# Not using context managers
def read_and_write(input_file, output_file):
    f1 = open(input_file, "r")
    data = f1.read()
    f1.close()
    
    f2 = open(output_file, "w")
    f2.write(data.upper())
    f2.close()',
    '{
        "issues": [
            {
                "type": "legacy",
                "severity": "low",
                "line": 3,
                "description": "Old-style % string formatting"
            },
            {
                "type": "legacy",
                "severity": "low",
                "line": 7,
                "description": "Should use list comprehension"
            },
            {
                "type": "legacy",
                "severity": "medium",
                "line": 22,
                "description": "Should use context managers (with statement)"
            }
        ],
        "expected_personas": ["Guido van Rossum"],
        "key_recommendations": [
            "Use f-strings for formatting",
            "Use list comprehensions",
            "Use context managers (with statement)",
            "Add type hints"
        ]
    }'::jsonb
);

-- ============================================================================
-- JAVASCRIPT SAMPLES
-- ============================================================================

-- SQL Injection Example (JavaScript)
INSERT INTO sample_codes (title, description, language, issue_type, code_content, expected_issues)
VALUES (
    'Security Vulnerability - SQL Injection',
    'Node.js code vulnerable to SQL injection attacks',
    'javascript',
    'security',
    'const express = require(''express'');
const mysql = require(''mysql'');

const app = express();
const db = mysql.createConnection({
    host: ''localhost'',
    user: ''root'',
    password: ''password'',
    database: ''myapp''
});

app.get(''/user'', (req, res) => {
    const userId = req.query.id;
    
    // SQL Injection vulnerability!
    const query = "SELECT * FROM users WHERE id = " + userId;
    
    db.query(query, (err, results) => {
        if (err) throw err;
        res.json(results);
    });
});

app.post(''/login'', (req, res) => {
    const username = req.body.username;
    const password = req.body.password;
    
    // Another SQL injection point
    const query = `SELECT * FROM users WHERE username = ''${username}'' AND password = ''${password}''`;
    
    db.query(query, (err, results) => {
        if (err) throw err;
        if (results.length > 0) {
            res.json({ success: true });
        } else {
            res.json({ success: false });
        }
    });
});',
    '{
        "issues": [
            {
                "type": "security",
                "severity": "critical",
                "line": 16,
                "description": "SQL injection vulnerability - user input concatenated directly into query"
            },
            {
                "type": "security",
                "severity": "critical",
                "line": 28,
                "description": "SQL injection in login - template literal with unsanitized input"
            },
            {
                "type": "security",
                "severity": "high",
                "line": 29,
                "description": "Storing passwords in plain text"
            }
        ],
        "expected_personas": ["Grace Hopper", "Dennis Ritchie"],
        "key_recommendations": [
            "Use parameterized queries/prepared statements",
            "Validate and sanitize all user input",
            "Use ORM with built-in protection",
            "Hash passwords with bcrypt",
            "Implement input validation"
        ]
    }'::jsonb
);

-- Code Smell Example (JavaScript)
INSERT INTO sample_codes (title, description, language, issue_type, code_content, expected_issues)
VALUES (
    'Code Smell - Callback Hell',
    'Deeply nested callbacks making code hard to read and maintain',
    'javascript',
    'code_smell',
    'function processOrder(orderId, callback) {
    db.getOrder(orderId, function(err, order) {
        if (err) {
            callback(err);
        } else {
            db.getCustomer(order.customerId, function(err, customer) {
                if (err) {
                    callback(err);
                } else {
                    validateInventory(order.items, function(err, available) {
                        if (err) {
                            callback(err);
                        } else {
                            if (available) {
                                processPayment(customer, order.total, function(err, payment) {
                                    if (err) {
                                        callback(err);
                                    } else {
                                        shipOrder(order, function(err, tracking) {
                                            if (err) {
                                                callback(err);
                                            } else {
                                                sendConfirmation(customer.email, tracking, function(err) {
                                                    if (err) {
                                                        callback(err);
                                                    } else {
                                                        callback(null, { success: true, tracking: tracking });
                                                    }
                                                });
                                            }
                                        });
                                    }
                                });
                            } else {
                                callback(new Error(''Items not available''));
                            }
                        }
                    });
                }
            });
        }
    });
}',
    '{
        "issues": [
            {
                "type": "code_smell",
                "severity": "high",
                "line": 2,
                "description": "Callback hell - deeply nested callbacks"
            },
            {
                "type": "code_smell",
                "severity": "medium",
                "line": 1,
                "description": "Function doing too many things - violates single responsibility"
            },
            {
                "type": "code_smell",
                "severity": "medium",
                "line": 3,
                "description": "Repetitive error handling"
            }
        ],
        "expected_personas": ["Dennis Ritchie", "Guido van Rossum"],
        "key_recommendations": [
            "Use Promises or async/await",
            "Break into smaller functions",
            "Use Promise.all for parallel operations",
            "Implement centralized error handling",
            "Consider using async library"
        ]
    }'::jsonb
);

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check inserted samples
-- SELECT id, title, language, issue_type FROM sample_codes ORDER BY id;

-- Count samples by language
-- SELECT language, COUNT(*) FROM sample_codes GROUP BY language;

-- Count samples by issue type
-- SELECT issue_type, COUNT(*) FROM sample_codes GROUP BY issue_type;

-- View all active samples
-- SELECT * FROM sample_codes WHERE is_active = TRUE ORDER BY language, issue_type;
