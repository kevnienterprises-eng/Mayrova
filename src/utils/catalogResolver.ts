import { ALL_PRODUCTS, CATEGORIES } from '../data/catalogData';
import type { CategoryControlSetting } from '../types/admin';
import type { ApparelCategory, CatalogProduct, CategorySlug } from '../types/catalog';

export interface PublicCatalogOverrides {
  categoryControls: CategoryControlSetting[];
  productOverrides: CatalogProduct[];
  deletedProductIds: string[];
}

export const EMPTY_CATALOG_OVERRIDES: PublicCatalogOverrides = {
  categoryControls: [],
  productOverrides: [],
  deletedProductIds: [],
};

/**
 * Resolves the public list of categories and their products using admin-managed
 * category controls (visibility + sortOrder), product overrides/custom items,
 * and deletedProductIds. Never mutates base catalog data.
 */
export function resolvePublicCatalog(overrides?: Partial<PublicCatalogOverrides>): {
  categories: ApparelCategory[];
  products: CatalogProduct[];
} {
  const deletedSet = new Set(overrides?.deletedProductIds ?? []);
  const overrideMap = new Map<string, CatalogProduct>();
  for (const ov of overrides?.productOverrides ?? []) {
    if (ov && typeof ov.id === 'string' && ov.id.trim()) {
      overrideMap.set(ov.id, ov);
    }
  }

  // Merge base products with overrides and append admin-created products
  const mergedBaseProducts: CatalogProduct[] = [];
  const seenIds = new Set<string>();
  for (const base of ALL_PRODUCTS) {
    seenIds.add(base.id);
    if (deletedSet.has(base.id)) continue;
    const ov = overrideMap.get(base.id);
    mergedBaseProducts.push(ov ? { ...base, ...ov } : base);
  }
  for (const ov of overrides?.productOverrides ?? []) {
    if (!ov || !ov.id || seenIds.has(ov.id) || deletedSet.has(ov.id)) continue;
    mergedBaseProducts.push(ov);
    seenIds.add(ov.id);
  }

  // Resolve category ordering & enabled state
  const controls = Array.isArray(overrides?.categoryControls) ? overrides.categoryControls : [];
  const controlMap = new Map<CategorySlug, CategoryControlSetting>();
  for (const ctrl of controls) {
    if (ctrl && typeof ctrl.slug === 'string') {
      controlMap.set(ctrl.slug, ctrl);
    }
  }

  const orderedBase = CATEGORIES.map((cat, defaultIdx) => {
    const ctrl = controlMap.get(cat.slug);
    return {
      cat,
      enabled: ctrl ? ctrl.enabled !== false : true,
      sortOrder: ctrl && typeof ctrl.sortOrder === 'number' ? ctrl.sortOrder : defaultIdx,
      defaultIdx,
    };
  })
    .filter((entry) => entry.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.defaultIdx - b.defaultIdx);

  const visibleSlugs = new Set<CategorySlug>(orderedBase.map((e) => e.cat.slug));
  const visibleProducts = mergedBaseProducts.filter((p) => visibleSlugs.has(p.categorySlug));

  const resolvedCategories: ApparelCategory[] = orderedBase.map(({ cat }) => ({
    ...cat,
    products: visibleProducts.filter((p) => p.categorySlug === cat.slug),
  }));

  return {
    categories: resolvedCategories,
    products: visibleProducts,
  };
}
