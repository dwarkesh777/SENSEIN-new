export interface ProductTagOption {
  value: string;
  label: string;
  description: string;
  badgeClassName: string;
}

export const PRODUCT_TAGS: ProductTagOption[] = [
  {
    value: 'NEW ARRIVAL',
    label: 'NEW ARRIVAL',
    description: 'NEW ARRIVAL',
    badgeClassName: 'bg-[#0D2818] text-[#4ADE80] border border-[#22C55E]/40',
  },
  {
    value: 'TRENDING',
    label: 'TRENDING',
    description: 'Trending product',
    badgeClassName: 'bg-[#0F213A] text-[#60A5FA] border border-[#3B82F6]/40',
  },
  {
    value: 'POPULAR',
    label: 'POPULAR',
    description: 'Customer favourite',
    badgeClassName: 'bg-[#231438] text-[#C084FC] border border-[#A855F7]/40',
  },
  {
    value: 'LIMITED STOCK',
    label: 'LIMITED STOCK',
    description: 'Limited availability',
    badgeClassName: 'bg-[#2E190B] text-[#FB923C] border border-[#F97316]/40',
  },
  {
    value: 'SALE',
    label: 'SALE',
    description: 'Special discount',
    badgeClassName: 'bg-[#311014] text-[#F87171] border border-[#EF4444]/40',
  },
  {
    value: 'EXCLUSIVE',
    label: 'EXCLUSIVE',
    description: 'Exclusive product',
    badgeClassName: 'bg-[#231438] text-[#C084FC] border border-[#A855F7]/40',
  },
  {
    value: 'BACK IN STOCK',
    label: 'BACK IN STOCK',
    description: 'Recently restocked',
    badgeClassName: 'bg-[#0D2818] text-[#4ADE80] border border-[#22C55E]/40',
  },
  {
    value: "EDITOR'S PICK",
    label: "EDITOR'S PICK",
    description: 'Staff recommendation',
    badgeClassName: 'bg-[#0F213A] text-[#60A5FA] border border-[#3B82F6]/40',
  },
];

export function normalizeProductTag(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  if (!trimmed || lower === 'none' || lower === 'no tag') return '';

  const matched = PRODUCT_TAGS.find(
    (tag) =>
      tag.value.toLowerCase() === lower ||
      tag.label.toLowerCase() === lower ||
      tag.description.toLowerCase() === lower
  );
  if (matched) return matched.value;

  return trimmed;
}

export function getProductTagBadge(raw?: string): {
  label: string;
  badgeClassName: string;
} | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  if (!trimmed || lower === 'none' || lower === 'no tag') return null;

  const matched = PRODUCT_TAGS.find(
    (tag) =>
      tag.value.toLowerCase() === lower ||
      tag.label.toLowerCase() === lower ||
      tag.description.toLowerCase() === lower
  );
  if (matched) {
    return {
      label: matched.label,
      badgeClassName: matched.badgeClassName,
    };
  }

  if (lower === 'bestsellers' || lower === 'best sellers' || lower === 'bestseller') {
    return {
      label: 'BESTSELLER',
      badgeClassName: 'bg-charcoal text-white border border-charcoal',
    };
  }

  return null;
}
