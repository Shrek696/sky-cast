/** @module ui/welcome
 * Compact first-run panel: use my location (explained up front) and a few popular cities.
 */
import { button, el } from './dom.js';
import { POPULAR_CITIES, TEXT } from './strings.js';

/**
 * Create the welcome panel inside its mount.
 * @param {HTMLElement} mount
 * @param {{onLocate: (opener: HTMLElement) => void, onSelectCity: (location: object) => void}} hooks
 * @returns {{update: (state: {visible: boolean, locating: boolean, message: string}) => void, destroy: () => void}}
 */
export function createWelcomeView(mount, { onLocate, onSelectCity }) {
  const lifetime = new AbortController();
  const { signal } = lifetime;

  const locateButton = button({
    className: 'sc-button sc-button--primary sc-welcome__locate',
    text: TEXT.welcomeLocate,
    iconName: 'location',
    attrs: { 'aria-describedby': 'sc-welcome-note' },
    onClick: () => onLocate(locateButton),
    signal
  });
  const locateText = locateButton.querySelector('.sc-button__text');
  const message = el('p', { className: 'sc-welcome__message', attrs: { hidden: true } });
  const cities = POPULAR_CITIES.map(city => el('li', {
    children: [button({
      className: 'sc-chip sc-welcome__city',
      text: city.name,
      onClick: () => onSelectCity(city),
      signal
    })]
  }));

  const root = el('div', {
    className: 'sc-card sc-welcome',
    children: [
      el('div', { className: 'sc-welcome__intro', children: [
        el('h2', { className: 'sc-welcome__title', text: TEXT.welcomeTitle }),
        el('p', { className: 'sc-sr-only', text: TEXT.welcomeLead })
      ] }),
      el('div', { className: 'sc-welcome__locate-group', children: [
        locateButton,
        el('p', { className: 'sc-welcome__note', text: TEXT.welcomeExplain, attrs: { id: 'sc-welcome-note' } }),
        message
      ] }),
      el('div', { className: 'sc-welcome__popular', children: [
        el('h3', { className: 'sc-welcome__subtitle', text: TEXT.welcomePopular, attrs: { id: 'sc-welcome-popular' } }),
        el('ul', { className: 'sc-welcome__cities', attrs: { 'aria-labelledby': 'sc-welcome-popular' }, children: cities })
      ] })
    ]
  });
  mount.replaceChildren(root);
  mount.hidden = true;

  return {
    /** Show or hide the panel and reflect the locating state and any guidance message. */
    update({ visible, locating, message: text }) {
      mount.hidden = !visible;
      locateButton.setAttribute('aria-busy', String(locating));
      locateButton.toggleAttribute('data-busy', locating);
      locateText.textContent = locating ? TEXT.welcomeLocating : TEXT.welcomeLocate;
      message.textContent = text;
      message.hidden = !text;
    },
    /** Remove listeners and empty the mount. */
    destroy() {
      lifetime.abort();
      mount.replaceChildren();
    }
  };
}
