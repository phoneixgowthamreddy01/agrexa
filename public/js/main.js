/* ===== AGREXA - Main Application Script ===== */

// ===== NAVIGATION =====
function navigate(page) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    
    // Show target page
    const target = document.getElementById(`page-${page}`);
    if (target) {
        target.classList.add('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Update nav links
    document.querySelectorAll('.nav-link, .mobile-menu-links a').forEach(link => {
        link.classList.remove('active');
        if (link.dataset.page === page) link.classList.add('active');
    });

    // Close mobile menu
    closeMobileMenu();

    // Initialize page-specific content
    switch(page) {
        case 'home': initHomePage(); break;
        case 'products': initProductsPage(); break;
        case 'crops': initCropsPage(); break;
        case 'resources': initResourcesPage(); break;
        case 'contact': initContactPage(); break;
        case 'innovation': break;
        case 'safety': break;
        case 'about': break;
        case 'pest-finder': initPestFinderPage(); break;
    }
}

// ===== MOBILE MENU =====
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('mobileToggle').addEventListener('click', toggleMobileMenu);
    document.getElementById('mobileClose').addEventListener('click', closeMobileMenu);
    document.getElementById('mobileOverlay').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeMobileMenu();
    });
});

function toggleMobileMenu() {
    document.getElementById('mobileOverlay').classList.toggle('open');
}

function closeMobileMenu() {
    document.getElementById('mobileOverlay').classList.remove('open');
}

// ===== TOAST NOTIFICATION =====
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toastMessage');
    const toastIcon = document.getElementById('toastIcon');
    
    toastMsg.textContent = message;
    toastIcon.textContent = type === 'success' ? '✓' : '!';
    toast.style.background = type === 'success' ? 'var(--green-800)' : 'var(--red-600)';
    toast.classList.add('show');
    
    setTimeout(() => toast.classList.remove('show'), 4000);
}

// ===== COUNTER ANIMATION =====
function animateCounters() {
    const counters = document.querySelectorAll('.stat-value[data-target]');
    counters.forEach(counter => {
        const target = parseInt(counter.dataset.target);
        const duration = 2000;
        const step = Math.max(1, Math.floor(target / 60));
        let current = 0;
        
        const update = () => {
            current += step;
            if (current >= target) {
                counter.textContent = target.toLocaleString() + (target === 98 ? '%' : '+');
                return;
            }
            counter.textContent = current;
            requestAnimationFrame(update);
        };
        update();
    });
}

// ===== HOME PAGE =====
function initHomePage() {
    // Animate counters when stats bar is visible
    const statsBar = document.querySelector('.stats-bar');
    if (statsBar && !statsBar.dataset.animated) {
        statsBar.dataset.animated = 'true';
        animateCounters();
    }
    
    // Load featured products
    loadFeaturedProducts();
}

async function loadFeaturedProducts() {
    const container = document.getElementById('featuredProducts');
    if (!container || container.dataset.loaded) return;
    container.dataset.loaded = 'true';
    
    try {
        const res = await fetch('/api/products');
        const data = await res.json();
        
        if (data.success) {
            // Shuffle and pick 6 for featured
            const featured = data.products.sort(() => Math.random() - 0.5).slice(0, 6);
            container.innerHTML = featured.map(p => createProductCard(p)).join('');
        }
    } catch (e) {
        console.error('Failed to load featured products:', e);
    }
}

// ===== PRODUCTS PAGE =====
let allProducts = [];

async function initProductsPage() {
    try {
        const res = await fetch('/api/products');
        const data = await res.json();
        if (data.success) {
            allProducts = data.products;
            renderProducts(allProducts);
        }
    } catch (e) {
        console.error('Failed to load products:', e);
    }

    // Setup filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterProducts();
        });
    });
}

function filterProducts() {
    const category = document.querySelector('.filter-btn.active')?.dataset.category || 'all';
    const search = document.getElementById('productSearch')?.value?.toLowerCase() || '';
    
    let filtered = [...allProducts];
    
    if (category !== 'all') {
        filtered = filtered.filter(p => p.category.toLowerCase() === category.toLowerCase());
    }
    
    if (search) {
        filtered = filtered.filter(p => 
            p.name.toLowerCase().includes(search) ||
            p.activeIngredients.toLowerCase().includes(search) ||
            p.targetPests.toLowerCase().includes(search) ||
            p.targetCrops.toLowerCase().includes(search)
        );
    }
    
    renderProducts(filtered);
}

function renderProducts(products) {
    const container = document.getElementById('allProducts');
    const countEl = document.getElementById('productsCount');
    
    if (!container) return;
    
    if (products.length === 0) {
        container.innerHTML = '<div class="text-center" style="grid-column: 1/-1; padding: 60px 0; color: var(--gray-500);">No products found. Try adjusting your search.</div>';
        if (countEl) countEl.textContent = '0 products found';
        return;
    }
    
    container.innerHTML = products.map(p => createProductCard(p)).join('');
    if (countEl) countEl.textContent = `${products.length} product${products.length > 1 ? 's' : ''} found`;
}

function createProductCard(p) {
    const catClass = p.category.replace(/\s+/g, '-');
    return `
    <div class="product-card" onclick="showProductDetail(${p.id})">
        <div style="font-size: 2rem; margin-bottom: 12px;">${p.icon || '🧪'}</div>    <div class="product-category cat-${catClass}">${p.category}</div>
            <h3>${p.name}</h3>
            <p>${p.description?.substring(0, 100) || 'Active: ' + p.activeIngredients}...</p>
        <div class="product-card-footer">
            <span class="dosage">${p.packaging?.split(',')[0] || 'Various sizes'}</span>
            <span class="view-link">View Details →</span>
        </div>
    </div>
    `;
}

function showProductDetail(id) {
    const product = allProducts.find(p => p.id === id);
    if (!product) return;
    
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed; inset: 0; z-index: 2000; background: rgba(0,0,0,0.5);
        display: flex; align-items: center; justify-content: center;
        padding: 24px; animation: fadeIn 0.2s ease;
    `;
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    
    modal.innerHTML = `
        <div style="
            background: white; border-radius: 16px; max-width: 600px; width: 100%;
            max-height: 90vh; overflow-y: auto; padding: 36px; position: relative;
            box-shadow: 0 20px 60px rgba(0,0,0,0.2);
        ">
            <button onclick="this.closest('[style]').remove()" style="
                position: absolute; top: 16px; right: 16px; background: var(--gray-100);
                border: none; border-radius: 50%; width: 36px; height: 36px;
                cursor: pointer; font-size: 1.2rem; display: flex; align-items: center;
                justify-content: center; transition: all 0.2s;
            " onmouseover="this.style.background='var(--gray-200)'" onmouseout="this.style.background='var(--gray-100)'">×</button>
            
            <div style="font-size: 3rem; margin-bottom: 16px;">${product.icon || '🧪'}</div>
            <div class="product-category cat-${product.category.replace(/\s+/g, '-')}" style="margin-bottom: 12px;">${product.category}</div>
            <h2 style="font-size: 1.5rem; color: var(--green-800); margin-bottom: 16px;">${product.name}</h2>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px;">
                <div style="padding: 12px; background: var(--green-50); border-radius: 8px;">
                    <strong style="font-size: 0.75rem; color: var(--gray-500); display: block; margin-bottom: 4px;">ACTIVE INGREDIENTS</strong>
                    <span style="font-size: 0.85rem; color: var(--gray-900);">${product.activeIngredients}</span>
                </div>
                <div style="padding: 12px; background: var(--green-50); border-radius: 8px;">
                    <strong style="font-size: 0.75rem; color: var(--gray-500); display: block; margin-bottom: 4px;">TARGET PESTS</strong>
                    <span style="font-size: 0.85rem; color: var(--gray-900);">${product.targetPests}</span>
                </div>
                <div style="padding: 12px; background: var(--green-50); border-radius: 8px;">
                    <strong style="font-size: 0.75rem; color: var(--gray-500); display: block; margin-bottom: 4px;">TARGET CROPS</strong>
                    <span style="font-size: 0.85rem; color: var(--gray-900);">${product.targetCrops}</span>
                </div>
                <div style="padding: 12px; background: var(--green-50); border-radius: 8px;">
                    <strong style="font-size: 0.75rem; color: var(--gray-500); display: block; margin-bottom: 4px;">DOSAGE</strong>
                    <span style="font-size: 0.85rem; color: var(--gray-900);">${product.dosage}</span>
                </div>
                <div style="padding: 12px; background: var(--green-50); border-radius: 8px;">
                    <strong style="font-size: 0.75rem; color: var(--gray-500); display: block; margin-bottom: 4px;">APPLICATION</strong>
                    <span style="font-size: 0.85rem; color: var(--gray-900);">${product.applicationMethod}</span>
                </div>
                <div style="padding: 12px; background: var(--green-50); border-radius: 8px;">
                    <strong style="font-size: 0.75rem; color: var(--gray-500); display: block; margin-bottom: 4px;">PACKAGING</strong>
                    <span style="font-size: 0.85rem; color: var(--gray-900);">${product.packaging}</span>
                </div>
            </div>
            
            <p style="color: var(--gray-700); font-size: 0.9rem; line-height: 1.6; margin-bottom: 20px;">${product.description}</p>
            
            <div style="display: flex; gap: 12px;">
                <a href="${product.sds}" target="_blank" class="btn btn-outline" style="font-size: 0.85rem; padding: 10px 20px;">📄 Download SDS</a>
                <a href="#" onclick="this.closest('[style]').remove(); navigate('contact')" class="btn btn-primary" style="font-size: 0.85rem; padding: 10px 20px;">📞 Enquire Now</a>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// ===== CROP SOLUTIONS PAGE =====
const cropData = {
    rice: {
        name: '🌾 Rice',
        description: 'Comprehensive pest and disease management for rice cultivation. Rice is India\'s staple crop and requires careful protection against various pests and diseases throughout its growth stages.',
        pests: [
            { pest: 'Yellow Stem Borer', season: 'Kharif', symptom: 'Dead hearts in vegetative stage, white ears at flowering', product: 'AgrexaCrop™ 5SG' },
            { pest: 'Brown Plant Hopper', season: 'Kharif', symptom: 'Hopper burn - yellowing and drying of plants', product: 'AgrexaKill™ 40WG' },
            { pest: 'Leaf Folder', season: 'Kharif', symptom: 'Leaves folded longitudinally, white streaks', product: 'AgrexaShield™ 500EC' },
            { pest: 'Sheath Blight', season: 'Kharif', symptom: 'Oval greenish-grey lesions on leaf sheaths', product: 'FungoClear® Gold 250EC' },
            { pest: 'Blast Disease', season: 'Rabi', symptom: 'Diamond-shaped lesions with gray centers', product: 'FungoClear® Ultra 500SC' },
            { pest: 'Gall Midge', season: 'Kharif', symptom: 'Silver shoots, onion leaf like tillers', product: 'AgrexaCrop™ 5SG' }
        ],
        ipm: [
            'Use resistant varieties like MTU 7029, BPT 5204, and NDR 359',
            'Apply neem cake at 150 kg/ha at final puddling',
            'Install pheromone traps for stem borer monitoring (4 traps/acre)',
            'Conserve spiders, ladybird beetles, and dragonflies',
            'Follow recommended plant spacing of 20x15 cm',
            'Avoid excessive nitrogen application - split doses recommended',
            'Drain and dry fields for 2-3 days during peak pest incidence',
            'Use Trichogramma japonicum for stem borer egg parasitization'
        ]
    },
    cotton: {
        name: '🌿 Cotton',
        description: 'Effective pest management solutions for cotton - a vital cash crop requiring intensive crop protection.',
        pests: [
            { pest: 'Pink Bollworm', season: 'Kharif', symptom: 'Larvae bore into developing bolls, causing lint damage', product: 'AgrexaShield™ 20EC' },
            { pest: 'American Bollworm', season: 'Kharif', symptom: 'Circular bore holes on bolls and squares', product: 'AgrexaShield™ 500EC' },
            { pest: 'Whitefly', season: 'Kharif', symptom: 'Yellowing of leaves, honeydew secretion, sooty mold', product: 'AgrexaKill™ 40WG' },
            { pest: 'Aphids & Jassids', season: 'Kharif', symptom: 'Leaf curling, crinkling, stunted growth', product: 'NeemShield™ Natural' },
            { pest: 'Leaf Reddening', season: 'Kharif', symptom: 'Red discoloration of leaves - nutrient deficiency', product: 'GrowMax™ Plus' },
            { pest: 'Root Rot/Wilt', season: 'Kharif', symptom: 'Sudden wilting, root discoloration', product: 'BioGuard™ Liquid 1% AS' }
        ],
        ipm: [
            'Sow at recommended spacing (90-120 cm row spacing)',
            'Install pheromone traps for bollworm monitoring (6 traps/acre)',
            'Avoid monocropping - practice rotation with non-host crops',
            'Apply Verticillium lecanii for whitefly control',
            'Remove and destroy crop residues after harvest',
            'Use yellow sticky traps for monitoring sucking pests',
            'Maintain natural enemy populations by avoiding broad-spectrum pesticides',
            'Practice timely irrigation management to avoid moisture stress'
        ]
    },
    maize: {
        name: '🌽 Maize',
        description: 'Complete protection guide for maize crops against major pests and diseases.',
        pests: [
            { pest: 'Fall Armyworm', season: 'Kharif', symptom: 'Leaves with window pane damage, frass in whorl', product: 'AgrexaShield™ 500EC' },
            { pest: 'Stem Borer', season: 'Kharif', symptom: 'Dead heart, shot holes in leaves', product: 'AgrexaCrop™ 5SG' },
            { pest: 'Maydis Leaf Blight', season: 'Kharif', symptom: 'Elliptical grayish-brown lesions on leaves', product: 'FungoClear® 75WP' },
            { pest: 'Rust Disease', season: 'Rabi', symptom: 'Pustules on leaves, premature drying', product: 'FungoClear® Gold 250EC' },
            { pest: 'Downy Mildew', season: 'Kharif', symptom: 'Stunted growth, white fluffy growth on leaves', product: 'FungoClear® Dual 325SC' },
            { pest: 'Corn Earworm', season: 'Kharif', symptom: 'Larvae feed on developing kernels', product: 'BioGuard™ WP 5%' }
        ],
        ipm: [
            'Use resistant hybrids with Bt gene for borer control',
            'Intercrop with cowpea or green gram for natural pest suppression',
            'Apply neem seed kernel extract (5%) during early growth stages',
            'Maintain optimal plant population (53,333 plants/ha for hybrids)',
            'Use Trichogramma cards for egg parasitization',
            'Avoid water stress during grain filling stage',
            'Follow crop rotation with legumes',
            'Deep plow after harvest to expose pupae'
        ]
    },
    vegetables: {
        name: '🥬 Vegetables',
        description: 'Integrated pest management solutions for vegetable crops including tomato, brinjal, cabbage, okra, and more.',
        pests: [
            { pest: 'Diamondback Moth', season: 'All seasons', symptom: 'Irregular holes on leaves, larvae seen on underside', product: 'BioGuard™ WP 5%' },
            { pest: 'Fruit Borer (Tomato/Brinjal)', season: 'Kharif', symptom: 'Circular bore holes on fruits', product: 'AgrexaShield™ 20EC' },
            { pest: 'Aphids & Thrips', season: 'Summer', symptom: 'Leaf curling, silvery streaks on leaves', product: 'AgrexaKill™ 40WG' },
            { pest: 'Powdery Mildew', season: 'Rabi', symptom: 'White powdery coating on leaves', product: 'FungoClear® Ultra 500SC' },
            { pest: 'Early Blight', season: 'Rabi', symptom: 'Target spot lesions on older leaves', product: 'FungoClear® 75WP' },
            { pest: 'Damping Off', season: 'Nursery', symptom: 'Seedling collapse at soil level', product: 'BioGuard™ Liquid 1% AS' }
        ],
        ipm: [
            'Use disease-free certified seeds and treated nursery beds',
            'Practice crop rotation with minimum 3-year gap for Solanaceae crops',
            'Install yellow and blue sticky traps (6-8 per acre)',
            'Apply Trichoderma viride for soil-borne disease management',
            'Maintain proper plant spacing for air circulation',
            'Use drip irrigation to avoid leaf wetness',
            'Mulch with silver/black plastic to repel sucking pests',
            'Harvest at proper maturity to avoid disease buildup'
        ]
    },
    fruits: {
        name: '🍎 Fruits',
        description: 'Crop protection guide for fruit orchards including mango, citrus, banana, grapes, and pomegranate.',
        pests: [
            { pest: 'Fruit Fly', season: 'Summer', symptom: 'Soft spots on fruit, maggots inside fruit', product: 'AgrexaShield™ 500EC' },
            { pest: 'Mealybugs', season: 'Kharif', symptom: 'White waxy coating on stems and fruits', product: 'NeemShield™ Plus 5% EC' },
            { pest: 'Scale Insects', season: 'Kharif', symptom: 'Brown/white scales on bark and fruits', product: 'AgrexaMite™ 5EC' },
            { pest: 'Anthracnose', season: 'Kharif', symptom: 'Dark sunken lesions on fruits and leaves', product: 'FungoClear® 75WP' },
            { pest: 'Powdery Mildew', season: 'Spring', symptom: 'White powdery growth on inflorescence', product: 'FungoClear® Ultra 500SC' },
            { pest: 'Citrus Canker', season: 'Kharif', symptom: 'Corky raised lesions on leaves and fruits', product: 'FungoClear® Gold 250EC' }
        ],
        ipm: [
            'Maintain clean orchard floor - remove fallen fruits',
            'Install fruit fly traps with methyl eugenol (8 traps/acre)',
            'Prune affected branches during dormant season',
            'Apply copper oxychloride spray before monsoon',
            'Use bird perches in orchards for natural pest control',
            'Practice summer plowing to expose pupal stages',
            'Band tree trunks with grease to prevent ant movement',
            'Apply balanced nutrition - avoid excess nitrogen'
        ]
    },
    chilli: {
        name: '🌶️ Chilli',
        description: 'Complete pest and disease management for chilli cultivation to ensure healthy pods and high yields.',
        pests: [
            { pest: 'Thrips', season: 'Kharif', symptom: 'Leaf curling, crinkling, silvery streaks', product: 'AgrexaKill™ 40WG' },
            { pest: 'Mites', season: 'Summer', symptom: 'Leaf bronzing, downward curling', product: 'AgrexaMite™ 5EC' },
            { pest: 'Fruit Borer', season: 'Kharif', symptom: 'Bore holes on fruits, frass visible', product: 'AgrexaShield™ 20EC' },
            { pest: 'Anthracnose/Fruit Rot', season: 'Kharif', symptom: 'Sunken lesions on fruits with pink spores', product: 'FungoClear® Dual 325SC' },
            { pest: 'Leaf Spot', season: 'Kharif', symptom: 'Dark spots on leaves, defoliation', product: 'FungoClear® 75WP' },
            { pest: 'Powdery Mildew', season: 'Rabi', symptom: 'White powdery growth on leaves', product: 'FungoClear® Ultra 500SC' }
        ],
        ipm: [
            'Use disease-free seedlings from certified nurseries',
            'Apply neem cake (250 kg/ha) at transplanting',
            'Install blue sticky traps for thrips monitoring',
            'Practice crop rotation with cereals and legumes',
            'Avoid waterlogging - use raised beds',
            'Spray azadirachtin 1500 ppm at weekly intervals',
            'Remove and destroy severely infected plants',
            'Apply recommended fungicides as preventive spray during flowering'
        ]
    },
    groundnut: {
        name: '🥜 Groundnut',
        description: 'Protection guide for groundnut crops against major pests and diseases.',
        pests: [
            { pest: 'Tikka Leaf Spot', season: 'Kharif', symptom: 'Brown/black spots on leaves, premature defoliation', product: 'FungoClear® 75WP' },
            { pest: 'Stem Rot', season: 'Kharif', symptom: 'Sudden wilting, white mycelial growth on stems', product: 'BioGuard™ Liquid 1% AS' },
            { pest: 'Groundnut Bud Necrosis', season: 'Kharif', symptom: 'Necrotic lesions on buds, stunting', product: 'AgrexaKill™ 40WG' },
            { pest: 'Spodoptera/Cutworm', season: 'Kharif', symptom: 'Leaves skeletonized, cutting at base', product: 'AgrexaShield™ 500EC' },
            { pest: 'Rust', season: 'Rabi', symptom: 'Reddish-brown pustules on leaves', product: 'FungoClear® Gold 250EC' },
            { pest: 'Aphids', season: 'Rabi', symptom: 'Colonies on young leaves, sooty mold', product: 'NeemShield™ Natural' }
        ],
        ipm: [
            'Use certified seeds treated with fungicide',
            'Follow optimum spacing (30x10 cm)',
            'Apply gypsum at 500 kg/ha for pod development',
            'Intercrop with pigeonpea or sorghum',
            'Practice crop rotation with cereals (minimum 3 years)',
            'Harvest at proper maturity to avoid aflatoxin',
            'Deep plowing in summer to reduce pest incidence',
            'Conserve natural enemies like chrysoperla and ladybird beetles'
        ]
    }
};

function initCropsPage() {
    setupCropTabs();
    showCrop('rice');
}

function setupCropTabs() {
    document.querySelectorAll('.crop-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.crop-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            showCrop(tab.dataset.crop);
        });
    });
}

function showCrop(cropKey) {
    const data = cropData[cropKey];
    const container = document.getElementById('cropContent');
    if (!container || !data) return;
    
    container.innerHTML = `
        <div class="crop-header">
            <h2>${data.name}</h2>
            <p>${data.description}</p>
        </div>
        
        <div class="crop-detail-grid">
            <div class="crop-detail-card">
                <h3>🐛 Seasonal Pest Calendar</h3>
                <div class="pest-calendar">
                    <table>
                        <thead>
                            <tr><th>Pest/Disease</th><th>Season</th><th>Symptoms</th><th>Recommended Product</th></tr>
                        </thead>
                        <tbody>
                            ${data.pests.map(p => `
                                <tr>
                                    <td><strong>${p.pest}</strong></td>
                                    <td>${p.season}</td>
                                    <td>${p.symptom}</td>
                                    <td>${p.product}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
            
            <div class="crop-detail-card">
                <h3>🛡️ Recommended Products</h3>
                <ul>
                    ${[...new Set(data.pests.map(p => p.product))].map(product => 
                        `<li>🟢 ${product}</li>`
                    ).join('')}
                </ul>
            </div>
        </div>
        
        <div class="ipm-section">
            <h3>🌱 Integrated Pest Management (IPM) Strategies</h3>
            <ol>
                ${data.ipm.map(strategy => `<li>${strategy}</li>`).join('')}
            </ol>
        </div>
    `;
}

// ===== RESOURCES PAGE =====
const pestData = [
    { name: 'Aphids', icon: '🐛', desc: 'Small sap-sucking insects on young shoots', crops: 'All vegetables, cotton, citrus' },
    { name: 'Whitefly', icon: '🦋', desc: 'White-winged insects causing yellowing', crops: 'Cotton, tomato, brinjal' },
    { name: 'Bollworm', icon: '🐛', desc: 'Caterpillars that bore into bolls/fruits', crops: 'Cotton, tomato, pulses' },
    { name: 'Stem Borer', icon: '🐛', desc: 'Larvae that bore into stems causing dead heart', crops: 'Rice, sugarcane, maize' },
    { name: 'Thrips', icon: '🦗', desc: 'Tiny insects causing leaf curling', crops: 'Chilli, onion, cotton' },
    { name: 'Mites', icon: '🕷️', desc: 'Microscopic pests causing leaf bronzing', crops: 'Chilli, brinjal, vegetables' },
    { name: 'Powdery Mildew', icon: '🍄', desc: 'White powdery fungal growth', crops: 'Grapes, vegetables, fruits' },
    { name: 'Blast Disease', icon: '🍄', desc: 'Diamond-shaped lesions on rice', crops: 'Rice, wheat' }
];

const faqData = [
    { q: 'How do I choose the right pesticide for my crop?', a: 'Identify the pest/disease first by observing symptoms. Use our AI Pest Finder tool for quick identification. Consider the crop type, growth stage, and severity of infestation. Our agronomists are also available for personalized recommendations.' },
    { q: 'What safety precautions should I take when spraying?', a: 'Always wear PPE including gloves, mask, goggles, and covered clothing. Check weather conditions - avoid spraying in wind or rain. Follow dosage instructions on the label. Wash thoroughly after application and keep children/pets away from treated areas.' },
    { q: 'What is the Pre-Harvest Interval (PHI)?', a: 'PHI is the minimum time between the last pesticide application and harvest. This ensures pesticide residues are within safe limits. PHI varies by product - always check the product label. Typical PHI ranges from 7-21 days depending on the product and crop.' },
    { q: 'How should I store pesticides?', a: 'Store in original labeled containers in a cool, dry, locked space away from food, feed, and living areas. Maintain temperature between 5-35°C. Keep containers off the floor on pallets. Never store in unlabeled containers or beverage bottles.' },
    { q: 'What is Integrated Pest Management (IPM)?', a: 'IPM is an eco-friendly approach combining biological, cultural, physical, and chemical tools to manage pests. It emphasizes prevention, monitoring, and using pesticides only when necessary. This reduces chemical dependency and environmental impact.' },
    { q: 'Are AGREXA products safe for organic farming?', a: 'Yes! Our NeemShield™ and BioGuard™ product lines are specifically formulated for organic farming. These bio-pesticides use natural ingredients like neem extracts and beneficial microorganisms that are approved for organic certification.' },
    { q: 'How do I dispose of empty pesticide containers?', a: 'Triple rinse containers immediately after use and add rinse water to spray tank. Puncture or crush containers to prevent reuse. Never burn or bury containers. Dispose at designated collection points following local regulations.' },
    { q: 'Can I mix different pesticides together?', a: 'Only mix products if explicitly recommended on labels. Incompatible mixtures can reduce efficacy or cause crop damage. When mixing, add products in this order: wettable powders → suspension concentrates → emulsifiable concentrates → adjuvants. Always do a jar test first.' }
];

function initResourcesPage() {
    loadPestGallery();
    loadFAQs();
}

function loadPestGallery() {
    const container = document.getElementById('pestGallery');
    if (!container) return;
    
    container.innerHTML = pestData.map(p => `
        <div class="pest-card">
            <div class="pest-img">${p.icon}</div>
            <h4>${p.name}</h4>
            <p>${p.desc}</p>
            <p style="margin-top: 4px; color: var(--green-700);">Crops: ${p.crops}</p>
        </div>
    `).join('');
}

function loadFAQs() {
    const container = document.getElementById('faqList');
    if (!container) return;
    
    container.innerHTML = faqData.map((faq, i) => `
        <div class="faq-item" onclick="toggleFAQ(this)">
            <div class="faq-question">
                ${faq.q}
                <span class="faq-arrow">▼</span>
            </div>
            <div class="faq-answer">${faq.a}</div>
        </div>
    `).join('');
}

function toggleFAQ(el) {
    el.classList.toggle('open');
}

// ===== CONTACT PAGE =====
function initContactPage() {
    document.getElementById('contactForm')?.addEventListener('submit', handleContactSubmit);
}

async function handleContactSubmit(e) {
    e.preventDefault();
    
    const btn = document.getElementById('contactSubmitBtn');
    const btnText = document.getElementById('contactBtnText');
    const spinner = document.getElementById('contactBtnSpinner');
    const success = document.getElementById('contactSuccess');
    
    btn.disabled = true;
    btnText.textContent = 'Sending...';
    spinner.style.display = 'inline-block';
    success.style.display = 'none';
    
    const formData = {
        name: document.getElementById('formName').value,
        email: document.getElementById('formEmail').value,
        phone: document.getElementById('formPhone').value,
        subject: document.getElementById('formSubject').value,
        message: document.getElementById('formMessage').value
    };
    
    try {
        const res = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const data = await res.json();
        
        if (data.success) {
            success.style.display = 'flex';
            document.getElementById('contactForm').reset();
            showToast('Message sent successfully! We\'ll get back to you soon.');
        } else {
            showToast(data.message || 'Failed to send message. Please try again.', 'error');
        }
    } catch (e) {
        showToast('Network error. Please check your connection.', 'error');
    } finally {
        btn.disabled = false;
        btnText.textContent = 'Send Message';
        spinner.style.display = 'none';
    }
}

// ===== AI PEST FINDER =====
function initPestFinderPage() {
    document.getElementById('pestFinderForm')?.addEventListener('submit', handlePestFinder);
}

async function handlePestFinder(e) {
    e.preventDefault();
    
    const btn = document.getElementById('pestFinderBtn');
    const btnText = document.getElementById('pestBtnText');
    const spinner = document.getElementById('pestBtnSpinner');
    const resultsEl = document.getElementById('pestResults');
    const reportEl = document.getElementById('pestReport');
    
    btn.disabled = true;
    btnText.textContent = '🔍 Analyzing...';
    spinner.style.display = 'inline-block';
    resultsEl.style.display = 'none';
    
    const formData = {
        crop: document.getElementById('pestCrop').value,
        symptoms: document.getElementById('pestSymptoms').value,
        pestDescription: document.getElementById('pestDescription').value,
        aiModel: document.getElementById('aiModel').value,
        season: document.getElementById('pestSeason').value || getCurrentSeason()
    };
    
    try {
        const res = await fetch('/api/pest-finder', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const data = await res.json();
        
        if (data.success) {
            const rec = data.recommendation.recommendations;
            const sevClass = rec.severityAssessment.toLowerCase().includes('high') ? 'severity-high' :
                             rec.severityAssessment.toLowerCase().includes('moderate') ? 'severity-moderate' : 'severity-low';
            
            reportEl.innerHTML = `
                <div class="report-section ${sevClass}">
                    <h3>🔍 Pest/Disease Identified</h3>
                    <p>${rec.pestIdentified}</p>
                </div>
                
                <div class="report-section">
                    <h3>⚠️ Severity Assessment</h3>
                    <p><strong>${rec.severityAssessment}</strong></p>
                </div>
                
                <div class="report-section">
                    <h3>📋 Application Protocol</h3>
                    <p>${rec.applicationProtocol}</p>
                </div>
                
                <div class="report-section">
                    <h3>🧪 Dosage & Mixing Instructions</h3>
                    <p>${rec.dosageAndMixing}</p>
                </div>
                
                <div class="report-section">
                    <h3>🛡️ Safety Precautions</h3>
                    <pre style="font-family: inherit; white-space: pre-wrap; font-size: 0.88rem; color: var(--gray-700); line-height: 1.6;">${rec.safetyPrecautions}</pre>
                </div>
                
                <div class="report-section">
                    <h3>🌱 Integrated Pest Management (IPM)</h3>
                    <ul>
                        ${rec.ipmStrategies.map(s => `<li>${s}</li>`).join('')}
                    </ul>
                </div>
                
                <div class="report-section">
                    <h3>💡 Additional Tips</h3>
                    <ul>
                        ${rec.additionalTips.map(t => `<li>${t}</li>`).join('')}
                    </ul>
                </div>
                
                <div class="report-section">
                    <h3>🛒 Recommended Products</h3>
                    <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;">
                        ${rec.recommendedProducts.map(p => `
                            <span class="report-product-chip" onclick="navigate('products')">
                                ${p.name} <span style="color: var(--gray-500);">(${p.category})</span>
                            </span>
                        `).join('')}
                    </div>
                </div>
            `;
            
            resultsEl.style.display = 'block';
            resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            showToast('✅ Analysis complete! Check the report below.');
        } else {
            showToast('Analysis failed. Please try again.', 'error');
        }
    } catch (error) {
        showToast('Server error. Please try again later.', 'error');
    } finally {
        btn.disabled = false;
        btnText.textContent = '🔍 Analyze My Crop';
        spinner.style.display = 'none';
    }
}

function getCurrentSeason() {
    const month = new Date().getMonth();
    if (month >= 3 && month <= 5) return 'Summer';
    if (month >= 6 && month <= 9) return 'Kharif';
    if (month >= 10 && month <= 11) return 'Rabi';
    return 'Spring';
}

// ===== INTERSECTION OBSERVER FOR ANIMATIONS =====
document.addEventListener('DOMContentLoaded', () => {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.feature-card, .product-card, .innovation-card, .safety-card').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });

    // Set home as default
    navigate('home');
});

// ===== NAVBAR SCROLL EFFECT =====
let lastScroll = 0;
window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    const currentScroll = window.scrollY;
    
    if (currentScroll > 100) {
        navbar.style.boxShadow = '0 2px 20px rgba(0,0,0,0.1)';
    } else {
        navbar.style.boxShadow = 'none';
    }
    
    lastScroll = currentScroll;
});
