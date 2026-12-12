export const CATEGORIES = ['concert', 'festival', 'conference', 'sports', 'theatre', 'comedy', 'workshop', 'community'] as const;

/** CSS colour (a theme variable) for a category; unknown categories share one neutral colour. */
export const categoryColor = (category: string): string =>
  (CATEGORIES as readonly string[]).includes(category) ? `var(--color-cat-${category})` : 'var(--color-cat-other)';

export const titleCase = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

export const categoryImage = (category: string): string => {
  const known = (CATEGORIES as readonly string[]).includes(category) ? category : 'concert';
  return `/images/${known}.jpg`;
};
