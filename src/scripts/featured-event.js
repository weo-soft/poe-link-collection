/**
 * Featured Event Banner
 * Promotes an event flagged with `featured: true` (e.g. the PoE 2 1.0 Full Release)
 * to a banner between the game selector and the link categories, including a live countdown.
 */

import { formatDurationWithSeconds, getCountdownParts } from './events.js';

const COUNTDOWN_PARTS = ['days', 'hours', 'minutes', 'seconds'];

const TIMER_UNITS = [
  { part: 'days', label: 'Days' },
  { part: 'hours', label: 'Hours' },
  { part: 'minutes', label: 'Minutes' },
  { part: 'seconds', label: 'Seconds' },
];

/** @type {ReturnType<typeof setInterval> | null} */
let liveTimerId = null;

/** @type {HTMLElement | null} */
let activeBanner = null;

/**
 * Returns the featured event that is still relevant (not ended yet), or null.
 * When several are featured, the one with the earliest start date wins.
 * @param {Array<Object>} events
 * @param {Date} [now]
 * @returns {Object | null}
 */
export function getFeaturedEvent(events, now = new Date()) {
  if (!Array.isArray(events)) {
    return null;
  }

  const nowMs = now.getTime();
  const candidates = events.filter((event) => {
    if (!event || event.featured !== true) {
      return false;
    }
    const startMs = new Date(event.startDate).getTime();
    const endMs = new Date(event.endDate).getTime();
    if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
      return false;
    }
    return nowMs < endMs;
  });

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  return candidates[0];
}

/**
 * @param {string} part
 * @param {number} value
 * @returns {string}
 */
function formatCountdownPart(part, value) {
  return part === 'days' ? String(value) : String(value).padStart(2, '0');
}

/**
 * Builds the segmented countdown markup (same visual language as the league timers).
 * @param {HTMLElement} barEl
 */
function appendCountdownSegments(barEl) {
  TIMER_UNITS.forEach((unit, index) => {
    if (index > 0) {
      const connector = document.createElement('div');
      connector.className = 'league-countdown-connector';
      connector.setAttribute('aria-hidden', 'true');

      const lineLeft = document.createElement('span');
      lineLeft.className = 'league-countdown-connector-line';
      const gem = document.createElement('span');
      gem.className = 'league-countdown-connector-gem';
      gem.textContent = '\u25c6';
      const lineRight = document.createElement('span');
      lineRight.className = 'league-countdown-connector-line';

      connector.appendChild(lineLeft);
      connector.appendChild(gem);
      connector.appendChild(lineRight);
      barEl.appendChild(connector);
    }

    const segment = document.createElement('div');
    segment.className = 'league-countdown-segment';

    const valueEl = document.createElement('span');
    valueEl.className = 'league-countdown-value';
    valueEl.setAttribute('data-part', unit.part);

    const labelEl = document.createElement('span');
    labelEl.className = 'league-countdown-label';
    labelEl.textContent = unit.label;

    segment.appendChild(valueEl);
    segment.appendChild(labelEl);
    barEl.appendChild(segment);
  });
}

/**
 * @param {Date} date
 * @returns {string}
 */
function formatEventDay(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * @param {HTMLElement} container
 * @param {Object} event
 */
function buildBanner(container, event) {
  const inner = document.createElement('div');
  inner.className = 'featured-event-inner';

  if (event.bannerImageUrl && event.bannerImageUrl.trim().length > 0) {
    const art = document.createElement('div');
    art.className = 'featured-event-art';
    art.setAttribute('aria-hidden', 'true');

    const image = document.createElement('img');
    image.src = event.bannerImageUrl.trim();
    image.alt = '';
    image.width = 1080;
    image.height = 752;
    image.decoding = 'async';
    image.addEventListener('error', () => {
      art.remove();
    });

    art.appendChild(image);
    inner.appendChild(art);
  }

  const body = document.createElement('div');
  body.className = 'featured-event-body';

  const kicker = document.createElement('p');
  kicker.className = 'featured-event-kicker';
  kicker.textContent = 'Featured event';

  const title = document.createElement('h2');
  title.className = 'featured-event-title';
  title.id = 'featured-event-title';
  title.textContent = event.name;

  const dateLine = document.createElement('p');
  dateLine.className = 'featured-event-date';
  dateLine.textContent = formatEventDay(new Date(event.startDate));

  body.appendChild(kicker);
  body.appendChild(title);
  body.appendChild(dateLine);

  if (event.description && event.description.trim().length > 0) {
    const description = document.createElement('p');
    description.className = 'featured-event-description';
    description.textContent = event.description.trim();
    body.appendChild(description);
  }

  inner.appendChild(body);

  const countdown = document.createElement('div');
  countdown.className = 'featured-event-countdown';

  const countdownLabel = document.createElement('span');
  countdownLabel.className = 'featured-event-countdown-label';
  countdownLabel.textContent = 'Full release in';

  const bar = document.createElement('div');
  bar.className = 'league-countdown-bar featured-event-countdown-bar';
  bar.setAttribute('role', 'timer');
  bar.setAttribute('aria-live', 'off');
  appendCountdownSegments(bar);

  countdown.appendChild(countdownLabel);
  countdown.appendChild(bar);

  if (event.detailsLink && event.detailsLink.trim().length > 0) {
    const detailsLink = document.createElement('a');
    detailsLink.className = 'featured-event-cta';
    detailsLink.href = event.detailsLink.trim();
    detailsLink.target = '_blank';
    detailsLink.rel = 'noopener noreferrer';
    detailsLink.textContent = 'View event details';
    countdown.appendChild(detailsLink);
  }

  inner.appendChild(countdown);
  container.appendChild(inner);
}

/**
 * Renders the featured event banner into the given container.
 * Hides the container when there is no relevant featured event.
 * @param {HTMLElement} container - Container element (usually #featured-event)
 * @param {Array<Object>} events - Array of Event objects
 * @param {Date} [now]
 * @returns {Object | null} - The rendered event, or null when hidden
 */
export function renderFeaturedEventBanner(container, events, now = new Date()) {
  stopFeaturedEventTimer();

  if (!container) {
    return null;
  }

  container.innerHTML = '';
  container.hidden = true;
  container.removeAttribute('aria-labelledby');
  delete container.dataset.startsAt;
  delete container.dataset.endsAt;
  container.classList.remove('featured-event--live');

  const event = getFeaturedEvent(events, now);
  if (!event) {
    return null;
  }

  const startDate = new Date(event.startDate);
  const endDate = new Date(event.endDate);

  container.dataset.startsAt = startDate.toISOString();
  container.dataset.endsAt = endDate.toISOString();
  container.setAttribute('aria-labelledby', 'featured-event-title');

  buildBanner(container, event);
  container.hidden = false;
  activeBanner = container;

  syncFeaturedEventBanner(container, now.getTime());
  ensureFeaturedEventTimer();

  return event;
}

/**
 * Updates the countdown segments and the live state of a rendered banner.
 * Hides the banner when the event has ended.
 * @param {HTMLElement} container
 * @param {number} [nowMs]
 */
export function syncFeaturedEventBanner(container, nowMs = Date.now()) {
  if (!container) {
    return;
  }

  const startMs = Date.parse(container.dataset.startsAt ?? '');
  const endMs = Date.parse(container.dataset.endsAt ?? '');

  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    container.hidden = true;
    stopFeaturedEventTimer();
    return;
  }

  if (nowMs >= endMs) {
    container.hidden = true;
    stopFeaturedEventTimer();
    return;
  }

  const labelEl = container.querySelector('.featured-event-countdown-label');
  const barEl = container.querySelector('.featured-event-countdown-bar');

  if (nowMs >= startMs) {
    container.classList.add('featured-event--live');
    if (labelEl) labelEl.textContent = 'Out now';
    if (barEl) barEl.hidden = true;
    return;
  }

  container.classList.remove('featured-event--live');
  if (labelEl) labelEl.textContent = 'Full release in';
  if (barEl) barEl.hidden = false;

  const remainingMs = startMs - nowMs;
  const parts = getCountdownParts(remainingMs);

  COUNTDOWN_PARTS.forEach((part) => {
    const cell = container.querySelector(`[data-part="${part}"]`);
    if (cell) {
      cell.textContent = formatCountdownPart(part, parts[part]);
    }
  });

  if (barEl) {
    barEl.setAttribute(
      'aria-label',
      `Full release starts in ${formatDurationWithSeconds(remainingMs)}`,
    );
  }
}

/**
 * Starts the once-per-second banner refresh when a visible banner exists.
 */
function ensureFeaturedEventTimer() {
  if (!activeBanner || activeBanner.hidden) {
    stopFeaturedEventTimer();
    return;
  }

  if (liveTimerId === null) {
    liveTimerId = setInterval(() => {
      const banner = activeBanner;
      if (!banner || banner.hidden || !banner.isConnected) {
        stopFeaturedEventTimer();
        return;
      }
      syncFeaturedEventBanner(banner);
      if (banner.hidden) {
        stopFeaturedEventTimer();
      }
    }, 1000);
  }
}

/**
 * Stops the live countdown refresh (safe to call when no timer is running).
 */
export function stopFeaturedEventTimer() {
  if (liveTimerId !== null) {
    clearInterval(liveTimerId);
    liveTimerId = null;
  }
  activeBanner = null;
}
