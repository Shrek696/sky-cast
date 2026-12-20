/** @module ui/search
 * Accessible city search combobox (ARIA 1.2 list autocomplete with a listbox popup).
 */
import { searchCities } from '../api/geocoding.js';
import { el, icon, button } from './dom.js';
import { TEXT, errorMessage, locationSubtitle } from './strings.js';

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 300;
const MAX_RESULTS = 8;
const INPUT_ID = 'sc-search-input';
const LIST_ID = 'sc-search-list';

/**
 * @param {unknown} error
 * @returns {boolean} True when the failure was a deliberate cancellation.
 */
function isAbort(error) {
  return error?.code === 'aborted' || error?.name === 'AbortError';
}

/**
 * Create the search combobox inside a mount element.
 * @param {HTMLElement} mount
 * @param {{onSelect: (location: object) => void, announce: (message: string) => void}} hooks
 * @returns {{focus: () => void, setRecent: (recent: object[]) => void, close: () => void, destroy: () => void}}
 */
export function createSearch(mount, { onSelect, announce }) {
  const lifetime = new AbortController();
  const { signal } = lifetime;
  let recent = [];
  let options = [];
  let activeIndex = -1;
  let results = null;
  let timer = 0;
  let request = null;
  let sequence = 0;
  let lastQuery = '';

  const input = el('input', {
    className: 'sc-input sc-search__input',
    attrs: {
      id: INPUT_ID,
      type: 'text',
      role: 'combobox',
      autocomplete: 'off',
      autocapitalize: 'off',
      spellcheck: 'false',
      enterkeyhint: 'search',
      placeholder: TEXT.searchPlaceholder,
      'aria-autocomplete': 'list',
      'aria-haspopup': 'listbox',
      'aria-expanded': 'false',
      'aria-controls': LIST_ID
    }
  });
  const clear = button({
    className: 'sc-icon-button sc-search__clear',
    label: TEXT.searchClear,
    iconName: 'close',
    attrs: { hidden: true }
  });
  const list = el('ul', { className: 'sc-search__list', attrs: { id: LIST_ID, role: 'listbox', hidden: true } });
  const root = el('div', {
    className: 'sc-search',
    attrs: { role: 'search', 'aria-label': TEXT.searchLabel },
    children: [
      el('label', { className: 'sc-sr-only', text: TEXT.searchLabel, attrs: { for: INPUT_ID } }),
      el('div', { className: 'sc-search__field', children: [icon('search', 'sc-search__icon'), input, clear] }),
      list
    ]
  });
  mount.replaceChildren(root);

  /** Whether the popup is displayed. */
  function isOpen() {
    return !list.hidden;
  }

  /** Hide the popup and reset keyboard selection. */
  function close() {
    cancelPending();
    list.hidden = true;
    list.replaceChildren();
    options = [];
    activeIndex = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  /** Mark one option as the active descendant. */
  function setActive(index) {
    activeIndex = index;
    options.forEach((option, position) => {
      option.node.setAttribute('aria-selected', String(position === index));
      option.node.classList.toggle('sc-search__option--active', position === index);
    });
    if (index < 0) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    input.setAttribute('aria-activedescendant', options[index].node.id);
    options[index].node.scrollIntoView({ block: 'nearest' });
  }

  /** Create the DOM node for a location option. */
  function locationNode(location, position) {
    const detail = locationSubtitle(location);
    return el('li', {
      className: 'sc-search__option',
      attrs: { id: `${LIST_ID}-option-${position}`, role: 'option', 'aria-selected': 'false' },
      children: [
        icon('location', 'sc-search__option-icon'),
        el('span', { className: 'sc-search__option-text', children: [
          el('span', { className: 'sc-search__option-name', text: location.name }),
          detail ? el('span', { className: 'sc-search__option-detail', text: detail }) : null
        ] })
      ]
    });
  }

  /**
   * Render the popup. Items are selectable locations, an optional retry action, or plain messages.
   * @param {{label?: string, heading?: string, message?: string, busy?: boolean, locations?: object[], retry?: boolean}} view
   */
  function show({ label = TEXT.searchResultsLabel, heading, message, busy = false, locations = [], retry = false }) {
    const nodes = [];
    options = [];
    if (heading) nodes.push(el('li', { className: 'sc-search__heading', text: heading, attrs: { role: 'presentation' } }));
    locations.forEach(location => {
      const node = locationNode(location, options.length);
      options.push({ node, location });
      nodes.push(node);
    });
    if (retry) {
      const node = el('li', {
        className: 'sc-search__option sc-search__option--action',
        text: TEXT.searchRetry,
        attrs: { id: `${LIST_ID}-option-${options.length}`, role: 'option', 'aria-selected': 'false' }
      });
      options.push({ node, retry: true });
      nodes.push(node);
    }
    if (message) nodes.push(el('li', { className: 'sc-search__message', text: message, attrs: { role: 'presentation' } }));
    list.replaceChildren(...nodes);
    list.setAttribute('aria-label', label);
    list.setAttribute('aria-busy', String(busy));
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    setActive(-1);
  }

  /** Show recent cities, or close when there are none. */
  function showRecent() {
    if (recent.length === 0) {
      close();
      return;
    }
    show({ label: TEXT.searchRecentLabel, heading: TEXT.searchRecent, locations: recent });
  }

  /** Choose an option: select the city or retry the search. */
  function choose(index) {
    const option = options[index];
    if (!option) return;
    if (option.retry) {
      runSearch(lastQuery);
      return;
    }
    cancelPending();
    input.value = '';
    clear.hidden = true;
    results = null;
    close();
    onSelect(option.location);
  }

  /** Cancel the debounce timer and any in-flight request. */
  function cancelPending() {
    clearTimeout(timer);
    request?.abort();
    request = null;
    sequence += 1;
  }

  /** Run a search now, ignoring any result that is no longer the latest. */
  async function runSearch(query, pickFirst = false) {
    cancelPending();
    lastQuery = query;
    const current = sequence;
    request = new AbortController();
    show({ message: TEXT.searchLoading, busy: true });
    try {
      const found = await searchCities(query, { signal: request.signal });
      if (current !== sequence) return;
      results = found.slice(0, MAX_RESULTS);
      if (results.length === 0) {
        show({ message: `No cities found for \u201c${query}\u201d.` });
        announce('No cities found.');
      } else if (pickFirst) {
        show({ locations: results });
        choose(0);
      } else {
        show({ locations: results });
        announce(`${results.length} ${results.length === 1 ? 'city' : 'cities'} found. Use the arrow keys to browse.`);
      }
    } catch (error) {
      if (current !== sequence || isAbort(error)) return;
      results = null;
      show({ message: errorMessage(error?.code, { context: 'search', retryAfter: error?.retryAfter }), retry: true });
      announce('Search failed.');
    }
  }

  /** React to typing: hint, recent list, or a debounced search. */
  function onInput() {
    const query = input.value.trim();
    clear.hidden = input.value.length === 0;
    cancelPending();
    results = null;
    if (query.length === 0) {
      showRecent();
    } else if ([...query].length < MIN_QUERY_LENGTH) {
      show({ message: TEXT.searchHint });
    } else {
      close();
      timer = setTimeout(() => runSearch(query), DEBOUNCE_MS);
    }
  }

  /** Move the active option by a step, wrapping at both ends. */
  function move(step) {
    if (options.length === 0) return;
    const next = activeIndex < 0
      ? (step > 0 ? 0 : options.length - 1)
      : (activeIndex + step + options.length) % options.length;
    setActive(next);
  }

  /** Reopen the popup for the current input value. */
  function reopen() {
    const query = input.value.trim();
    if (query.length === 0) showRecent();
    else if (results?.length) show({ locations: results });
    else if ([...query].length >= MIN_QUERY_LENGTH) runSearch(query);
    else if ([...query].length < MIN_QUERY_LENGTH) show({ message: TEXT.searchHint });
  }

  /** Handle Enter: pick the active option, the first result, or search immediately. */
  function onEnter() {
    if (activeIndex >= 0) {
      choose(activeIndex);
      return;
    }
    const query = input.value.trim();
    if (results?.length) {
      show({ locations: results });
      choose(0);
    } else if ([...query].length >= MIN_QUERY_LENGTH) {
      runSearch(query, true);
    }
  }

  /** Keyboard model: arrows move, Enter chooses, Escape closes then clears. */
  function onKeydown(event) {
    if (event.isComposing) return;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        if (!isOpen()) reopen();
        else move(event.key === 'ArrowDown' ? 1 : -1);
        break;
      case 'Enter':
        event.preventDefault();
        onEnter();
        break;
      case 'Escape':
        if (isOpen()) {
          event.preventDefault();
          close();
        } else if (input.value) {
          event.preventDefault();
          input.value = '';
          results = null;
          clear.hidden = true;
          cancelPending();
        }
        break;
      default:
    }
  }

  input.addEventListener('input', onInput, { signal });
  input.addEventListener('keydown', onKeydown, { signal });
  input.addEventListener('focus', () => {
    if (!isOpen()) reopen();
  }, { signal });
  root.addEventListener('focusout', event => {
    if (!root.contains(event.relatedTarget)) close();
  }, { signal });
  list.addEventListener('pointerdown', event => event.preventDefault(), { signal });
  list.addEventListener('click', event => {
    const index = options.findIndex(option => option.node.contains(event.target));
    if (index >= 0) choose(index);
  }, { signal });
  clear.addEventListener('click', () => {
    input.value = '';
    clear.hidden = true;
    cancelPending();
    results = null;
    input.focus();
    showRecent();
  }, { signal });

  return {
    /** Move keyboard focus to the search field. */
    focus() {
      input.focus();
    },
    /** Replace the list of recently chosen cities. */
    setRecent(next) {
      recent = next;
      if (isOpen() && input.value.trim() === '') showRecent();
    },
    close,
    /** Remove listeners, cancel requests and empty the mount. */
    destroy() {
      cancelPending();
      lifetime.abort();
      mount.replaceChildren();
    }
  };
}
