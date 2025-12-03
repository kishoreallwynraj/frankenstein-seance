/**
 * Sample Node.js code with SQL injection vulnerabilities.
 * This file demonstrates dangerous SQL query construction.
 */

const mysql = require('mysql');

// Database connection setup
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'app_user',
  password: 'password123',
  database: 'myapp'
});

/**
 * VULNERABLE: Direct string concatenation in SQL query
 */
function getUserByUsername(username) {
  // BUG: SQL Injection vulnerability!
  const query = "SELECT * FROM users WHERE username = '" + username + "'";
  
  connection.query(query, (error, results) => {
    if (error) throw error;
    return results;
  });
}

/**
 * VULNERABLE: Template literals don't prevent SQL injection
 */
function loginUser(email, password) {
  // BUG: Still vulnerable to SQL injection!
  const query = `SELECT * FROM users WHERE email = '${email}' AND password = '${password}'`;
  
  connection.query(query, (error, results) => {
    if (error) throw error;
    if (results.length > 0) {
      console.log('Login successful');
      return results[0];
    }
    return null;
  });
}

/**
 * VULNERABLE: Dynamic ORDER BY clause
 */
function getProductsSorted(sortBy, order) {
  // BUG: Allows arbitrary SQL in ORDER BY clause
  const query = `SELECT * FROM products ORDER BY ${sortBy} ${order}`;
  
  connection.query(query, (error, results) => {
    if (error) throw error;
    return results;
  });
}

/**
 * VULNERABLE: Search functionality with LIKE
 */
function searchUsers(searchTerm) {
  // BUG: SQL injection in LIKE clause
  const query = "SELECT * FROM users WHERE name LIKE '%" + searchTerm + "%'";
  
  connection.query(query, (error, results) => {
    if (error) throw error;
    return results;
  });
}

/**
 * VULNERABLE: Batch delete operation
 */
function deleteUsersByIds(userIds) {
  // BUG: Directly inserting array into IN clause
  const query = `DELETE FROM users WHERE id IN (${userIds})`;
  
  connection.query(query, (error, results) => {
    if (error) throw error;
    console.log(`Deleted ${results.affectedRows} users`);
  });
}

/**
 * VULNERABLE: Dynamic table name
 */
function getTableData(tableName, limit) {
  // BUG: Allows arbitrary table access
  const query = `SELECT * FROM ${tableName} LIMIT ${limit}`;
  
  connection.query(query, (error, results) => {
    if (error) throw error;
    return results;
  });
}

// Example usage showing potential attacks
if (require.main === module) {
  // Attack: username = "admin' OR '1'='1"
  getUserByUsername("admin' OR '1'='1");
  
  // Attack: email = "' OR '1'='1' --"
  loginUser("' OR '1'='1' --", "anything");
  
  // Attack: sortBy = "price; DROP TABLE products; --"
  getProductsSorted("price; DROP TABLE products; --", "ASC");
  
  // Attack: searchTerm = "%'; DROP TABLE users; --"
  searchUsers("%'; DROP TABLE users; --");
}

module.exports = {
  getUserByUsername,
  loginUser,
  getProductsSorted,
  searchUsers,
  deleteUsersByIds,
  getTableData
};
