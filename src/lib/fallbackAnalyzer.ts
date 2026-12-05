import type { RedFlag, ScamAnalysisResult, IdentifierType } from '../types/scam.ts';

function extractMainIdentifier(text: string): {
  identifier: string;
  identifierType: IdentifierType | 'none';
} {
  if (!text) return { identifier: '', identifierType: 'none' };

  // 1. Check UPI ID (e.g., name@okaxis, refund-upi@okaxis, user@ybl)
  const upiMatch = text.match(/\b[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}\b/);
  if (upiMatch && !upiMatch[0].endsWith('.com') && !upiMatch[0].endsWith('.in')) {
    return { identifier: upiMatch[0].trim(), identifierType: 'upi' };
  }

  // 2. Check URL or suspicious domain (e.g., https://..., sbi-kyc-update.in, bit.ly/...)
  const urlMatch = text.match(
    /(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+(?:\/[^\s,)"']*)?/i
  );
  if (urlMatch) {
    const candidate = urlMatch[0].replace(/[.,!?;:]+$/, '');
    if (
      candidate.includes('.') &&
      !/^\d+\.\d+$/.test(candidate) &&
      !candidate.includes('@')
    ) {
      return { identifier: candidate, identifierType: 'url' };
    }
  }

  // 3. Check Indian phone number (+91..., 0..., or 10 digits starting with 6-9)
  const phoneMatch = text.match(/(?:\+91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}\b/);
  if (phoneMatch) {
    return { identifier: phoneMatch[0].trim(), identifierType: 'phone' };
  }

  // Fallback broader digit sequence (8-12 digits)
  const genericPhone = text.match(/(?:\+91[\s-]?)?\d[\d\s-]{8,13}\d/);
  if (genericPhone) {
    return { identifier: genericPhone[0].trim(), identifierType: 'phone' };
  }

  return { identifier: '', identifierType: 'none' };
}

export function analyzeWithFallback(rawText: string, hasImage = false): ScamAnalysisResult {
  const text = (rawText || '').trim();
  const lower = text.toLowerCase();
  const { identifier, identifierType } = extractMainIdentifier(text);

  const redFlags: RedFlag[] = [];
  let score = 0;
  let scamCategory = 'General Suspicious Message';

  // Pattern 1: Digital Arrest / TRAI / Police / CBI / Aadhaar threat
  if (
    /(trai|digital arrest|cbi|ncb|police|customs|illegal item|arrested|video call|do not tell anyone|aadhaar|money laundering|summons|warrant)/i.test(
      lower
    )
  ) {
    score += 45;
    scamCategory = 'Fake TRAI / Digital Arrest';
    redFlags.push({
      label: 'Digital Arrest / Impersonation',
      severity: 'high',
      explanation:
        'Real police, TRAI, or government officers never arrest people or demand money over a phone or video call.',
    });
  }

  // Pattern 2: Bank KYC / Account Blocked Phishing
  if (/(kyc|account.*block|account.*close|account.*suspend|pan.*update|sbi|hdfc|icici|axis|bank.*verify)/i.test(lower)) {
    score += 35;
    if (scamCategory === 'General Suspicious Message') {
      scamCategory = 'Bank KYC Phishing';
    }
    redFlags.push({
      label: 'Fake Bank / KYC Warning',
      severity: 'high',
      explanation:
        'Banks never send personal links asking you to urgently update KYC or threaten to close your account today.',
    });
  }

  // Pattern 3: OTP / PIN / CVV request
  if (/(otp|upi pin|enter.*pin|share.*pin|cvv|password|mpin|card number)/i.test(lower)) {
    score += 40;
    if (scamCategory === 'General Suspicious Message') {
      scamCategory = 'OTP / PIN Theft';
    }
    redFlags.push({
      label: 'OTP / PIN Trap',
      severity: 'high',
      explanation:
        'You never need to enter your UPI PIN or share an OTP to receive money or complete a refund.',
    });
  }

  // Pattern 4: UPI Collect / Refund Trap
  if (/(refund|collect request|approve.*request|cashback|receive money|paytm|phonepe|gpay|okaxis|okicici|ybl)/i.test(lower)) {
    score += 35;
    if (
      scamCategory === 'General Suspicious Message' ||
      scamCategory === 'OTP / PIN Theft'
    ) {
      scamCategory = 'UPI Collect Trap';
    }
    redFlags.push({
      label: 'UPI Payment Pressure',
      severity: 'high',
      explanation:
        'Approving a UPI collect request or entering your PIN sends money out of your account instead of bringing money in.',
    });
  }

  // Pattern 5: False Urgency / Secrecy
  if (/(today|now|immediately|urgent|within 24|last warning|blocked|ignore|secret|do not tell)/i.test(lower)) {
    score += 20;
    redFlags.push({
      label: 'False Urgency',
      severity: 'medium',
      explanation:
        'Scammers create panic and rush you so you act before checking with your family or bank.',
    });
  }

  // Pattern 6: Courier / Customs / Parcel fee
  if (/(courier|parcel|customs|fedex|dhl|india post|held at|release fee|delivery fee)/i.test(lower)) {
    score += 30;
    if (scamCategory === 'General Suspicious Message') {
      scamCategory = 'Fake Courier / Customs Parcel';
    }
    redFlags.push({
      label: 'Fake Parcel Fee',
      severity: 'medium',
      explanation:
        'Scammers pretend a parcel is stuck in customs or courier transit to demand fees or scare you.',
    });
  }

  // Pattern 7: Lottery / Free Recharge / Job Task
  if (/(free recharge|lottery|won rs|prize|lucky draw|part-time job|earn daily|telegram task|investment return)/i.test(lower)) {
    score += 32;
    if (scamCategory === 'General Suspicious Message') {
      scamCategory = 'Fake Offer / Lottery Link';
    }
    redFlags.push({
      label: 'Too-Good-To-Be-True Offer',
      severity: 'medium',
      explanation:
        'Promises of free recharges, prizes, or easy daily income are used to steal bank details or money.',
    });
  }

  // Pattern 8: Suspicious Link
  if (identifierType === 'url' || /(http:\/\/|https:\/\/|bit\.ly|tinyurl|\.in\b|\.xyz\b|\.top\b)/i.test(lower)) {
    score += 22;
    redFlags.push({
      label: 'Suspicious Link',
      severity: 'medium',
      explanation:
        'Unknown links can open fake websites that steal your bank login, card details, or install harmful apps.',
    });
  }

  // Pattern 9: AI Voice Clone / Deepfake Impersonation
  if (/(voice|video|emergency|hospital|accident|stuck abroad|send money fast|friend|boss)/i.test(lower)) {
    score += 20;
    if (scamCategory === 'General Suspicious Message') {
      scamCategory = 'AI Voice / Impersonation Scam';
    }
    redFlags.push({
      label: 'Possible Voice / Video Impersonation',
      severity: 'medium',
      explanation:
        'Scammers can copy a loved one’s voice using AI; always call back on their saved number to confirm.',
    });
  }

  // If only an image was uploaded with no text extracted
  if (!text && hasImage) {
    return {
      riskScore: 48,
      verdict: 'Suspicious',
      scamCategory: 'Unverified Screenshot',
      extractedIdentifier: '',
      identifierType: 'none',
      redFlags: [
        {
          label: 'Needs Manual Verification',
          severity: 'medium',
          explanation:
            'We could not read full details automatically from this screenshot right now. Please check any number or link before acting.',
        },
      ],
      nextStep:
        'Do not click links, pay money, or share an OTP from this screenshot. Type the phone number or link into Check a Number, or ask a trusted family member.',
      summary:
        'Please treat this screenshot with caution until you verify the sender independently. Never enter a UPI PIN or share an OTP based on an unexpected message.',
      whatsappWarning:
        'Careful: Please check this message before taking any action.\nNever share an OTP, bank password, or UPI PIN with anyone.\nVerify directly through your official bank app or helpline.',
    };
  }

  const clampedScore = Math.min(98, Math.max(score, redFlags.length > 0 ? 45 : 12));

  let verdict: ScamAnalysisResult['verdict'] = 'Likely Safe';
  if (clampedScore >= 65) {
    verdict = 'High Risk';
  } else if (clampedScore >= 30) {
    verdict = 'Suspicious';
  }

  if (verdict === 'Likely Safe' && redFlags.length === 0) {
    return {
      riskScore: clampedScore,
      verdict: 'Likely Safe',
      scamCategory: 'No Clear Scam Signals',
      extractedIdentifier: identifier,
      identifierType,
      redFlags: [
        {
          label: 'Still Verify Sender',
          severity: 'low',
          explanation:
            'No obvious scam phrases were detected, but scammers constantly change wording—always verify before paying.',
        },
      ],
      nextStep:
        'No urgent scam signals showed up here, yet nothing online is guaranteed safe. Double-check the sender on an official app before paying or clicking.',
      summary:
        'We did not find common scam patterns in this text, though you should still stay cautious. Never share your OTP, PIN, or personal documents with an unverified caller.',
      whatsappWarning:
        'Quick reminder: No obvious scam signs were found in this message, but always double-check.\nNever share an OTP or UPI PIN with anyone.\nConfirm with the official company app before sending money.',
    };
  }

  const nextStep =
    verdict === 'High Risk'
      ? 'Stop right now: do not reply, do not click any link, do not share any OTP or UPI PIN, and hang up if you are on a call. Block the sender and report on 1930 if money was lost.'
      : 'Pause before replying or clicking anything. Independently verify this request using your official bank or service app, and speak to a trusted family member.';

  const summary =
    verdict === 'High Risk'
      ? `This looks strongly like a ${scamCategory} attempt designed to rush or scare you into paying or sharing private details. Genuine banks and government agencies never ask for money, UPI PINs, or video-call payments this way.`
      : `This message shows warning signs common in ${scamCategory} tricks. Take a moment to verify the sender through an official app before taking any step.`;

  const whatsappWarning =
    verdict === 'High Risk'
      ? `Warning: Do NOT reply, pay, or click links in this ${scamCategory} message.\nBanks, police, and TRAI never ask for money, KYC links, or video calls to avoid arrest.\nIf anyone already paid or shared an OTP, call 1930 right away.`
      : `Be careful: This message looks suspicious (${scamCategory}).\nDo not click unknown links or enter your UPI PIN to receive money.\nCheck directly with the official app or call 1930 if unsure.`;

  return {
    riskScore: clampedScore,
    verdict,
    scamCategory,
    extractedIdentifier: identifier,
    identifierType,
    redFlags: redFlags.slice(0, 5),
    nextStep,
    summary,
    whatsappWarning,
  };
}
