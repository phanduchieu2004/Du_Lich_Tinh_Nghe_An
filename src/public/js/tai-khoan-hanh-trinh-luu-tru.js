(() => {
  const ITINERARY_PREFIX = 'atlas-nghe-an-itinerary::';
  const LATER_PREFIX = 'atlas-nghe-an-later-places::';
  const LEGACY_ITINERARY_KEY = 'atlas-nghe-an-itinerary';

  let resolvedScope = null;
  let pendingPromise = null;

  function detectCandidateRoles() {
    const accountMenu = document.querySelector('[data-account-menu]');
    const role = accountMenu?.dataset?.accountRole;
    if (role === 'admin' || role === 'area-manager' || role === 'user') {
      return [role];
    }
    return ['user', 'area-manager', 'admin'];
  }

  function sessionEndpointFor(role) {
    if (role === 'admin') return '/api/admin/session';
    if (role === 'area-manager') return '/api/area-manager/session';
    return '/api/user/session';
  }

  async function resolveAccountScope({ force = false } = {}) {
    if (resolvedScope && !force) return resolvedScope;
    if (pendingPromise && !force) return pendingPromise;

    const candidateRoles = detectCandidateRoles();

    pendingPromise = (async () => {
      for (const role of candidateRoles) {
        const endpoint = sessionEndpointFor(role);
        try {
          const response = await fetch(endpoint, {
            credentials: 'same-origin',
            cache: 'no-store',
          });
          if (!response.ok) continue;
          const data = await response.json().catch(() => null);
          const identifier =
            (typeof data?.email === 'string' && data.email.trim()) ||
            (data?.id !== undefined && data?.id !== null
              ? String(data.id).trim()
              : '');
          if (identifier) {
            resolvedScope = {
              scopeKey: `${role}:${identifier.toLowerCase()}`,
              role,
              email: typeof data?.email === 'string' ? data.email.trim() : null,
              displayName:
                (typeof data?.fullName === 'string' && data.fullName.trim()) ||
                (typeof data?.displayName === 'string' &&
                  data.displayName.trim()) ||
                null,
              authenticated: true,
            };
            return resolvedScope;
          }
        } catch {
          // Continue to next role or fallback to guest.
        }
      }

      resolvedScope = {
        scopeKey: 'guest',
        role: 'guest',
        email: null,
        displayName: null,
        authenticated: false,
      };
      return resolvedScope;
    })();

    try {
      return await pendingPromise;
    } finally {
      pendingPromise = null;
    }
  }

  function getScopeKeySync() {
    return resolvedScope?.scopeKey || 'guest';
  }

  function itineraryStorageKey(scopeKey) {
    return `${ITINERARY_PREFIX}${scopeKey || getScopeKeySync()}`;
  }

  function laterStorageKey(scopeKey) {
    return `${LATER_PREFIX}${scopeKey || getScopeKeySync()}`;
  }

  function readItinerary(scopeKey) {
    try {
      const raw = window.localStorage.getItem(itineraryStorageKey(scopeKey));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.placeIds)) return null;
      return {
        placeIds: parsed.placeIds.map(String),
        profile: parsed.profile === 'walking' ? 'walking' : 'driving',
      };
    } catch {
      return null;
    }
  }

  function writeItinerary(data, scopeKey) {
    try {
      window.localStorage.setItem(
        itineraryStorageKey(scopeKey),
        JSON.stringify({
          placeIds: Array.isArray(data?.placeIds)
            ? data.placeIds.map(String)
            : [],
          profile: data?.profile === 'walking' ? 'walking' : 'driving',
          updatedAt: Date.now(),
        }),
      );
      return true;
    } catch {
      return false;
    }
  }

  function clearItinerary(scopeKey) {
    try {
      window.localStorage.removeItem(itineraryStorageKey(scopeKey));
      window.localStorage.removeItem(LEGACY_ITINERARY_KEY);
      return true;
    } catch {
      return false;
    }
  }

  function readLaterPlaces(scopeKey) {
    try {
      const raw = window.localStorage.getItem(laterStorageKey(scopeKey));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((item) => typeof item === 'string')
        : [];
    } catch {
      return [];
    }
  }

  function writeLaterPlaces(keys, scopeKey) {
    try {
      window.localStorage.setItem(
        laterStorageKey(scopeKey),
        JSON.stringify(
          Array.isArray(keys)
            ? keys.filter((item) => typeof item === 'string')
            : [],
        ),
      );
      return true;
    } catch {
      return false;
    }
  }

  window.AccountItineraryStore = {
    resolveAccountScope,
    getScopeKeySync,
    itineraryStorageKey,
    laterStorageKey,
    readItinerary,
    writeItinerary,
    clearItinerary,
    readLaterPlaces,
    writeLaterPlaces,
  };
})();
