import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  invalidateQueries: vi.fn(),
  handlers: new Map<string, (payload: unknown) => void>(),
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidateQueries }),
}));
vi.mock('@/contexts/BrandContext', () => ({
  useBrand: () => ({ currentBrand: { id: 'mymed-brand' }, isAllBrandsSelected: false }),
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ supabaseUser: { id: 'signed-in-user' }, isLoading: false, isRealtimeReady: true }),
}));
vi.mock('./useRealtimeStatus', () => ({
  realtimeStatusStore: {
    set: vi.fn(), snapshot: () => new Map(), subscribe: () => () => {},
    reset: vi.fn(), recordFallbackActivation: vi.fn(),
  },
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    getChannels: () => [], removeChannel: vi.fn(),
    channel: () => {
      const channel = {
        on: (_event: string, options: { table: string }, callback: (payload: unknown) => void) => {
          mocks.handlers.set(options.table, callback);
          return channel;
        },
        subscribe: vi.fn(),
      };
      return channel;
    },
  },
}));

import { useGlobalRealtime } from './useGlobalRealtime';

describe('contact outcome realtime updates', () => {
  it('refreshes an already open contact detail when its outcome changes', () => {
    const { unmount } = renderHook(() => useGlobalRealtime());
    const handler = mocks.handlers.get('contacts');
    expect(handler).toBeDefined();
    act(() => handler?.({
      new: { id: 'contact-1', brand_id: 'mymed-brand', esito_chiamata: 'Non interessato' },
      eventType: 'UPDATE', commit_timestamp: '2026-12-07T10:36:00Z',
    }));
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['contact'], exact: false });
    unmount();
  });
});