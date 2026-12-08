import { useCallback, useState } from 'react';

export function usePagination(initialSize = 10) {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(initialSize);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const applyPageResponse = useCallback((pageRes) => {
    if (!pageRes) return;
    setPage(pageRes.page ?? 0);
    setSize(pageRes.size ?? initialSize);
    setTotalElements(pageRes.totalElements ?? 0);
    setTotalPages(Math.max(1, pageRes.totalPages ?? 1));
  }, [initialSize]);

  const resetPage = useCallback(() => setPage(0), []);

  return {
    page,
    size,
    totalElements,
    totalPages,
    setPage,
    setSize,
    applyPageResponse,
    resetPage,
  };
}
