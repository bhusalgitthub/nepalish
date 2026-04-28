export const pageFiles = {
  home: 'index.html',
  simulator: 'simulator.html',
  wealth: 'wealth.html',
  settle: 'settle.html',
  jatras: 'jatras.html',
  wonders: 'wonders.html',
  debate: 'debate.html',
} as const;

export type SitePage = keyof typeof pageFiles;

const trimLeadingSlash = (value: string) => value.replace(/^\/+/, '');

const withBase = (value: string) => {
  const cleanValue = trimLeadingSlash(value);
  const base = import.meta.env.BASE_URL || '/';

  if (base === './') {
    return `./${cleanValue}`;
  }

  return `${base.replace(/\/?$/, '/')}${cleanValue}`;
};

export const getPageHref = (page: SitePage) => {
  const file = pageFiles[page];

  if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
    return `./${file}`;
  }

  return withBase(file);
};

export const navigateToPage = (
  page: SitePage,
  options: { replace?: boolean } = {},
) => {
  if (typeof window === 'undefined') {
    return;
  }

  const href = getPageHref(page);

  if (options.replace) {
    window.location.replace(href);
    return;
  }

  window.location.assign(href);
};
