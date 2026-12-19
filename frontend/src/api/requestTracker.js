const listeners = new Set();
let activeRequests = 0;

function notify() {
  for (const listener of listeners) {
    listener(activeRequests);
  }
}

export function startRequest() {
  activeRequests += 1;
  notify();
}

export function endRequest() {
  activeRequests = Math.max(0, activeRequests - 1);
  notify();
}

export function subscribeRequests(listener) {
  listeners.add(listener);
  listener(activeRequests);
  return () => {
    listeners.delete(listener);
  };
}
