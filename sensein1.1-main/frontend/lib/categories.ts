export interface CategoryOption {
  name: string;
  value: string;
  href: string;
}

export const PRODUCT_CATEGORIES = [
  'Shampoo',
  'Hair Mask & Conditioner',
  'Hair Serum',
  'Face Wash',
  "Man's Grooming",
  'Hair Styling & Treatment',
  'Hair Perfume',
  'Travelling',
  "Combo's Zone",
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const STOREFRONT_CATEGORIES: CategoryOption[] = [
  { name: 'All Products', value: 'All', href: '/shop' },
  ...PRODUCT_CATEGORIES.map((category) => ({
    name: category,
    value: category,
    href: `/shop?category=${encodeURIComponent(category)}`,
  })),
];

export function isComboCategory(category?: string): boolean {
  if (!category) return false;
  const normalized = category.toLowerCase().trim();
  return (
    normalized === "combo's zone" ||
    normalized === 'combos zone' ||
    normalized === 'combos' ||
    normalized === 'combo'
  );
}

export function normalizeCategoryName(raw?: string): string {
  if (!raw) return 'All';
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();

  if (
    lower === 'all' ||
    lower === 'all products' ||
    lower === 'all formulations'
  ) {
    return 'All';
  }
  if (lower === 'shampoo' || lower === 'shampoos' || lower === 'shampoos & cleansers') {
    return 'Shampoo';
  }
  if (
    lower === 'hair mask & conditioner' ||
    lower === 'hair mask' ||
    lower === 'hair masks' ||
    lower === 'hair masks & treatments' ||
    lower === 'mask' ||
    lower === 'conditioner'
  ) {
    return 'Hair Mask & Conditioner';
  }
  if (
    lower === 'hair serum' ||
    lower === 'serum' ||
    lower === 'hair & body oil' ||
    lower === 'hair & body oils' ||
    lower === 'oil' ||
    lower === 'elixir'
  ) {
    return 'Hair Serum';
  }
  if (
    lower === 'face wash' ||
    lower === 'facewash' ||
    lower === 'facewash & skincare'
  ) {
    return 'Face Wash';
  }
  if (
    lower === "man's grooming" ||
    lower === "men's grooming" ||
    lower === 'mans grooming' ||
    lower === 'mens grooming'
  ) {
    return "Man's Grooming";
  }
  if (
    lower === 'hair styling & treatment' ||
    lower === 'hair styling wax' ||
    lower === 'hair styling' ||
    lower === 'wax' ||
    lower === 'powder' ||
    lower === 'cream' ||
    lower === 'hair care'
  ) {
    return 'Hair Styling & Treatment';
  }
  if (lower === 'hair perfume' || lower === 'perfume') {
    return 'Hair Perfume';
  }
  if (
    lower === 'travelling' ||
    lower === 'travelling kit' ||
    lower === 'travel' ||
    lower === 'travel kit'
  ) {
    return 'Travelling';
  }
  if (
    lower === "combo's zone" ||
    lower === 'combos zone' ||
    lower === 'combos' ||
    lower === 'combo' ||
    lower === 'value combos & routine kits'
  ) {
    return "Combo's Zone";
  }

  return trimmed;
}

export function matchesCategory(
  itemCategory: string = '',
  productType?: string,
  target: string = ''
): boolean {
  const normalizedTarget = normalizeCategoryName(target);
  if (!normalizedTarget || normalizedTarget === 'All') return true;

  const normalizedItem = normalizeCategoryName(itemCategory);
  if (normalizedItem === normalizedTarget) return true;

  const c = itemCategory.toLowerCase().trim();
  const pType = (productType || '').toLowerCase().trim();

  if (normalizedTarget === "Combo's Zone") {
    return (
      c.includes('combo') ||
      (pType === 'combo' && normalizedItem !== 'Travelling')
    );
  }
  if (normalizedTarget === 'Travelling') {
    return c.includes('travell') || c.includes('travel');
  }
  if (normalizedTarget === 'Hair Mask & Conditioner') {
    return c.includes('mask') || c.includes('conditioner');
  }
  if (normalizedTarget === 'Hair Serum') {
    return c.includes('serum') || c.includes('oil') || c.includes('elixir');
  }
  if (normalizedTarget === 'Face Wash') {
    return c.includes('face wash') || c.includes('facewash');
  }
  if (normalizedTarget === "Man's Grooming") {
    return c.includes("man's grooming") || c.includes("men's grooming") || c.includes('grooming');
  }
  if (normalizedTarget === 'Hair Styling & Treatment') {
    return (
      c.includes('styling') ||
      c.includes('treatment') ||
      c.includes('wax') ||
      c.includes('powder') ||
      c.includes('cream')
    );
  }
  if (normalizedTarget === 'Hair Perfume') {
    return c.includes('perfume');
  }
  if (normalizedTarget === 'Shampoo') {
    return c.includes('shampoo');
  }

  return c.includes(normalizedTarget.toLowerCase());
}
