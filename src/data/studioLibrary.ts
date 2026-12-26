import {
  PanelColors,
  PanelKey,
  PatternStyleId,
  StudioPatternPreset,
  StudioStockArtwork,
  StudioSubCategory,
} from '../types/studio';

export const PANEL_LABELS: { key: PanelKey; label: string }[] = [
  { key: 'body', label: 'Body' },
  { key: 'sleeves', label: 'Sleeves' },
  { key: 'collar', label: 'Collar / Hood' },
  { key: 'cuffs', label: 'Cuffs / Hem' },
  { key: 'waistband', label: 'Waistband' },
  { key: 'sidePanels', label: 'Side Panels' },
  { key: 'piping', label: 'Piping / Trim' },
  { key: 'stitching', label: 'Stitching' },
];

export const DEFAULT_GSM_PRESETS: { label: string; gsm: number }[] = [
  { label: 'Feather', gsm: 140 },
  { label: 'Lightweight', gsm: 180 },
  { label: 'Midweight', gsm: 240 },
  { label: 'Structured', gsm: 280 },
  { label: 'Heavy Fleece', gsm: 360 },
  { label: 'Ultra-Heavy', gsm: 450 },
];

export const STUDIO_PATTERNS: StudioPatternPreset[] = [
  { id: 'solid', name: 'Solid', description: 'Clean single-tone dyed panel finish.' },
  { id: 'camo', name: 'Sublimated Camo', description: 'Organic tonal camouflage print.' },
  { id: 'chevron', name: 'Apex Chevron', description: 'Sharp athletic V-stripe geometry.' },
  { id: 'dot-matrix', name: 'Dot Matrix', description: 'Graduated micro-perforation graphic.' },
  { id: 'gradient', name: 'Gradient', description: 'Vertical tone fade from shoulder to hem.' },
  { id: 'geometric', name: 'Geometric', description: 'Angular architectural panel grid.' },
  { id: 'team-stripes', name: 'Team Stripes', description: 'Classic dual/triple athletic stripes.' },
  { id: 'marbled', name: 'Marbled', description: 'Fluid mineral vein sublimation.' },
  { id: 'vintage-wash', name: 'Vintage Wash', description: 'Soft acid/pigment-washed depth.' },
];

function makeSvgUrl(svg: string): string {
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export const STOCK_ARTWORKS: StudioStockArtwork[] = [
  {
    id: 'art-shield-crest',
    name: 'Mayrova Crest',
    category: 'emblem',
    svgDataUrl: makeSvgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M60 8L104 24V62C104 88 84 104 60 112C36 104 16 88 16 62V24L60 8Z" fill="#111111" stroke="#FFFFFF" stroke-width="5"/><path d="M60 22L90 33V60C90 79 76 92 60 99C44 92 30 79 30 60V33L60 22Z" fill="none" stroke="#FFFFFF" stroke-width="2.5"/><text x="60" y="71" text-anchor="middle" fill="#FFFFFF" font-family="Arial Black, sans-serif" font-size="38" font-weight="900">M</text></svg>`,
    ),
  },
  {
    id: 'art-apex-wings',
    name: 'Apex Chevron',
    category: 'sports',
    svgDataUrl: makeSvgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 80"><polygon points="70,12 132,36 122,48 70,28 18,48 8,36" fill="#FFFFFF"/><polygon points="70,38 118,56 109,68 70,52 31,68 22,56" fill="#FFFFFF" opacity="0.82"/></svg>`,
    ),
  },
  {
    id: 'art-combat-strike',
    name: 'Combat Octagon',
    category: 'combat',
    svgDataUrl: makeSvgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><polygon points="38,8 82,8 112,38 112,82 82,112 38,112 8,82 8,38" fill="#111111" stroke="#FFFFFF" stroke-width="5"/><polygon points="43,18 77,18 102,43 102,77 77,102 43,102 18,77 18,43" fill="none" stroke="#FFFFFF" stroke-width="2"/><path d="M36 42L60 78L84 42" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="square"/><circle cx="60" cy="34" r="6" fill="#FFFFFF"/></svg>`,
    ),
  },
  {
    id: 'art-star-badge',
    name: 'Team Star',
    category: 'sports',
    svgDataUrl: makeSvgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="#111111" stroke="#FFFFFF" stroke-width="4"/><polygon points="60,18 71,46 101,46 77,64 86,93 60,75 34,93 43,64 19,46 49,46" fill="#FFFFFF"/></svg>`,
    ),
  },
  {
    id: 'art-lightning',
    name: 'Voltage Bolt',
    category: 'sports',
    svgDataUrl: makeSvgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><polygon points="58,6 16,66 48,66 38,114 84,50 52,50" fill="#FFFFFF" stroke="#111111" stroke-width="4" stroke-linejoin="round"/></svg>`,
    ),
  },
  {
    id: 'art-num-01',
    name: 'Number 01',
    category: 'numbers',
    svgDataUrl: makeSvgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110"><text x="80" y="88" text-anchor="middle" fill="#FFFFFF" stroke="#111111" stroke-width="5" paint-order="stroke" font-family="Impact, Arial Black, sans-serif" font-size="94" font-weight="900">01</text></svg>`,
    ),
  },
  {
    id: 'art-num-07',
    name: 'Number 07',
    category: 'numbers',
    svgDataUrl: makeSvgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110"><text x="80" y="88" text-anchor="middle" fill="#FFFFFF" stroke="#111111" stroke-width="5" paint-order="stroke" font-family="Impact, Arial Black, sans-serif" font-size="94" font-weight="900">07</text></svg>`,
    ),
  },
  {
    id: 'art-num-24',
    name: 'Number 24',
    category: 'numbers',
    svgDataUrl: makeSvgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110"><text x="80" y="88" text-anchor="middle" fill="#FFFFFF" stroke="#111111" stroke-width="5" paint-order="stroke" font-family="Impact, Arial Black, sans-serif" font-size="94" font-weight="900">24</text></svg>`,
    ),
  },
  {
    id: 'art-num-99',
    name: 'Number 99',
    category: 'numbers',
    svgDataUrl: makeSvgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110"><text x="80" y="88" text-anchor="middle" fill="#FFFFFF" stroke="#111111" stroke-width="5" paint-order="stroke" font-family="Impact, Arial Black, sans-serif" font-size="94" font-weight="900">99</text></svg>`,
    ),
  },
  {
    id: 'art-varsity-mayrova',
    name: 'MAYROVA Arch',
    category: 'lettering',
    svgDataUrl: makeSvgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 80"><text x="120" y="48" text-anchor="middle" fill="#FFFFFF" stroke="#111111" stroke-width="4" paint-order="stroke" font-family="Arial Black, sans-serif" font-size="38" letter-spacing="4" font-weight="900">MAYROVA</text><line x1="28" y1="60" x2="212" y2="60" stroke="#FFFFFF" stroke-width="3"/><text x="120" y="74" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="11" letter-spacing="5" font-weight="700">EST. SIALKOT</text></svg>`,
    ),
  },
  {
    id: 'art-street-athletics',
    name: 'ATHLETICS Varsity',
    category: 'streetwear',
    svgDataUrl: makeSvgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 90"><rect x="8" y="10" width="224" height="70" fill="none" stroke="#FFFFFF" stroke-width="4"/><text x="120" y="54" text-anchor="middle" fill="#FFFFFF" font-family="Impact, Arial Black, sans-serif" font-size="40" letter-spacing="3" font-weight="900">ATHLETICS</text><text x="120" y="72" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="10" letter-spacing="5">PERFORMANCE DIVISION</text></svg>`,
    ),
  },
  {
    id: 'art-iron-club',
    name: 'IRON CLUB Stamp',
    category: 'streetwear',
    svgDataUrl: makeSvgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><circle cx="100" cy="50" r="44" fill="none" stroke="#FFFFFF" stroke-width="4"/><text x="100" y="45" text-anchor="middle" fill="#FFFFFF" font-family="Arial Black, sans-serif" font-size="22" letter-spacing="2" font-weight="900">IRON</text><line x1="66" y1="53" x2="134" y2="53" stroke="#FFFFFF" stroke-width="2.5"/><text x="100" y="72" text-anchor="middle" fill="#FFFFFF" font-family="Arial Black, sans-serif" font-size="20" letter-spacing="2" font-weight="900">CLUB</text></svg>`,
    ),
  },
];

// 88 Sub-Categories across all 8 Primary Divisions
export const STUDIO_SUBCATEGORIES: StudioSubCategory[] = [
  // 01. Sportswear (12)
  { id: 'sw-football-jersey', name: 'Football Match Jersey', categorySlug: 'sportswear', silhouette: 'tee', defaultFabricId: 'polyester-interlock', recommendedGsmRange: [140, 180], defaultGsm: 160, defaultPatternId: 'chevron', moq: '50 pcs / style', constructionNote: 'Raglan cut, flatlock seams, sublimated breathable knit.' },
  { id: 'sw-basketball-jersey', name: 'Basketball Jersey', categorySlug: 'sportswear', silhouette: 'sports-bra', defaultFabricId: 'micro-mesh', recommendedGsmRange: [150, 200], defaultGsm: 170, defaultPatternId: 'team-stripes', moq: '50 pcs / style', constructionNote: 'Wide athletic armhole rib trim, micro-mesh torso.' },
  { id: 'sw-soccer-kit', name: 'Soccer Team Kit Top', categorySlug: 'sportswear', silhouette: 'tee', defaultFabricId: 'bird-eye-mesh', recommendedGsmRange: [140, 180], defaultGsm: 155, defaultPatternId: 'gradient', moq: '50 pcs / style', constructionNote: 'Laser-perforated side panels, heat-transfer crest zone.' },
  { id: 'sw-rugby-jersey', name: 'Rugby Contact Jersey', categorySlug: 'sportswear', silhouette: 'polo', defaultFabricId: 'polyester-spandex', recommendedGsmRange: [240, 300], defaultGsm: 260, defaultPatternId: 'team-stripes', moq: '50 pcs / style', constructionNote: 'Reinforced collar & bar-tack shoulder seams.' },
  { id: 'sw-track-field-tee', name: 'Track & Field Singlet Tee', categorySlug: 'sportswear', silhouette: 'tee', defaultFabricId: 'micro-mesh', recommendedGsmRange: [130, 160], defaultGsm: 145, defaultPatternId: 'dot-matrix', moq: '50 pcs / style', constructionNote: 'Ultra-light bonded hem, moisture-wicking yarn.' },
  { id: 'sw-training-tracksuit', name: 'Team Training Tracksuit', categorySlug: 'sportswear', silhouette: 'tracksuit', defaultFabricId: 'polyester-interlock', recommendedGsmRange: [200, 260], defaultGsm: 220, defaultPatternId: 'chevron', moq: '50 pcs / style', constructionNote: 'Full zip stand collar, piped shoulder seams.' },
  { id: 'sw-warmup-jacket', name: 'Quarter-Zip Warm-Up', categorySlug: 'sportswear', silhouette: 'jacket', defaultFabricId: 'performance-jersey', recommendedGsmRange: [180, 240], defaultGsm: 210, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Reverse coil zipper, ergonomic sleeve gusset.' },
  { id: 'sw-sports-shorts', name: 'Athletic Training Shorts', categorySlug: 'sportswear', silhouette: 'fight-shorts', defaultFabricId: 'four-way-stretch', recommendedGsmRange: [140, 190], defaultGsm: 165, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Elastic drawcord waistband, zipped side pockets.' },
  { id: 'sw-team-hoodie', name: 'Travel Team Hoodie', categorySlug: 'sportswear', silhouette: 'hoodie', defaultFabricId: 'french-terry', recommendedGsmRange: [280, 340], defaultGsm: 320, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Double-lined hood, athletic tapered rib cuff.' },
  { id: 'sw-sports-polo', name: 'Coach Sideline Polo', categorySlug: 'sportswear', silhouette: 'polo', defaultFabricId: 'performance-jersey', recommendedGsmRange: [160, 210], defaultGsm: 185, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Hidden 3-button placket, contrast tipping collar.' },
  { id: 'sw-training-leggings', name: 'Endurance Tights', categorySlug: 'sportswear', silhouette: 'leggings', defaultFabricId: 'four-way-stretch', recommendedGsmRange: [220, 280], defaultGsm: 240, defaultPatternId: 'geometric', moq: '50 pcs / style', constructionNote: 'Reflective calf trim, high-recovery compression.' },
  { id: 'sw-sports-bra', name: 'Team Impact Sports Bra', categorySlug: 'sportswear', silhouette: 'sports-bra', defaultFabricId: 'polyester-spandex', recommendedGsmRange: [220, 280], defaultGsm: 240, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Encapsulated double-layer support band.' },

  // 02. Streetwear (12)
  { id: 'st-oversized-tee', name: 'Heavyweight Oversized Tee', categorySlug: 'streetwear', silhouette: 'tee', defaultFabricId: 'heavyweight-cotton', recommendedGsmRange: [240, 320], defaultGsm: 280, defaultPatternId: 'vintage-wash', moq: '50 pcs / style', constructionNote: 'Dropped shoulder boxy block, 2.8cm thick collar rib.' },
  { id: 'st-boxy-hoodie', name: 'Boxy Pullover Hoodie', categorySlug: 'streetwear', silhouette: 'hoodie', defaultFabricId: 'cotton-fleece', recommendedGsmRange: [350, 500], defaultGsm: 420, defaultPatternId: 'solid', moq: '40 pcs / style', constructionNote: 'No-drawstring double hood, dropped sleeve, wide rib hem.' },
  { id: 'st-zip-hoodie', name: 'Full-Zip Heavy Hoodie', categorySlug: 'streetwear', silhouette: 'jacket', defaultFabricId: 'brushed-fleece', recommendedGsmRange: [340, 480], defaultGsm: 400, defaultPatternId: 'solid', moq: '40 pcs / style', constructionNote: 'Two-way metal zipper, heavy kangaroo patch pockets.' },
  { id: 'st-vintage-crewneck', name: 'Acid-Wash Crewneck', categorySlug: 'streetwear', silhouette: 'sweatshirt', defaultFabricId: 'french-terry', recommendedGsmRange: [320, 450], defaultGsm: 380, defaultPatternId: 'vintage-wash', moq: '40 pcs / style', constructionNote: 'Garment-dyed enzyme finish, tonal twin-needle seams.' },
  { id: 'st-varsity-jacket', name: 'Varsity Studio Jacket', categorySlug: 'streetwear', silhouette: 'jacket', defaultFabricId: 'brushed-fleece', recommendedGsmRange: [360, 500], defaultGsm: 420, defaultPatternId: 'solid', moq: '30 pcs / style', constructionNote: 'Contrast sleeves, striped rib trim, chenille patch ready.' },
  { id: 'st-cargo-pants', name: 'Tactical Cargo Pants', categorySlug: 'streetwear', silhouette: 'breeches', defaultFabricId: 'cotton-twill', recommendedGsmRange: [260, 340], defaultGsm: 300, defaultPatternId: 'camo', moq: '50 pcs / style', constructionNote: 'Articulated knees, gusseted cargo pockets, toggle hem.' },
  { id: 'st-sweatpants', name: 'Relaxed Fleece Joggers', categorySlug: 'streetwear', silhouette: 'leggings', defaultFabricId: 'cotton-fleece', recommendedGsmRange: [320, 460], defaultGsm: 380, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Wide elastic waist, raw or cuffed ankle finish.' },
  { id: 'st-waffle-longsleeve', name: 'Thermal Waffle Long-Sleeve', categorySlug: 'streetwear', silhouette: 'sweatshirt', defaultFabricId: 'waffle-knit', recommendedGsmRange: [240, 320], defaultGsm: 280, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Layered waffle texture, ribbed thumbhole cuff option.' },
  { id: 'st-coach-jacket', name: 'Street Coach Jacket', categorySlug: 'streetwear', silhouette: 'jacket', defaultFabricId: 'canvas', recommendedGsmRange: [220, 320], defaultGsm: 260, defaultPatternId: 'solid', moq: '40 pcs / style', constructionNote: 'Snap-front placket, mesh lining, drawcord waist.' },
  { id: 'st-street-set-top', name: 'Co-Ord Tracksuit Top', categorySlug: 'streetwear', silhouette: 'tracksuit', defaultFabricId: 'french-terry', recommendedGsmRange: [300, 380], defaultGsm: 340, defaultPatternId: 'marbled', moq: '40 pcs / style', constructionNote: 'Contrast side tape, tonal embroidered crest zone.' },
  { id: 'st-crop-tee', name: 'Boxy Cropped Tee', categorySlug: 'streetwear', silhouette: 'tee', defaultFabricId: 'heavyweight-cotton', recommendedGsmRange: [220, 280], defaultGsm: 240, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Cropped waist proportion, heavyweight combed jersey.' },
  { id: 'st-mesh-jersey', name: 'Street Mesh Football Top', categorySlug: 'streetwear', silhouette: 'tee', defaultFabricId: 'polyester-mesh', recommendedGsmRange: [150, 210], defaultGsm: 180, defaultPatternId: 'team-stripes', moq: '50 pcs / style', constructionNote: 'Oversized open-hole mesh drape with collegiate front print.' },

  // 03. Casual Wear (10)
  { id: 'cw-cotton-polo', name: 'Classic Pique Polo', categorySlug: 'casual-wear', silhouette: 'polo', defaultFabricId: 'cotton-single-jersey', recommendedGsmRange: [180, 240], defaultGsm: 210, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: '2-button mother-of-pearl placket, side hem vents.' },
  { id: 'cw-essential-tee', name: 'Combed Cotton Tee', categorySlug: 'casual-wear', silhouette: 'tee', defaultFabricId: 'cotton-single-jersey', recommendedGsmRange: [160, 220], defaultGsm: 180, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Enzyme-softened ring-spun jersey, shoulder-to-shoulder tape.' },
  { id: 'cw-casual-shirt', name: 'Oxford Button Shirt', categorySlug: 'casual-wear', silhouette: 'uniform-shirt', defaultFabricId: 'polyester-cotton', recommendedGsmRange: [150, 200], defaultGsm: 175, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Back box pleat, locker loop, chest pocket optional.' },
  { id: 'cw-crewneck', name: 'Everyday Crewneck', categorySlug: 'casual-wear', silhouette: 'sweatshirt', defaultFabricId: 'cotton-poly-blend', recommendedGsmRange: [260, 320], defaultGsm: 280, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Brushed interior, V-insert rib collar stitch.' },
  { id: 'cw-pullover-hoodie', name: 'Essential Hoodie', categorySlug: 'casual-wear', silhouette: 'hoodie', defaultFabricId: 'cotton-poly-blend', recommendedGsmRange: [280, 340], defaultGsm: 300, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Dyed-to-match flat drawcords, brushed fleece interior.' },
  { id: 'cw-chino-shorts', name: 'Tailored Chino Shorts', categorySlug: 'casual-wear', silhouette: 'fight-shorts', defaultFabricId: 'cotton-twill', recommendedGsmRange: [220, 280], defaultGsm: 245, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Garment-washed twill, slash side pockets.' },
  { id: 'cw-light-jacket', name: 'Lightweight Harrington', categorySlug: 'casual-wear', silhouette: 'jacket', defaultFabricId: 'cotton-twill', recommendedGsmRange: [200, 260], defaultGsm: 230, defaultPatternId: 'solid', moq: '40 pcs / style', constructionNote: 'Stand collar button tab, concealed interior pocket.' },
  { id: 'cw-chino-trouser', name: 'Stretch Chino Pants', categorySlug: 'casual-wear', silhouette: 'breeches', defaultFabricId: 'cotton-twill', recommendedGsmRange: [240, 290], defaultGsm: 260, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Clean flat front, subtle elastane comfort recovery.' },
  { id: 'cw-longsleeve-polo', name: 'Long-Sleeve Knit Polo', categorySlug: 'casual-wear', silhouette: 'polo', defaultFabricId: 'cotton-lycra', recommendedGsmRange: [190, 240], defaultGsm: 215, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Structured knit collar with ribbed wrist cuffs.' },
  { id: 'cw-relaxed-tee', name: 'Garment-Dyed Relaxed Tee', categorySlug: 'casual-wear', silhouette: 'tee', defaultFabricId: 'heavyweight-cotton', recommendedGsmRange: [200, 250], defaultGsm: 220, defaultPatternId: 'vintage-wash', moq: '50 pcs / style', constructionNote: 'Soft vintage handfeel, double-needle hem.' },

  // 04. Equestrian Wear (10)
  { id: 'eq-show-shirt', name: 'Competition Show Shirt', categorySlug: 'equestrian-wear', silhouette: 'competition-shirt', defaultFabricId: 'moisture-wicking', recommendedGsmRange: [150, 195], defaultGsm: 170, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Snap stand collar, concealed front placket, mesh underarms.' },
  { id: 'eq-knee-breeches', name: 'Knee-Grip Breeches', categorySlug: 'equestrian-wear', silhouette: 'breeches', defaultFabricId: 'technical-stretch', recommendedGsmRange: [250, 320], defaultGsm: 280, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Custom silicone knee patch, euro-seat tailoring.' },
  { id: 'eq-fullseat-breeches', name: 'Full-Seat Silicone Breeches', categorySlug: 'equestrian-wear', silhouette: 'breeches', defaultFabricId: 'technical-stretch', recommendedGsmRange: [260, 340], defaultGsm: 300, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Full saddle silicone pattern, lycra ankle cuff.' },
  { id: 'eq-riding-tights', name: 'Pull-On Riding Tights', categorySlug: 'equestrian-wear', silhouette: 'leggings', defaultFabricId: 'nylon-spandex', recommendedGsmRange: [230, 290], defaultGsm: 260, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'High compression waistband, deep thigh phone pocket.' },
  { id: 'eq-winter-tights', name: 'Brushed Thermal Tights', categorySlug: 'equestrian-wear', silhouette: 'leggings', defaultFabricId: 'brushed-performance', recommendedGsmRange: [260, 320], defaultGsm: 290, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Fleece-brushed lining with wind-resistant outer face.' },
  { id: 'eq-show-jacket', name: 'Technical Show Jacket', categorySlug: 'equestrian-wear', silhouette: 'jacket', defaultFabricId: 'technical-stretch', recommendedGsmRange: [240, 300], defaultGsm: 270, defaultPatternId: 'solid', moq: '30 pcs / style', constructionNote: '4-way stretch tailored equestrian silhouette, metal buttons.' },
  { id: 'eq-base-layer', name: 'Quarter-Zip Base Layer', categorySlug: 'equestrian-wear', silhouette: 'rashguard', defaultFabricId: 'performance-jersey', recommendedGsmRange: [170, 220], defaultGsm: 190, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'UV-blocking cooling knit, flatlock chafe-free seams.' },
  { id: 'eq-stable-hoodie', name: 'Yard & Stable Hoodie', categorySlug: 'equestrian-wear', silhouette: 'hoodie', defaultFabricId: 'brushed-performance', recommendedGsmRange: [280, 360], defaultGsm: 320, defaultPatternId: 'solid', moq: '40 pcs / style', constructionNote: 'Zip hand pockets, tonal embroidery chest placement.' },
  { id: 'eq-training-polo', name: 'Schooling Pique Polo', categorySlug: 'equestrian-wear', silhouette: 'polo', defaultFabricId: 'moisture-wicking', recommendedGsmRange: [160, 200], defaultGsm: 180, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Breathable shoulder yoke, metallic collar trim option.' },
  { id: 'eq-gilet-top', name: 'Riding Layering Top', categorySlug: 'equestrian-wear', silhouette: 'tracksuit', defaultFabricId: 'brushed-performance', recommendedGsmRange: [240, 300], defaultGsm: 265, defaultPatternId: 'solid', moq: '40 pcs / style', constructionNote: 'Sculpted princess seams, two-way riding zipper.' },

  // 05. Workwear (10)
  { id: 'wk-heavy-jacket', name: 'Heavy Duty Canvas Jacket', categorySlug: 'workwear', silhouette: 'workwear-jacket', defaultFabricId: 'canvas', recommendedGsmRange: [300, 420], defaultGsm: 340, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Triple-needle stitched seams, reflective chest band.' },
  { id: 'wk-cargo-pants', name: 'Reinforced Cargo Work Pants', categorySlug: 'workwear', silhouette: 'breeches', defaultFabricId: 'poly-cotton-twill', recommendedGsmRange: [245, 320], defaultGsm: 280, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Cordura-style knee pad slot, multi-tool holster pockets.' },
  { id: 'wk-coverall', name: 'Industrial Coverall Suit', categorySlug: 'workwear', silhouette: 'tracksuit', defaultFabricId: 'poly-cotton-twill', recommendedGsmRange: [220, 300], defaultGsm: 260, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Action-back pleat, concealed snap storm flap.' },
  { id: 'wk-safety-vest', name: 'Hi-Vis Safety Vest', categorySlug: 'workwear', silhouette: 'sports-bra', defaultFabricId: 'polyester-mesh', recommendedGsmRange: [130, 180], defaultGsm: 150, defaultPatternId: 'solid', moq: '100 pcs / style', constructionNote: 'Dual reflective tape bands, velcro or zip closure.' },
  { id: 'wk-industrial-shirt', name: 'Twill Industrial Shirt', categorySlug: 'workwear', silhouette: 'uniform-shirt', defaultFabricId: 'poly-cotton-twill', recommendedGsmRange: [190, 250], defaultGsm: 220, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Reinforced chest flap pockets, pen divider slot.' },
  { id: 'wk-utility-hoodie', name: 'Tradesman Fleece Hoodie', categorySlug: 'workwear', silhouette: 'hoodie', defaultFabricId: 'brushed-fleece', recommendedGsmRange: [320, 420], defaultGsm: 360, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Reinforced elbows, heavy YKK-grade front zipper option.' },
  { id: 'wk-work-shorts', name: 'Utility Work Shorts', categorySlug: 'workwear', silhouette: 'fight-shorts', defaultFabricId: 'cotton-twill', recommendedGsmRange: [260, 320], defaultGsm: 280, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Bar-tack stress points, hammer loop, cargo pockets.' },
  { id: 'wk-mechanic-polo', name: 'Workshop Work Polo', categorySlug: 'workwear', silhouette: 'polo', defaultFabricId: 'polyester-cotton', recommendedGsmRange: [200, 240], defaultGsm: 220, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Soil-release finish, contrast shoulder oil-guard panels.' },
  { id: 'wk-softshell-jacket', name: 'All-Weather Work Jacket', categorySlug: 'workwear', silhouette: 'jacket', defaultFabricId: 'cotton-twill', recommendedGsmRange: [280, 360], defaultGsm: 310, defaultPatternId: 'solid', moq: '40 pcs / style', constructionNote: 'Storm cuffs, high collar guard, back print panel.' },
  { id: 'wk-welding-shirt', name: 'Heavy Cotton Drill Shirt', categorySlug: 'workwear', silhouette: 'uniform-shirt', defaultFabricId: 'cotton-twill', recommendedGsmRange: [280, 360], defaultGsm: 320, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'High-density 100% cotton drill weave, button cuffs.' },

  // 06. MMA Wear (10)
  { id: 'mma-ls-rashguard', name: 'Long-Sleeve Rash Guard', categorySlug: 'mma-wear', silhouette: 'rashguard', defaultFabricId: 'compression-fabric', recommendedGsmRange: [200, 260], defaultGsm: 220, defaultPatternId: 'geometric', moq: '50 pcs / style', constructionNote: 'Full sublimation, flatlock grappling seams, silicone waist gripper.' },
  { id: 'mma-ss-rashguard', name: 'Short-Sleeve Rash Guard', categorySlug: 'mma-wear', silhouette: 'tee', defaultFabricId: 'compression-fabric', recommendedGsmRange: [190, 240], defaultGsm: 210, defaultPatternId: 'camo', moq: '50 pcs / style', constructionNote: 'Raglan ergonomic arm construction, fade-proof print.' },
  { id: 'mma-fight-shorts', name: 'Pro MMA Fight Shorts', categorySlug: 'mma-wear', silhouette: 'fight-shorts', defaultFabricId: 'four-way-stretch', recommendedGsmRange: [140, 190], defaultGsm: 160, defaultPatternId: 'chevron', moq: '50 pcs / style', constructionNote: 'Deep side slits, lycra crotch gusset, hook-and-loop waist.' },
  { id: 'mma-vale-tudo', name: 'Vale Tudo Compression Shorts', categorySlug: 'mma-wear', silhouette: 'fight-shorts', defaultFabricId: 'compression-fabric', recommendedGsmRange: [220, 270], defaultGsm: 240, defaultPatternId: 'dot-matrix', moq: '50 pcs / style', constructionNote: 'Second-skin grappling fit, double-layer front panel.' },
  { id: 'mma-spats', name: 'Grappling Spats / Tights', categorySlug: 'mma-wear', silhouette: 'leggings', defaultFabricId: 'compression-fabric', recommendedGsmRange: [220, 280], defaultGsm: 240, defaultPatternId: 'marbled', moq: '50 pcs / style', constructionNote: 'Reinforced knee panels, anti-pill sublimated knit.' },
  { id: 'mma-bjj-gi-jacket', name: 'BJJ Gi Top / Pearl Weave', categorySlug: 'mma-wear', silhouette: 'jacket', defaultFabricId: 'waffle-knit', recommendedGsmRange: [350, 520], defaultGsm: 450, defaultPatternId: 'solid', moq: '30 pcs / style', constructionNote: 'EVA-filled heavy lapel, reinforced armpit & lapel tape.' },
  { id: 'mma-muay-thai-shorts', name: 'Muay Thai Fight Shorts', categorySlug: 'mma-wear', silhouette: 'fight-shorts', defaultFabricId: 'polyester-interlock', recommendedGsmRange: [140, 180], defaultGsm: 155, defaultPatternId: 'gradient', moq: '50 pcs / style', constructionNote: 'Wide multi-channel elastic waist, satin-sheen trim option.' },
  { id: 'mma-walkout-hoodie', name: 'Fighter Walkout Hoodie', categorySlug: 'mma-wear', silhouette: 'hoodie', defaultFabricId: 'french-terry', recommendedGsmRange: [300, 380], defaultGsm: 340, defaultPatternId: 'solid', moq: '40 pcs / style', constructionNote: 'Deep athletic hood, metallic silicone crest placement.' },
  { id: 'mma-walkout-tee', name: 'Walkout Performance Tee', categorySlug: 'mma-wear', silhouette: 'tee', defaultFabricId: 'polyester-spandex', recommendedGsmRange: [160, 200], defaultGsm: 175, defaultPatternId: 'geometric', moq: '50 pcs / style', constructionNote: 'Fitted shoulders, tapered waist, breathable back panel.' },
  { id: 'mma-track-jacket', name: 'Cornerman Track Jacket', categorySlug: 'mma-wear', silhouette: 'tracksuit', defaultFabricId: 'polyester-interlock', recommendedGsmRange: [200, 260], defaultGsm: 230, defaultPatternId: 'team-stripes', moq: '40 pcs / style', constructionNote: 'Sublimated team stripes, zip welt pockets.' },

  // 07. Uniform Wear (10)
  { id: 'uf-corp-polo', name: 'Corporate Embroidered Polo', categorySlug: 'uniform-wear', silhouette: 'polo', defaultFabricId: 'polyester-cotton', recommendedGsmRange: [180, 230], defaultGsm: 205, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Colorfast commercial wash finish, crisp chest logo field.' },
  { id: 'uf-exec-shirt', name: 'Executive Dress Shirt', categorySlug: 'uniform-wear', silhouette: 'uniform-shirt', defaultFabricId: 'lightweight-uniform', recommendedGsmRange: [130, 175], defaultGsm: 150, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Easy-care poplin weave, fused collar, mitered cuffs.' },
  { id: 'uf-medical-scrub', name: 'Medical Scrub Tunic', categorySlug: 'uniform-wear', silhouette: 'tee', defaultFabricId: 'lightweight-uniform', recommendedGsmRange: [145, 195], defaultGsm: 170, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Antimicrobial finish option, V-neck, dual lower patch pockets.' },
  { id: 'uf-scrub-pants', name: 'Medical Scrub Trousers', categorySlug: 'uniform-wear', silhouette: 'breeches', defaultFabricId: 'lightweight-uniform', recommendedGsmRange: [155, 200], defaultGsm: 175, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Drawcord comfort waist, cargo side pocket, tapered leg.' },
  { id: 'uf-hospitality-jacket', name: 'Hospitality Staff Jacket', categorySlug: 'uniform-wear', silhouette: 'jacket', defaultFabricId: 'polyester-cotton', recommendedGsmRange: [200, 260], defaultGsm: 230, defaultPatternId: 'solid', moq: '40 pcs / style', constructionNote: 'Structured shoulder, tailored stand collar, stain resist.' },
  { id: 'uf-school-sweatshirt', name: 'School Uniform Sweatshirt', categorySlug: 'uniform-wear', silhouette: 'sweatshirt', defaultFabricId: 'cotton-poly-blend', recommendedGsmRange: [260, 320], defaultGsm: 280, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Pill-resistant yarn, double-stitched crest embroidery ready.' },
  { id: 'uf-school-polo', name: 'School House Polo', categorySlug: 'uniform-wear', silhouette: 'polo', defaultFabricId: 'polyester-cotton', recommendedGsmRange: [175, 215], defaultGsm: 195, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Contrast house stripe collar, reinforced placket.' },
  { id: 'uf-chef-coat', name: 'Double-Breasted Chef Coat', categorySlug: 'uniform-wear', silhouette: 'uniform-shirt', defaultFabricId: 'poly-cotton-twill', recommendedGsmRange: [195, 245], defaultGsm: 220, defaultPatternId: 'solid', moq: '40 pcs / style', constructionNote: 'Breathable back vent, thermometer sleeve pocket.' },
  { id: 'uf-security-shirt', name: 'Security Tactical Shirt', categorySlug: 'uniform-wear', silhouette: 'uniform-shirt', defaultFabricId: 'poly-cotton-twill', recommendedGsmRange: [190, 240], defaultGsm: 215, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Epaulette shoulder tabs, twin pleated chest pockets.' },
  { id: 'uf-staff-track', name: 'Event Staff Track Jacket', categorySlug: 'uniform-wear', silhouette: 'tracksuit', defaultFabricId: 'polyester-interlock', recommendedGsmRange: [180, 230], defaultGsm: 205, defaultPatternId: 'solid', moq: '50 pcs / style', constructionNote: 'Clean back sponsor print zone, zip collar.' },

  // 08. Gym & Fitness Wear (14)
  { id: 'gf-perf-tee', name: 'Performance Gym T-Shirt', categorySlug: 'gym-fitness-wear', silhouette: 'tee', defaultFabricId: 'polyester-spandex', recommendedGsmRange: [140, 200], defaultGsm: 175, defaultPatternId: 'solid', defaultColors: { body: '#6E1E2A', sleeves: '#141414' }, moq: '50 pcs / style', constructionNote: 'Athletic taper, curved hem, moisture-wicking interlock.' },
  { id: 'gf-pump-cover', name: 'Oversized Pump Cover Tee', categorySlug: 'gym-fitness-wear', silhouette: 'tee', defaultFabricId: 'cotton-lycra', recommendedGsmRange: [220, 300], defaultGsm: 250, defaultPatternId: 'vintage-wash', defaultColors: { body: '#1C2B42' }, moq: '50 pcs / style', constructionNote: 'Dropped shoulder pump cover fit, stretch cotton-lycra.' },
  { id: 'gf-stringer', name: 'Bodybuilding Stringer Tank', categorySlug: 'gym-fitness-wear', silhouette: 'sports-bra', defaultFabricId: 'cotton-lycra', recommendedGsmRange: [150, 200], defaultGsm: 170, defaultPatternId: 'solid', defaultColors: { body: '#141414', piping: '#6E1E2A' }, moq: '50 pcs / style', constructionNote: 'Deep Y-back armhole cut, raw or bound contrast trim.' },
  { id: 'gf-seamless-leggings', name: 'High-Waist Seamless Leggings', categorySlug: 'gym-fitness-wear', silhouette: 'leggings', defaultFabricId: 'nylon-elastane-seamless', recommendedGsmRange: [240, 320], defaultGsm: 280, defaultPatternId: 'solid', defaultColors: { body: '#4B5A3E', waistband: '#141414' }, moq: '50 pcs / style', constructionNote: 'Squat-proof ribbed contour waistband, scrunch bum option.' },
  { id: 'gf-bike-shorts', name: 'Seamless Bike Shorts', categorySlug: 'gym-fitness-wear', silhouette: 'fight-shorts', defaultFabricId: 'nylon-elastane-seamless', recommendedGsmRange: [230, 300], defaultGsm: 260, defaultPatternId: 'solid', defaultColors: { body: '#4B5A3E', waistband: '#141414' }, moq: '50 pcs / style', constructionNote: 'High-rise 6" inseam contour knit, gusseted crotch.' },
  { id: 'gf-sports-bra', name: 'Contour Seamless Sports Bra', categorySlug: 'gym-fitness-wear', silhouette: 'sports-bra', defaultFabricId: 'nylon-elastane-seamless', recommendedGsmRange: [230, 300], defaultGsm: 260, defaultPatternId: 'solid', defaultColors: { body: '#6E1E2A', waistband: '#141414' }, moq: '50 pcs / style', constructionNote: 'Removable pad lining, ribbed underband stability.' },
  { id: 'gf-crop-top', name: 'Long-Sleeve Zip Crop Top', categorySlug: 'gym-fitness-wear', silhouette: 'rashguard', defaultFabricId: 'nylon-elastane-seamless', recommendedGsmRange: [220, 280], defaultGsm: 250, defaultPatternId: 'solid', defaultColors: { body: '#1C2B42' }, moq: '50 pcs / style', constructionNote: 'Thumbhole sleeves, sculpting waist compression.' },
  { id: 'gf-compression-top', name: 'Compression Base Layer', categorySlug: 'gym-fitness-wear', silhouette: 'rashguard', defaultFabricId: 'four-way-stretch', recommendedGsmRange: [190, 250], defaultGsm: 220, defaultPatternId: 'dot-matrix', defaultColors: { body: '#1D4ED8', sidePanels: '#141414' }, moq: '50 pcs / style', constructionNote: 'Second-skin 4-way stretch with micro-mesh underarm panels.' },
  { id: 'gf-2in1-shorts', name: '2-in-1 Running Shorts', categorySlug: 'gym-fitness-wear', silhouette: 'fight-shorts', defaultFabricId: 'four-way-stretch', recommendedGsmRange: [140, 200], defaultGsm: 165, defaultPatternId: 'solid', defaultColors: { body: '#1C2B42', sidePanels: '#1D4ED8' }, moq: '50 pcs / style', constructionNote: 'Woven outer shell + inner compression liner with phone pocket.' },
  { id: 'gf-gym-hoodie', name: 'Heavyweight Gym Hoodie', categorySlug: 'gym-fitness-wear', silhouette: 'hoodie', defaultFabricId: 'french-terry', recommendedGsmRange: [280, 360], defaultGsm: 330, defaultPatternId: 'solid', defaultColors: { body: '#1C2B42', collar: '#141414' }, moq: '40 pcs / style', constructionNote: 'Structured loopback terry, silicone chest branding ready.' },
  { id: 'gf-fleece-joggers', name: 'Tapered Fleece Joggers', categorySlug: 'gym-fitness-wear', silhouette: 'leggings', defaultFabricId: 'french-terry', recommendedGsmRange: [280, 340], defaultGsm: 310, defaultPatternId: 'solid', defaultColors: { body: '#7C8084', waistband: '#141414' }, moq: '50 pcs / style', constructionNote: 'Athletic articulated knee, zipped pockets, ribbed cuff.' },
  { id: 'gf-quarter-zip', name: 'Quarter-Zip Training Jacket', categorySlug: 'gym-fitness-wear', silhouette: 'tracksuit', defaultFabricId: 'polyester-spandex', recommendedGsmRange: [200, 260], defaultGsm: 230, defaultPatternId: 'chevron', defaultColors: { body: '#141414', sleeves: '#4B5A3E', piping: '#F6F6F3' }, moq: '50 pcs / style', constructionNote: 'Sleek warm-up fit, chin guard zip garage, raglan sleeves.' },
  { id: 'gf-mesh-tank', name: 'Micro-Mesh Training Tank', categorySlug: 'gym-fitness-wear', silhouette: 'tee', defaultFabricId: 'micro-mesh', recommendedGsmRange: [140, 175], defaultGsm: 155, defaultPatternId: 'dot-matrix', defaultColors: { body: '#1D4ED8' }, moq: '50 pcs / style', constructionNote: 'Ultra-breathable cardio knit, flatlock side seams.' },
  { id: 'gf-tracksuit-set', name: 'Full Fitness Tracksuit Top', categorySlug: 'gym-fitness-wear', silhouette: 'tracksuit', defaultFabricId: 'four-way-stretch', recommendedGsmRange: [220, 280], defaultGsm: 250, defaultPatternId: 'solid', defaultColors: { body: '#141414', sidePanels: '#6E1E2A' }, moq: '40 pcs / style', constructionNote: 'Matching jacket & tapered pant engineered in 4-way stretch.' },
];

export function buildDefaultPanelColors(body: string, accent: string, overrides?: Partial<PanelColors>): PanelColors {
  const isLight = (() => {
    const clean = body.replace('#', '');
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return r * 0.299 + g * 0.587 + b * 0.114 > 195;
  })();

  return {
    body,
    sleeves: body,
    collar: accent,
    cuffs: accent,
    waistband: accent,
    sidePanels: accent,
    piping: isLight ? '#141414' : '#F6F6F3',
    stitching: isLight ? '#333333' : '#DCDCDC',
    ...(overrides ?? {}),
  };
}

export function getPatternLabel(id: PatternStyleId): string {
  return STUDIO_PATTERNS.find((p) => p.id === id)?.name ?? 'Solid';
}
