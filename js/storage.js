// localStorage 안전 래퍼. 저장이 막힌 브라우저에서도 앱이 멈추지 않는다.

export function createStorage(getStore = () => globalThis.localStorage) {
  return {
    get(key) {
      try {
        return getStore().getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        getStore().setItem(key, value);
        return true;
      } catch {
        return false;
      }
    },
  };
}

export const storage = createStorage();
