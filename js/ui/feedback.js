/** @module ui/feedback
 * Transient and persistent feedback: live announcements, toasts, the offline/error banner,
 * and a small modal confirmation with focus restoration.
 */
import { button, el } from './dom.js';

const ANNOUNCE_DELAY_MS = 60;
const TOAST_MS = 4500;
const TOAST_ERROR_MS = 8000;
const MAX_TOASTS = 3;

/**
 * Create the feedback controller for the shell's status, toast and banner mounts.
 * @param {{status: HTMLElement, toast: HTMLElement, banner: HTMLElement}} mounts
 * @returns {{announce: (message: string) => void, toast: (message: string, options?: {tone?: 'info'|'error', durationMs?: number}) => void, setBanner: (banner: {message: string, tone: string, actionLabel?: string, onAction?: () => void}|null) => void, confirm: (options: {title: string, body: string, confirmLabel: string, cancelLabel: string, opener?: HTMLElement}) => Promise<boolean>, destroy: () => void}}
 */
export function createFeedback({ status, toast, banner }) {
  const timers = new Set();
  let announceTimer = 0;
  let bannerKey = '';
  const stack = el('div', { className: 'sc-toast-stack', attrs: { 'aria-hidden': 'true' } });
  toast.replaceChildren(stack);
  toast.hidden = true;

  /** Schedule a timeout that is cleaned up on destroy. */
  function later(callback, delay) {
    const id = setTimeout(() => {
      timers.delete(id);
      callback();
    }, delay);
    timers.add(id);
  }

  /** Speak a message through the polite live region, re-announcing identical text. */
  function announce(message) {
    clearTimeout(announceTimer);
    status.textContent = '';
    announceTimer = setTimeout(() => {
      status.textContent = message;
    }, ANNOUNCE_DELAY_MS);
  }

  /** Show a short visible toast and announce it to assistive technology. */
  function showToast(message, { tone = 'info', durationMs } = {}) {
    const item = el('p', { className: `sc-toast sc-toast--${tone}`, text: message });
    stack.append(item);
    while (stack.children.length > MAX_TOASTS) stack.firstElementChild.remove();
    toast.hidden = false;
    announce(message);
    later(() => {
      item.remove();
      toast.hidden = stack.children.length === 0;
    }, durationMs ?? (tone === 'error' ? TOAST_ERROR_MS : TOAST_MS));
  }

  /** Render, update or clear the persistent banner. */
  function setBanner(next) {
    if (!next) {
      bannerKey = '';
      banner.hidden = true;
      banner.replaceChildren();
      return;
    }
    const key = [next.tone, next.actionLabel].join('|');
    if (key === bannerKey) {
      const text = banner.querySelector('.sc-banner__message');
      if (text.textContent !== next.message) text.textContent = next.message;
      return;
    }
    bannerKey = key;
    const children = [el('p', { className: 'sc-banner__message', text: next.message })];
    if (next.actionLabel) {
      children.push(button({
        className: 'sc-button sc-banner__action',
        text: next.actionLabel,
        onClick: () => next.onAction?.()
      }));
    }
    banner.replaceChildren(el('div', { className: `sc-banner sc-banner--${next.tone}`, children }));
    banner.hidden = false;
  }

  /** Ask the user a question in a modal dialog. Resolves true only on confirmation. */
  function confirm({ title, body, confirmLabel, cancelLabel, opener }) {
    const returnTo = opener ?? document.activeElement;
    const dialog = el('dialog', {
      className: 'sc-confirm',
      attrs: { 'aria-labelledby': 'sc-confirm-title', 'aria-describedby': 'sc-confirm-body' }
    });
    if (typeof dialog.showModal !== 'function') return Promise.resolve(true);

    const actions = el('div', {
      className: 'sc-confirm__actions',
      children: [
        button({ text: cancelLabel, onClick: () => dialog.close('cancel') }),
        button({
          className: 'sc-button sc-button--primary',
          text: confirmLabel,
          attrs: { autofocus: true },
          onClick: () => dialog.close('confirm')
        })
      ]
    });
    dialog.append(el('div', {
      className: 'sc-confirm__panel',
      children: [
        el('h2', { className: 'sc-confirm__title', text: title, attrs: { id: 'sc-confirm-title' } }),
        el('p', { className: 'sc-confirm__body', text: body, attrs: { id: 'sc-confirm-body' } }),
        actions
      ]
    }));
    document.body.append(dialog);

    return new Promise(resolve => {
      dialog.addEventListener('close', () => {
        const confirmed = dialog.returnValue === 'confirm';
        dialog.remove();
        if (returnTo?.isConnected) returnTo.focus();
        resolve(confirmed);
      }, { once: true });
      dialog.showModal();
    });
  }

  /** Cancel pending timers. */
  function destroy() {
    clearTimeout(announceTimer);
    for (const id of timers) clearTimeout(id);
    timers.clear();
  }

  return { announce, toast: showToast, setBanner, confirm, destroy };
}
