import { useCallback, useState } from 'react';

const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const execute = useCallback(async (apiCall) => {
    setLoading(true);
    setError('');
    try {
      const response = await apiCall();
      return response;
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Request failed');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    execute,
    clearError: () => setError(''),
  };
};

export default useApi;
