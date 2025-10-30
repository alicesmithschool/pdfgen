#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { Document, Packer, Paragraph, TextRun } = require('docx');

async function createSimpleTemplate() {
    console.log('🔧 Creating a simple working DOCX template...\n');
    
    try {
        // Create a simple document with template variables in single TextRun elements
        const doc = new Document({
            sections: [{
                properties: {},
                children: [
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "Simple Document Template",
                                bold: true,
                                size: 32,
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "\nThis is a test document with template variables.\n",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "Name: {{name}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "Amount: {{amount}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "Date: {{date}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "Reference: {{reference}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "Company: {{company_name}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "\nGenerated on: {{generation_date}}",
                            }),
                        ],
                    }),
                ],
            }],
        });

        // Generate the DOCX buffer
        const buffer = await Packer.toBuffer(doc);
        
        // Save to uploads directory
        const filename = `simple-template-${Date.now()}.docx`;
        const filePath = path.join('uploads', filename);
        
        fs.writeFileSync(filePath, buffer);
        
        console.log('✅ Simple DOCX template created successfully!');
        console.log(`📁 File: ${filename}`);
        console.log(`📂 Path: ${filePath}`);
        console.log('\n🎯 This template uses single TextRun elements for each variable!');
        console.log('\n📋 Test data:');
        const testData = {
            "name": "John Doe",
            "amount": "$1,250.00",
            "date": "January 15, 2024",
            "reference": "PAY-2024-001",
            "company_name": "Acme Corporation",
            "generation_date": "January 16, 2024"
        };
        console.log(JSON.stringify(testData, null, 2));
        
        return filePath;
        
    } catch (error) {
        console.error('❌ Error creating template:', error.message);
        throw error;
    }
}

// Only run if this script is executed directly
if (require.main === module) {
    createSimpleTemplate();
}

module.exports = createSimpleTemplate;
