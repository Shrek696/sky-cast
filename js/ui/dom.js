/** @module ui/dom
 * Small DOM construction helpers shared by the UI modules. They never parse markup:
 * every string reaches the page through textContent or an attribute.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const SPRITE_URL = 'assets/icons/sprite.svg';

/**
 * Set or remove attributes. `true` sets an empty attribute, `false`, null and undefined remove it.
 * @param {Element} node
 * @param {Record<string, string|boolean|number|null|undefined>} attrs
 * @returns {Element}
 */
export function setAttrs(node, attrs) {
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) node.removeAttribute(name);
    else node.setAttribute(name, value === true ? '' : String(value));
  }
  return node;
}

/**
 * Create an element.
 * @param {string} tag
 * @param {{className?: string, text?: string, attrs?: Record<string, any>, children?: Array<Node|null|false>}} [options]
 * @returns {HTMLElement}
 */
export function el(tag, { className, text, attrs, children } = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  if (attrs) setAttrs(node, attrs);
  if (children) node.append(...children.filter(Boolean));
  return node;
}

/**
 * Create a decorative SVG icon that references the shared sprite.
 * @param {string} name Sprite symbol id.
 * @param {string} [className]
 * @returns {SVGSVGElement}
 */
export function icon(name, className = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', `sc-icon ${className}`.trim());
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `${SPRITE_URL}#${name}`);
  svg.append(use);
  return svg;
}

/**
 * Point an existing sprite icon at another symbol.
 * @param {SVGSVGElement} svg
 * @param {string} name
 */
export function setIcon(svg, name) {
  svg.firstElementChild.setAttribute('href', `${SPRITE_URL}#${name}`);
}

/**
 * Create a placeholder block that shimmers while content loads.
 * @param {string} [className]
 * @returns {HTMLSpanElement}
 */
export function skeleton(className = '') {
  return el('span', { className: `sc-skeleton ${className}`.trim(), attrs: { 'aria-hidden': 'true' } });
}

/**
 * Create a button with an optional icon and visible text.
 * @param {{className?: string, text?: string, label?: string, iconName?: string, iconClass?: string, attrs?: Record<string, any>, onClick?: (event: MouseEvent) => void, signal?: AbortSignal}} options
 * @returns {HTMLButtonElement}
 */
export function button({ className = 'sc-button', text, label, iconName, iconClass, attrs, onClick, signal }) {
  const node = el('button', { className, attrs: { type: 'button', 'aria-label': label, ...attrs } });
  if (iconName) node.append(icon(iconName, iconClass));
  if (text) node.append(el('span', { className: 'sc-button__text', text }));
  if (onClick) node.addEventListener('click', onClick, { signal });
  return node;
}

/**
 * Create a segmented control made of pressed-state buttons.
 * @param {{label: string, options: Array<{value: string, text: string, detail?: string}>, value: string, onChange: (value: string) => void, signal?: AbortSignal}} config
 * @returns {{element: HTMLDivElement, setValue: (value: string) => void}}
 */
export function createSegmented({ label, options, value, onChange, signal }) {
  const element = el('div', { className: 'sc-segmented', attrs: { role: 'group', 'aria-label': label } });
  const buttons = new Map();
  for (const option of options) {
    const node = el('button', {
      attrs: { type: 'button', 'data-value': option.value, 'aria-pressed': 'false' },
      children: [el('span', { text: option.text })]
    });
    if (option.detail) node.append(el('span', { className: 'sc-segmented__detail', text: option.detail }));
    node.addEventListener('click', () => onChange(option.value), { signal });
    buttons.set(option.value, node);
    element.append(node);
  }

  /** Reflect the selected value in each button's pressed state. */
  function setValue(next) {
    for (const [optionValue, node] of buttons) node.setAttribute('aria-pressed', String(optionValue === next));
  }
  setValue(value);
  return { element, setValue };
}
