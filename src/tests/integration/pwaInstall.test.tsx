import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useRoutes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ServicesProvider } from '../../app/ServicesContext';
import { appRoutes } from '../../app/router';
import { WyparDatabase } from '../../data';
import { createAppServices } from '../../services';

function TestRoutes() {
  return useRoutes(appRoutes);
}

describe('PWA Install Experience in Settings', () => {
  const dbs: WyparDatabase[] = [];

  afterEach(async () => {
    for (const database of dbs) {
      database.close();
      await database.delete();
    }
    dbs.length = 0;
  });

  it('shows Install App button when beforeinstallprompt is available and triggers prompt()', async () => {
    const database = new WyparDatabase(`wypar_pwa_${String(Date.now())}`);
    dbs.push(database);
    const services = createAppServices(database);
    const user = userEvent.setup();

    const view = render(
      <ServicesProvider services={services}>
        <MemoryRouter initialEntries={['/more/settings']}>
          <TestRoutes />
        </MemoryRouter>
      </ServicesProvider>,
    );

    await screen.findByLabelText('Default brokerage (%)');

    const promptMock = vi.fn().mockResolvedValue(undefined);
    const installEvent = new Event('beforeinstallprompt') as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
    };
    installEvent.prompt = promptMock;
    installEvent.userChoice = Promise.resolve({ outcome: 'accepted' });

    act(() => {
      window.dispatchEvent(installEvent);
    });

    const installBtn = await screen.findByRole('button', { name: 'Install App' });
    expect(installBtn).toBeInTheDocument();

    await user.click(installBtn);
    expect(promptMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Install App' })).not.toBeInTheDocument();
    view.unmount();
  });
});
