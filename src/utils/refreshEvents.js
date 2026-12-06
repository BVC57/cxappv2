const listeners = new Set();

export const subscribeAppRefresh = (listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const emitAppRefresh = (reason = "global") => {
  listeners.forEach((listener) => {
    try {
      listener(reason);
    } catch {
      // ignore listener failures
    }
  });
};
