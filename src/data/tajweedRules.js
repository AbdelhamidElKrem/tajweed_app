export const TAJWEED_RULES = [
  {
    id: 'ghunnah',
    label: 'غنة ناقصة / زائدة',
    shortLabel: 'غنة',
    categoryGroup: 'النون والميم',
    color: '#D97706',
    bgLight: 'rgba(217, 119, 6, 0.18)',
    border: '#D97706',
    isDefault: true
  },
  {
    id: 'qalqalah',
    label: 'ترك / ضعف القلقلة',
    shortLabel: 'قلقلة',
    categoryGroup: 'الصفات',
    color: '#059669',
    bgLight: 'rgba(5, 150, 105, 0.18)',
    border: '#059669',
    isDefault: true
  },
  {
    id: 'imalah',
    label: 'إمالة / تقليل (ورش)',
    shortLabel: 'تقليل',
    categoryGroup: 'أصول ورش',
    color: '#E11D48',
    bgLight: 'rgba(225, 29, 72, 0.18)',
    border: '#E11D48',
    isDefault: true
  },
  {
    id: 'naql',
    label: 'نقل الحركة / همزة',
    shortLabel: 'نقل حركة',
    categoryGroup: 'أصول ورش',
    color: '#7C3AED',
    bgLight: 'rgba(124, 58, 237, 0.18)',
    border: '#7C3AED',
    isDefault: true
  },
  {
    id: 'madd',
    label: 'مقدار المد (بدل/مشبع)',
    shortLabel: 'مد',
    categoryGroup: 'المدود',
    color: '#2563EB',
    bgLight: 'rgba(37, 99, 235, 0.18)',
    border: '#2563EB',
    isDefault: true
  },
  {
    id: 'makhraj',
    label: 'مخرج حرف / صفة',
    shortLabel: 'مخرج',
    categoryGroup: 'المخارج',
    color: '#DC2626',
    bgLight: 'rgba(220, 38, 38, 0.18)',
    border: '#DC2626',
    isDefault: true
  },
  {
    id: 'waqf',
    label: 'وقف / ابتداء خاطئ',
    shortLabel: 'وقف',
    categoryGroup: 'الوقف والابتداء',
    color: '#0D9488',
    bgLight: 'rgba(13, 148, 136, 0.18)',
    border: '#0D9488',
    isDefault: true
  }
];

export function hexToBgLight(hex) {
  if (!hex || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return 'rgba(6, 95, 70, 0.16)';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, 0.18)`;
}

export function getRuleByCategory(category, customTags = []) {
  const combined = [...TAJWEED_RULES, ...customTags];
  return (
    combined.find((r) => r.id === category || r.label === category) || {
      id: category || 'custom',
      label: category || TAJWEED_RULES[0].label,
      shortLabel: category ? category.slice(0, 12) : TAJWEED_RULES[0].shortLabel,
      color: TAJWEED_RULES[0].color,
      bgLight: TAJWEED_RULES[0].bgLight,
      border: TAJWEED_RULES[0].color
    }
  );
}
