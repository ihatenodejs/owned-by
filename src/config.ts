export interface SiteConfig {
  owner: {
    name: string;
    email: string;
  };
  content: {
    heading: string;
    paragraphs: string[];
  };
  links: {
    label: string;
    url: string;
    icon: 'website' | 'blog' | 'github';
  }[];
  footer: {
    text: string;
    linkText: string;
    linkUrl: string;
  };
  metadata: {
    title: string;
    description: string;
  };
}

export const siteConfig: SiteConfig = {
  owner: {
    name: 'Example',
    email: 'example@example.com',
  },
  content: {
    heading: 'This domain is owned by Example',
    paragraphs: [
      'You are seeing this page because there is currently no project hosted at this domain. This is some example content.',
      'And can you believe it? More example content!',
      "It's a true example content paradise!",
    ],
  },
  links: [
    {
      label: 'My Website',
      url: 'https://example.com',
      icon: 'website',
    },
  ],
  footer: {
    text: 'Copyright-free and open source on',
    linkText: 'LibreCloud Git',
    linkUrl: 'https://git.pontusmail.org/aidan/owned-by',
  },
  metadata: {
    title: 'Domain owned by Example',
    description: 'This domain is owned by Example.',
  },
};
