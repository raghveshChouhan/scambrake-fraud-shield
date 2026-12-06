import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App';
import {
  deriveWeeklyFamilyCode,
  generateInviteKey,
  getWeekWindow,
  validateGroupName,
  validateInviteKey,
  validateMemberName,
  verifyCallerCode,
} from '../lib/familyCode';

describe('Family Safe Code (Anti-AI Voice Scam)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('derives the same weekly code for the same invite key and rotates automatically every week', () => {
    const key = generateInviteKey();
    expect(validateInviteKey(key).valid).toBe(true);

    const { weekIndex } = getWeekWindow(new Date('2026-12-05T10:00:00Z'));
    const codeDeviceA = deriveWeeklyFamilyCode(key, weekIndex, 0);
    const codeDeviceB = deriveWeeklyFamilyCode(key, weekIndex, 0);
    expect(codeDeviceA).toBe(codeDeviceB);

    const nextWeekCode = deriveWeeklyFamilyCode(key, weekIndex + 1, 0);
    expect(nextWeekCode).not.toBe(codeDeviceA);

    const rotatedEarlyCode = deriveWeeklyFamilyCode(key, weekIndex, 1);
    expect(rotatedEarlyCode).not.toBe(codeDeviceA);
  });

  it('validates group names, member names, and invite keys strictly', () => {
    expect(validateGroupName('Sharma Family').valid).toBe(true);
    expect(validateGroupName('1234').valid).toBe(false);

    expect(validateMemberName('Papa').valid).toBe(true);
    expect(validateMemberName('12345').valid).toBe(false);

    expect(validateInviteKey('SB-4K8M-9P2X').valid).toBe(true);
    expect(validateInviteKey('not-a-key').valid).toBe(false);
  });

  it('verifies caller spoken codes case-insensitively and tolerates missing dashes', () => {
    expect(verifyCallerCode('mango-482', 'MANGO-482')).toBe(true);
    expect(verifyCallerCode('MANGO 482', 'MANGO-482')).toBe(true);
    expect(verifyCallerCode('LOTUS-999', 'MANGO-482')).toBe(false);
  });

  it('allows creating a group, verifying caller code, rotating code, and syncing via invite key on UI', () => {
    const { unmount } = render(<App />);

    // Open Family Safe Code from Home
    fireEvent.click(screen.getByRole('button', { name: /Open Family Code/i }));
    expect(
      screen.getByRole('heading', { name: /Family Safe Code \(Anti-AI Voice Scam\)/i })
    ).toBeInTheDocument();

    // Rejects invalid group name
    fireEvent.change(screen.getByLabelText(/Family Group Name/i), {
      target: { value: '123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Family Group/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Invalid input/i);

    // Create valid family group with members
    fireEvent.change(screen.getByLabelText(/Family Group Name/i), {
      target: { value: 'Sharma Family' },
    });
    fireEvent.change(screen.getByLabelText(/Add family members/i), {
      target: { value: 'Maa' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Member/i }));
    fireEvent.click(screen.getByRole('button', { name: /Create Family Group/i }));

    const codeEl = screen.getByTestId('weekly-family-code');
    const createdWeeklyCode = codeEl.textContent?.trim() ?? '';
    expect(createdWeeklyCode).toMatch(/^[A-Z]+-\d{3}$/);

    // Grab the generated invite key from the UI
    const inviteKeyEl = screen.getByText(/^SB-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    const inviteKey = inviteKeyEl.textContent?.trim() ?? '';

    // Verify caller code: wrong code triggers High Risk AI voice alert
    const callerInput = screen.getByLabelText(/Enter the code the caller said/i);
    fireEvent.change(callerInput, { target: { value: 'WRONG-000' } });
    fireEvent.click(screen.getByRole('button', { name: /Verify Code/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Wrong code! Hang up immediately/i);

    // Verify caller code: matching code shows green confirmation
    fireEvent.change(callerInput, { target: { value: createdWeeklyCode.toLowerCase() } });
    fireEvent.click(screen.getByRole('button', { name: /Verify Code/i }));
    expect(
      screen.getByText(/Code matches this week's Family Safe Code/i)
    ).toBeInTheDocument();

    // Simulate a second family member's device joining with the same invite key
    unmount();
    localStorage.clear();

    render(<App />);
    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    fireEvent.click(nav.querySelector('button:nth-child(8)') as HTMLButtonElement);
    fireEvent.click(screen.getByRole('button', { name: /Set Up Weekly Family Safe Code/i }));

    fireEvent.click(screen.getByRole('button', { name: /Join with Invite Key/i }));
    fireEvent.change(screen.getByLabelText(/Family Invite Key/i), {
      target: { value: inviteKey },
    });
    fireEvent.click(screen.getByRole('button', { name: /Join Family Group/i }));

    expect(screen.getByTestId('weekly-family-code').textContent?.trim()).toBe(createdWeeklyCode);

    // Leave family group flow: cancel first, then confirm leave
    fireEvent.click(screen.getByRole('button', { name: /Leave Family Group/i }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Leave Family Group/i }));
    fireEvent.click(screen.getByRole('button', { name: /Yes, Leave Group/i }));
    expect(screen.queryByTestId('weekly-family-code')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Create New Family Group/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Join with Invite Key/i })).toBeInTheDocument();
  });
});

