import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { analyzeWithFallback } from '../lib/fallbackAnalyzer';

describe('ScamBrake App integration', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    vi.restoreAllMocks();
  });

  it('renders sticky 1930 helpline banner, all 7 navigation tabs, skip link, and disclaimer', () => {
    render(<App />);

    expect(screen.getByRole('link', { name: /Skip to main content/i })).toHaveAttribute(
      'href',
      '#main-content'
    );

    const bannerCallLink = screen.getByRole('link', { name: /Call 1930/i });
    expect(bannerCallLink).toHaveAttribute('href', 'tel:1930');

    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    const tabLabels = [
      'Home',
      'How to Use',
      'Check a Number',
      'AI Scam Detector',
      'Report a Scam',
      'Community Reports',
      'Family Group',
      'Stay Safe',
    ];
    for (const label of tabLabels) {
      expect(nav).toHaveTextContent(label);
    }

    fireEvent.click(nav.querySelector('button:nth-child(7)') as HTMLButtonElement);
    expect(
      screen.getByRole('heading', { name: /Family Safe Code \(Anti-AI Voice Scam\)/i })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/ScamBrake is an AI aid, not a legal verdict\. When in doubt, call 1930\./i)
    ).toBeInTheDocument();
  });

  it('opens mobile navigation menu and closes it with Escape key', () => {
    render(<App />);

    const menuButton = screen.getByRole('button', { name: /Open navigation menu/i });
    fireEvent.click(menuButton);
    expect(screen.getByRole('navigation', { name: /Mobile navigation/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('navigation', { name: /Mobile navigation/i })).not.toBeInTheDocument();
  });

  it('runs Quick Scan via sample chip on Home, toggles red flags, and publishes to Community Reports', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      const parsed = JSON.parse(String(init?.body ?? '{}')) as { text?: string };
      return new Response(JSON.stringify(analyzeWithFallback(parsed.text ?? '')), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      configurable: true,
    });

    render(<App />);

    expect(screen.getByText('289')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Digital Arrest Call' }));

    await waitFor(() => {
      expect(screen.getByText('High Risk')).toBeInTheDocument();
    });

    expect(screen.getByText(/Already reported/i)).toHaveTextContent(
      'Already reported 47 times in Community'
    );

    // Expandable red flag pill button
    const firstFlag = screen.getByRole('button', { name: /Digital Arrest \/ Impersonation/i });
    expect(firstFlag).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(firstFlag);
    expect(firstFlag).toHaveAttribute('aria-expanded', 'false');

    // Emergency strip appears automatically for High Risk
    expect(screen.getByRole('region', { name: /Emergency scam helpline/i })).toBeInTheDocument();

    // Copy WhatsApp Family Alert
    fireEvent.click(screen.getByRole('button', { name: /Copy WhatsApp Family Alert/i }));
    await waitFor(() => {
      expect(screen.getByText('Copied!')).toBeInTheDocument();
    });

    // Publish to Community Reports updates live counter
    fireEvent.click(screen.getByRole('button', { name: /Publish to Community Reports/i }));
    expect(screen.getByText('290')).toBeInTheDocument();
    expect(screen.getByText(/Reported\. Thanks for protecting others\./i)).toBeInTheDocument();
  });

  it('falls back cleanly on AI Scam Detector when API fails and hides emergency strip for Likely Safe', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network offline'));

    render(<App />);
    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    fireEvent.click(nav.querySelector('button:nth-child(4)') as HTMLButtonElement);

    const textarea = screen.getByLabelText(/Paste suspicious message, number, UPI ID, or link/i);
    fireEvent.change(textarea, {
      target: { value: 'Hi Beta, reached home safely. Call me tomorrow.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Analyse Now/i }));

    await waitFor(() => {
      expect(screen.getByText('Likely Safe')).toBeInTheDocument();
    });

    expect(
      screen.queryByRole('region', { name: /Emergency scam helpline/i })
    ).not.toBeInTheDocument();
  });

  it('supports normalized lookup in Check a Number and routes unknown queries to AI Scam Detector', () => {
    render(<App />);

    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    fireEvent.click(nav.querySelector('button:nth-child(3)') as HTMLButtonElement);

    const input = screen.getByPlaceholderText(/Enter phone number, UPI ID, or link/i);
    fireEvent.change(input, { target: { value: '9000011111' } });
    fireEvent.click(screen.getByRole('button', { name: /Check Now/i }));

    expect(screen.getByText('Reported Scam Warning')).toBeInTheDocument();
    expect(screen.getByText(/47 community reports/i)).toBeInTheDocument();

    // Unknown identifier
    fireEvent.change(input, { target: { value: '+91 98765 00000' } });
    fireEvent.click(screen.getByRole('button', { name: /Check Now/i }));

    expect(
      screen.getByText(/No reports yet\. That doesn't mean it's safe/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Scan the message with AI/i }));
    expect(screen.getByRole('heading', { name: /AI Scam Detector/i })).toBeInTheDocument();
    expect(screen.getByDisplayValue('+91 98765 00000')).toBeInTheDocument();
  });

  it('submits a new scam in Report a Scam and filters it in Community Reports', () => {
    render(<App />);

    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    fireEvent.click(nav.querySelector('button:nth-child(5)') as HTMLButtonElement);

    fireEvent.change(
      screen.getByLabelText(/Phone number, UPI ID, or website link/i),
      { target: { value: 'scammer-new@okicici' } }
    );
    fireEvent.change(screen.getByLabelText(/What happened\?/i), {
      target: { value: 'Sent fake electricity bill disconnection link.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Scam Report/i }));

    fireEvent.click(screen.getByRole('button', { name: /View Community Reports/i }));
    expect(screen.getByText('scammernew@okicici')).toBeInTheDocument();
    expect(screen.getByText(/Source: User/i)).toBeInTheDocument();

    // Search filter in Community Reports
    const searchInput = screen.getByLabelText(
      /Search reported numbers, UPI IDs, links, or descriptions/i
    );
    fireEvent.change(searchInput, { target: { value: 'electricity' } });
    expect(screen.getByText('scammernew@okicici')).toBeInTheDocument();
    expect(screen.queryByText('sbi-kyc-update.in')).not.toBeInTheDocument();
  });

  it('renders 4 steps in How to Use and 5 safety cards plus emergency block in Stay Safe', () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });

    // How to Use
    fireEvent.click(nav.querySelector('button:nth-child(2)') as HTMLButtonElement);
    expect(screen.getByText('Check a number')).toBeInTheDocument();
    expect(screen.getByText('Analyse a message or screenshot')).toBeInTheDocument();
    expect(screen.getByText('Understand the results')).toBeInTheDocument();
    expect(screen.getByText('Report suspicious numbers')).toBeInTheDocument();

    // Stay Safe (last tab)
    fireEvent.click(nav.querySelector('button:nth-child(8)') as HTMLButtonElement);
    expect(screen.getByText('Recognise phishing')).toBeInTheDocument();
    expect(screen.getByText('Avoid impersonation scams')).toBeInTheDocument();
    expect(screen.getByText('Protect personal information')).toBeInTheDocument();
    expect(screen.getByText('Recognise AI-powered scams')).toBeInTheDocument();
    expect(screen.getByText("What to do if you're targeted")).toBeInTheDocument();
    expect(screen.getByText(/First 3 steps if you've been scammed/i)).toBeInTheDocument();
  });

  it('toggles between light and dark mode and saves preference in localStorage', () => {
    const { unmount } = render(<App />);

    const toDarkBtn = screen.getByRole('button', { name: /Switch to dark mode/i });
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(toDarkBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('scambrake_theme')).toBe('dark');

    // Remount remembers dark mode and lets user switch back to light mode
    unmount();
    render(<App />);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const toLightBtn = screen.getByRole('button', { name: /Switch to light mode/i });
    fireEvent.click(toLightBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('scambrake_theme')).toBe('light');
  });

  it('renders structured site footer with working tool links, emergency helpline, and disclaimer', () => {
    window.scrollTo = vi.fn();
    render(<App />);

    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent('Verification');
    expect(footer).toHaveTextContent('Community & Family');
    expect(footer).toHaveTextContent('24/7 Emergency Help');
    expect(footer).toHaveTextContent('ScamBrake is an AI aid, not a legal verdict. When in doubt, call 1930.');

    const footerHelpline = footer.querySelector('a[href="tel:1930"]');
    expect(footerHelpline).toHaveTextContent('Helpline 1930');
    const footerPortal = footer.querySelector('a[href="https://cybercrime.gov.in"]');
    expect(footerPortal).toHaveAttribute('target', '_blank');

    // Clicking a footer link navigates to that section
    const footerVerificationNav = screen.getByRole('navigation', {
      name: /Footer verification links/i,
    });
    const checkNumberBtn = Array.from(footerVerificationNav.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Check a Number'
    );
    expect(checkNumberBtn).toBeDefined();
    fireEvent.click(checkNumberBtn as HTMLButtonElement);
    expect(
      screen.getByRole('heading', { name: /Check a Number, UPI ID, or Link/i })
    ).toBeInTheDocument();

    const footerCommunityNav = screen.getByRole('navigation', {
      name: /Footer community links/i,
    });
    const staySafeBtn = Array.from(footerCommunityNav.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Stay Safe'
    );
    expect(staySafeBtn).toBeDefined();
    fireEvent.click(staySafeBtn as HTMLButtonElement);
    expect(
      screen.getByRole('heading', { name: /Stay Safe: Simple Rules for Everyday Protection/i })
    ).toBeInTheDocument();
  });
});

