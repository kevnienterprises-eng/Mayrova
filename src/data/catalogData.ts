import { ApparelCategory, CatalogProduct, CategorySlug, ContactConfig } from '../types/catalog';

export const BRAND_LOGO_PATH = '/assets/aistudio/WhatsApp_Image_2026-12-25_at_8.59.18_AM_6313a828.jpeg';

export const OFFICIAL_CONTACT = {
  company: 'MAYROVA INDUSTRIES',
  whatsappNumber: '+923079444770',
  whatsappDisplay: '+92 307 9444770',
  whatsappLink: 'https://wa.me/923079444770',
  emailAddress: 'mayrovaindustries@gmail.com',
  emailLink: 'mailto:mayrovaindustries@gmail.com',
  alibabaUrl: 'https://pk1576892273kheq.trustpass.alibaba.com/',
  location: 'Sialkot, Pakistan',
} as const;

export const DEFAULT_CONTACT_CONFIG: ContactConfig = {
  whatsappLink: OFFICIAL_CONTACT.whatsappLink,
  emailAddress: OFFICIAL_CONTACT.emailAddress,
  alibabaUrl: OFFICIAL_CONTACT.alibabaUrl,
  websiteUrl: '',
  phoneDisplay: OFFICIAL_CONTACT.whatsappDisplay,
};

export const TARGET_CUSTOMERS: string[] = [
  'International Clothing Brands',
  'Fashion Startups',
  'Apparel Wholesalers',
  'Retailers',
  'Sportswear Brands',
  'Equestrian Brands',
  'MMA & Combat Sports Brands',
  'Corporate Uniform Buyers',
  'Private Label Businesses',
];

export const CORE_SERVICES: { title: string; summary: string }[] = [
  {
    title: 'Private Label Manufacturing',
    summary: 'Complete unbranded garment production finished with custom neck labels, woven tags, care instructions, and packaging.',
  },
  {
    title: 'Custom Product Development',
    summary: 'Translating client tech packs, sketches, or reference garments into graded patterns and pre-production samples.',
  },
  {
    title: 'OEM & ODM Services',
    summary: 'Build directly from your original specifications or adapt our baseline silhouettes to your brand identity.',
  },
  {
    title: 'Fabric Selection',
    summary: 'Configurable cotton, fleece, pique, twill, canvas, and technical stretch fabrics matched to target weight and end use.',
  },
  {
    title: 'Worldwide Shipping',
    summary: 'International B2B dispatch options coordinated by destination country, order volume, and agreed shipping terms.',
  },
];

export const CUSTOMIZATION_SERVICES: { number: string; title: string; detail: string }[] = [
  { number: '01', title: 'Custom Designs', detail: 'Full silhouette, panel, seam, and colorway execution based on client briefs or tech packs.' },
  { number: '02', title: 'Custom Patterns', detail: 'Bespoke pattern drafting and size grading tailored to your target market fit standards.' },
  { number: '03', title: 'Fabric Selection', detail: 'Sourcing and matching knit, woven, fleece, canvas, mesh, and compression textiles.' },
  { number: '04', title: 'GSM Selection', detail: 'Fabric weight configured per garment requirement [Specified per client order].' },
  { number: '05', title: 'Custom Colors', detail: 'Original color dyeing, Pantone reference matching, and contrast panel combinations.' },
  { number: '06', title: 'Custom Size Charts', detail: 'Custom regional sizing blocks across youth, women, men, and unisex ranges.' },
  { number: '07', title: 'Logo Printing', detail: 'Sublimation, screen printing, and DTF applications tailored to fabric construction.' },
  { number: '08', title: 'Embroidery', detail: 'Flat, 3D puff, tonal, and patch embroidery for chests, sleeves, collars, and hems.' },
  { number: '09', title: 'Silicone Printing', detail: 'Raised matte, gloss, and high-density silicone graphics plus equestrian grip patterns.' },
  { number: '10', title: 'Heat Transfer', detail: 'Precision heat-applied badges, numbers, neck tags, and reflective safety trims.' },
  { number: '11', title: 'Woven Labels', detail: 'Damask and satin woven brand labels sewn inside collars, waistbands, or hems.' },
  { number: '12', title: 'Neck Labels', detail: 'Tagless heat-transfer or woven main neck branding with custom typography.' },
  { number: '13', title: 'Care Labels', detail: 'Printed or woven fabric composition, wash care, and origin labels per region.' },
  { number: '14', title: 'Custom Packaging', detail: 'Individual polybags, frosted zip bags, branded tissue, belly bands, and hang tags.' },
  { number: '15', title: 'Private Label Manufacturing', detail: 'End-to-end confidential brand presentation ready for wholesale or retail fulfillment.' },
];

export interface ManufacturingStage {
  number: string;
  key: string;
  shortLabel: string;
  title: string;
  detail: string;
  bullets: string[];
  highlight?: string;
}

export const MANUFACTURING_STAGES: ManufacturingStage[] = [
  {
    number: '01',
    key: 'development',
    shortLabel: 'Product Development',
    title: 'Product Development & Design',
    detail: 'Structured alignment on design intent, technical specifications, and pre-production sampling.',
    bullets: [
      'Customer requirements',
      'Design consultation',
      'Product specifications',
      'Technical development',
      'Sample development',
    ],
  },
  {
    number: '02',
    key: 'fabric',
    shortLabel: 'Fabric Sourcing',
    title: 'Fabric Sourcing & Inspection',
    detail: 'Material sourcing paired with incoming quality, GSM weight, shade, and texture verification.',
    bullets: [
      'Fabric selection',
      'Material sourcing',
      'Fabric quality inspection',
      'GSM verification',
      'Color and texture checking',
    ],
  },
  {
    number: '03',
    key: 'pattern',
    shortLabel: 'Pattern Making',
    title: 'Pattern Making & Size Development',
    detail: 'Accurate pattern drafting, grading, and fit validation prior to bulk preparation.',
    bullets: [
      'Pattern development',
      'Size chart preparation',
      'Measurements',
      'Fit development',
      'Pattern approval',
    ],
  },
  {
    number: '04',
    key: 'spreading',
    shortLabel: 'Fabric Spreading',
    title: 'Fabric Spreading & Preparation',
    detail: 'Controlled fabric laying, grain alignment, and multi-layer preparation ahead of cutting.',
    bullets: [
      'Fabric spreading',
      'Fabric alignment',
      'Layer preparation',
      'Cutting preparation',
    ],
  },
  {
    number: '05',
    key: 'cutting',
    shortLabel: 'Fabric Cutting',
    title: 'Fabric Cutting',
    detail: 'Precision panel cutting, clean separation, and piece-level inspection before decoration.',
    bullets: [
      'Fabric marking',
      'Pattern placement',
      'Precision cutting',
      'Panel separation',
      'Cutting inspection',
    ],
  },
  {
    number: '06',
    key: 'decoration',
    shortLabel: 'Printing & Embroidery',
    title: 'Printing & Embroidery',
    detail: 'Completed immediately after fabric cutting and before garment assembly whenever construction requires panel-level branding.',
    bullets: [
      'Screen Printing',
      'Digital Printing',
      'DTF Printing',
      'Sublimation Printing',
      'Heat Transfer',
      'Embroidery',
      'Custom Logo Application',
      'Silicone Printing',
    ],
    highlight: 'Completed on garment panels prior to stitching',
  },
  {
    number: '07',
    key: 'sewing',
    shortLabel: 'Stitching',
    title: 'Stitching & Garment Assembly',
    detail: 'Full panel joining and specialized seam construction tailored to garment category and durability.',
    bullets: [
      'Panel joining',
      'Sewing operations',
      'Overlock Stitching',
      'Flatlock Stitching',
      'Coverstitch',
      'Seam construction',
      'Garment assembly',
    ],
  },
  {
    number: '08',
    key: 'qc',
    shortLabel: 'Finishing & QC',
    title: 'Finishing & Quality Control',
    detail: 'Thread trimming, finishing, measurement tolerances, seam checks, and branding verification.',
    bullets: [
      'Thread trimming',
      'Final finishing',
      'Measurement inspection',
      'Stitching inspection',
      'Print and embroidery inspection',
      'Final quality checking',
    ],
  },
  {
    number: '09',
    key: 'dispatch',
    shortLabel: 'Packaging & Dispatch',
    title: 'Packaging & Dispatch',
    detail: 'Folding, private label branding, protective packing, carton organization, and export dispatch.',
    bullets: [
      'Folding',
      'Branding and labeling',
      'Individual packaging',
      'Carton packing',
      'Shipping preparation',
      'Dispatch',
    ],
  },
];

export const SHIPPING_SOLUTIONS: { title: string; detail: string }[] = [
  {
    title: 'Worldwide Shipping',
    detail: 'Global air freight, sea freight, and express courier dispatch arranged according to shipment weight and schedule.',
  },
  {
    title: 'DDP Shipping Availability',
    detail: 'Delivered Duty Paid (DDP) options are available on eligible routes depending on destination country and order volume.',
  },
  {
    title: 'International B2B Supply',
    detail: 'Export-ready bulk cartons prepared for international clothing brands, distributors, wholesalers, and teamwear buyers.',
  },
  {
    title: 'Custom Order Fulfillment',
    detail: 'Structured packing lists organized by style, colorway, and size ratio for straightforward warehouse receiving.',
  },
  {
    title: 'Private Label Packaging',
    detail: 'Branded inner bags, hang tags, barcode stickers, and master carton markings configured to client instructions.',
  },
];

function makeProduct(
  slug: CategorySlug,
  categoryName: string,
  prefix: string,
  index: number,
  name: string,
  shortDescription: string,
  garmentType: CatalogProduct['garmentType'],
  fabricOptions: string,
  swatches: { name: string; hex: string }[],
  featured = false,
): CatalogProduct {
  const code = `${prefix}-${String(index).padStart(2, '0')}`;
  return {
    id: `${slug}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`,
    code,
    name,
    categorySlug: slug,
    categoryName,
    shortDescription,
    fabricOptions,
    gsmOptions: 'Based on selected fabric [Editable placeholder]',
    fitOptions: 'Custom / Regular / Tailored / Oversized per tech pack',
    printingEmbroidery: 'Screen Print · Sublimation · Embroidery · Silicone Print · Heat Transfer',
    customLogoOptions: 'Custom logo placement (chest, back, sleeve, hem, waistband)',
    sizeCustomization: 'Custom regional size charts (Youth / Men / Women / Unisex)',
    colorCustomization: 'Original natural garment colors & Pantone-matched panels',
    privateLabelOptions: 'Woven labels · Neck labels · Care labels · Hang tags · Custom packaging',
    garmentType,
    featured,
    swatches,
  };
}

const SPORTS_SWATCHES = [
  { name: 'Crimson Red', hex: '#B31B2C' },
  { name: 'Royal Cobalt', hex: '#1E4DB7' },
  { name: 'Forest Green', hex: '#1E5631' },
  { name: 'Obsidian Black', hex: '#171717' },
  { name: 'Signal White', hex: '#F4F4F2' },
];

const STREET_SWATCHES = [
  { name: 'Deep Navy', hex: '#1E2D45' },
  { name: 'Slate Grey', hex: '#5C646B' },
  { name: 'Washed Charcoal', hex: '#2F2F30' },
  { name: 'Warm Sand', hex: '#C6B79F' },
  { name: 'Burgundy Wine', hex: '#5C1E28' },
];

const CASUAL_SWATCHES = [
  { name: 'Sage Olive', hex: '#7D875E' },
  { name: 'Sand Beige', hex: '#D4BE9E' },
  { name: 'Heather Stone', hex: '#B5B2AB' },
  { name: 'Slate Blue', hex: '#4B6478' },
  { name: 'Pure Ivory', hex: '#F3EFE6' },
];

const EQUESTRIAN_SWATCHES = [
  { name: 'Forest Emerald', hex: '#1A4D36' },
  { name: 'Competition White', hex: '#F8F8F5' },
  { name: 'Midnight Navy', hex: '#182436' },
  { name: 'Saddle Taupe', hex: '#8A7662' },
  { name: 'Claret Maroon', hex: '#591F27' },
];

const WORK_SWATCHES = [
  { name: 'Safety Burnt Orange', hex: '#D95D24' },
  { name: 'Petrol Slate', hex: '#2C4249' },
  { name: 'Industrial Charcoal', hex: '#383A3D' },
  { name: 'Hi-Vis Amber', hex: '#E09F1F' },
  { name: 'Utility Khaki', hex: '#7C7259' },
];

const MMA_SWATCHES = [
  { name: 'Electric Cobalt', hex: '#1C4BD6' },
  { name: 'Burgundy Crimson', hex: '#8C1D2C' },
  { name: 'Graphite Black', hex: '#161618' },
  { name: 'Emerald Combat', hex: '#1B5E4A' },
  { name: 'Ivory Pearl', hex: '#EAE7DF' },
];

const UNIFORM_SWATCHES = [
  { name: 'Executive Navy', hex: '#1B2A41' },
  { name: 'Hospitality Burgundy', hex: '#68212C' },
  { name: 'Medical Slate Blue', hex: '#3B6E8C' },
  { name: 'Tailored Charcoal', hex: '#33363A' },
  { name: 'Crisp Chalk White', hex: '#F4F3EF' },
];

const GYM_SWATCHES = [
  { name: 'Olive Green', hex: '#4B5A3E' },
  { name: 'Deep Burgundy', hex: '#6E1E2A' },
  { name: 'Performance Navy', hex: '#1C2B42' },
  { name: 'Electric Blue', hex: '#1D4ED8' },
  { name: 'Obsidian Black', hex: '#141414' },
];

export const CATEGORIES: ApparelCategory[] = [
  {
    slug: 'sportswear',
    number: '01',
    name: 'Sportswear',
    catalogTitle: 'Mayrova Industries — Sportswear Catalog',
    tagline: 'Athletic teamwear, training apparel & technical performance silhouettes.',
    description:
      'Custom sportswear manufacturing built around breathable knit structures, reinforced seam construction, vivid sublimation printing, and club-level private labeling.',
    editorialNote: 'Featured colorway: Crimson red performance jersey & tracksuit with white piping.',
    imageUrl: '/src/assets/images/sportswear_crimson_tracksuit_1798218037078.jpg',
    imageAlt: 'Black and white athlete wearing an original crimson red tracksuit and football jersey',
    primaryColorLabel: 'Crimson Red',
    accentHex: '#B31B2C',
    swatches: SPORTS_SWATCHES,
    products: [
      makeProduct('sportswear', 'Sportswear', 'SP', 1, 'Football Jerseys', 'Custom cut-and-sew or sublimated match jerseys with breathable mesh paneling.', 'jersey', 'Polyester Interlock / Micro Mesh (available options)', SPORTS_SWATCHES, true),
      makeProduct('sportswear', 'Sportswear', 'SP', 2, 'Basketball Jerseys', 'Sleeveless athletic jerseys with reinforced armhole binding and custom number placement.', 'jersey', 'Polyester Mesh / Dazzle Knit (available options)', SPORTS_SWATCHES),
      makeProduct('sportswear', 'Sportswear', 'SP', 3, 'Sports Uniforms', 'Matched tops and bottoms tailored for clubs, academies, and competitive leagues.', 'set', 'Performance Polyester / Breathable Knit (available options)', SPORTS_SWATCHES),
      makeProduct('sportswear', 'Sportswear', 'SP', 4, 'Tracksuits', 'Full-zip training jackets and tapered trousers with contrast piping and rib trims.', 'tracksuit', 'Polyester Tricot / Double Knit / Scuba (available options)', SPORTS_SWATCHES, true),
      makeProduct('sportswear', 'Sportswear', 'SP', 5, 'Training Suits', 'Warm-up suits engineered for team travel, sideline wear, and conditioning sessions.', 'tracksuit', 'Stretch Woven / Interlock Blend (available options)', SPORTS_SWATCHES),
      makeProduct('sportswear', 'Sportswear', 'SP', 6, 'Gym Wear', 'Training staples combining soft-hand stretch textiles with athletic seam placement.', 'tee', 'Cotton-Elastane / Polyester Blend (available options)', SPORTS_SWATCHES),
      makeProduct('sportswear', 'Sportswear', 'SP', 7, 'Sports Shorts', 'Lightweight woven or knit athletic shorts with elasticated waistbands and side slits.', 'shorts', 'Micro Polyester / French Terry / Mesh (available options)', SPORTS_SWATCHES),
      makeProduct('sportswear', 'Sportswear', 'SP', 8, 'Sports Leggings', 'Full-length and cropped high-rise tights constructed with flatlock seam durability.', 'leggings', 'Nylon-Spandex / Polyester-Elastane (available options)', SPORTS_SWATCHES),
      makeProduct('sportswear', 'Sportswear', 'SP', 9, 'Sports Bras', 'Supportive activewear tops featuring lined front panels and clean elastic bands.', 'bra', 'Nylon-Elastane / Interlock Stretch (available options)', SPORTS_SWATCHES),
      makeProduct('sportswear', 'Sportswear', 'SP', 10, 'Tank Tops', 'Racerback and relaxed athletic tanks prepared for screen print or tonal embroidery.', 'tank', 'Cotton Jersey / Moisture-Wicking Knit (available options)', SPORTS_SWATCHES),
      makeProduct('sportswear', 'Sportswear', 'SP', 11, 'Performance T-Shirts', 'Technical crewnecks with breathable shoulder seams and heat-transfer neck labeling.', 'tee', 'Micro Mesh / Birdseye / Interlock (available options)', SPORTS_SWATCHES),
      makeProduct('sportswear', 'Sportswear', 'SP', 12, 'Compression Wear', 'Close-fit base tops and bottoms engineered with four-way stretch recovery.', 'rashguard', 'Polyester-Spandex Compression Knit (available options)', SPORTS_SWATCHES),
      makeProduct('sportswear', 'Sportswear', 'SP', 13, 'Running Apparel', 'Minimalist lightweight tops, singlets, and split shorts with reflective trim options.', 'tee', 'Ultralight Woven / Breathable Mesh (available options)', SPORTS_SWATCHES),
      makeProduct('sportswear', 'Sportswear', 'SP', 14, 'Teamwear', 'Coordinated multi-piece kit programs matched by custom club color standards.', 'set', 'Multi-fabric program (available options)', SPORTS_SWATCHES),
    ],
  },
  {
    slug: 'streetwear',
    number: '02',
    name: 'Streetwear',
    catalogTitle: 'Mayrova Industries — Streetwear Catalog',
    tagline: 'Heavyweight silhouettes, boxy cuts, fleece programs & graphic execution.',
    description:
      'Contemporary urban apparel developed with dropped shoulders, custom fleece weights, double-lined hoods, cargo pocket geometry, and private label finishes.',
    editorialNote: 'Featured colorway: Deep navy heavyweight oversized hoodie & slate grey cargo joggers.',
    imageUrl: '/src/assets/images/streetwear_navy_hoodie_1798218037105.jpg',
    imageAlt: 'Black and white model wearing an original deep navy blue oversized hoodie and slate grey cargo joggers',
    primaryColorLabel: 'Deep Navy',
    accentHex: '#1E2D45',
    swatches: STREET_SWATCHES,
    products: [
      makeProduct('streetwear', 'Streetwear', 'ST', 1, 'Oversized T-Shirts', 'Dropped-shoulder boxy tees with thick ribbed collar bands and clean blind hems.', 'tee', 'Combed Cotton Jersey (available options)', STREET_SWATCHES, true),
      makeProduct('streetwear', 'Streetwear', 'ST', 2, 'Graphic T-Shirts', 'Print-ready cotton canvases suitable for screen print, puff ink, or vintage washes.', 'tee', 'Cotton / Ring-Spun Jersey (available options)', STREET_SWATCHES),
      makeProduct('streetwear', 'Streetwear', 'ST', 3, 'Heavyweight T-Shirts', 'Structured jersey tees offering crisp drape and durable collar recovery.', 'tee', 'Heavyweight Cotton Jersey (available options)', STREET_SWATCHES),
      makeProduct('streetwear', 'Streetwear', 'ST', 4, 'Hoodies', 'Custom oversized or regular hoodies with double-lined hoods and kangaroo pockets.', 'hoodie', 'Cotton / Cotton Blend Fleece or French Terry (available options)', STREET_SWATCHES, true),
      makeProduct('streetwear', 'Streetwear', 'ST', 5, 'Zip-Up Hoodies', 'Full-zip fleece jackets with custom metal or molded zippers and tonal rib cuffs.', 'zip-hoodie', 'Brushed Fleece / French Terry (available options)', STREET_SWATCHES),
      makeProduct('streetwear', 'Streetwear', 'ST', 6, 'Sweatshirts', 'Crewneck pullovers designed with crisp coverstitch seams and custom chest branding.', 'sweatshirt', 'Cotton Fleece / Loopback Terry (available options)', STREET_SWATCHES),
      makeProduct('streetwear', 'Streetwear', 'ST', 7, 'Cargo Pants', 'Multi-pocket utility trousers with gusseted pockets, articulated knees, and ankle toggles.', 'pants', 'Cotton Twill / Ripstop / Heavy Canvas (available options)', STREET_SWATCHES, true),
      makeProduct('streetwear', 'Streetwear', 'ST', 8, 'Joggers', 'Relaxed or tapered fleece bottoms finished with elasticated waistbands and metal-tipped cords.', 'pants', 'Cotton Fleece / French Terry / Nylon Blend (available options)', STREET_SWATCHES),
      makeProduct('streetwear', 'Streetwear', 'ST', 9, 'Varsity Jackets', 'Structured bomber silhouettes ready for chenille patches, leather sleeves, and striped ribs.', 'jacket', 'Wool Blend / Fleece / Satin / Faux Leather (available options)', STREET_SWATCHES),
      makeProduct('streetwear', 'Streetwear', 'ST', 10, 'Streetwear Sets', 'Coordinated hoodie, tee, and bottom sets dyed in matched batch colorways.', 'set', 'French Terry / Fleece / Heavy Jersey (available options)', STREET_SWATCHES),
      makeProduct('streetwear', 'Streetwear', 'ST', 11, 'Long Sleeve Shirts', 'Extended-sleeve jerseys with cuffed wrists and custom sleeve print areas.', 'shirt', 'Cotton / Heavy Jersey (available options)', STREET_SWATCHES),
      makeProduct('streetwear', 'Streetwear', 'ST', 12, 'Custom Streetwear Collections', 'End-to-end seasonal capsules built from client moodboards and tech packs.', 'set', 'Custom fabric selection (available options)', STREET_SWATCHES),
    ],
  },
  {
    slug: 'casual-wear',
    number: '03',
    name: 'Casual Wear',
    catalogTitle: 'Mayrova Industries — Casual Wear Catalog',
    tagline: 'Minimal everyday essentials shaped by natural hand-feel & clean tailoring.',
    description:
      'Refined wardrobe staples for men and women—from breathable cotton pique polos and shirting to relaxed trousers, outerwear, and tonal matching sets.',
    editorialNote: 'Featured colorway: Sage olive cotton pique polo shirt with sand beige tailored trousers.',
    imageUrl: '/src/assets/images/casualwear_olive_polo_1798218038463.jpg',
    imageAlt: 'Black and white model wearing an original sage olive green cotton pique polo shirt and sand beige trousers',
    primaryColorLabel: 'Sage Olive',
    accentHex: '#7D875E',
    swatches: CASUAL_SWATCHES,
    products: [
      makeProduct('casual-wear', 'Casual Wear', 'CW', 1, 'Cotton T-Shirts', 'Everyday crew and V-neck tees balanced for comfort, softness, and wash stability.', 'tee', '100% Cotton / Cotton Blend (available options)', CASUAL_SWATCHES),
      makeProduct('casual-wear', 'Casual Wear', 'CW', 2, 'Polo Shirts', 'Classic knitted pique polos with structured collar bands and custom button plackets.', 'polo', 'Cotton Pique / Jersey / Performance Blend (available options)', CASUAL_SWATCHES, true),
      makeProduct('casual-wear', 'Casual Wear', 'CW', 3, 'Casual Shirts', 'Relaxed button-down woven shirts tailored in oxford, poplin, or brushed twill.', 'shirt', 'Cotton Oxford / Poplin / Linen Blend (available options)', CASUAL_SWATCHES),
      makeProduct('casual-wear', 'Casual Wear', 'CW', 4, 'Sweatshirts', 'Refined pullover crewnecks designed with minimal tonal stitching and clean ribs.', 'sweatshirt', 'French Terry / Brushed Cotton Blend (available options)', CASUAL_SWATCHES),
      makeProduct('casual-wear', 'Casual Wear', 'CW', 5, 'Casual Hoodies', 'Everyday pullover hoods tuned for clean drape and unobtrusive private labeling.', 'hoodie', 'Cotton / Cotton-Poly Fleece (available options)', CASUAL_SWATCHES),
      makeProduct('casual-wear', 'Casual Wear', 'CW', 6, 'Shorts', 'Tailored chino, linen-blend, and jersey lounge shorts across seasonal lengths.', 'shorts', 'Cotton Twill / French Terry / Jersey (available options)', CASUAL_SWATCHES),
      makeProduct('casual-wear', 'Casual Wear', 'CW', 7, 'Casual Pants', 'Clean-front chinos and relaxed straight trousers with refined waistband tailoring.', 'pants', 'Cotton Twill / Stretch Gabardine (available options)', CASUAL_SWATCHES, true),
      makeProduct('casual-wear', 'Casual Wear', 'CW', 8, 'Joggers', 'Streamlined knit joggers suited for travel, lounge, and everyday layering.', 'pants', 'French Terry / Interlock / Cotton Blend (available options)', CASUAL_SWATCHES),
      makeProduct('casual-wear', 'Casual Wear', 'CW', 9, 'Lightweight Jackets', 'Unlined coach, windbreaker, and overshirt silhouettes for transitional layering.', 'jacket', 'Cotton Twill / Nylon / Water-Repellent Shell (available options)', CASUAL_SWATCHES),
      makeProduct('casual-wear', 'Casual Wear', 'CW', 10, "Women's Casual Wear", 'Coordinated tops, relaxed knitwear, and tailored bottoms graded for women’s fits.', 'set', 'Cotton / Modal Blend / Terry (available options)', CASUAL_SWATCHES),
      makeProduct('casual-wear', 'Casual Wear', 'CW', 11, "Men's Casual Wear", 'Essential shirting, polos, fleece, and everyday bottoms for men’s collections.', 'set', 'Cotton / Pique / Twill (available options)', CASUAL_SWATCHES),
      makeProduct('casual-wear', 'Casual Wear', 'CW', 12, 'Matching Sets', 'Two-piece coordinated casual sets matched across fabric lot and garment dye.', 'set', 'French Terry / Rib Knit / Woven Blend (available options)', CASUAL_SWATCHES),
    ],
  },
  {
    slug: 'equestrian-wear',
    number: '04',
    name: 'Equestrian Wear',
    catalogTitle: 'Mayrova Industries — Equestrian Wear Catalog',
    tagline: 'Technical riding apparel, silicone grip breeches & competition tailoring.',
    description:
      'Specialized equestrian silhouettes balancing rider mobility, breathable competition shirting, precision knee or full-seat grip detailing, and refined saddle styling.',
    editorialNote: 'Featured colorway: Ivory white competition show shirt & forest emerald green riding breeches.',
    imageUrl: '/src/assets/images/equestrian_forest_breeches_1798218038088.jpg',
    imageAlt: 'Black and white equestrian rider and horse wearing an original white show shirt and deep forest green riding breeches',
    primaryColorLabel: 'Forest Emerald',
    accentHex: '#1A4D36',
    swatches: EQUESTRIAN_SWATCHES,
    products: [
      makeProduct('equestrian-wear', 'Equestrian Wear', 'EQ', 1, 'Riding Breeches', 'Structured riding breeches with custom knee-patch or full-seat silicone grip patterns.', 'breeches', 'Four-Way Stretch Woven / Technical Nylon Blend (available options)', EQUESTRIAN_SWATCHES, true),
      makeProduct('equestrian-wear', 'Equestrian Wear', 'EQ', 2, 'Riding Leggings', 'Pull-on schooling tights featuring wide supportive waistbands and phone pockets.', 'leggings', 'Nylon-Elastane / Brushed Winter Option (available options)', EQUESTRIAN_SWATCHES),
      makeProduct('equestrian-wear', 'Equestrian Wear', 'EQ', 3, 'Equestrian Riding Tights', 'Engineered compression tights offering saddle stability and clean seam lines.', 'leggings', 'Stretch Technical Knit (available options)', EQUESTRIAN_SWATCHES),
      makeProduct('equestrian-wear', 'Equestrian Wear', 'EQ', 4, 'Competition Shirts', 'Tailored show tops with crisp stand collars, concealed plackets, and breathable panels.', 'shirt', 'Moisture-Wicking Stretch Jersey / Mesh Panels (available options)', EQUESTRIAN_SWATCHES, true),
      makeProduct('equestrian-wear', 'Equestrian Wear', 'EQ', 5, 'Show Shirts', 'Elegant long- and short-sleeve arena shirts finished with refined cuff detailing.', 'shirt', 'Technical Pique / Stretch Woven (available options)', EQUESTRIAN_SWATCHES),
      makeProduct('equestrian-wear', 'Equestrian Wear', 'EQ', 6, 'Equestrian Jackets', 'Show coats and stable outerwear crafted with articulated sleeves for rider posture.', 'jacket', 'Stretch Softshell / Technical Woven (available options)', EQUESTRIAN_SWATCHES),
      makeProduct('equestrian-wear', 'Equestrian Wear', 'EQ', 7, 'Riding Tops', 'Half-zip training pullovers and seasonal layering tops for daily yard work.', 'shirt', 'Brushed Stretch Jersey / Technical Knit (available options)', EQUESTRIAN_SWATCHES),
      makeProduct('equestrian-wear', 'Equestrian Wear', 'EQ', 8, 'Technical Riding Apparel', 'Performance garments combining weather protection, stretch recovery, and durability.', 'jacket', 'Multi-layer Technical Fabrics (available options)', EQUESTRIAN_SWATCHES),
      makeProduct('equestrian-wear', 'Equestrian Wear', 'EQ', 9, 'Equestrian Base Layers', 'Close-fit quarter-zip base layers with smooth underarm gussets and tonal logos.', 'rashguard', 'Polyester-Spandex Smooth Knit (available options)', EQUESTRIAN_SWATCHES),
      makeProduct('equestrian-wear', 'Equestrian Wear', 'EQ', 10, 'Custom Riding Collections', 'Complete seasonal equestrian lines developed exclusively for brand partners.', 'set', 'Custom fabric selection (available options)', EQUESTRIAN_SWATCHES),
    ],
  },
  {
    slug: 'workwear',
    number: '05',
    name: 'Workwear',
    catalogTitle: 'Mayrova Industries — Workwear Catalog',
    tagline: 'Heavy-duty industrial apparel, reinforced utility pockets & reflective construction.',
    description:
      'Durable B2B workwear built for trades, logistics, warehousing, and industrial teams—combining bar-tack stress reinforcement, snap closures, and visible safety strips.',
    editorialNote: 'Featured colorway: Burnt orange & charcoal work jacket with silver reflective tape.',
    imageUrl: '/src/assets/images/workwear_amber_jacket_1798218040701.jpg',
    imageAlt: 'Black and white industrial worker wearing an original burnt orange and charcoal workwear jacket with silver reflective strips',
    primaryColorLabel: 'Burnt Orange',
    accentHex: '#D95D24',
    swatches: WORK_SWATCHES,
    products: [
      makeProduct('workwear', 'Workwear', 'WW', 1, 'Work Jackets', 'Heavy-duty utility jackets with storm plackets, chest pockets, and reflective strip layouts.', 'jacket', 'Cotton Twill / Poly-Cotton Canvas / Ripstop (available options)', WORK_SWATCHES, true),
      makeProduct('workwear', 'Workwear', 'WW', 2, 'Work Trousers', 'Triple-stitched trade trousers with reinforced pocket bags and knee-pad pocket options.', 'pants', 'Poly-Cotton Twill / Heavy Canvas (available options)', WORK_SWATCHES, true),
      makeProduct('workwear', 'Workwear', 'WW', 3, 'Industrial Uniforms', 'Matched shirt-and-trouser work programs standardized for team branding.', 'uniform', 'Poly-Cotton Blend / Drill Fabric (available options)', WORK_SWATCHES),
      makeProduct('workwear', 'Workwear', 'WW', 4, 'Coveralls', 'One-piece protective garments with action-back pleats and concealed front zippers.', 'coverall', 'Cotton Drill / Poly-Cotton Twill (available options)', WORK_SWATCHES),
      makeProduct('workwear', 'Workwear', 'WW', 5, 'Safety Vests', 'High-visibility utility vests featuring segmented or sewn reflective tape strips.', 'vest', 'Polyester Mesh / Solid Warp Knit (available options)', WORK_SWATCHES),
      makeProduct('workwear', 'Workwear', 'WW', 6, 'Cargo Work Pants', 'Multi-compartment cargo pants with bellows pockets and bar-tack reinforcement.', 'pants', 'Ripstop / Heavy Twill / Stretch Canvas (available options)', WORK_SWATCHES),
      makeProduct('workwear', 'Workwear', 'WW', 7, 'Corporate Workwear', 'Clean-lined operational shirts and outerwear bridging industrial function and brand image.', 'uniform', 'Poly-Cotton Twill / Oxford Blend (available options)', WORK_SWATCHES),
      makeProduct('workwear', 'Workwear', 'WW', 8, 'Industrial Shirts', 'Button-front short- and long-sleeve shirts with buttoned utility chest pockets.', 'shirt', 'Cotton / Poly-Cotton Work Shirting (available options)', WORK_SWATCHES),
      makeProduct('workwear', 'Workwear', 'WW', 9, 'Custom Workwear Sets', 'Tailored industrial uniform bundles matching department colors and embroidered crests.', 'set', 'Custom fabric selection (available options)', WORK_SWATCHES),
    ],
  },
  {
    slug: 'mma-wear',
    number: '06',
    name: 'MMA Wear',
    catalogTitle: 'Mayrova Industries — MMA Wear Catalog',
    tagline: 'Combat sports rash guards, grappling shorts & reinforced BJJ uniforms.',
    description:
      'High-mobility fightwear manufactured with four-way stretch compression knits, anti-chafing flatlock seams, reinforced side slits, and crisp sublimation artwork.',
    editorialNote: 'Featured colorway: Electric cobalt compression rash guard & burgundy fight shorts.',
    imageUrl: '/src/assets/images/mma_cobalt_rashguard_1798218037743.jpg',
    imageAlt: 'Black and white fighter in a gym cage wearing an original cobalt blue compression rash guard and burgundy fight shorts',
    primaryColorLabel: 'Electric Cobalt',
    accentHex: '#1C4BD6',
    swatches: MMA_SWATCHES,
    products: [
      makeProduct('mma-wear', 'MMA Wear', 'MM', 1, 'MMA Rash Guards', 'Short- and long-sleeve compression rash guards built for full sublimation graphics.', 'rashguard', 'Polyester-Spandex Four-Way Stretch (available options)', MMA_SWATCHES, true),
      makeProduct('mma-wear', 'MMA Wear', 'MM', 2, 'Fight Shorts', 'High-mobility combat shorts with reinforced side slits, hook-and-loop closure, and stretch gussets.', 'shorts', 'Micro Stretch Polyester / Ripstop Panel (available options)', MMA_SWATCHES, true),
      makeProduct('mma-wear', 'MMA Wear', 'MM', 3, 'Compression Shirts', 'Form-fitting training tops engineered with flatlock seams and breathable panel zones.', 'rashguard', 'Polyester-Elastane Compression Knit (available options)', MMA_SWATCHES),
      makeProduct('mma-wear', 'MMA Wear', 'MM', 4, 'Grappling Shorts', 'No-gi shorts free of external hardware, designed for mat durability and motion.', 'shorts', 'Four-Way Stretch Woven / Micro Polyester (available options)', MMA_SWATCHES),
      makeProduct('mma-wear', 'MMA Wear', 'MM', 5, 'BJJ Uniforms', 'Structured jiu-jitsu gis featuring reinforced lapels, cuffs, and contrast seam stitching.', 'kimono', 'Cotton Pearl Weave / Gold Weave / Ripstop Pants (available options)', MMA_SWATCHES),
      makeProduct('mma-wear', 'MMA Wear', 'MM', 6, 'Training Wear', 'Warm-up tees, hoodies, and joggers tailored for fight camps and combat academies.', 'tracksuit', 'Cotton Blend / Performance Knit (available options)', MMA_SWATCHES),
      makeProduct('mma-wear', 'MMA Wear', 'MM', 7, 'Combat Sports Apparel', 'Specialized coaching and athlete apparel covering gym kits and corner gear.', 'set', 'Multi-fabric program (available options)', MMA_SWATCHES),
      makeProduct('mma-wear', 'MMA Wear', 'MM', 8, 'Custom Fightwear Sets', 'Matched rash guard, short, and spat bundles featuring cohesive club identity.', 'set', 'Custom fabric selection (available options)', MMA_SWATCHES),
    ],
  },
  {
    slug: 'uniform-wear',
    number: '07',
    name: 'Uniform Wear',
    catalogTitle: 'Mayrova Industries — Uniform Wear Catalog',
    tagline: 'Consistent corporate, hospitality, medical, school & institutional uniform programs.',
    description:
      'Repeatable uniform programs engineered for visual consistency across teams—covering tailored suiting separates, hospitality attire, medical scrubs, and embroidered staff polos.',
    editorialNote: 'Bespoke textile swatch & tailored garment plate (studio photography pending supply).',
    imageUrl: null,
    imageAlt: 'Architectural textile swatch and tailored uniform silhouette plate for corporate, hospitality, and medical wear',
    primaryColorLabel: 'Executive Navy',
    accentHex: '#1B2A41',
    swatches: UNIFORM_SWATCHES,
    products: [
      makeProduct('uniform-wear', 'Uniform Wear', 'UN', 1, 'Corporate Uniforms', 'Tailored shirts, blazers, vests, and trousers aligned to corporate brand colors.', 'uniform', 'Poly-Cotton / Wool Blend / Stretch Twill (available options)', UNIFORM_SWATCHES, true),
      makeProduct('uniform-wear', 'Uniform Wear', 'UN', 2, 'School Uniforms', 'Durable knit polos, blazers, skirts, and trousers graded across youth and senior sizes.', 'uniform', 'Cotton / Poly-Cotton / Serge Twill (available options)', UNIFORM_SWATCHES),
      makeProduct('uniform-wear', 'Uniform Wear', 'UN', 3, 'Hospitality Uniforms', 'Front-of-house shirting, waistcoats, aprons, and service jackets for hotels and venues.', 'uniform', 'Poly-Cotton Twill / Poplin / Stain-Resistant Options (available options)', UNIFORM_SWATCHES, true),
      makeProduct('uniform-wear', 'Uniform Wear', 'UN', 4, 'Restaurant Uniforms', 'Kitchen coats, server shirts, and utility aprons designed for comfort during long shifts.', 'uniform', 'Cotton / Poly-Cotton Twill (available options)', UNIFORM_SWATCHES),
      makeProduct('uniform-wear', 'Uniform Wear', 'UN', 5, 'Staff Polo Shirts', 'Uniform pique polos customized with crisp chest embroidery and contrast tipping.', 'polo', 'Cotton Pique / Poly-Cotton Pique (available options)', UNIFORM_SWATCHES),
      makeProduct('uniform-wear', 'Uniform Wear', 'UN', 6, 'Medical Uniforms', 'Functional V-neck scrub tops and drawstring trousers with practical pocket layouts.', 'uniform', 'Cotton / Poly-Cotton / Stretch Scrub Blend (available options)', UNIFORM_SWATCHES),
      makeProduct('uniform-wear', 'Uniform Wear', 'UN', 7, 'Industrial Staff Uniforms', 'Standardized operational shirts and trousers ready for departmental emblem placement.', 'uniform', 'Poly-Cotton Drill / Twill (available options)', UNIFORM_SWATCHES),
      makeProduct('uniform-wear', 'Uniform Wear', 'UN', 8, 'Custom Business Uniforms', 'End-to-end uniform sizing runs, embroidery setup, and repeat replenishment programs.', 'set', 'Custom fabric selection (available options)', UNIFORM_SWATCHES),
    ],
  },
  {
    slug: 'gym-fitness-wear',
    number: '08',
    name: 'Gym & Fitness Wear',
    catalogTitle: 'Mayrova Industries — Gym & Fitness Wear Catalog',
    tagline: 'Seamless leggings, compression layers, pump covers & moisture-wicking training gear.',
    description:
      'High-recovery activewear engineered for fitness brands and athletic retailers—featuring Nylon-Elastane seamless construction, flatlock stitching, 4-way stretch interlocks, micro-mesh ventilation, and 140–340 GSM custom weight ranges.',
    editorialNote: 'Featured colorways: Olive green seamless leggings & bra, deep burgundy gym tee, navy training shorts.',
    imageUrl: '/src/assets/images/gym_fitness_editorial_1798302313931.jpg',
    imageAlt: 'Black and white fitness athletes in a concrete gym studio wearing original olive green seamless leggings and sports bra, deep burgundy gym t-shirt, and navy training shorts',
    primaryColorLabel: 'Olive Green',
    accentHex: '#4B5A3E',
    swatches: GYM_SWATCHES,
    products: [
      makeProduct('gym-fitness-wear', 'Gym & Fitness Wear', 'GF', 1, 'Performance Gym T-Shirts & Tank Tops', 'Moisture-wicking athletic crew tees and drop-arm tanks with raglan seams and tonal heat-transfer branding.', 'tee', 'Polyester Spandex Interlock / Micro-Mesh / Cotton-Lycra (140–220 GSM)', GYM_SWATCHES, true),
      makeProduct('gym-fitness-wear', 'Gym & Fitness Wear', 'GF', 2, 'Gym Hoodies, Stringers & Pump Covers', 'Oversized boxy pump covers, cut-off stringers, and heavyweight training hoodies built for gym warmth and layering.', 'hoodie', 'French Terry / Cotton-Lycra / Heavy Cotton Jersey (240–340 GSM)', GYM_SWATCHES, true),
      makeProduct('gym-fitness-wear', 'Gym & Fitness Wear', 'GF', 3, 'High-Waist Seamless Gym Leggings & Bike Shorts', 'Squat-proof high-waisted contour leggings and matching bike shorts constructed with ribbed waistbands and flatlock seams.', 'leggings', 'Nylon-Elastane Seamless Blend / 4-Way Stretch (220–290 GSM)', GYM_SWATCHES, true),
      makeProduct('gym-fitness-wear', 'Gym & Fitness Wear', 'GF', 4, 'Performance Sports Bras & Crop Tops', 'Medium-to-high support seamless bras and racerback crop tops with removable pad pockets and clean underband recovery.', 'bra', 'Nylon-Elastane Seamless / Polyester Spandex Interlock (200–270 GSM)', GYM_SWATCHES),
      makeProduct('gym-fitness-wear', 'Gym & Fitness Wear', 'GF', 5, 'Compression Tops, Rash Guards & Base Layers', 'Second-skin compression tees and long-sleeve base layers designed with flatlock anti-chafe seams and breathable gussets.', 'rashguard', '4-Way Stretch Polyester-Spandex / Micro-Mesh Zones (180–250 GSM)', GYM_SWATCHES),
      makeProduct('gym-fitness-wear', 'Gym & Fitness Wear', 'GF', 6, 'Gym Training Shorts & 2-in-1 Running Shorts', 'Lightweight stretch-woven shorts and dual-layer compression liner shorts equipped with zippered phone pockets.', 'shorts', '4-Way Stretch Woven / Micro-Mesh Liner (140–190 GSM)', GYM_SWATCHES),
      makeProduct('gym-fitness-wear', 'Gym & Fitness Wear', 'GF', 7, 'Fleece Gym Joggers & Track Pants', 'Tapered athletic joggers featuring articulated knee panels, zipper ankle cuffs, and secure metal-tipped drawstrings.', 'pants', 'French Terry / Brushed Cotton-Poly Blend (280–340 GSM)', GYM_SWATCHES),
      makeProduct('gym-fitness-wear', 'Gym & Fitness Wear', 'GF', 8, 'Quarter-Zip Training Jackets & Tracksuits', 'Streamlined warm-up quarter-zips and matched training tracksuits finished with thumbholes, chin guards, and silicone logos.', 'tracksuit', 'Polyester Spandex Interlock / French Terry / 4-Way Stretch (220–320 GSM)', GYM_SWATCHES),
    ],
  },
];

export const ALL_PRODUCTS: CatalogProduct[] = CATEGORIES.flatMap((c) => c.products);

export function getCategoryBySlug(slug: string): ApparelCategory | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function getProductById(id: string): CatalogProduct | undefined {
  return ALL_PRODUCTS.find((p) => p.id === id);
}

export function getTotalProductCount(): number {
  return ALL_PRODUCTS.length;
}
