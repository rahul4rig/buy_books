import { createContext, useContext, useState, useEffect } from 'react';
import { settingsApi } from '../services/storeApi.js';

const StoreSettingsContext = createContext(null);

export function StoreSettingsProvider({ children }) {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    settingsApi
      .get()
      .then((data) => {
        if (data) {
          setSettings(data);
          if (data.store_name) {
            document.title = `${data.store_name} — Online Bookstore`;
          }
        }
      })
      .catch(() => {});
  }, []);

  return (
    <StoreSettingsContext.Provider value={{ settings }}>
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  return useContext(StoreSettingsContext) || { settings: null };
}
