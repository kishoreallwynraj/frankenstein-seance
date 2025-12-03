/**
 * Sample JavaScript code with code smells.
 * This file demonstrates deeply nested callbacks and poor code structure.
 */

const fs = require('fs');
const http = require('http');
const crypto = require('crypto');

/**
 * CALLBACK HELL: Deeply nested callbacks (Pyramid of Doom)
 */
function processUserData(userId, callback) {
  // BUG: Callback hell - deeply nested and hard to follow
  fs.readFile('users.json', 'utf8', (err, data) => {
    if (err) {
      callback(err);
    } else {
      const users = JSON.parse(data);
      const user = users.find(u => u.id === userId);
      
      if (user) {
        fs.readFile('permissions.json', 'utf8', (err, permData) => {
          if (err) {
            callback(err);
          } else {
            const permissions = JSON.parse(permData);
            const userPerms = permissions[userId];
            
            if (userPerms) {
              http.get(`http://api.example.com/profile/${userId}`, (res) => {
                let body = '';
                
                res.on('data', (chunk) => {
                  body += chunk;
                });
                
                res.on('end', () => {
                  const profile = JSON.parse(body);
                  
                  fs.writeFile('cache.json', JSON.stringify(profile), (err) => {
                    if (err) {
                      callback(err);
                    } else {
                      crypto.randomBytes(16, (err, buffer) => {
                        if (err) {
                          callback(err);
                        } else {
                          const token = buffer.toString('hex');
                          callback(null, { user, permissions: userPerms, profile, token });
                        }
                      });
                    }
                  });
                });
              }).on('error', (err) => {
                callback(err);
              });
            } else {
              callback(new Error('No permissions found'));
            }
          }
        });
      } else {
        callback(new Error('User not found'));
      }
    }
  });
}

/**
 * DEEPLY NESTED CONDITIONS: Hard to read and maintain
 */
function validateAndProcessOrder(order) {
  // BUG: Deeply nested if statements
  if (order) {
    if (order.items) {
      if (order.items.length > 0) {
        if (order.customer) {
          if (order.customer.email) {
            if (order.customer.address) {
              if (order.customer.address.zipCode) {
                if (order.paymentMethod) {
                  if (order.paymentMethod.type === 'credit_card') {
                    if (order.paymentMethod.cardNumber) {
                      if (order.paymentMethod.cvv) {
                        if (order.total > 0) {
                          if (order.total < 10000) {
                            return processPayment(order);
                          } else {
                            return { error: 'Order total too high' };
                          }
                        } else {
                          return { error: 'Invalid total' };
                        }
                      } else {
                        return { error: 'CVV required' };
                      }
                    } else {
                      return { error: 'Card number required' };
                    }
                  } else {
                    return { error: 'Invalid payment method' };
                  }
                } else {
                  return { error: 'Payment method required' };
                }
              } else {
                return { error: 'Zip code required' };
              }
            } else {
              return { error: 'Address required' };
            }
          } else {
            return { error: 'Email required' };
          }
        } else {
          return { error: 'Customer required' };
        }
      } else {
        return { error: 'No items in order' };
      }
    } else {
      return { error: 'Items array required' };
    }
  } else {
    return { error: 'Order is null' };
  }
}

/**
 * LONG FUNCTION: Does too many things
 */
function handleUserRegistration(formData) {
  // BUG: Function is too long and does too many things
  const errors = [];
  
  // Validate email
  if (!formData.email) {
    errors.push('Email required');
  } else if (!formData.email.includes('@')) {
    errors.push('Invalid email');
  }
  
  // Validate password
  if (!formData.password) {
    errors.push('Password required');
  } else if (formData.password.length < 8) {
    errors.push('Password too short');
  } else if (!/[A-Z]/.test(formData.password)) {
    errors.push('Password needs uppercase');
  } else if (!/[0-9]/.test(formData.password)) {
    errors.push('Password needs number');
  }
  
  // Validate name
  if (!formData.firstName) errors.push('First name required');
  if (!formData.lastName) errors.push('Last name required');
  
  // Validate age
  if (!formData.age) {
    errors.push('Age required');
  } else if (formData.age < 18) {
    errors.push('Must be 18 or older');
  }
  
  // Check if email exists
  const existingUser = checkEmailExists(formData.email);
  if (existingUser) {
    errors.push('Email already registered');
  }
  
  if (errors.length > 0) {
    return { success: false, errors };
  }
  
  // Hash password
  const hashedPassword = hashPassword(formData.password);
  
  // Create user object
  const user = {
    id: generateId(),
    email: formData.email,
    password: hashedPassword,
    firstName: formData.firstName,
    lastName: formData.lastName,
    age: formData.age,
    createdAt: new Date(),
    verified: false
  };
  
  // Save to database
  saveUser(user);
  
  // Send verification email
  sendVerificationEmail(user.email);
  
  // Log registration
  logEvent('user_registered', user.id);
  
  // Update analytics
  updateAnalytics('registration');
  
  return { success: true, user };
}

/**
 * MAGIC NUMBERS: Unexplained constants throughout code
 */
function calculateShippingCost(weight, distance) {
  // BUG: Magic numbers with no explanation
  if (weight < 5) {
    return distance * 0.5 + 2.99;
  } else if (weight < 20) {
    return distance * 0.75 + 5.99;
  } else if (weight < 50) {
    return distance * 1.25 + 12.99;
  } else {
    return distance * 2.5 + 25.99;
  }
}

/**
 * DUPLICATE CODE: Same logic repeated multiple times
 */
function processAdminUser(user) {
  const result = {
    id: user.id,
    name: user.firstName + ' ' + user.lastName,
    email: user.email.toLowerCase(),
    role: 'admin',
    lastLogin: new Date()
  };
  logAccess('admin', user.id);
  return result;
}

function processRegularUser(user) {
  const result = {
    id: user.id,
    name: user.firstName + ' ' + user.lastName,
    email: user.email.toLowerCase(),
    role: 'user',
    lastLogin: new Date()
  };
  logAccess('user', user.id);
  return result;
}

function processGuestUser(user) {
  const result = {
    id: user.id,
    name: user.firstName + ' ' + user.lastName,
    email: user.email.toLowerCase(),
    role: 'guest',
    lastLogin: new Date()
  };
  logAccess('guest', user.id);
  return result;
}

// Stub functions
function processPayment(order) { return { success: true }; }
function checkEmailExists(email) { return false; }
function hashPassword(password) { return 'hashed'; }
function generateId() { return Math.random().toString(36); }
function saveUser(user) { }
function sendVerificationEmail(email) { }
function logEvent(event, userId) { }
function updateAnalytics(event) { }
function logAccess(role, userId) { }

module.exports = {
  processUserData,
  validateAndProcessOrder,
  handleUserRegistration,
  calculateShippingCost
};
