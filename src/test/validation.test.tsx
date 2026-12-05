import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App';
import {
  validateIdentifier,
  validatePhoneNumber,
  validateScanMessage,
  validateUpiId,
  validateUrl,
} from '../lib/validation';

describe('Strict input validation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('accepts valid Indian phone numbers and rejects letters or short numbers', () => {
    expect(validatePhoneNumber('+91 90000 11111').valid).toBe(true);
    expect(validatePhoneNumber('090000-11111').valid).toBe(true);
    expect(validatePhoneNumber('9876543210').valid).toBe(true);

    expect(validatePhoneNumber('abcde').valid).toBe(false);
    expect(validatePhoneNumber('12345').valid).toBe(false);
    expect(validatePhoneNumber('1234567890').valid).toBe(false);
    expect(validatePhoneNumber('+1 555 123 4567').valid).toBe(false);
  });

  it('accepts valid UPI IDs and website links and rejects invalid formats', () => {
    expect(validateUpiId('refund-upi@okaxis').valid).toBe(true);
    expect(validateUpiId('not-a-upi').valid).toBe(false);
    expect(validateUpiId('user@gmail.com').valid).toBe(false);

    expect(validateUrl('sbi-kyc-update.in').valid).toBe(true);
    expect(validateUrl('https://jio-recharge-offer.in/claim').valid).toBe(true);
    expect(validateUrl('not a link').valid).toBe(false);
    expect(validateUrl('hello').valid).toBe(false);
  });

  it('enforces mode-specific validation when Phone Number mode is selected', () => {
    expect(validateIdentifier('sbi-kyc-update.in', 'phone').valid).toBe(false);
    expect(validateIdentifier('refund-upi@okaxis', 'phone').valid).toBe(false);
    expect(validateIdentifier('+91 90000 11111', 'phone').valid).toBe(true);
  });

  it('rejects invalid scan inputs such as partial phone numbers or punctuation', () => {
    expect(validateScanMessage('12345', false).valid).toBe(false);
    expect(validateScanMessage('!!!', false).valid).toBe(false);
    expect(validateScanMessage('abc', false).valid).toBe(false);
    expect(validateScanMessage('+91 90000 11111', false).valid).toBe(true);
    expect(validateScanMessage('', true).valid).toBe(true);
  });

  it('shows Invalid input error in Check a Number and Report a Scam UI when non-phone text is entered in Phone mode', () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });

    // Check a Number -> Phone Number mode
    fireEvent.click(nav.querySelector('button:nth-child(3)') as HTMLButtonElement);
    fireEvent.click(screen.getByRole('button', { name: 'Phone Number' }));

    const checkInput = screen.getByLabelText('Phone Number');
    fireEvent.change(checkInput, { target: { value: 'hello world' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/Invalid input/i);

    fireEvent.click(screen.getByRole('button', { name: /Check Now/i }));
    expect(screen.queryByText(/No reports yet/i)).not.toBeInTheDocument();

    // Report a Scam -> Phone Number mode rejects non-phone text
    fireEvent.click(nav.querySelector('button:nth-child(5)') as HTMLButtonElement);
    fireEvent.click(screen.getByRole('button', { name: 'Phone Number' }));

    const reportInput = screen.getByLabelText('Phone Number');
    fireEvent.change(reportInput, { target: { value: 'sbi-kyc-update.in' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/Invalid input/i);
  });
});
