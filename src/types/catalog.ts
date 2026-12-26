export type CategorySlug =
  | 'sportswear'
  | 'streetwear'
  | 'casual-wear'
  | 'equestrian-wear'
  | 'workwear'
  | 'mma-wear'
  | 'uniform-wear'
  | 'gym-fitness-wear';

export type CatalogId = CategorySlug | 'master';

export type AppRoute =
  | { view: 'home' }
  | { view: 'about' }
  | { view: 'capabilities' }
  | { view: 'category'; slug: CategorySlug }
  | { view: 'product'; productId: string }
  | { view: 'flipbook'; catalogId: CatalogId }
  | { view: 'catalogs' }
  | { view: 'studio'; categorySlug?: CategorySlug }
  | { view: 'admin'; section?: string }
  | { view: 'contact'; prefillCategory?: string; prefillProduct?: string; prefillColor?: string };

export interface ColorSwatch {
  name: string;
  hex: string;
  note?: string;
}

export interface CatalogProductImages {
  mainUrl?: string;
  frontUrl?: string;
  backUrl?: string;
  closeupUrl?: string;
  stitchingUrl?: string;
}

export interface CatalogProduct {
  id: string;
  code: string;
  name: string;
  categorySlug: CategorySlug;
  categoryName: string;
  shortDescription: string;
  fabricOptions: string;
  gsmOptions: string;
  fitOptions: string;
  printingEmbroidery: string;
  customLogoOptions: string;
  sizeCustomization: string;
  colorCustomization: string;
  privateLabelOptions: string;
  garmentType:
    | 'jersey'
    | 'tracksuit'
    | 'shorts'
    | 'leggings'
    | 'bra'
    | 'tank'
    | 'tee'
    | 'hoodie'
    | 'zip-hoodie'
    | 'sweatshirt'
    | 'pants'
    | 'jacket'
    | 'polo'
    | 'shirt'
    | 'breeches'
    | 'coverall'
    | 'vest'
    | 'rashguard'
    | 'kimono'
    | 'uniform'
    | 'set';
  featured?: boolean;
  swatches: ColorSwatch[];
  customImages?: CatalogProductImages;
  isCustom?: boolean;
}

export interface ApparelCategory {
  slug: CategorySlug;
  number: string;
  name: string;
  catalogTitle: string;
  tagline: string;
  description: string;
  editorialNote: string;
  imageUrl: string | null;
  imageAlt: string;
  primaryColorLabel: string;
  accentHex: string;
  swatches: ColorSwatch[];
  products: CatalogProduct[];
}

export interface ContactConfig {
  whatsappLink: string;
  emailAddress: string;
  alibabaUrl: string;
  websiteUrl: string;
  phoneDisplay: string;
}

export type InquiryStatus = 'New' | 'In Review' | 'Quoted' | 'Contacted';

export interface InquiryRecord {
  id: string;
  submittedAt: string;
  customerName: string;
  companyName: string;
  email: string;
  whatsappNumber?: string;
  category: string;
  productDescription: string;
  quantity: string;
  destinationCountry: string;
  customizationRequirements: string;
  referenceImageNames: string[];
  designRefId?: string;
  previewDataUrl?: string;
  status?: InquiryStatus;
  source?: 'contact-form' | 'design-studio';
  sizeBreakdown?: string;
  selectedFabric?: string;
  gsm?: string;
  color?: string;
  logoPlacement?: string;
  brandingMethod?: string;
}
