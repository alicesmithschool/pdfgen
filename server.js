const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const cors = require('cors');
const { Document, Packer, Paragraph, TextRun } = require('docx');
const { PDFDocument } = require('pdf-lib');
const PDFDocumentKit = require('pdfkit');
const mammoth = require('mammoth');
const csv = require('csv-parser');
const Docxtemplater = require('docxtemplater');
const PizZip = require('pizzip');
const libre = require('libreoffice-convert');
let createReport;
try {
  // Prefer default export but support both CJS/ESM builds
  const mod = require('docx-templates');
  createReport = mod.default || mod;
} catch (_) {
  createReport = null; // Installed later
}

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));
app.use('/generated', express.static('generated'));

// Ensure directories exist
fs.ensureDirSync('uploads');
fs.ensureDirSync('generated');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// In-memory storage for templates and data with simple disk persistence
let templates = [];
let generatedDocuments = [];

const TEMPLATES_DB_PATH = path.join('uploads', 'templates.json');

function saveTemplatesToDisk() {
  try {
    fs.ensureDirSync('uploads');
    fs.writeFileSync(TEMPLATES_DB_PATH, JSON.stringify(templates, null, 2));
  } catch (e) {
    console.log('Failed to persist templates:', e.message);
  }
}

function loadTemplatesFromDisk() {
  try {
    if (fs.existsSync(TEMPLATES_DB_PATH)) {
      const content = fs.readFileSync(TEMPLATES_DB_PATH, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        templates = parsed;
      }
    } else {
      // Reconstruct minimal index from files in uploads directory
      const files = fs.readdirSync('uploads').filter(f => f.startsWith('template-') && f.endsWith('.docx'));
      templates = files.map((filename) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: filename.replace(/^template-\d+-\d+\./, '').replace(/\.docx$/, ''),
        filename,
        originalName: filename,
        uploadDate: new Date().toISOString(),
        variables: []
      }));
      saveTemplatesToDisk();
    }
  } catch (e) {
    console.log('Failed to load templates:', e.message);
    templates = [];
  }
}

loadTemplatesFromDisk();

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Upload template
app.post('/api/templates', upload.single('template'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No template file uploaded' });
    }

    const template = {
      id: Date.now().toString(),
      name: req.body.name || req.file.originalname,
      filename: req.file.filename,
      originalName: req.file.originalname,
      uploadDate: new Date(),
      variables: []
    };

    // Extract variables from Word document and validate template
    if (req.file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      try {
        // Normalize placeholders to avoid split braces across runs
        await normalizeDocxPlaceholders(req.file.path);

        // Extract variables from multiple XML parts (document, headers, footers)
        const buf = fs.readFileSync(req.file.path);
        const zip = new PizZip(buf);
        const xmlVars = new Set();
        const files = Object.keys(zip.files).filter(f => (
          f === 'word/document.xml' || /^(word\/header|word\/footer)\d+\.xml$/.test(f)
        ));

        files.forEach((f) => {
          const xml = zip.file(f)?.asText() || '';
          // Support both {{var}} and {var} after normalization
          (xml.match(/\{\{\s*([^{}\s][^{}]*)\s*\}\}/g) || []).forEach((m) => xmlVars.add(m.slice(2, -2).replace(/\s+/g,'').trim()));
          (xml.match(/\{\s*([A-Za-z0-9_\.]+)\s*\}/g) || []).forEach((m) => xmlVars.add(m.slice(1, -1).trim()));
        });

        template.variables = Array.from(xmlVars);
      } catch (error) {
        console.log('Could not extract variables from Word document:', error.message);
        // Continue without variables; user can still upload and generate by key names
        template.variables = [];
      }
    }

    templates.push(template);
    res.json(template);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all templates
app.get('/api/templates', (req, res) => {
  res.json(templates);
});

// Delete a template by id
app.delete('/api/templates/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const idx = templates.findIndex(t => t.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Template not found' });
    }

    const [removed] = templates.splice(idx, 1);

    // Attempt to delete the uploaded file from disk
    if (removed && removed.filename) {
      const filePath = path.join('uploads', removed.filename);
      try {
        if (fs.existsSync(filePath)) {
          await fs.remove(filePath);
        }
      } catch (_) {
        // Non-fatal if file removal fails
      }
    }

    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// Process data and generate documents
app.post('/api/generate', async (req, res) => {
  try {
    const { templateId, data, format = 'docx' } = req.body;
    
    const template = templates.find(t => t.id === templateId);
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    const templatePath = path.join('uploads', template.filename);
    if (!fs.existsSync(templatePath)) {
      return res.status(404).json({ error: 'Template file not found' });
    }

    // Generate document based on format
    let generatedPath;
    if (format === 'docx') {
      generatedPath = await generateDocx(templatePath, data, template.variables);
    } else if (format === 'pdf') {
      generatedPath = await generatePdf(templatePath, data, template.variables);
    } else {
      return res.status(400).json({ error: 'Unsupported format' });
    }

    const docId = Date.now().toString();
    const generatedDoc = {
      id: docId,
      templateId: templateId,
      templateName: template.name,
      filename: path.basename(generatedPath),
      generatedDate: new Date(),
      format: format,
      downloadUrl: `${req.protocol}://${req.get('host')}/api/download/${docId}`
    };

    generatedDocuments.push(generatedDoc);
    res.json(generatedDoc);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get generated documents
app.get('/api/documents', (req, res) => {
  res.json(generatedDocuments);
});

// Download generated document
app.get('/api/download/:id', (req, res) => {
  const doc = generatedDocuments.find(d => d.id === req.params.id);
  if (!doc) {
    return res.status(404).json({ error: 'Document not found' });
  }

  const filePath = path.join('generated', doc.filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found' });
  }

  res.download(filePath);
});

// Normalize DOCX placeholders so that each {{variable}} lives in a single text run
// and remove any XML tags that Word may have inserted inside placeholders.
// This preserves all document formatting outside of placeholders.
async function normalizeDocxPlaceholders(docxPath) {
  try {
    const content = fs.readFileSync(docxPath);
    const zip = new PizZip(content);

    // Target main document and common parts that may contain placeholders
    const candidateXmlPaths = [];
    const fileNames = Object.keys(zip.files);
    fileNames.forEach((file) => {
      if (
        file === 'word/document.xml' ||
        /^word\/header\d+\.xml$/.test(file) ||
        /^word\/footer\d+\.xml$/.test(file) ||
        file === 'word/footnotes.xml' ||
        file === 'word/endnotes.xml' ||
        file === 'word/comments.xml'
      ) {
        candidateXmlPaths.push(file);
      }
    });

    let modified = false;

    candidateXmlPaths.forEach((xmlPath) => {
      const file = zip.file(xmlPath);
      if (!file) return;
      let xml = file.asText();

      const originalXml = xml;

      // Join split opening braces: "{" ... tags ... "{" -> "{{"
      xml = xml.replace(/\{\s*<\/w:t>[\s\S]*?<w:t[^>]*>\s*\{/g, '{{');
      // Join split closing braces: "}" ... tags ... "}" -> "}}"
      xml = xml.replace(/\}\s*<\/w:t>[\s\S]*?<w:t[^>]*>\s*\}/g, '}}');

      // Also compress accidental multiple braces to exactly two
      xml = xml.replace(/\{\{\{+/g, '{{');
      xml = xml.replace(/\}\}\}+/g, '}}');

      // Collapse Word run/text boundaries inside placeholders so that
      // placeholders remain contiguous. Operate only inside {{...}} blocks.
      const collapseBetween = (input) => {
        let out = input;
        const betweenRegex = /(\{\{[\s\S]*?\}\})/g;
        out = out.replace(betweenRegex, (match) => {
          let inner = match;
          let prev;
          do {
            prev = inner;
            inner = inner
              .replace(/<\/w:t>[\s\S]*?<w:t[^>]*>/g, '')
              .replace(/<\/w:r>[\s\S]*?<w:r[^>]*>/g, '')
              .replace(/<[^>]+>/g, ''); // remove any remaining XML tags
          } while (inner !== prev);

          // Normalize spaces and NBSP inside placeholder name: {{ name }} -> {{name}}
          inner = inner.replace(/\u00A0/g, ' ');
          inner = inner.replace(/\{\{\s*([^{}\s][^{}]*)\s*\}\}/g, (m, name) => `{{${name.replace(/[\s\u00A0]+/g, '')}}}`);

          return inner;
        });
        return out;
      };

      xml = collapseBetween(xml);

      // Remove zero-width characters globally (can break delimiters)
      xml = xml.replace(/[\u200B-\u200D\uFEFF]/g, '');

      // Convert orphan close braces '}}' that aren't preceded by '{' into single '}'
      try {
        xml = xml.replace(/(?<!\{)\}\}/g, '}');
      } catch (_) {
        // If engine doesn't support lookbehind, skip silently
      }

      // Finally, convert cleaned {{var}} into {var} for engine compatibility
      xml = xml.replace(/\{\{\s*([A-Za-z0-9_\.]+)\s*\}\}/g, '{$1}');

      if (xml !== originalXml) {
        modified = true;
        zip.file(xmlPath, xml);
      }
    });

    if (modified) {
      const normalizedBuffer = zip.generate({ type: 'nodebuffer' });
      fs.writeFileSync(docxPath, normalizedBuffer);
    }
  } catch (e) {
    // Non-fatal: if normalization fails, proceed with original file
    console.log('DOCX normalization skipped:', e.message);
  }
}

// Helper function to validate template syntax
function validateTemplate(templatePath) {
  try {
    const templateBuffer = fs.readFileSync(templatePath);
    const zip = new PizZip(templateBuffer);
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
    });
    
    // Try to compile the template to check for syntax errors
    doc.compile();
    return { valid: true, errors: [] };
  } catch (error) {
    const errors = error.properties && error.properties.errors ? error.properties.errors : [error];
    return { valid: false, errors: errors };
  }
}

// Helper function to generate DOCX with preserved formatting
async function generateDocx(templatePath, data, variables) {
  try {
    // Ensure placeholders are normalized before processing
    await normalizeDocxPlaceholders(templatePath);

    // If docx-templates is available, use it (placeholders: {key})
    if (createReport) {
      const buffer = await createReport({
        template: fs.readFileSync(templatePath),
        data,
        cmdDelimiter: ['{', '}'],
        noSandbox: true,
      });

      const filename = `generated-${Date.now()}.docx`;
      const filePath = path.join('generated', filename);
      await fs.writeFile(filePath, buffer);
      return filePath;
    }

    // Fallback to Docxtemplater if docx-templates is not present
    // Validate template first
    const validation = validateTemplate(templatePath);
    if (!validation.valid) {
      console.log('Template validation errors:', validation.errors);
      throw new Error(`Template validation failed: ${validation.errors.map(e => e.message).join(', ')}`);
    }

    const templateBuffer = fs.readFileSync(templatePath);
    const zip = new PizZip(templateBuffer);
    const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });
    doc.setData(data);
    doc.render();
    const buffer = doc.getZip().generate({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } });

    const filename = `generated-${Date.now()}.docx`;
    const filePath = path.join('generated', filename);
    
    await fs.writeFile(filePath, buffer);
    return filePath;
  } catch (error) {
    throw new Error(`Failed to generate DOCX: ${error.message}`);
  }
}

// Helper function to generate PDF with preserved formatting
async function generatePdf(templatePath, data, variables) {
  try {
    // First generate DOCX with preserved formatting
    const docxPath = await generateDocx(templatePath, data, variables);
    
    // Read the generated DOCX file
    const docxBuffer = fs.readFileSync(docxPath);
    
    // Convert DOCX to PDF using LibreOffice
    const pdfBuffer = await new Promise((resolve, reject) => {
      libre.convert(docxBuffer, '.pdf', undefined, (err, done) => {
        if (err) {
          reject(err);
        } else {
          resolve(done);
        }
      });
    });

    const filename = `generated-${Date.now()}.pdf`;
    const filePath = path.join('generated', filename);
    
    // Write PDF file
    fs.writeFileSync(filePath, pdfBuffer);
    
    // Clean up temporary DOCX file
    fs.unlinkSync(docxPath);
    
    return filePath;
  } catch (error) {
    // Fallback to simple PDF generation if LibreOffice conversion fails
    console.log('LibreOffice conversion failed, using fallback PDF generation:', error.message);
    return await generatePdfFallback(templatePath, data, variables);
  }
}

// Fallback PDF generation using PDFKit
async function generatePdfFallback(templatePath, data, variables) {
  try {
    // Extract content from template
    const result = await mammoth.extractRawText({ path: templatePath });
    let content = result.value;
    
    // Replace variables with data
    variables.forEach(variable => {
      const placeholder = `{{${variable}}}`;
      const value = data[variable] || '';
      content = content.replace(new RegExp(placeholder, 'g'), value);
    });

    // Create PDF using PDFKit
    const doc = new PDFDocumentKit({
      size: 'A4',
      margins: {
        top: 50,
        bottom: 50,
        left: 50,
        right: 50
      }
    });

    const filename = `generated-${Date.now()}.pdf`;
    const filePath = path.join('generated', filename);
    
    // Pipe PDF to file
    doc.pipe(fs.createWriteStream(filePath));

    // Set font and add content
    doc.fontSize(12);
    
    // Split content into lines and add to PDF
    const lines = content.split('\n');
    lines.forEach(line => {
      if (line.trim()) {
        doc.text(line.trim(), {
          align: 'left',
          lineGap: 5
        });
      } else {
        doc.text('', { lineGap: 5 }); // Add empty line
      }
    });

    // Finalize PDF
    doc.end();

    // Wait for PDF to be written
    return new Promise((resolve, reject) => {
      doc.on('end', () => {
        resolve(filePath);
      });
      doc.on('error', (error) => {
        reject(error);
      });
    });
  } catch (error) {
    throw new Error(`Failed to generate PDF: ${error.message}`);
  }
}

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
