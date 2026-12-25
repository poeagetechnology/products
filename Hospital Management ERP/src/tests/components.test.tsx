import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrandLogo, DemoEnvironmentNotice, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { StatusBadge } from '@/components/shared/StatusBadge';

describe('Poeage Branding & UI Components', () => {
  it('renders official logo, demo notice, and Poeage attribution link', () => {
    render(
      <div>
        <BrandLogo />
        <DemoEnvironmentNotice />
        <PoweredByPoeage />
      </div>
    );

    const logoImg = screen.getByAltText('Poeage Official Logo');
    expect(logoImg).toHaveAttribute('src', '/logo.png');

    expect(
      screen.getByText('Demonstration environment — fictional records only. Not intended for clinical use.')
    ).toBeInTheDocument();

    const link = screen.getByRole('link', { name: 'Poeage' });
    expect(link).toHaveAttribute('href', 'https://poeagetechnology.com');
  });

  it('renders status badges with text labels', () => {
    render(<StatusBadge status="Available" />);
    expect(screen.getByText('Available')).toBeInTheDocument();
  });
});
