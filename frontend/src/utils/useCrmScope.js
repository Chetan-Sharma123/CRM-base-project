import { useCallback, useState } from 'react';

const STORAGE_KEY = 'crm_admin_scope';

/**
 * Persist the admin's Team View / My Records preference across CRM tabs in sessionStorage.
 */
export function useCrmScope() {
  const [scope, setScopeState] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      return saved === 'mine' ? 'mine' : 'all';
    } catch {
      return 'all';
    }
  });

  const setScope = useCallback((nextScope) => {
    const normalized = nextScope === 'mine' ? 'mine' : 'all';
    setScopeState(normalized);
    try {
      sessionStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // Ignore storage quota/privacy mode errors.
    }
  }, []);

  return [scope, setScope];
}
