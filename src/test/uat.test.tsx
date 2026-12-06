import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { analyzeWithFallback } from '../lib/fallbackAnalyzer';
import { STORAGE_KEY } from '../lib/scamStore';

function mockAnalyzeEndpoint() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    const parsed = JSON.parse(String(init?.body ?? '{}')) as {
      text?: string;
      imageBase64?: string;
    };
    const result = analyzeWithFallback(parsed.text ?? '', Boolean(parsed.imageBase64));
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
}

describe('ScamBrake User Acceptance Tests (UAT)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
  });

  it('UAT-01: Sticky 1930 helpline banner, 7 nav tabs, active highlight, and mobile menu', () => {
    render(<App />);

    const callLink = screen.getByRole('link', { name: /Call 1930/i });
    expect(callLink).toHaveAttribute('href', 'tel:1930');
    const portalLinks = screen.getAllByRole('link', { name: 'cybercrime.gov.in' });
    expect(portalLinks[0]).toHaveAttribute('href', 'https://cybercrime.gov.in');
    expect(portalLinks[0]).toHaveAttribute('target', '_blank');

    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    const buttons = Array.from(nav.querySelectorAll('button'));
    expect(buttons.map((b) => b.textContent?.trim())).toEqual([
      'Home',
      'How to Use',
      'Check a Number',
      'AI Scam Detector',
      'Report a Scam',
      'Community Reports',
      'Family Group',
      'Stay Safe',
    ]);
    expect(buttons[0]).toHaveAttribute('aria-current', 'page');

    // Mobile hamburger drawer navigation (Stay Safe is last)
    fireEvent.click(screen.getByRole('button', { name: /Open navigation menu/i }));
    const mobileNav = screen.getByRole('navigation', { name: /Mobile navigation/i });
    expect(mobileNav).toBeInTheDocument();
    fireEvent.click(mobileNav.querySelector('button:nth-child(8)') as HTMLButtonElement);
    expect(
      screen.getByRole('heading', { name: /Stay Safe: Simple Rules for Everyday Protection/i })
    ).toBeInTheDocument();
  });

  it('UAT-02 & UAT-03: Pre-seeds 5 records, runs all 3 Home sample chips, and verifies community cross-check', async () => {
    mockAnalyzeEndpoint();
    render(<App />);

    // Live counter equals 47 + 112 + 63 + 29 + 38 = 289
    expect(screen.getByText('289')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /Pause\. Verify\. Stop scams before you pay or share an OTP\./i,
      })
    ).toBeInTheDocument();

    // Sample 1: Fake Bank KYC SMS -> sbi-kyc-update.in (112 reports)
    fireEvent.click(screen.getByRole('button', { name: 'Fake Bank KYC SMS' }));
    await waitFor(() => {
      expect(screen.getByText(/Already reported/i)).toHaveTextContent(
        'Already reported 112 times in Community'
      );
    });

    // Sample 2: Digital Arrest Call -> +91 90000 11111 (47 reports)
    fireEvent.click(screen.getByRole('button', { name: 'Digital Arrest Call' }));
    await waitFor(() => {
      expect(screen.getByText(/Already reported/i)).toHaveTextContent(
        'Already reported 47 times in Community'
      );
    });

    // Sample 3: UPI Refund Scam -> refund-upi@okaxis (63 reports)
    fireEvent.click(screen.getByRole('button', { name: 'UPI Refund Scam' }));
    await waitFor(() => {
      expect(screen.getByText(/Already reported/i)).toHaveTextContent(
        'Already reported 63 times in Community'
      );
    });

    // Publish increments existing match (63 -> 64) and live counter (289 -> 290)
    fireEvent.click(screen.getByRole('button', { name: /Publish to Community Reports/i }));
    expect(screen.getByText('290')).toBeInTheDocument();
    expect(screen.getByText(/Already reported/i)).toHaveTextContent(
      'Already reported 64 times in Community'
    );
  });

  it('UAT-04: Home feature tiles link to Check a Number, AI Scam Detector, and Report a Scam', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Check a Number or Link/i }));
    expect(
      screen.getByRole('heading', { name: /Check a Number, UPI ID, or Link/i })
    ).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    fireEvent.click(nav.querySelector('button:nth-child(1)') as HTMLButtonElement);
    fireEvent.click(screen.getByRole('button', { name: /Scan a Screenshot/i }));
    expect(screen.getByRole('heading', { name: /AI Scam Detector/i })).toBeInTheDocument();
  });

  it('UAT-05: Check a Number normalizes phone/URL variants and routes unknown queries to AI Detector', () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    fireEvent.click(nav.querySelector('button:nth-child(3)') as HTMLButtonElement);

    const input = screen.getByPlaceholderText(/Enter phone number, UPI ID, or link/i);

    fireEvent.change(input, { target: { value: '090000-11111' } });
    fireEvent.click(screen.getByRole('button', { name: /Check Now/i }));
    expect(screen.getByText('Reported Scam Warning')).toBeInTheDocument();
    expect(screen.getByText(/Fake TRAI \/ Digital Arrest/i)).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'https://SBI-KYC-UPDATE.IN/' } });
    fireEvent.click(screen.getByRole('button', { name: /Check Now/i }));
    expect(screen.getByText(/112 community reports/i)).toBeInTheDocument();

    fireEvent.change(input, { target: { value: '+91 77777 66666' } });
    fireEvent.click(screen.getByRole('button', { name: /Check Now/i }));
    expect(
      screen.getByText(/No reports yet\. That doesn't mean it's safe/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Scan the message with AI/i }));
    expect(screen.getByRole('heading', { name: /AI Scam Detector/i })).toBeInTheDocument();
    expect(screen.getByDisplayValue('+91 77777 66666')).toBeInTheDocument();
  });

  it('UAT-06: AI Scam Detector handles screenshot upload preview, removal, loading state, and publishing new AI report', async () => {
    mockAnalyzeEndpoint();
    render(<App />);

    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    fireEvent.click(nav.querySelector('button:nth-child(4)') as HTMLButtonElement);

    const fileInput = screen.getByLabelText(/Or upload a screenshot \(optional\)/i);
    const mockFile = new File(['png-bytes'], 'scam-sms.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [mockFile] } });

    await waitFor(() => {
      expect(screen.getByAltText('Uploaded screenshot preview')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Remove uploaded screenshot/i }));
    expect(screen.queryByAltText('Uploaded screenshot preview')).not.toBeInTheDocument();

    // Paste a new unseen scam and publish as AI source
    const textarea = screen.getByLabelText(/Paste suspicious message, number, UPI ID, or link/i);
    fireEvent.change(textarea, {
      target: {
        value: 'Pay Rs 500 customs fee on fake-parcel-india.in or parcel will be seized.',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Analyse Now/i }));

    await waitFor(() => {
      expect(screen.getByText(/fake-parcel-india\.in/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Publish to Community Reports/i }));
    expect(screen.getByText(/Published to Community/i)).toBeInTheDocument();

    // Verify it appears in Community Reports with AI source label
    fireEvent.click(nav.querySelector('button:nth-child(6)') as HTMLButtonElement);
    expect(screen.getByText('fakeparcelindia.in')).toBeInTheDocument();
    expect(screen.getByText(/Source: AI/i)).toBeInTheDocument();
  });

  it('UAT-07: Report a Scam saves text report only (no image stored) and syncs across Community Reports and Check a Number', async () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    fireEvent.click(nav.querySelector('button:nth-child(5)') as HTMLButtonElement);

    // Attach preview screenshot
    const fileInput = screen.getByLabelText(/Optional screenshot \(preview only, not stored\)/i);
    const mockFile = new File(['fake-image'], 'evidence.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [mockFile] } });
    await waitFor(() => {
      expect(screen.getByAltText('Report screenshot preview')).toBeInTheDocument();
    });

    fireEvent.change(
      screen.getByLabelText(/Phone number, UPI ID, or website link/i),
      { target: { value: '+91 91234 56789' } }
    );
    fireEvent.change(screen.getByLabelText(/What happened\?/i), {
      target: { value: 'Pretended to be bank manager asking for OTP.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Scam Report/i }));

    // Ensure no base64 image data was persisted in localStorage
    const rawStore = localStorage.getItem(STORAGE_KEY) ?? '';
    expect(rawStore).not.toContain('data:image');
    expect(rawStore).toContain('9123456789');

    // Verify immediate presence in Check a Number
    fireEvent.click(nav.querySelector('button:nth-child(3)') as HTMLButtonElement);
    fireEvent.change(screen.getByPlaceholderText(/Enter phone number, UPI ID, or link/i), {
      target: { value: '+91 91234-56789' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Check Now/i }));
    expect(screen.getByText('Reported Scam Warning')).toBeInTheDocument();
  });

  it('UAT-08: Stay Safe displays 5 safety cards with Remember lines, 1930 helpline, and 3 emergency steps', () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    fireEvent.click(nav.querySelector('button:nth-child(8)') as HTMLButtonElement);

    const cardTitles = [
      'Recognise phishing',
      'Avoid impersonation scams',
      'Protect personal information',
      'Recognise AI-powered scams',
      "What to do if you're targeted",
    ];
    for (const title of cardTitles) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }

    expect(screen.getAllByText(/Remember:/i)).toHaveLength(5);
    expect(screen.getByRole('link', { name: /Call 1930 Now/i })).toHaveAttribute('href', 'tel:1930');
    expect(screen.getByText(/1\. Stop all payments/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Call 1930 immediately/i)).toBeInTheDocument();
    expect(screen.getByText(/3\. File a report with screenshots/i)).toBeInTheDocument();
  });
});
