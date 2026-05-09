import { useCallback, useEffect, useState } from 'react';

const useFetchResource = (fetcher, dependencies = [], options = {}) => {
  const [data, setData] = useState(options.initialValue ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetcher();
      setData(response);
      return response;
    } catch (err) {
      const message = err?.response?.data?.message || err.message || 'Failed to fetch data';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, dependencies);

  useEffect(() => {
    if (options.skip) {
      return;
    }
    fetchData();
  }, [fetchData, options.skip]);

  return {
    data,
    setData,
    loading,
    error,
    refetch: fetchData,
  };
};

export default useFetchResource;
