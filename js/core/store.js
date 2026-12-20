/**
 * Create a shallow state store with synchronous subscriptions.
 * @param {object} initialState
 * @returns {{getState: Function, setState: Function, subscribe: Function}}
 */
export function createStore(initialState) {
  let state = { ...initialState };
  const subscribers = new Set();

  return {
    /** Read the current state snapshot. */
    getState() {
      return state;
    },
    /** Shallow-merge a patch and notify listeners with the new and previous state. */
    setState(patch) {
      const previousState = state;
      const nextState = { ...previousState, ...patch };
      state = nextState;
      for (const subscriber of [...subscribers]) subscriber(nextState, previousState);
    },
    /** Subscribe to changes and return an unsubscribe function. */
    subscribe(fn) {
      subscribers.add(fn);
      return () => { subscribers.delete(fn); };
    }
  };
}
