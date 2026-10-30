import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PlayerProfileClient from './PlayerProfileClient';
import type { PlayerProfileData } from './PlayerProfileCard';

vi.mock('./PlayerProfileCard', () => ({
  default: function MockPlayerProfileCard({
    data,
  }: {
    data: { id: number };
  }) {
    return <div data-testid={`profile-card-${data.id}`} />;
  },
}));

vi.mock('./PlayerProfileNavigation', () => ({
  default: () => null,
}));

function profile(id: number): PlayerProfileData {
  return {
    id,
    previous_player_id: id > 1 ? id - 1 : null,
    next_player_id: id + 1,
  } as PlayerProfileData;
}

function playerIdFromRequest(input: RequestInfo | URL) {
  const match = String(input).match(/\/api\/players\/(\d+)/);
  return match ? Number(match[1]) : null;
}

describe('PlayerProfileClient navigation', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('ignores a second navigation event while an animation is active', async () => {
    const realSetTimeout = globalThis.setTimeout.bind(globalThis);
    vi.spyOn(globalThis, 'setTimeout').mockImplementation(((
      handler: TimerHandler,
      timeout?: number,
      ...args: unknown[]
    ) => {
      if (timeout === 700) {
        return realSetTimeout(() => undefined, 0);
      }

      return realSetTimeout(handler, timeout, ...(args as []));
    }) as typeof globalThis.setTimeout);

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => ({
      json: async () => profile(playerIdFromRequest(input) ?? 0),
    }));

    vi.stubGlobal('fetch', fetchMock);

    render(<PlayerProfileClient initialData={profile(1)} />);

    await act(async () => {
      await Promise.all(fetchMock.mock.results.map((result) => result.value));
      await Promise.resolve();
    });

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent('zcout-profile-navigation', {
          detail: { playerId: 2, direction: 'next' },
        }),
      );
      window.dispatchEvent(
        new CustomEvent('zcout-profile-navigation', {
          detail: { playerId: 3, direction: 'next' },
        }),
      );
      await Promise.all(fetchMock.mock.results.map((result) => result.value));
      await Promise.resolve();
    });

    expect(screen.getByTestId('profile-card-1')).toBeInTheDocument();
    expect(screen.getByTestId('profile-card-2')).toBeInTheDocument();
    expect(screen.queryByTestId('profile-card-3')).not.toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some((call) => playerIdFromRequest(call[0]) === 3),
    ).toBe(false);
  });
});
