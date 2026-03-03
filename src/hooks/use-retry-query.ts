import { useQuery, type UseQueryOptions } from "@tanstack/react-query";

/**
 * Wrapper around useQuery with sensible retry & stale-time defaults
 * for network-resilient data fetching.
 */
export function useRetryQuery<T>(
  key: string[],
  fn: () => Promise<T>,
  options?: Partial<UseQueryOptions<T, Error>>
) {
  return useQuery<T, Error>({
    queryKey: key,
    queryFn: fn,
    retry: 2,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}
