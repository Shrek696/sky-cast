/** @module ui/favorites
 * Saved cities with their current temperature, selection and removal, and an empty state.
 */
import { locationKey } from '../core/storage.js';
import { describeWeather } from '../core/wmo.js';
import { button, el, icon, skeleton } from './dom.js';
import { TEXT, formatTemperature, locationSubtitle } from './strings.js';

/**
 * Create the favorites view.
 * @param {HTMLElement} mount The #favorites aside.
 * @param {{onSelect: (location: object) => void, onRemove: (location: object) => void}} hooks
 * @returns {{update: (state: {favorites: object[], activeKey: string, weather: Record<string, object>, loading: boolean, units: string}) => void, destroy: () => void}}
 */
export function createFavoritesView(mount, { onSelect, onRemove }) {
  const lifetime = new AbortController();
  const { signal } = lifetime;
  let focusIndex = -1;

  const heading = el('h2', { className: 'sc-heading sc-favorites__title', text: TEXT.favoritesTitle, attrs: { tabindex: '-1' } });
  heading.prepend(icon('star'));
  const list = el('ul', { className: 'sc-favorites__list' });
  const empty = el('p', { className: 'sc-favorites__empty', children: [
    el('span', { text: TEXT.favoritesEmpty })
  ] });
  mount.replaceChildren(heading, list, empty);

  /** Build the right-hand reading: icon and temperature, or placeholders. */
  function readingNodes(entry, loading, units) {
    if (entry) {
      const weather = describeWeather(entry.weatherCode, entry.isDay);
      return [
        icon(weather.icon, 'sc-favorites__icon'),
        el('span', { className: 'sc-favorites__temp', text: formatTemperature(entry.temperatureC, units) }),
        el('span', { className: 'sc-sr-only', text: weather.label })
      ];
    }
    if (loading) return [skeleton('sc-favorites__skeleton-icon'), skeleton('sc-favorites__skeleton-temp')];
    return [el('span', { className: 'sc-favorites__temp', text: TEXT.missing })];
  }

  /** Build one row: a select button plus a remove button. */
  function rowNode(location, index, state) {
    const key = locationKey(location);
    const detail = locationSubtitle(location);
    const select = el('button', {
      className: 'sc-favorites__select',
      attrs: { type: 'button', 'aria-current': key === state.activeKey ? 'true' : false },
      children: [
        el('span', { className: 'sc-favorites__text', children: [
          el('span', { className: 'sc-favorites__name', text: location.name }),
          detail ? el('span', { className: 'sc-favorites__detail', text: detail }) : null
        ] }),
        el('span', { className: 'sc-favorites__reading', children: readingNodes(state.weather[key], state.loading, state.units) })
      ]
    });
    select.addEventListener('click', () => onSelect(location), { signal });
    const remove = button({
      className: 'sc-icon-button sc-favorites__remove',
      label: `Remove ${location.name} from favorites`,
      iconName: 'close',
      onClick: () => {
        focusIndex = index;
        onRemove(location);
      },
      signal
    });
    return el('li', { className: 'sc-favorites__item', children: [select, remove] });
  }

  /** After a removal, put focus on the neighbouring row, or the heading when none remain. */
  function restoreFocus() {
    if (focusIndex < 0) return;
    const rows = list.querySelectorAll('.sc-favorites__select');
    const target = rows[Math.min(focusIndex, rows.length - 1)] ?? heading;
    focusIndex = -1;
    target.focus();
  }

  /** Remember which control inside the list has focus so a re-render does not drop it. */
  function captureFocus() {
    const active = document.activeElement;
    const row = active instanceof Element ? active.closest('.sc-favorites__item') : null;
    if (!row || !list.contains(row)) return null;
    return { index: [...list.children].indexOf(row), remove: active.classList.contains('sc-favorites__remove') };
  }

  /** Put focus back on the same control after a re-render. */
  function reapplyFocus(captured) {
    const row = list.children[captured.index];
    const selector = captured.remove ? '.sc-favorites__remove' : '.sc-favorites__select';
    row?.querySelector(selector)?.focus();
  }

  return {
    /** Render the list for the given favorites and their fetched readings. */
    update(state) {
      const { favorites, loading } = state;
      const captured = focusIndex < 0 ? captureFocus() : null;
      list.replaceChildren(...favorites.map((location, index) => rowNode(location, index, state)));
      list.hidden = favorites.length === 0;
      empty.hidden = favorites.length > 0;
      mount.setAttribute('aria-busy', String(loading));
      restoreFocus();
      if (captured) reapplyFocus(captured);
    },
    /** Remove listeners and empty the mount. */
    destroy() {
      lifetime.abort();
      mount.replaceChildren();
    }
  };
}
