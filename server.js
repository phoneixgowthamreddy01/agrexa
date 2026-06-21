const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Data stores
const DATA_DIR = path.join(__dirname, 'data');
const CONTACTS_FILE = path.join(DATA_DIR, 'contacts.json');
const RECOMMENDATIONS_FILE = path.join(DATA_DIR, 'recommendations.json');

// Ensure data files exist
if (!fs.existsSync(CONTACTS_FILE)) fs.writeFileSync(CONTACTS_FILE, '[]');
if (!fs.existsSync(RECOMMENDATIONS_FILE)) fs.writeFileSync(RECOMMENDATIONS_FILE, '[]');

// Helper functions
function readJSON(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return []; }
}

function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// Load product data
let products = [];
try {
  products = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'products.json'), 'utf8'));
  console.log(`Loaded ${products.length} products`);
} catch (e) {
  console.error('Failed to load products:', e.message);
}

// ===== API ROUTES =====

// GET all products
app.get('/api/products', (req, res) => {
  const { category, search } = req.query;
  let result = [...products];
  if (category && category !== 'all') {
    result = result.filter(p => p.category.toLowerCase() === category.toLowerCase());
  }
  if (search) {
    const s = search.toLowerCase();
    result = result.filter(p => 
      p.name.toLowerCase().includes(s) ||
      p.activeIngredients.toLowerCase().includes(s) ||
      p.targetPests.toLowerCase().includes(s) ||
      p.targetCrops.toLowerCase().includes(s)
    );
  }
  res.json({ success: true, products: result, total: result.length });
});

// GET single product
app.get('/api/products/:id', (req, res) => {
  const product = products.find(p => p.id === parseInt(req.params.id));
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, product });
});

// GET product categories summary
app.get('/api/products/summary/categories', (req, res) => {
  const cats = {};
  products.forEach(p => {
    cats[p.category] = (cats[p.category] || 0) + 1;
  });
  res.json({ success: true, categories: cats });
});

// POST contact form
app.post('/api/contact', (req, res) => {
  const { name, email, phone, subject, message } = req.body;
  
  if (!name || !email || !message) {
    return res.status(400).json({ success: false, message: 'Name, email and message are required' });
  }

  const contact = {
    id: Date.now(),
    name,
    email,
    phone: phone || '',
    subject: subject || '',
    message,
    createdAt: new Date().toISOString()
  };

  const contacts = readJSON(CONTACTS_FILE);
  contacts.push(contact);
  writeJSON(CONTACTS_FILE, contacts);

  console.log('\n========== NEW CONTACT SUBMISSION ==========');
  console.log(`Name: ${contact.name}`);
  console.log(`Email: ${contact.email}`);
  console.log(`Phone: ${contact.phone}`);
  console.log(`Subject: ${contact.subject}`);
  console.log(`Message: ${contact.message}`);
  console.log(`Date: ${contact.createdAt}`);
  console.log('============================================\n');

  res.json({ success: true, message: 'Thank you for your inquiry! We will get back to you shortly.', contact });
});

// GET contacts (for admin)
app.get('/api/contacts', (req, res) => {
  const contacts = readJSON(CONTACTS_FILE);
  res.json({ success: true, contacts, total: contacts.length });
});

// POST AI Pest Finder (mocked - ready for real AI integration)
app.post('/api/pest-finder', (req, res) => {
  const { crop, symptoms, pestDescription, aiModel, season } = req.body;

  if (!crop || !symptoms) {
    return res.status(400).json({ success: false, message: 'Crop type and symptoms are required' });
  }

  // Simulate AI analysis
  const recommendations = generateAiRecommendation(crop, symptoms, pestDescription, season);

  // Save recommendation
  const rec = {
    id: Date.now(),
    crop,
    symptoms,
    pestDescription: pestDescription || '',
    aiModel: aiModel || 'Mock AI',
    season: season || 'General',
    recommendations,
    createdAt: new Date().toISOString()
  };

  const recs = readJSON(RECOMMENDATIONS_FILE);
  recs.push(rec);
  writeJSON(RECOMMENDATIONS_FILE, recs);

  res.json({ success: true, recommendation: rec });
});

// GET recommendations history
app.get('/api/recommendations', (req, res) => {
  const recs = readJSON(RECOMMENDATIONS_FILE);
  res.json({ success: true, recommendations: recs.reverse(), total: recs.length });
});

// ===== AI Recommendation Generator =====
function generateAiRecommendation(crop, symptoms, pestDescription, season) {
  const ailment = pestDescription || symptoms;
  const seasonInfo = season || getDefaultSeason();

  return {
    pestIdentified: `${ailment.includes('pest') || ailment.includes('bug') || ailment.includes('worm') ? 'Pest' : 'Disease'} detected: ${ailment}`,
    severityAssessment: assessSeverity(symptoms),
    applicationProtocol: getApplicationProtocol(crop, ailment),
    dosageAndMixing: getDosageInfo(crop, ailment),
    safetyPrecautions: '1. Wear protective gloves and mask while spraying\n2. Avoid spraying during windy conditions\n3. Do not eat, drink or smoke during application\n4. Keep children and animals away from treated area\n5. Wash hands thoroughly after application',
    ipmStrategies: getIPMStrategies(crop),
    additionalTips: getAdditionalTips(crop, seasonInfo),
    recommendedProducts: getRecommendedProducts(crop, ailment)
  };
}

function getDefaultSeason() {
  const month = new Date().getMonth();
  if (month >= 3 && month <= 5) return 'Summer';
  if (month >= 6 && month <= 9) return 'Kharif/Monsoon';
  if (month >= 10 && month <= 12) return 'Rabi/Winter';
  return 'Spring';
}

function assessSeverity(symptoms) {
  const sev = symptoms.toLowerCase();
  if (sev.includes('severe') || sev.includes('heavy') || sev.includes('extensive')) return 'High - Immediate action required';
  if (sev.includes('moderate') || sev.includes('some') || sev.includes('spreading')) return 'Moderate - Treatment recommended within 48 hours';
  return 'Low to Moderate - Monitor and apply preventive measures';
}

function getApplicationProtocol(crop, ailment) {
  const c = crop.toLowerCase();
  const a = ailment.toLowerCase();
  
  if (c.includes('rice')) return 'Apply recommended pesticide uniformly using a knapsack sprayer. Ensure proper coverage of leaf surface. Best time: early morning or late evening. Repeat after 10-14 days if needed.';
  if (c.includes('cotton')) return 'Use boom sprayer or high-volume knapsack sprayer. Target growing points and undersides of leaves. Rotate between different mode of action groups.';
  if (c.includes('maize') || c.includes('corn')) return 'Apply using boom sprayer with drop nozzles for better canopy penetration. Ensure thorough coverage of ear and stem.';
  if (a.includes('root') || a.includes('wilt') || a.includes('damping')) return 'Drench the soil around the root zone with the recommended solution. Ensure the solution reaches the root zone.';
  if (a.includes('leaf') || a.includes('blight') || a.includes('spot') || a.includes('mildew')) return 'Foliar application with fine spray. Ensure both upper and lower leaf surfaces are covered. Use adequate water volume for complete coverage.';
  return 'Apply the recommended product as per label instructions. Ensure uniform coverage of the affected plant parts. Best applied during cooler parts of the day.';
}

function getDosageInfo(crop, ailment) {
  const a = ailment.toLowerCase();
  if (a.includes('pest') || a.includes('bug') || a.includes('worm') || a.includes('caterpillar') || a.includes('aphid') || a.includes('mite')) {
    return 'Mix recommended insecticide at 2ml/L of water. Ensure proper agitation. Use 200-500L of water per acre depending on crop stage.';
  }
  if (a.includes('fungus') || a.includes('blight') || a.includes('mildew') || a.includes('rust') || a.includes('rot')) {
    return 'Mix recommended fungicide at 2g/L of water. For preventive spray use 1g/L. Apply 200-400L spray solution per acre.';
  }
  return 'Use the recommended product at the specified dosage. Typically 1-2ml or g per liter of water. Adjust water volume based on crop canopy.';
}

function getIPMStrategies(crop) {
  return [
    'Monitor crop regularly - inspect at least twice a week',
    'Use pheromone traps (4-6 per acre) for early pest detection',
    'Conserve natural enemies and beneficial insects',
    'Practice crop rotation with non-host crops',
    'Maintain proper plant spacing for better air circulation',
    'Use resistant varieties when available',
    'Apply neem-based products as preventive measures',
    'Remove and destroy severely infected plant parts',
    'Follow recommended fertilizer schedule to avoid excessive nitrogen',
    'Ensure proper drainage to prevent waterlogging'
  ];
}

function getAdditionalTips(crop, season) {
  const tips = [];
  tips.push(`Current Season: ${season} - Adjust spray schedule based on seasonal pest pressure`);
  tips.push('Keep records of pest incidence and control measures for future reference');
  tips.push('Calibrate spray equipment regularly for accurate application');
  tips.push('Store pesticides in a cool, dry place away from food and feed');
  tips.push('Follow pre-harvest interval (PHI) strictly before harvest');
  return tips;
}

function getRecommendedProducts(crop, ailment) {
  const a = ailment.toLowerCase();
  const c = crop.toLowerCase();
  
  const matches = products.filter(p => {
    const cropMatch = p.targetCrops.toLowerCase().includes(c) || p.targetCrops.toLowerCase().includes('all');
    const pestMatch = p.targetPests.toLowerCase().includes(a) || p.description.toLowerCase().includes(a);
    return cropMatch || pestMatch;
  });

  if (matches.length === 0) {
    return products.slice(0, 3).map(p => ({
      id: p.id,
      name: p.name,
      category: p.category,
      dosage: p.dosage
    }));
  }

  return matches.slice(0, 4).map(p => ({
    id: p.id,
    name: p.name,
    category: p.category,
    dosage: p.dosage
  }));
}

// Serve frontend for all routes (SPA support)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log('\n========================================');
  console.log('  AGREXA Website Server Running! 🌾');
  console.log(`  📍 http://localhost:${PORT}`);
  console.log('  📧 Contact API: POST /api/contact');
  console.log('  📦 Products API: GET /api/products');
  console.log('  🤖 Pest Finder: POST /api/pest-finder');
  console.log('========================================\n');
});
