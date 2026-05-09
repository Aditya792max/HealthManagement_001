import { useCallback, useState } from 'react';

const useMutation = (mutator) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const execute = useCallback(
    async (...args) => {
      setLoading(true);
      setError('');
      try {
        return await mutator(...args);
      } catch (err) {
        setError(err?.response?.data?.message || err.message || 'Mutation failed');
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [mutator],
  );

  return {
    loading,
    error,
    execute,
    clearError: () => setError(''),
  };
};

export default useMutation;
