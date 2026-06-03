// Centralized event categories/genres for consistency across the app
export const EVENT_CATEGORIES = [
  { id: 'music', name: 'Music', value: 'music' },
  { id: 'concerts', name: 'Concerts', value: 'concerts' },
  { id: 'local_gigs', name: 'Local Gigs', value: 'local_gigs' },
  { id: 'food', name: 'Food & Drink', value: 'food' },
  { id: 'sports', name: 'Sports', value: 'sports' },
  { id: 'art', name: 'Art', value: 'art' },
  { id: 'culture', name: 'Culture', value: 'culture' },
  { id: 'social', name: 'Social', value: 'social' },
  { id: 'technology', name: 'Technology', value: 'technology' },
  { id: 'business', name: 'Business', value: 'business' },
  { id: 'education', name: 'Education', value: 'education' },
  { id: 'health', name: 'Health & Fitness', value: 'health' },
  { id: 'travel', name: 'Travel', value: 'travel' },
  { id: 'gaming', name: 'Gaming', value: 'gaming' },
  { id: 'photography', name: 'Photography', value: 'photography' },
  { id: 'fashion', name: 'Fashion', value: 'fashion' },
  { id: 'movies', name: 'Movies & Entertainment', value: 'movies' },
  { id: 'books', name: 'Books & Literature', value: 'books' },
  { id: 'outdoor', name: 'Outdoor Activities', value: 'outdoor' },
  { id: 'cooking', name: 'Cooking', value: 'cooking' },
  { id: 'dancing', name: 'Dancing', value: 'dancing' },
  { id: 'comedy', name: 'Comedy', value: 'comedy' },
  { id: 'volunteering', name: 'Volunteering', value: 'volunteering' },
  { id: 'other', name: 'Other', value: 'other' }
];

// For filter bar and general display
export const DISPLAY_CATEGORIES = [
  { id: 'all', name: 'All Events' },
  ...EVENT_CATEGORIES
];

// Get category name by value
export const getCategoryName = (value: string): string => {
  const category = EVENT_CATEGORIES.find(cat => cat.value === value);
  return category ? category.name : value;
};

// Get all category values for validation
export const getAllCategoryValues = (): string[] => {
  return EVENT_CATEGORIES.map(cat => cat.value);
};