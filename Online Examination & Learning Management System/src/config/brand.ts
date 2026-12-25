export const BRAND_CONFIG = {
  productName: 'Poeage Online Examination & Learning Management System',
  productShortName: 'Poeage LearnExam360',
  productTagline: 'Learn Without Limits. Assess With Intelligence.',
  developerName: 'Poeage',
  developerTagline: 'Where Innovation Meets Excellence',
  developerWebsite: 'https://poeagetechnology.com',
  developerLogoUrl: '/logo.png',
  developerCreditGradient:
    'linear-gradient(90deg, #0005FB 0%, #0025E9 35%, #0074C2 72%, #008DB7 100%)',
  applicationVersion: '1.0.0',
  schemaVersion: 1,
  demoReferenceDate: '2026-12-21',
  demoOrganization: 'Poeage Digital Learning Academy',
  colors: {
    primaryIndigo: '#4338CA',
    deepMidnight: '#18233D',
    secondaryBlue: '#3575E2',
    accentAqua: '#06B6D4',
    accentAmber: '#F59E0B',
    background: '#F5F7FC',
    surface: '#FFFFFF',
    border: '#DFE5F0',
  },
} as const;

export const STORAGE_KEYS = {
  theme: 'poeage-learnexam360-theme',
  session: 'poeage-learnexam360-session',
  sidebarCollapsed: 'poeage-learnexam360-sidebar-collapsed',
  preferences: 'poeage-learnexam360-preferences',
  appVersion: 'poeage-learnexam360-version',
  recentSearches: 'poeage-learnexam360-recent-searches',
} as const;
