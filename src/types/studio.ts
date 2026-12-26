import { CategorySlug } from './catalog';

export type GarmentAngle = 'front' | 'back' | 'left' | 'right';

export type BrandingMethodId =
  | 'embroidery'
  | 'screen-printing'
  | 'dtf-printing'
  | 'sublimation'
  | 'heat-transfer'
  | 'silicone-printing';

export type LogoPlacementId =
  | 'left-chest'
  | 'right-chest'
  | 'center-front'
  | 'full-front'
  | 'upper-back'
  | 'full-back'
  | 'left-sleeve'
  | 'right-sleeve'
  | 'collar'
  | 'hood'
  | 'waistband'
  | 'pants-leg'
  | 'custom';

export type FabricWeaveType =
  | 'jersey'
  | 'fleece'
  | 'terry'
  | 'waffle'
  | 'mesh'
  | 'birdseye'
  | 'interlock'
  | 'compression'
  | 'twill'
  | 'canvas'
  | 'poplin';

export type PatternStyleId =
  | 'solid'
  | 'camo'
  | 'chevron'
  | 'dot-matrix'
  | 'gradient'
  | 'geometric'
  | 'team-stripes'
  | 'marbled'
  | 'vintage-wash';

export type PanelKey =
  | 'body'
  | 'sleeves'
  | 'collar'
  | 'cuffs'
  | 'waistband'
  | 'sidePanels'
  | 'piping'
  | 'stitching';

export type PanelColors = Record<PanelKey, string>;

export interface StudioSubCategory {
  id: string;
  name: string;
  categorySlug: CategorySlug;
  silhouette: StudioProductTemplate['silhouette'];
  defaultFabricId: string;
  recommendedGsmRange: [number, number];
  defaultGsm: number;
  defaultPatternId?: PatternStyleId;
  defaultColors?: Partial<PanelColors>;
  moq: string;
  constructionNote: string;
}

export interface StudioPatternPreset {
  id: PatternStyleId;
  name: string;
  description: string;
}

export interface StudioStockArtwork {
  id: string;
  name: string;
  category: 'emblem' | 'sports' | 'combat' | 'streetwear' | 'numbers' | 'lettering';
  svgDataUrl: string;
  isCustom?: boolean;
}

export interface StudioFabric {
  id: string;
  name: string;
  composition: string;
  gsmOptions: number[];
  defaultGsm: number;
  stretchProperties: string;
  suitableCategories: CategorySlug[];
  weaveType: FabricWeaveType;
  textureImageDataUrl?: string;
}

export interface StudioColor {
  id: string;
  name: string;
  hex: string;
}

export interface StudioBrandingMethod {
  id: BrandingMethodId;
  name: string;
  description: string;
  previewNote: string;
}

export interface StudioPlacementPreset {
  id: LogoPlacementId;
  label: string;
  angle: GarmentAngle;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  scale: number; // 0.25 - 1.6
}

export interface StudioProductTemplate {
  id: string;
  name: string;
  categorySlug: CategorySlug;
  silhouette:
    | 'tee'
    | 'polo'
    | 'hoodie'
    | 'sweatshirt'
    | 'jacket'
    | 'tracksuit'
    | 'sports-bra'
    | 'leggings'
    | 'breeches'
    | 'competition-shirt'
    | 'rashguard'
    | 'fight-shorts'
    | 'workwear-jacket'
    | 'uniform-shirt';
  hasAccentPanel: boolean;
  defaultFabricId: string;
  defaultColorHex: string;
  defaultAccentHex: string;
  notes: string;
  customMockupUrl?: string;
  layerFrontUrl?: string;
  layerBackUrl?: string;
  layerSleevesUrl?: string;
  customBoundingBoxes?: Partial<Record<LogoPlacementId, { x: number; y: number; scale: number }>>;
}

export interface Viewer360Calibration {
  rotationSpeedMs: number;
  autoRotateDefault: boolean;
  zoomSensitivity: number;
  defaultAngle: GarmentAngle;
}

export interface ProductAngleAsset {
  productId: string;
  sequenceFrames: string[]; // 24, 36, or 72 frame URLs / data URLs
  frontImageUrl?: string;
  front45LeftUrl?: string;
  leftImageUrl?: string;
  rearLeftUrl?: string;
  backImageUrl?: string;
  rearRightUrl?: string;
  rightImageUrl?: string;
  front45RightUrl?: string;
  model3dUrl?: string; // optional .glb / .gltf URL
  model3dName?: string;
  calibration?: Viewer360Calibration;
  updatedAt: string;
}

export interface StudioLogoState {
  name: string;
  dataUrl: string;
  mimeType: string;
  placementId: LogoPlacementId;
  angle: GarmentAngle;
  x: number; // 0-100
  y: number; // 0-100
  scale: number; // 0.2 - 1.8
  rotation: number; // -180 to 180
  brandingMethodId: BrandingMethodId;
}

export interface SavedDesignRecord {
  referenceId: string;
  savedAt: string;
  categorySlug: CategorySlug;
  categoryName: string;
  subCategoryName?: string;
  productId: string;
  productName: string;
  fabricId: string;
  fabricName: string;
  fabricComposition: string;
  gsm: number;
  patternId?: PatternStyleId;
  patternName?: string;
  bodyColorName: string;
  bodyColorHex: string;
  accentColorName: string;
  accentColorHex: string;
  panels?: Partial<PanelColors>;
  logoPlacementLabel: string;
  brandingMethodName: string;
  logoFileName?: string;
  previewDataUrl?: string;
}

export interface StudioConfigState {
  fabrics: StudioFabric[];
  colors: StudioColor[];
  products: StudioProductTemplate[];
  brandingMethods: StudioBrandingMethod[];
  productAssets: Record<string, ProductAngleAsset>;
  customArtworks?: StudioStockArtwork[];
  gsmPresets?: { label: string; gsm: number }[];
}

export interface StudioQuoteRecord {
  id: string;
  submittedAt: string;
  designRefId: string;
  customerName: string;
  companyName: string;
  email: string;
  whatsappNumber: string;
  category: string;
  productName: string;
  selectedFabric: string;
  gsm: string;
  color: string;
  logoPlacement: string;
  brandingMethod: string;
  quantity: string;
  sizeBreakdown: string;
  destinationCountry: string;
  additionalRequirements: string;
  previewDataUrl?: string;
}
