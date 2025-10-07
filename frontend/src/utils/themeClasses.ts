/**
 * Theme-aware utility classes for consistent dark/light mode styling
 * These classes automatically adapt based on the current theme
 */

export const themeClasses = {
  // Background classes
  bg: {
    primary: 'bg-theme-card',
    secondary: 'bg-theme-secondary',
    tertiary: 'bg-theme-tertiary',
    app: 'bg-theme-app',
    sidebar: 'bg-theme-sidebar',
    header: 'bg-theme-header',
    card: 'bg-theme-card hover:bg-theme-card',
    cardHover: 'hover:bg-theme-card',
  },

  // Text classes
  text: {
    primary: 'text-theme-primary',
    secondary: 'text-theme-secondary',
    tertiary: 'text-theme-tertiary',
    inverse: 'text-theme-inverse',
    muted: 'text-theme-muted',
    accent: 'text-accent',
    success: 'text-success',
    warning: 'text-warning',
    error: 'text-error',
    info: 'text-info',
    teal: 'text-teal',
    link: 'text-theme-link hover:text-theme-link',
    highContrast: 'text-theme-high-contrast',
    mediumContrast: 'text-theme-medium-contrast',
    lowContrast: 'text-theme-low-contrast',
  },

  // Border classes
  border: {
    default: 'border-theme',
    light: 'border-theme-light',
    strong: 'border-theme-strong',
    accent: 'border-accent',
    teal: 'border-teal',
  },

  // Shadow classes
  shadow: {
    sm: 'shadow-theme-sm',
    default: 'shadow-theme',
    md: 'shadow-theme-md',
    lg: 'shadow-theme-lg',
    xl: 'shadow-theme-xl',
  },

  // Button classes
  button: {
    primary: 'bg-accent hover:bg-accent text-theme-inverse',
    secondary: 'bg-theme-secondary hover:bg-theme-tertiary text-theme-primary border border-theme',
    success: 'bg-success hover:bg-success text-theme-inverse',
    warning: 'bg-warning hover:bg-warning text-theme-inverse',
    error: 'bg-error hover:bg-error text-theme-inverse',
    info: 'bg-info hover:bg-info text-theme-inverse',
    teal: 'bg-teal hover:bg-teal text-theme-inverse',
    ghost: 'hover:bg-theme-tertiary text-theme-primary',
  },

  // Card classes
  card: {
    default: 'bg-theme-card border border-theme shadow-theme rounded-lg',
    hover: 'bg-theme-card hover:bg-theme-card border border-theme shadow-theme hover:shadow-theme-md rounded-lg transition-all duration-200',
    elevated: 'bg-theme-card border border-theme shadow-theme-lg rounded-xl',
  },

  // Input classes
  input: {
    default: 'bg-theme-primary border border-theme text-theme-primary placeholder-theme-tertiary focus:border-accent focus:ring-accent',
    error: 'bg-theme-primary border border-error text-theme-primary placeholder-theme-tertiary focus:border-error focus:ring-error',
  },

  // Status badge classes
  badge: {
    success: 'bg-success-light text-success',
    warning: 'bg-warning-light text-warning',
    error: 'bg-error-light text-error',
    info: 'bg-info-light text-info',
    neutral: 'bg-theme-tertiary text-theme-secondary',
  },

  // Navigation classes
  nav: {
    item: 'text-theme-secondary hover:bg-teal-light hover:text-teal transition-colors',
    itemActive: 'bg-teal-light text-teal shadow-theme-md border-l-4 border-teal',
    link: 'text-accent hover:text-accent',
  },

  // Tab navigation classes for enhanced readability
  tab: {
    inactive: 'text-theme-secondary hover:text-theme-primary border-transparent hover:border-theme transition-all duration-200',
    active: 'text-accent border-accent font-medium',
    container: 'border-b border-theme-light',
    content: 'text-theme-primary',
    header: 'text-theme-high-contrast font-semibold',
    subheader: 'text-theme-medium-contrast',
  },

  // Table classes
  table: {
    header: 'bg-theme-tertiary text-theme-primary',
    row: 'bg-theme-card hover:bg-theme-card border-b border-theme-light',
    cell: 'text-theme-primary',
    cellSecondary: 'text-theme-secondary',
  },

  // Modal classes
  modal: {
    overlay: 'bg-black bg-opacity-50',
    content: 'bg-theme-card border border-theme shadow-theme-xl rounded-lg',
    header: 'border-b border-theme text-theme-primary',
    body: 'text-theme-primary',
    footer: 'border-t border-theme',
  },

  // Form classes
  form: {
    label: 'text-theme-primary font-medium',
    description: 'text-theme-secondary',
    error: 'text-error',
    fieldset: 'border border-theme bg-theme-card rounded-lg',
    legend: 'text-theme-primary font-semibold',
  },

  // Loading classes
  loading: {
    spinner: 'border-accent',
    skeleton: 'bg-theme-tertiary animate-pulse',
    text: 'text-theme-secondary',
  },

  // Alert classes
  alert: {
    success: 'bg-success-light border border-success text-success',
    warning: 'bg-warning-light border border-warning text-warning',
    error: 'bg-error-light border border-error text-error',
    info: 'bg-info-light border border-info text-info',
  },

  // Accessibility-focused classes
  accessibility: {
    highContrast: 'text-high-contrast',
    mediumContrast: 'text-medium-contrast',
    accessibleLink: 'text-accessible-link hover:text-accessible-link',
    focusVisible: 'focus-visible-theme',
    tabFocus: 'tab-focus',
    statusHighContrast: 'status-high-contrast',
    interactive: 'interactive-element',
  },

  // Enhanced readability classes
  readability: {
    heading: 'text-theme-high-contrast font-semibold',
    subheading: 'text-theme-medium-contrast font-medium',
    body: 'text-theme-primary',
    caption: 'text-theme-secondary text-sm',
    label: 'text-theme-primary font-medium',
    description: 'text-theme-secondary',
    error: 'text-error font-medium',
    success: 'text-success font-medium',
    warning: 'text-warning font-medium',
    info: 'text-info font-medium',
  },
};

/**
 * Helper function to combine theme classes
 */
export const combineThemeClasses = (...classes: string[]): string => {
  return classes.filter(Boolean).join(' ');
};

/**
 * Helper function to get status-specific classes
 */
export const getStatusClasses = (status: string) => {
  const statusMap: Record<string, string> = {
    pending: themeClasses.badge.warning,
    approved: themeClasses.badge.success,
    rejected: themeClasses.badge.error,
    draft: themeClasses.badge.neutral,
    submitted: themeClasses.badge.info,
    active: themeClasses.badge.success,
    inactive: themeClasses.badge.neutral,
    completed: themeClasses.badge.success,
    failed: themeClasses.badge.error,
    processing: themeClasses.badge.info,
  };

  return statusMap[status.toLowerCase()] || themeClasses.badge.neutral;
};

/**
 * Helper function to get role-specific classes
 */
export const getRoleClasses = (role: string) => {
  const roleMap: Record<string, string> = {
    admin: themeClasses.badge.error,
    manager: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    qa: themeClasses.badge.info,
    usda: themeClasses.badge.success,
    inspector: themeClasses.badge.warning,
    viewer: themeClasses.badge.neutral,
  };

  return roleMap[role.toLowerCase()] || themeClasses.badge.neutral;
};

export default themeClasses;
