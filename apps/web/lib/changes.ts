export const EVENT = 'data-change';
export const notify = () => window.dispatchEvent(new Event(EVENT));
