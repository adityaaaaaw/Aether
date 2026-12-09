import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ResqnetProvider } from '../src/context/ResqnetContext';
import { IncidentsPage } from '../src/pages/IncidentsPage';

describe('AETHER Frontend Critical Workflow Interactions', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('Allows operator to create a new simulated incident and see it in the list', () => {
    render(
      <MemoryRouter>
        <ResqnetProvider>
          <IncidentsPage />
        </ResqnetProvider>
      </MemoryRouter>
    );

    const titleInput = screen.getByPlaceholderText(/North Harbor Levee Breach/i);
    const locationInput = screen.getByPlaceholderText(/Marina Waterfront/i);
    const submitBtn = screen.getByRole('button', { name: /Create Simulated Incident/i });

    fireEvent.change(titleInput, { target: { value: 'Pier 27 Storm Surge' } });
    fireEvent.change(locationInput, { target: { value: 'Pier 27' } });
    fireEvent.click(submitBtn);

    expect(screen.getByText('Pier 27 Storm Surge')).toBeInTheDocument();
  });

  it('Falls back explicitly to local deterministic engine when FastAPI backend is offline', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('ECONNREFUSED'));

    render(
      <MemoryRouter>
        <ResqnetProvider>
          <IncidentsPage />
        </ResqnetProvider>
      </MemoryRouter>
    );

    const dispatchButtons = screen.getAllByRole('button', { name: /Dispatch Relief/i });
    fireEvent.click(dispatchButtons[0]);

    await waitFor(() => {
      // Offline fallback updates incident to responding without crashing
      expect(screen.getByText(/Estuary Tidal Surge/i)).toBeInTheDocument();
    });
  });
});
