export const FAMILY_STORAGE_KEY = 'scambrake_family_groups';

export interface FamilyGroup {
  id: string;
  name: string;
  inviteKey: string;
  members: string[];
  rotationEpoch: number;
  createdAt: string;
}

const SAFE_WORDS = [
  'MANGO',
  'LOTUS',
  'TULSI',
  'BANYAN',
  'CHAI',
  'DIYA',
  'PEACOCK',
  'MARIGOLD',
  'RIVER',
  'KITE',
  'JASMINE',
  'MONSOON',
  'SITAR',
  'COCONUT',
  'SAFFRON',
  'RAINBOW',
  'MEADOW',
  'CLOUD',
  'CORAL',
  'AMBER',
  'PEARL',
  'SUNRISE',
  'LANTERN',
  'ORCHARD',
  'VALLEY',
  'SPARROW',
  'SILVER',
  'FALCON',
  'GARDEN',
  'HARBOR',
  'BRIDGE',
  'SUMMIT',
  'WILLOW',
  'MAPLE',
  'BAMBOO',
  'GINGER',
  'PEPPER',
  'SANDAL',
  'NEEM',
  'SHANTI',
  'JYOTI',
  'KIRAN',
  'TARA',
  'SURYA',
  'CHANDRA',
  'DHARA',
  'ASHA',
  'MITRA',
];

// Excludes ambiguous characters 0, O, 1, I so family members read codes clearly
const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INVITE_KEY_REGEX = /^SB-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;
// Anchor to Monday 00:00:00 IST (Sunday 18:30:00 UTC)
const IST_MONDAY_EPOCH_MS = Date.UTC(2024, 0, 1, -5, -30, 0, 0);

export function getWeekWindow(now: Date = new Date()): {
  weekIndex: number;
  weekEndsAt: Date;
  daysLeft: number;
  hoursLeft: number;
} {
  const nowMs = now.getTime();
  const elapsed = Math.max(0, nowMs - IST_MONDAY_EPOCH_MS);
  const weekIndex = Math.floor(elapsed / MS_PER_WEEK);
  const nextWeekStartMs = IST_MONDAY_EPOCH_MS + (weekIndex + 1) * MS_PER_WEEK;
  const remainingMs = Math.max(0, nextWeekStartMs - nowMs);
  const daysLeft = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
  const hoursLeft = Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));

  return {
    weekIndex,
    weekEndsAt: new Date(nextWeekStartMs),
    daysLeft,
    hoursLeft,
  };
}

export function generateInviteKey(): string {
  const bytes = new Uint8Array(8);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i += 1) {
    part1 += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
    part2 += INVITE_ALPHABET[bytes[i + 4] % INVITE_ALPHABET.length];
  }
  return `SB-${part1}-${part2}`;
}

export function normalizeInviteKey(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function validateInviteKey(raw: string): { valid: boolean; normalized?: string; error?: string } {
  const normalized = normalizeInviteKey(raw);
  if (!normalized) {
    return {
      valid: false,
      error: 'Please enter a Family Invite Key (e.g. SB-4K8M-9P2X).',
    };
  }
  if (!INVITE_KEY_REGEX.test(normalized)) {
    return {
      valid: false,
      error: 'Invalid input: Invite Key must match format SB-XXXX-XXXX.',
    };
  }
  return { valid: true, normalized };
}

export function validateGroupName(raw: string): { valid: boolean; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a family group name.' };
  }
  if (trimmed.length < 2 || !/[a-zA-Z]/.test(trimmed)) {
    return {
      valid: false,
      error: 'Invalid input: group name must include at least 2 letters (e.g. Sharma Family).',
    };
  }
  return { valid: true };
}

export function validateMemberName(raw: string): { valid: boolean; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a family member name.' };
  }
  if (trimmed.length < 2 || !/^[a-zA-Z\s.'-]+$/.test(trimmed)) {
    return {
      valid: false,
      error: 'Invalid input: member name can only contain letters and spaces.',
    };
  }
  return { valid: true };
}

function hashSeed(input: string): number {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return ((h1 >>> 0) ^ (h2 >>> 0)) >>> 0;
}

export function deriveWeeklyFamilyCode(
  inviteKey: string,
  weekIndex: number,
  rotationEpoch = 0
): string {
  const key = normalizeInviteKey(inviteKey);
  const seedPrimary = hashSeed(`${key}::week-${weekIndex}::rot-${rotationEpoch}`);
  const seedSecondary = hashSeed(`pin::${key}::${weekIndex}::${rotationEpoch}`);

  const word = SAFE_WORDS[seedPrimary % SAFE_WORDS.length];
  const pinNumber = 100 + (seedSecondary % 900); // 3-digit PIN 100-999, easy to speak & remember
  return `${word}-${pinNumber}`;
}

export function verifyCallerCode(spokenInput: string, expectedCode: string): boolean {
  const cleanSpoken = spokenInput.trim().toUpperCase().replace(/[\s_]+/g, '-');
  const cleanSpokenNoDash = cleanSpoken.replace(/-/g, '');
  const cleanExpected = expectedCode.trim().toUpperCase();
  const cleanExpectedNoDash = cleanExpected.replace(/-/g, '');
  if (!cleanSpokenNoDash) return false;
  return cleanSpoken === cleanExpected || cleanSpokenNoDash === cleanExpectedNoDash;
}

function saveGroups(groups: FamilyGroup[]): void {
  try {
    localStorage.setItem(FAMILY_STORAGE_KEY, JSON.stringify(groups));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function getFamilyGroups(): FamilyGroup[] {
  try {
    const raw = localStorage.getItem(FAMILY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as FamilyGroup[];
  } catch {
    return [];
  }
}

export function createFamilyGroup(name: string, members: string[] = []): FamilyGroup {
  const groups = getFamilyGroups();
  const newGroup: FamilyGroup = {
    id: `fam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim(),
    inviteKey: generateInviteKey(),
    members: members.map((m) => m.trim()).filter(Boolean),
    rotationEpoch: 0,
    createdAt: new Date().toISOString(),
  };
  saveGroups([newGroup, ...groups]);
  return newGroup;
}

export function joinFamilyGroup(inviteKey: string, groupName = 'My Family Group'): {
  group: FamilyGroup;
  alreadyJoined: boolean;
} {
  const groups = getFamilyGroups();
  const normalizedKey = normalizeInviteKey(inviteKey);
  const existing = groups.find((g) => normalizeInviteKey(g.inviteKey) === normalizedKey);
  if (existing) {
    return { group: existing, alreadyJoined: true };
  }

  const joined: FamilyGroup = {
    id: `fam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: groupName.trim() || 'My Family Group',
    inviteKey: normalizedKey,
    members: [],
    rotationEpoch: 0,
    createdAt: new Date().toISOString(),
  };
  saveGroups([joined, ...groups]);
  return { group: joined, alreadyJoined: false };
}

export function addMemberToGroup(groupId: string, memberName: string): FamilyGroup[] {
  const groups = getFamilyGroups();
  const trimmed = memberName.trim();
  const updated = groups.map((g) => {
    if (g.id !== groupId) return g;
    if (g.members.some((m) => m.toLowerCase() === trimmed.toLowerCase())) return g;
    return { ...g, members: [...g.members, trimmed] };
  });
  saveGroups(updated);
  return updated;
}

export function removeMemberFromGroup(groupId: string, memberName: string): FamilyGroup[] {
  const groups = getFamilyGroups();
  const updated = groups.map((g) =>
    g.id === groupId
      ? { ...g, members: g.members.filter((m) => m !== memberName) }
      : g
  );
  saveGroups(updated);
  return updated;
}

export function rotateGroupCodeNow(groupId: string): FamilyGroup[] {
  const groups = getFamilyGroups();
  const updated = groups.map((g) =>
    g.id === groupId ? { ...g, rotationEpoch: (g.rotationEpoch || 0) + 1 } : g
  );
  saveGroups(updated);
  return updated;
}

export function leaveFamilyGroup(groupId: string): FamilyGroup[] {
  const groups = getFamilyGroups().filter((g) => g.id !== groupId);
  saveGroups(groups);
  return groups;
}

export const deleteFamilyGroup = leaveFamilyGroup;

