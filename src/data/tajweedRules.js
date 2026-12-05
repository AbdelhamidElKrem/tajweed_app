export const TAJWEED_RULES = [
  {
    id: 'ghunnah',
    label: 'غنة ناقصة / زائدة',
    shortLabel: 'غنة',
    color: '#D97706', // amber-600
    bgLight: 'rgba(217, 119, 6, 0.18)',
    border: '#D97706'
  },
  {
    id: 'qalqalah',
    label: 'ترك / ضعف القلقلة',
    shortLabel: 'قلقلة',
    color: '#059669', // emerald-600
    bgLight: 'rgba(5, 150, 105, 0.18)',
    border: '#059669'
  },
  {
    id: 'imalah',
    label: 'إمالة / تقليل (ورش)',
    shortLabel: 'تقليل',
    color: '#E11D48', // rose-600
    bgLight: 'rgba(225, 29, 72, 0.18)',
    border: '#E11D48'
  },
  {
    id: 'naql',
    label: 'نقل الحركة / همزة',
    shortLabel: 'نقل حركة',
    color: '#7C3AED', // violet-600
    bgLight: 'rgba(124, 58, 237, 0.18)',
    border: '#7C3AED'
  },
  {
    id: 'madd',
    label: 'مقدار المد (بدل/مشبع)',
    shortLabel: 'مد',
    color: '#2563EB', // blue-600
    bgLight: 'rgba(37, 99, 235, 0.18)',
    border: '#2563EB'
  },
  {
    id: 'makhraj',
    label: 'مخرج حرف / صفة',
    shortLabel: 'مخرج',
    color: '#DC2626', // red-600
    bgLight: 'rgba(220, 38, 38, 0.18)',
    border: '#DC2626'
  },
  {
    id: 'waqf',
    label: 'وقف / ابتداء خاطئ',
    shortLabel: 'وقف',
    color: '#0D9488', // teal-600
    bgLight: 'rgba(13, 148, 136, 0.18)',
    border: '#0D9488'
  }
];

export function getRuleByCategory(category) {
  return (
    TAJWEED_RULES.find((r) => r.id === category || r.label === category) ||
    TAJWEED_RULES[0]
  );
}
