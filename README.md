# Document Generator

A minimal web application for generating personalized documents from templates with variable replacement.

## Features

- 📁 **Template Upload**: Upload Word (.docx) templates with full formatting preservation
- 🔍 **Variable Detection**: Automatically detects `{{variable}}` placeholders in templates
- 📊 **Data Input**: Input data via JSON format
- ⚡ **Document Generation**: Generate personalized documents in DOCX or PDF format
- 📥 **Download**: One-click download of generated documents
- 🎨 **Modern UI**: Clean, responsive dashboard interface
- ✨ **Formatting Preservation**: Maintains fonts, colors, tables, images, logos, headers, footers

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the server**:
   ```bash
   npm start
   ```

3. **Open your browser** and go to `http://localhost:3000`

## Usage

### 1. Upload a Template
- Click "Choose File" or drag and drop a `.docx` file
- The app will automatically detect variables like `{{name}}`, `{{amount}}`, etc.
- **Important**: Only DOCX files are supported for full formatting preservation
- Give your template a name (optional)

### 2. Generate Documents
- Select your uploaded template
- Choose output format (DOCX or PDF)
- Enter data in JSON format:
  ```json
  {
    "name": "John Doe",
    "amount": "$1,000",
    "date": "2024-01-15"
  }
  ```
- Click "Generate Document"

### 3. Download
- Generated documents appear in the "Generated Documents" section
- Click "Download" to save the file

## API Endpoints

- `POST /api/templates` - Upload a template
- `GET /api/templates` - Get all templates
- `POST /api/generate` - Generate a document
- `GET /api/documents` - Get all generated documents
- `GET /api/download/:id` - Download a generated document

## Template Format

Use double curly braces for variables in your templates:
- `{{name}}` - Will be replaced with the "name" value from your data
- `{{amount}}` - Will be replaced with the "amount" value from your data
- `{{date}}` - Will be replaced with the "date" value from your data

## Formatting Preservation

The application now preserves all formatting from your DOCX templates:

### ✅ **Preserved Elements:**
- **Text Formatting**: Fonts, sizes, colors, bold, italic, underline
- **Tables**: Complete table structure, borders, cell formatting
- **Images & Logos**: Embedded images and company logos
- **Headers & Footers**: Document headers and footers
- **Page Layout**: Margins, page breaks, columns
- **Styles**: Paragraph styles, heading styles, custom formatting
- **Special Characters**: Symbols, emojis, international characters

### 🔄 **How It Works:**
1. **DOCX Generation**: Uses `docxtemplater` to replace variables while preserving all formatting
2. **PDF Generation**: Converts DOCX to PDF using LibreOffice for perfect formatting preservation
3. **Fallback**: If LibreOffice conversion fails, falls back to PDFKit with basic formatting

### 📝 **Best Practices:**
- Use DOCX templates for best results
- Include images/logos directly in your template
- Use tables for structured data
- Apply consistent formatting in your template

## Development

For development with auto-restart:
```bash
npm run dev
```

## Dependencies

- **Express**: Web framework
- **Multer**: File upload handling
- **docxtemplater**: Advanced DOCX templating with formatting preservation
- **pizzip**: ZIP file handling for DOCX processing
- **libreoffice-convert**: DOCX to PDF conversion with formatting preservation
- **PDFKit**: Fallback PDF generation
- **mammoth**: Extract text from Word documents
- **csv-parser**: CSV file processing
- **fs-extra**: Enhanced file system operations

## File Structure

```
pdfgen/
├── server.js          # Main server file
├── package.json       # Dependencies and scripts
├── public/
│   └── index.html     # Frontend dashboard
├── uploads/           # Uploaded templates (auto-created)
└── generated/         # Generated documents (auto-created)
```

## Example Template

Create a Word document with content like:
```
Dear {{name}},

Thank you for your payment of {{amount}} on {{date}}.

Best regards,
Your Company
```

Then upload it and generate documents with data like:
```json
{
  "name": "Alice Smith",
  "amount": "$500",
  "date": "January 15, 2024"
}
```

## License

MIT
