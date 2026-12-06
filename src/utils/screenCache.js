const cache = new Map();

export const getScreenCache = (key, fallback = null) => {
  if (!cache.has(key)) return fallback;
  return cache.get(key);
};

export const setScreenCache = (key, value) => {
  cache.set(key, value);
  return value;
};

export const clearScreenCache = () => {
  cache.clear();
};
