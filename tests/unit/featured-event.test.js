import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  getFeaturedEvent,
  renderFeaturedEventBanner,
  stopFeaturedEventTimer,
  syncFeaturedEventBanner,
} from '../../src/scripts/featured-event.js';

const START = '2026-12-11T21:00:00.000Z';
const END = '2026-12-12T21:00:00.000Z';

const fullRelease = {
  id: 'poe2-full-release',
  name: 'Path of Exile 2 1.0 Full Release',
  startDate: START,
  endDate: END,
  game: 'poe2',
  type: 'event',
  featured: true,
  bannerImageUrl: '/images/PoE2_Logo.png',
  description: 'Path of Exile 2 leaves Early Access and releases as a free-to-play game.',
  detailsLink: 'https://pathofexile2.com/fullrelease',
};

const regularEvent = {
  id: 'poe2-event',
  name: 'Regular Event',
  startDate: START,
  endDate: END,
  game: 'poe2',
  type: 'event',
};

describe('getFeaturedEvent', () => {
  it('should return the event flagged as featured', () => {
    const result = getFeaturedEvent([regularEvent, fullRelease], new Date('2026-11-22T20:00:00Z'));
    expect(result).toBe(fullRelease);
  });

  it('should ignore events that are not flagged', () => {
    expect(getFeaturedEvent([regularEvent], new Date('2026-11-22T20:00:00Z'))).toBeNull();
  });

  it('should ignore featured events that already ended', () => {
    expect(getFeaturedEvent([fullRelease], new Date('2026-12-13T00:00:00Z'))).toBeNull();
  });

  it('should ignore invalid entries and non-arrays', () => {
    expect(getFeaturedEvent(null)).toBeNull();
    expect(
      getFeaturedEvent([{ ...fullRelease, startDate: 'not-a-date' }, { featured: true }, null]),
    ).toBeNull();
  });

  it('should prefer the earliest featured event when several are active', () => {
    const later = {
      ...fullRelease,
      id: 'later',
      startDate: '2027-01-01T00:00:00.000Z',
      endDate: '2027-01-02T00:00:00.000Z',
    };
    const result = getFeaturedEvent([later, fullRelease], new Date('2026-11-22T20:00:00Z'));
    expect(result.id).toBe('poe2-full-release');
  });
});

describe('renderFeaturedEventBanner', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-22T20:00:00Z'));
    document.body.innerHTML = '<section id="featured-event" class="featured-event" hidden></section>';
  });

  afterEach(() => {
    stopFeaturedEventTimer();
    vi.useRealTimers();
  });

  it('should render title, date, description and details link', () => {
    const container = document.getElementById('featured-event');
    const rendered = renderFeaturedEventBanner(container, [fullRelease]);

    expect(rendered).toBe(fullRelease);
    expect(container.hidden).toBe(false);
    expect(container.getAttribute('aria-labelledby')).toBe('featured-event-title');
    expect(container.querySelector('.featured-event-title').textContent).toBe(fullRelease.name);
    expect(container.querySelector('.featured-event-date').textContent).toContain('December 11, 2026');
    expect(container.querySelector('.featured-event-description').textContent).toBe(
      fullRelease.description,
    );

    const link = container.querySelector('.featured-event-cta');
    expect(link.href).toBe(fullRelease.detailsLink);
    expect(link.target).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('should show the remaining time until the release', () => {
    const container = document.getElementById('featured-event');
    renderFeaturedEventBanner(container, [fullRelease]);

    const label = container.querySelector('.featured-event-countdown-label');
    expect(label.textContent).toBe('Full release in');
    expect(container.querySelector('[data-part="days"]').textContent).toBe('19');
    expect(container.querySelector('[data-part="hours"]').textContent).toBe('01');
    expect(container.querySelector('[data-part="minutes"]').textContent).toBe('00');
    expect(container.querySelector('[data-part="seconds"]').textContent).toBe('00');
  });

  it('should tick once per second', () => {
    const container = document.getElementById('featured-event');
    renderFeaturedEventBanner(container, [fullRelease]);

    vi.advanceTimersByTime(1000);

    expect(container.querySelector('[data-part="hours"]').textContent).toBe('00');
    expect(container.querySelector('[data-part="minutes"]').textContent).toBe('59');
    expect(container.querySelector('[data-part="seconds"]').textContent).toBe('59');
  });

  it('should switch to "Out now" once the release starts', () => {
    const container = document.getElementById('featured-event');
    renderFeaturedEventBanner(container, [fullRelease]);

    vi.setSystemTime(new Date('2026-12-11T22:00:00Z'));
    vi.advanceTimersByTime(1000);

    expect(container.hidden).toBe(false);
    expect(container.classList.contains('featured-event--live')).toBe(true);
    expect(container.querySelector('.featured-event-countdown-label').textContent).toBe('Out now');
    expect(container.querySelector('.featured-event-countdown-bar').hidden).toBe(true);
  });

  it('should hide the banner after the event ends', () => {
    const container = document.getElementById('featured-event');
    renderFeaturedEventBanner(container, [fullRelease]);

    vi.setSystemTime(new Date('2026-12-12T22:00:00Z'));
    vi.advanceTimersByTime(1000);

    expect(container.hidden).toBe(true);
  });

  it('should stay hidden when no featured event is present', () => {
    const container = document.getElementById('featured-event');
    const rendered = renderFeaturedEventBanner(container, [regularEvent]);

    expect(rendered).toBeNull();
    expect(container.hidden).toBe(true);
    expect(container.children).toHaveLength(0);
  });

  it('should expose an accessible timer label', () => {
    const container = document.getElementById('featured-event');
    renderFeaturedEventBanner(container, [fullRelease]);

    const bar = container.querySelector('.featured-event-countdown-bar');
    expect(bar.getAttribute('role')).toBe('timer');
    expect(bar.getAttribute('aria-label')).toContain('Full release starts in');
    expect(bar.getAttribute('aria-live')).toBe('off');
  });

  it('should ignore an invalid container', () => {
    expect(renderFeaturedEventBanner(null, [fullRelease])).toBeNull();
  });

  it('should hide the banner when its dates are invalid', () => {
    const container = document.getElementById('featured-event');
    renderFeaturedEventBanner(container, [fullRelease]);
    container.dataset.startsAt = 'not-a-date';

    syncFeaturedEventBanner(container);

    expect(container.hidden).toBe(true);
  });
});
