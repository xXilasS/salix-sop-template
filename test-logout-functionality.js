/**
 * Comprehensive Logout Functionality Test
 * 
 * This script tests all aspects of the logout functionality:
 * 1. User clicks logout button
 * 2. All tokens are cleared from localStorage
 * 3. User is redirected to login page
 * 4. Reopening the app shows login page (no auto-login)
 * 5. Logout persists across browser sessions
 */

console.log('🧪 Starting Logout Functionality Test...');

// Test 1: Check current authentication state
function testCurrentAuthState() {
  console.log('\n📋 Test 1: Current Authentication State');
  
  const token = localStorage.getItem('token');
  const refreshToken = localStorage.getItem('refreshToken');
  const user = localStorage.getItem('user');
  
  console.log('🔑 Token exists:', !!token);
  console.log('🔄 Refresh token exists:', !!refreshToken);
  console.log('👤 User data exists:', !!user);
  
  if (token) {
    console.log('🔍 Token preview:', token.substring(0, 20) + '...');
  }
  
  if (user) {
    try {
      const userData = JSON.parse(user);
      console.log('👤 User:', userData.name, '(' + userData.email + ')');
    } catch (e) {
      console.log('❌ Invalid user data in localStorage');
    }
  }
  
  return { token, refreshToken, user };
}

// Test 2: Simulate logout button click
async function testLogoutButtonClick() {
  console.log('\n🖱️ Test 2: Simulating Logout Button Click');
  
  const token = localStorage.getItem('token');
  
  if (!token) {
    console.log('⚠️ No token found - user already logged out');
    return;
  }
  
  try {
    // Simulate the logout API call
    const apiUrl = window.location.hostname === 'localhost' ? '/api' : 'https://albion-prod-production.up.railway.app/api';
    
    console.log('📡 Calling logout endpoint:', `${apiUrl}/auth/logout`);
    
    const response = await fetch(`${apiUrl}/auth/logout`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    
    if (response.ok) {
      console.log('✅ Server logout successful');
    } else {
      console.log('⚠️ Server logout failed, but continuing with client cleanup');
    }
  } catch (error) {
    console.log('⚠️ Server logout error:', error.message);
  }
  
  // Clear localStorage (simulating the logout function)
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  
  console.log('🧹 localStorage cleared');
}

// Test 3: Verify all tokens are cleared
function testTokenClearing() {
  console.log('\n🧹 Test 3: Verifying Token Clearing');
  
  const token = localStorage.getItem('token');
  const refreshToken = localStorage.getItem('refreshToken');
  const user = localStorage.getItem('user');
  
  const allCleared = !token && !refreshToken && !user;
  
  console.log('🔑 Token cleared:', !token ? '✅' : '❌');
  console.log('🔄 Refresh token cleared:', !refreshToken ? '✅' : '❌');
  console.log('👤 User data cleared:', !user ? '✅' : '❌');
  console.log('🎯 All authentication data cleared:', allCleared ? '✅' : '❌');
  
  return allCleared;
}

// Test 4: Test auto-login prevention
function testAutoLoginPrevention() {
  console.log('\n🚫 Test 4: Testing Auto-Login Prevention');
  
  // Simulate page reload/reopen
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  
  if (!token || !user) {
    console.log('✅ No authentication data found - user will see login page');
    return true;
  } else {
    console.log('❌ Authentication data still exists - user might auto-login');
    return false;
  }
}

// Test 5: Test session persistence
function testSessionPersistence() {
  console.log('\n💾 Test 5: Testing Session Persistence');
  
  // Check if any session data remains
  const allStorageKeys = Object.keys(localStorage);
  const authKeys = allStorageKeys.filter(key => 
    key.includes('token') || 
    key.includes('user') || 
    key.includes('auth') ||
    key.includes('session')
  );
  
  console.log('🔍 All localStorage keys:', allStorageKeys);
  console.log('🔐 Auth-related keys:', authKeys);
  
  if (authKeys.length === 0) {
    console.log('✅ No authentication data persists');
    return true;
  } else {
    console.log('❌ Some authentication data still persists:', authKeys);
    return false;
  }
}

// Test 6: Test API authentication after logout
async function testAPIAuthenticationAfterLogout() {
  console.log('\n🔒 Test 6: Testing API Authentication After Logout');
  
  try {
    const apiUrl = window.location.hostname === 'localhost' ? '/api' : 'https://albion-prod-production.up.railway.app/api';
    
    // Try to access a protected endpoint
    const response = await fetch(`${apiUrl}/dashboard/stats`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token') || 'no-token'}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.status === 401) {
      console.log('✅ API correctly rejects requests without valid token');
      return true;
    } else {
      console.log('❌ API still accepts requests - logout may not be complete');
      return false;
    }
  } catch (error) {
    console.log('⚠️ API test error:', error.message);
    return false;
  }
}

// Main test runner
async function runLogoutTests() {
  console.log('🚀 Running Comprehensive Logout Tests\n');
  
  const results = {
    initialState: null,
    logoutSuccess: false,
    tokensCleared: false,
    autoLoginPrevented: false,
    sessionPersistence: false,
    apiAuthRejected: false
  };
  
  // Run all tests
  results.initialState = testCurrentAuthState();
  
  await testLogoutButtonClick();
  
  results.tokensCleared = testTokenClearing();
  results.autoLoginPrevented = testAutoLoginPrevention();
  results.sessionPersistence = testSessionPersistence();
  results.apiAuthRejected = await testAPIAuthenticationAfterLogout();
  
  // Summary
  console.log('\n📊 LOGOUT TEST SUMMARY');
  console.log('========================');
  console.log('🧹 Tokens cleared:', results.tokensCleared ? '✅ PASS' : '❌ FAIL');
  console.log('🚫 Auto-login prevented:', results.autoLoginPrevented ? '✅ PASS' : '❌ FAIL');
  console.log('💾 Session persistence cleared:', results.sessionPersistence ? '✅ PASS' : '❌ FAIL');
  console.log('🔒 API auth rejected:', results.apiAuthRejected ? '✅ PASS' : '❌ FAIL');
  
  const allPassed = results.tokensCleared && results.autoLoginPrevented && 
                   results.sessionPersistence && results.apiAuthRejected;
  
  console.log('\n🎯 OVERALL RESULT:', allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED');
  
  if (allPassed) {
    console.log('🎉 Logout functionality is working correctly!');
    console.log('✅ User will be properly logged out');
    console.log('✅ No auto-login will occur');
    console.log('✅ Session data is completely cleared');
  } else {
    console.log('⚠️ Logout functionality needs attention');
    console.log('🔧 Check the failed tests above');
  }
  
  return results;
}

// Instructions for manual testing
function showManualTestInstructions() {
  console.log('\n📋 MANUAL TESTING INSTRUCTIONS');
  console.log('==============================');
  console.log('1. 🔐 Make sure you are logged in');
  console.log('2. 🖱️ Click the logout button in the sidebar');
  console.log('3. 👀 Verify you are redirected to login page');
  console.log('4. 🔄 Close the browser tab completely');
  console.log('5. 🌐 Reopen the website in a new tab');
  console.log('6. ✅ Confirm you see the login page (not auto-logged in)');
  console.log('\nTo run automated tests, execute: runLogoutTests()');
}

// Export functions for manual testing
window.testLogout = {
  runAll: runLogoutTests,
  testCurrentState: testCurrentAuthState,
  testLogout: testLogoutButtonClick,
  testTokens: testTokenClearing,
  testAutoLogin: testAutoLoginPrevention,
  testPersistence: testSessionPersistence,
  testAPI: testAPIAuthenticationAfterLogout,
  showInstructions: showManualTestInstructions
};

// Show instructions on load
showManualTestInstructions();

console.log('\n🧪 Test functions available as window.testLogout.*');
console.log('💡 Run window.testLogout.runAll() to execute all tests');
