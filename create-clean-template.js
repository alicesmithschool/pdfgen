#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { Document, Packer, Paragraph, TextRun } = require('docx');

async function createCleanDocxTemplate() {
    console.log('🔧 Creating a clean DOCX template programmatically...\n');
    
    try {
        // Create a new document
        const doc = new Document({
            sections: [{
                properties: {},
                children: [
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "Education Report",
                                bold: true,
                                size: 32,
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "Application for Admission to The Alice Smith School",
                                bold: true,
                                size: 24,
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "\nDear Admissions Team,\n",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "An application has been received for {{student_name}}. Please complete the form below and return it via email to admissions.ep@alice-smith.edu.my to assist with the admissions process.\n",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "\nStudent Information:",
                                bold: true,
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• Student name: {{student_name}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• Date of Birth (dd/mm/yyyy): {{date_of_birth}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• School name: {{current_school}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• Current year group/grade: {{current_grade}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "\nAdditional Information:",
                                bold: true,
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• Main language of instruction: {{main_language}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• How long has the child been at your school (years): {{years_at_school}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "\nStudent Evaluation:",
                                bold: true,
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "Please tick the box that best describes this student:\n",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "☐ Excellent\n☐ Good\n☐ Satisfactory\n☐ Poor",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "\nAttributes to evaluate:",
                                bold: true,
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• Attitude: {{attitude_rating}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• Behaviour: {{behaviour_rating}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• Attendance: {{attendance_rating}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• Punctuality: {{punctuality_rating}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• Personal organisation: {{organisation_rating}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• Initiative: {{initiative_rating}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "• Communication skills: {{communication_rating}}",
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "\nAdditional Comments:",
                                bold: true,
                            }),
                        ],
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: "{{additional_comments}}",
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
        const filename = `clean-template-${Date.now()}.docx`;
        const filePath = path.join('uploads', filename);
        
        fs.writeFileSync(filePath, buffer);
        
        console.log('✅ Clean DOCX template created successfully!');
        console.log(`📁 File: ${filename}`);
        console.log(`📂 Path: ${filePath}`);
        console.log('\n🎯 This template should work without validation errors!');
        console.log('\n📋 Next steps:');
        console.log('1. Upload this template via http://localhost:3000');
        console.log('2. Use the sample data from samples/education-report-data.json');
        console.log('3. Generate your document!');
        
        return filePath;
        
    } catch (error) {
        console.error('❌ Error creating template:', error.message);
        throw error;
    }
}

// Only run if this script is executed directly
if (require.main === module) {
    createCleanDocxTemplate();
}

module.exports = createCleanDocxTemplate;
