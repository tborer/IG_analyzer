// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ActionPlan from '@/components/ActionPlan';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const items = [
  { key: 'p0', week: 1, title: 'Fix bio', detail: 'How', category: 'Bio' },
  { key: 'p1', week: 2, title: 'Take photo', detail: null, category: 'Photos' },
];
const renderPlan = () =>
  render(
    <ActionPlan
      auditId="a1"
      createdAt={new Date().toISOString()}
      items={items}
      initialCompleted={['p0']}
    />
  );

beforeEach(() => vi.unstubAllGlobals());

describe('ActionPlan', () => {
  it('saves a tick and prompts for a new audit once everything is done', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    renderPlan();
    expect(screen.getByText('1 of 2 done')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Take photo' }));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/audits/a1/plan',
      expect.objectContaining({ body: JSON.stringify({ itemKey: 'p1', done: true }) })
    );
    expect(screen.getByText('2 of 2 done')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Run a new audit' })).toBeInTheDocument();
  });

  it('undoes the tick and says so when saving fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    renderPlan();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Take photo' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("didn't save");
    expect(screen.getByRole('checkbox', { name: 'Take photo' })).not.toBeChecked();
  });
});
