import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { getErrorMessage } from '../services/api';

export default function useHabits(params = {}) {
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value && value !== 'all')).toString();
  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/habits${query ? `?${query}` : ''}`);
      setHabits(data.data.habits);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => { refresh(); }, [refresh]);
  return { habits, setHabits, loading, error, refresh };
}
