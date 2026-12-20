/** @module ui/settings
 * The settings dialog interior (units, theme, animations, about) and the header units toggle.
 */
import { button, createSegmented, el } from './dom.js';
import { OPTIONS, TEXT } from './strings.js';

const OPEN_METEO_URL = 'https://open-meteo.com/';
const OPEN_METEO_LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';
const PHOTON_URL = 'https://photon.komoot.io/';
const OSM_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright';

/** Create an external link that cannot reach back into the opener. */
function externalLink(href, text) {
  return el('a', { className: 'sc-settings__link', text, attrs: { href, target: '_blank', rel: 'noopener noreferrer' } });
}

/**
 * Create the header °C/°F toggle.
 * @param {HTMLElement} mount The #units mount.
 * @param {{onChange: (units: 'metric'|'imperial') => void}} hooks
 * @returns {{update: (units: string) => void, destroy: () => void}}
 */
export function createUnitsToggle(mount, { onChange }) {
  const lifetime = new AbortController();
  const control = createSegmented({
    label: TEXT.unitsLabel,
    options: OPTIONS.headerUnits,
    value: 'metric',
    onChange,
    signal: lifetime.signal
  });
  mount.replaceChildren(control.element);
  return {
    /** Reflect the active unit system. */
    update(units) {
      control.setValue(units);
    },
    /** Remove listeners and empty the mount. */
    destroy() {
      lifetime.abort();
      mount.replaceChildren();
    }
  };
}

/**
 * Create the settings dialog.
 * @param {HTMLDialogElement} dialog The #settings dialog.
 * @param {{onChange: (patch: object) => void}} hooks
 * @returns {{open: (opener: HTMLElement) => void, close: () => void, update: (settings: object) => void, destroy: () => void}}
 */
export function createSettingsDialog(dialog, { onChange }) {
  const lifetime = new AbortController();
  const { signal } = lifetime;
  let opener = null;

  const controls = {
    units: createSegmented({ label: TEXT.settingsUnits, options: OPTIONS.units, value: 'metric', signal, onChange: value => onChange({ units: value }) }),
    theme: createSegmented({ label: TEXT.settingsTheme, options: OPTIONS.theme, value: 'system', signal, onChange: value => onChange({ theme: value }) }),
    animations: createSegmented({ label: TEXT.settingsMotion, options: OPTIONS.animations, value: 'auto', signal, onChange: value => onChange({ animations: value }) })
  };

  /** One labelled group of controls. */
  function group(id, title, control, hint) {
    return el('div', { className: 'sc-settings__group', children: [
      el('h3', { className: 'sc-settings__label', text: title, attrs: { id } }),
      control.element,
      hint ? el('p', { className: 'sc-settings__hint', text: hint }) : null
    ] });
  }

  const closeButton = button({
    className: 'sc-icon-button sc-settings__close',
    label: TEXT.settingsClose,
    iconName: 'close',
    onClick: () => close(),
    signal
  });
  const panel = el('div', { className: 'sc-settings__panel', children: [
    el('div', { className: 'sc-settings__head', children: [
      el('h2', { className: 'sc-settings__title', text: TEXT.settingsTitle, attrs: { id: 'sc-settings-title' } }),
      closeButton
    ] }),
    group('sc-settings-units', TEXT.settingsUnits, controls.units),
    group('sc-settings-theme', TEXT.settingsTheme, controls.theme),
    group('sc-settings-motion', TEXT.settingsMotion, controls.animations, TEXT.settingsMotionHint),
    el('div', { className: 'sc-settings__about', children: [
      el('h3', { className: 'sc-settings__label', text: TEXT.aboutTitle }),
      el('p', { className: 'sc-settings__text', children: [
        document.createTextNode(`${TEXT.aboutData} `),
        externalLink(OPEN_METEO_URL, 'Open-Meteo.com'),
        document.createTextNode(' ('),
        externalLink(OPEN_METEO_LICENSE_URL, 'CC BY 4.0'),
        document.createTextNode(').')
      ] }),
      el('p', { className: 'sc-settings__text', children: [
        document.createTextNode(`${TEXT.aboutPlaces} `),
        externalLink(PHOTON_URL, 'Photon'),
        document.createTextNode(', using \u00a9 '),
        externalLink(OSM_COPYRIGHT_URL, 'OpenStreetMap contributors'),
        document.createTextNode('.')
      ] }),
      el('p', { className: 'sc-settings__text', text: TEXT.aboutPrivacy })
    ] })
  ] });
  dialog.setAttribute('aria-labelledby', 'sc-settings-title');
  dialog.replaceChildren(panel);

  /** Close the dialog. */
  function close() {
    if (dialog.open) dialog.close();
  }

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = panel.getBoundingClientRect();
    const outside = event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom;
    if (outside) close();
  }, { signal });
  dialog.addEventListener('close', () => {
    if (opener?.isConnected) opener.focus();
    opener = null;
  }, { signal });

  return {
    /** Open as a modal and remember the trigger so focus can return to it. */
    open(trigger) {
      opener = trigger;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      closeButton.focus();
    },
    close,
    /** Reflect the stored settings in each control. */
    update(settings) {
      controls.units.setValue(settings.units);
      controls.theme.setValue(settings.theme);
      controls.animations.setValue(settings.animations);
    },
    /** Remove listeners and empty the dialog. */
    destroy() {
      lifetime.abort();
      close();
      dialog.replaceChildren();
    }
  };
}
