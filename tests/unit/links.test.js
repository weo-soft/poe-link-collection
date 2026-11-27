import { describe, it, expect, beforeEach } from 'vitest';
import { renderLink, renderCategory, renderAllCategories } from '../../src/scripts/links.js';

describe('renderLink', () => {
  let container;

  beforeEach(() => {
    container = document.createElement('div');
  });

  it('should render a valid link with icon when icon is set', () => {
    const link = {
      name: 'Test Link',
      url: 'https://example.com',
      description: 'Test description',
      icon: '/images/favicons/example.png',
    };

    renderLink(container, link);

    const linkElement = container.querySelector('a.link-item');
    expect(linkElement).toBeTruthy();
    expect(linkElement.href).toBe('https://example.com/');
    expect(linkElement.target).toBe('_blank');
    expect(linkElement.rel).toBe('noopener noreferrer');

    const icon = linkElement.querySelector('img.link-favicon');
    expect(icon).toBeTruthy();
    expect(icon.src).toContain('/images/favicons/example.png');

    const linkText = linkElement.querySelector('span.link-text');
    expect(linkText).toBeTruthy();
    expect(linkText.textContent).toBe('Test Link');
  });

  it('should not render icon when link has no icon set', () => {
    const link = {
      name: 'Test Link',
      url: 'https://example.com',
      description: 'Test description',
    };

    renderLink(container, link);

    const linkElement = container.querySelector('a.link-item');
    expect(linkElement).toBeTruthy();
    const icon = linkElement.querySelector('img.link-favicon');
    expect(icon).toBeFalsy();
  });

  it('should handle link without description', () => {
    const link = {
      name: 'Test Link',
      url: 'https://example.com',
    };

    renderLink(container, link);

    const linkElement = container.querySelector('a.link-item');
    expect(linkElement).toBeTruthy();
    expect(linkElement.getAttribute('aria-label')).toBe('Visit Test Link');
  });

  it('should handle icon load error gracefully', () => {
    const link = {
      name: 'Test Link',
      url: 'https://example.com',
      icon: 'https://example.com/icon.png',
    };

    renderLink(container, link);

    const icon = container.querySelector('img.link-favicon');
    expect(icon).toBeTruthy();

    const errorEvent = new Event('error');
    icon.dispatchEvent(errorEvent);

    expect(icon.style.display).toBe('none');
  });

  it('should use custom icon when provided', () => {
    const link = {
      name: 'Test Link',
      url: 'https://example.com',
      icon: 'https://example.com/custom-icon.png',
    };

    renderLink(container, link);

    const icon = container.querySelector('img.link-favicon');
    expect(icon).toBeTruthy();
    expect(icon.src).toBe('https://example.com/custom-icon.png');
  });

  it('should render an outdated status icon with an explanatory tooltip', () => {
    const link = {
      name: 'Test Link',
      url: 'https://example.com',
      description: 'Test description',
      status: 'outdated',
    };

    renderLink(container, link);

    const linkElement = container.querySelector('a.link-item');
    expect(linkElement.classList.contains('link-item--outdated')).toBe(true);
    expect(linkElement.getAttribute('data-status')).toBe('outdated');
    expect(linkElement.getAttribute('aria-label')).toBe('Test description (Outdated)');

    const icon = linkElement.querySelector('.link-item-status-icon');
    expect(icon).toBeTruthy();
    expect(icon.textContent).toBe('!');
    expect(icon.classList.contains('link-item-status-icon--outdated')).toBe(true);
    expect(icon.getAttribute('data-tooltip')).toContain('Outdated');
    expect(icon.getAttribute('aria-hidden')).toBe('true');

    // The chip tooltip keeps the description and must not duplicate the status text
    expect(linkElement.getAttribute('data-tooltip')).toBe('Test description');
  });

  it('should render a temporarily offline status icon', () => {
    const link = {
      name: 'Test Link',
      url: 'https://example.com',
      status: 'temporarily-offline',
    };

    renderLink(container, link);

    const icon = container.querySelector('.link-item-status-icon');
    expect(icon).toBeTruthy();
    expect(icon.textContent).toBe('!');
    expect(icon.classList.contains('link-item-status-icon--temporarily-offline')).toBe(true);
    expect(icon.getAttribute('data-tooltip')).toContain('Temporarily offline');
  });

  it('should not render a status icon when no status is set', () => {
    const link = {
      name: 'Test Link',
      url: 'https://example.com',
    };

    renderLink(container, link);

    const linkElement = container.querySelector('a.link-item');
    expect(linkElement.querySelector('.link-item-status-icon')).toBeFalsy();
    expect(linkElement.hasAttribute('data-status')).toBe(false);
  });

});

describe('renderCategory', () => {
  let container;

  beforeEach(() => {
    container = document.createElement('div');
  });

  it('should render a category with links', () => {
    const category = {
      id: 'test-category',
      title: 'Test Category',
      links: [
        { name: 'Link 1', url: 'https://example1.com' },
        { name: 'Link 2', url: 'https://example2.com' },
      ],
    };

    renderCategory(container, category);

    const section = container.querySelector('section.category-section');
    expect(section).toBeTruthy();
    expect(section.getAttribute('data-category-id')).toBe('test-category');

    const title = section.querySelector('h2.category-title');
    expect(title).toBeTruthy();
    expect(title.textContent).toBe('Test Category');
    expect(title.id).toBe('category-test-category');

    const linksContainer = section.querySelector('.links-container');
    expect(linksContainer).toBeTruthy();
    expect(linksContainer.getAttribute('role')).toBe('list');

    const links = linksContainer.querySelectorAll('a.link-item');
    expect(links.length).toBe(2);
  });

  it('should mark categories with exactly 10 links as wide', () => {
    const category = {
      id: 'builds',
      title: 'BUILDS-\\GUIDES',
      links: Array.from({ length: 10 }, (_, index) => ({
        name: `Link ${index + 1}`,
        url: `https://example${index + 1}.com`,
      })),
    };

    renderCategory(container, category);

    const section = container.querySelector('section.category-section');
    expect(section.classList.contains('wide')).toBe(true);
  });

  it('should not mark categories with fewer than 10 links as wide', () => {
    const category = {
      id: 'trade',
      title: 'TRADE',
      links: Array.from({ length: 9 }, (_, index) => ({
        name: `Link ${index + 1}`,
        url: `https://example${index + 1}.com`,
      })),
    };

    renderCategory(container, category);

    const section = container.querySelector('section.category-section');
    expect(section.classList.contains('wide')).toBe(false);
  });

  it('should mark categories with more than 10 links as wide', () => {
    const category = {
      id: 'game-overlay',
      title: 'GAME OVERLAY',
      links: Array.from({ length: 11 }, (_, index) => ({
        name: `Link ${index + 1}`,
        url: `https://example${index + 1}.com`,
      })),
    };

    renderCategory(container, category);

    const section = container.querySelector('section.category-section');
    expect(section.classList.contains('wide')).toBe(true);
  });
});

describe('renderAllCategories', () => {
  let container;

  beforeEach(() => {
    container = document.createElement('div');
  });

  it('should render multiple categories', () => {
    const categories = [
      {
        id: 'cat1',
        title: 'Category 1',
        links: [{ name: 'Link 1', url: 'https://example1.com' }],
      },
      {
        id: 'cat2',
        title: 'Category 2',
        links: [{ name: 'Link 2', url: 'https://example2.com' }],
      },
    ];

    renderAllCategories(container, categories);

    const sections = container.querySelectorAll('section.category-section');
    expect(sections.length).toBe(2);
  });

  it('should display empty state when no categories', () => {
    renderAllCategories(container, []);

    const emptyState = container.querySelector('.empty-state');
    expect(emptyState).toBeTruthy();
    expect(emptyState.textContent).toBe('No categories available.');
    expect(emptyState.getAttribute('role')).toBe('status');
  });

  it('should handle null categories gracefully', () => {
    renderAllCategories(container, null);

    const emptyState = container.querySelector('.empty-state');
    expect(emptyState).toBeTruthy();
  });
});

