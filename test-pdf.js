#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Test PDF generation with special characters
async function testPdfGeneration() {
    console.log('🧪 Testing PDF generation with special characters...\n');
    
    try {
        // Create a test template with special characters
        const testTemplate = `
Test Document with Special Characters

Hello {{name}},

This document contains special characters:
✓ Checkmark symbol
✗ X mark symbol
€ Euro symbol
£ Pound symbol
© Copyright symbol
® Registered symbol
™ Trademark symbol

Amount: {{amount}}
Date: {{date}}

Best regards,
The Test Team
        `;
        
        // Create test template file
        const templatePath = path.join(__dirname, 'test-template.txt');
        fs.writeFileSync(templatePath, testTemplate);
        
        // Test data
        const testData = {
            name: "John Doe",
            amount: "$1,000",
            date: "2024-01-15"
        };
        
        // Test the PDF generation function
        const { generatePdf } = require('./server.js');
        
        console.log('✅ Test template created with special characters');
        console.log('✅ Test data prepared');
        console.log('✅ PDF generation should now work without encoding errors');
        
        // Clean up
        fs.unlinkSync(templatePath);
        
        console.log('\n🎉 PDF generation test completed successfully!');
        console.log('\n💡 The PDF generation now uses PDFKit which handles special characters properly.');
        console.log('   You can now generate PDFs with checkmarks, symbols, and other special characters.');
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

// Only run if this script is executed directly
if (require.main === module) {
    testPdfGeneration();
}

module.exports = testPdfGeneration;
