#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const fetch = require('node-fetch');

// Test the API with a clean template
async function testWithCleanTemplate() {
    const baseURL = 'http://localhost:3000';
    
    console.log('🧪 Testing Document Generator with Clean Template...\n');
    
    try {
        // Read the sample data
        const sampleData = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples', 'education-report-data.json'), 'utf8'));
        console.log('📄 Sample data loaded:', Object.keys(sampleData).join(', '));
        
        // Test 1: Upload a clean template (you'll need to create a DOCX file from the text template)
        console.log('\n1. Testing template upload...');
        console.log('   ⚠️  You need to create a DOCX file from samples/clean-template.txt');
        console.log('   📝 Copy the content and create a Word document with proper {{variable}} syntax');
        
        // Test 2: Test document generation with sample data
        console.log('\n2. Testing document generation...');
        
        // First, get available templates
        const templatesResponse = await fetch(`${baseURL}/api/templates`);
        const templates = await templatesResponse.json();
        
        if (templates.length === 0) {
            console.log('   ❌ No templates found. Please upload a clean template first.');
            console.log('\n📋 Instructions:');
            console.log('   1. Open Microsoft Word or LibreOffice Writer');
            console.log('   2. Copy content from samples/clean-template.txt');
            console.log('   3. Save as .docx format');
            console.log('   4. Upload via the web interface at http://localhost:3000');
            return;
        }
        
        console.log(`   ✅ Found ${templates.length} templates`);
        
        // Use the first template
        const template = templates[0];
        console.log(`   📄 Using template: ${template.name}`);
        console.log(`   🔧 Variables: ${template.variables.join(', ')}`);
        
        // Generate document
        const generateResponse = await fetch(`${baseURL}/api/generate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                templateId: template.id,
                data: sampleData,
                format: 'pdf'
            })
        });
        
        if (generateResponse.ok) {
            const result = await generateResponse.json();
            console.log('   ✅ Document generated successfully!');
            console.log(`   📁 File: ${result.filename}`);
            console.log(`   🔗 Download: ${baseURL}/api/download/${result.id}`);
        } else {
            const error = await generateResponse.json();
            console.log('   ❌ Generation failed:', error.error);
            if (error.details) {
                console.log('   📋 Details:', error.details);
            }
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

// Only run if this script is executed directly
if (require.main === module) {
    testWithCleanTemplate();
}

module.exports = testWithCleanTemplate;
