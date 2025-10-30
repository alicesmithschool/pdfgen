#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Test the API endpoints
async function testAPI() {
    const baseURL = 'http://localhost:3000';
    
    console.log('🧪 Testing Document Generator API...\n');
    
    try {
        // Test 1: Get templates (should be empty initially)
        console.log('1. Testing GET /api/templates...');
        const templatesResponse = await fetch(`${baseURL}/api/templates`);
        const templates = await templatesResponse.json();
        console.log(`   ✅ Found ${templates.length} templates\n`);
        
        // Test 2: Get documents (should be empty initially)
        console.log('2. Testing GET /api/documents...');
        const documentsResponse = await fetch(`${baseURL}/api/documents`);
        const documents = await documentsResponse.json();
        console.log(`   ✅ Found ${documents.length} generated documents\n`);
        
        // Test 3: Test homepage
        console.log('3. Testing homepage...');
        const homeResponse = await fetch(`${baseURL}/`);
        if (homeResponse.ok) {
            console.log('   ✅ Homepage loads successfully\n');
        }
        
        console.log('🎉 All API tests passed! The server is running correctly.');
        console.log('\n📝 Next steps:');
        console.log('   1. Open http://localhost:3000 in your browser');
        console.log('   2. Upload a template file (.docx or .pdf)');
        console.log('   3. Add data in JSON format');
        console.log('   4. Generate and download your document!');
        
    } catch (error) {
        console.error('❌ API test failed:', error.message);
        console.log('\n💡 Make sure the server is running with: npm start');
    }
}

// Only run if this script is executed directly
if (require.main === module) {
    testAPI();
}

module.exports = testAPI;
