import { useCallback, useMemo, useState } from 'react';
import { getDistricts, getPlaces, getStates, validateLocation } from '../data/locationHierarchy';

/**
 * Optional hook for forms that store location in separate fields.
 */
export function useLocationCascading(initial = { state: '', district: '', city: '' }) {
  const [location, setLocation] = useState(initial);

  const states = useMemo(() => getStates(), []);
  const districts = useMemo(() => getDistricts(location.state), [location.state]);
  const places = useMemo(() => getPlaces(location.state, location.district), [location.state, location.district]);

  const patch = useCallback((partial) => {
    setLocation((prev) => ({ ...prev, ...partial }));
  }, []);

  const resetAll = useCallback(() => {
    setLocation({ state: '', district: '', city: '' });
  }, []);

  const validate = useCallback(() => validateLocation(location.state, location.district, location.city), [location]);

  return {
    location,
    setLocation,
    patch,
    resetAll,
    states,
    districts,
    places,
    validate,
  };
}
