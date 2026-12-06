import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  PhoneCall,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  addMemberToGroup,
  createFamilyGroup,
  deriveWeeklyFamilyCode,
  getFamilyGroups,
  getWeekWindow,
  joinFamilyGroup,
  leaveFamilyGroup,
  removeMemberFromGroup,
  rotateGroupCodeNow,
  validateGroupName,
  validateInviteKey,
  validateMemberName,
  verifyCallerCode,
  type FamilyGroup,
} from '../lib/familyCode';

interface FamilyCodeViewProps {
  onBack: () => void;
  onNotify: (message: string) => void;
}

export function FamilyCodeView({ onBack, onNotify }: FamilyCodeViewProps) {
  const [groups, setGroups] = useState<FamilyGroup[]>(() => getFamilyGroups());
  const [activeGroupId, setActiveGroupId] = useState<string | null>(() => {
    const existing = getFamilyGroups();
    return existing[0]?.id ?? null;
  });
  const [setupTab, setSetupTab] = useState<'create' | 'join'>('create');
  const [showSetupForm, setShowSetupForm] = useState(() => getFamilyGroups().length === 0);

  // Create form
  const [groupName, setGroupName] = useState('');
  const [initialMember, setInitialMember] = useState('');
  const [draftMembers, setDraftMembers] = useState<string[]>([]);
  const [createError, setCreateError] = useState<string | null>(null);

  // Join form
  const [joinKey, setJoinKey] = useState('');
  const [joinNickname, setJoinNickname] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);

  // Active group actions
  const [codeVisible, setCodeVisible] = useState(true);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [memberError, setMemberError] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  // Caller verification check
  const [spokenCode, setSpokenCode] = useState('');
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'match' | 'mismatch'>('idle');
  const [verifyInputError, setVerifyInputError] = useState<string | null>(null);

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === activeGroupId) ?? groups[0] ?? null,
    [groups, activeGroupId]
  );

  const weekWindow = useMemo(() => getWeekWindow(), []);
  const weeklyCode = useMemo(() => {
    if (!activeGroup) return '';
    return deriveWeeklyFamilyCode(
      activeGroup.inviteKey,
      weekWindow.weekIndex,
      activeGroup.rotationEpoch
    );
  }, [activeGroup, weekWindow.weekIndex]);

  const handleAddDraftMember = () => {
    const check = validateMemberName(initialMember);
    if (!check.valid) {
      setCreateError(check.error ?? 'Invalid input.');
      return;
    }
    const clean = initialMember.trim();
    if (!draftMembers.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      setDraftMembers((prev) => [...prev, clean]);
    }
    setInitialMember('');
    setCreateError(null);
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const nameCheck = validateGroupName(groupName);
    if (!nameCheck.valid) {
      setCreateError(nameCheck.error ?? 'Invalid input.');
      return;
    }

    let finalMembers = [...draftMembers];
    if (initialMember.trim()) {
      const mCheck = validateMemberName(initialMember);
      if (!mCheck.valid) {
        setCreateError(mCheck.error ?? 'Invalid input.');
        return;
      }
      finalMembers = [...finalMembers, initialMember.trim()];
    }

    const created = createFamilyGroup(groupName, finalMembers);
    const updated = getFamilyGroups();
    setGroups(updated);
    setActiveGroupId(created.id);
    setGroupName('');
    setInitialMember('');
    setDraftMembers([]);
    setCreateError(null);
    setShowSetupForm(false);
    setConfirmLeave(false);
    setVerifyStatus('idle');
    setSpokenCode('');
    onNotify(`Created "${created.name}". Share the invite key with your family.`);
  };

  const handleJoinGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const keyCheck = validateInviteKey(joinKey);
    if (!keyCheck.valid || !keyCheck.normalized) {
      setJoinError(keyCheck.error ?? 'Invalid input.');
      return;
    }
    if (joinNickname.trim()) {
      const nameCheck = validateGroupName(joinNickname);
      if (!nameCheck.valid) {
        setJoinError(nameCheck.error ?? 'Invalid input.');
        return;
      }
    }

    const { group, alreadyJoined } = joinFamilyGroup(
      keyCheck.normalized,
      joinNickname.trim() || 'Family Circle'
    );
    const updated = getFamilyGroups();
    setGroups(updated);
    setActiveGroupId(group.id);
    setJoinKey('');
    setJoinNickname('');
    setJoinError(null);
    setShowSetupForm(false);
    setConfirmLeave(false);
    setVerifyStatus('idle');
    setSpokenCode('');
    onNotify(
      alreadyJoined
        ? `Opened your existing group "${group.name}".`
        : `Joined "${group.name}". Your weekly code is synced.`
    );
  };

  const handleCopyInvite = async () => {
    if (!activeGroup) return;
    const message = [
      `Join our ScamBrake Family Safety Group "${activeGroup.name}".`,
      `Invite Key: ${activeGroup.inviteKey}`,
      `Open ScamBrake -> Family Safe Code -> Join Group and enter this key so we all have the same weekly code against AI voice scams.`,
    ].join('\n');

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(message);
      } else {
        throw new Error('Clipboard unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = message;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      if (typeof document.execCommand === 'function') {
        document.execCommand('copy');
      }
      document.body.removeChild(textarea);
    }

    setCopiedInvite(true);
    onNotify('Family invite key copied. Share it privately with family members.');
    window.setTimeout(() => setCopiedInvite(false), 3000);
  };

  const handleRotateNow = () => {
    if (!activeGroup) return;
    const updated = rotateGroupCodeNow(activeGroup.id);
    setGroups(updated);
    setVerifyStatus('idle');
    setSpokenCode('');
    onNotify('Generated a fresh Family Safe Code immediately.');
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    const check = validateMemberName(newMemberName);
    if (!check.valid) {
      setMemberError(check.error ?? 'Invalid input.');
      return;
    }
    const updated = addMemberToGroup(activeGroup.id, newMemberName);
    setGroups(updated);
    setNewMemberName('');
    setMemberError(null);
  };

  const handleRemoveMember = (name: string) => {
    if (!activeGroup) return;
    const updated = removeMemberFromGroup(activeGroup.id, name);
    setGroups(updated);
  };

  const handleLeaveGroup = () => {
    if (!activeGroup) return;
    const leftName = activeGroup.name;
    const updated = leaveFamilyGroup(activeGroup.id);
    setGroups(updated);
    setActiveGroupId(updated[0]?.id ?? null);
    setConfirmLeave(false);
    setNewMemberName('');
    setMemberError(null);
    setSpokenCode('');
    if (updated.length === 0) {
      setShowSetupForm(true);
    }
    setVerifyStatus('idle');
    onNotify(`You left "${leftName}". You can rejoin anytime using the Invite Key.`);
  };

  const handleVerifyCaller = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = spokenCode.trim();
    if (!cleaned || cleaned.length < 3) {
      setVerifyInputError('Please enter the code the caller told you.');
      setVerifyStatus('idle');
      return;
    }
    setVerifyInputError(null);
    const matched = verifyCallerCode(cleaned, weeklyCode);
    setVerifyStatus(matched ? 'match' : 'mismatch');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="self-start min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        {groups.length > 0 && (
          <button
            type="button"
            onClick={() => setShowSetupForm((prev) => !prev)}
            className="self-start sm:self-auto min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{showSetupForm ? 'Close Setup' : 'Create or Join Group'}</span>
          </button>
        )}
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Family Safe Code (Anti-AI Voice Scam)
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Create a private family group to get a brand-new secret word every Monday. Even if a
          scammer clones a loved one&apos;s voice with AI, they will not know this week&apos;s code.
        </p>
      </div>

      {/* Create or Join Group Panel */}
      {(showSetupForm || !activeGroup) && (
        <section
          aria-label="Family group setup"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5"
        >
          <div role="group" aria-label="Setup mode" className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setSetupTab('create');
                setJoinError(null);
              }}
              aria-pressed={setupTab === 'create'}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                setupTab === 'create'
                  ? 'bg-blue-700 dark:bg-blue-600 border-blue-700 dark:border-blue-600 text-white'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              Create New Family Group
            </button>
            <button
              type="button"
              onClick={() => {
                setSetupTab('join');
                setCreateError(null);
              }}
              aria-pressed={setupTab === 'join'}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                setupTab === 'join'
                  ? 'bg-blue-700 dark:bg-blue-600 border-blue-700 dark:border-blue-600 text-white'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              Join with Invite Key
            </button>
          </div>

          {setupTab === 'create' ? (
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label
                  htmlFor="family-group-name"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Family Group Name
                </label>
                <input
                  id="family-group-name"
                  type="text"
                  value={groupName}
                  aria-invalid={Boolean(createError)}
                  aria-describedby={createError ? 'create-group-error' : undefined}
                  onChange={(e) => {
                    setGroupName(e.target.value);
                    if (createError) setCreateError(null);
                  }}
                  placeholder="e.g. Sharma Family or Parents Circle"
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="family-draft-member"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  Add family members (optional)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="family-draft-member"
                    type="text"
                    value={initialMember}
                    onChange={(e) => {
                      setInitialMember(e.target.value);
                      if (createError) setCreateError(null);
                    }}
                    placeholder="e.g. Maa, Papa, Riya"
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddDraftMember}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Add Member</span>
                  </button>
                </div>

                {draftMembers.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {draftMembers.map((member) => (
                      <span
                        key={member}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 text-sm font-medium"
                      >
                        <span>{member}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftMembers((prev) => prev.filter((item) => item !== member))
                          }
                          aria-label={`Remove ${member}`}
                          className="text-blue-700 dark:text-blue-300 hover:text-blue-950 dark:hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {createError && (
                <p
                  id="create-group-error"
                  role="alert"
                  className="text-sm font-medium text-red-700 dark:text-red-400"
                >
                  {createError}
                </p>
              )}

              <button
                type="submit"
                className="min-h-[48px] px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Users className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Create Family Group</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoinGroup} className="space-y-4">
              <div>
                <label
                  htmlFor="join-invite-key"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Family Invite Key
                </label>
                <input
                  id="join-invite-key"
                  type="text"
                  value={joinKey}
                  aria-invalid={Boolean(joinError)}
                  aria-describedby={joinError ? 'join-group-error' : undefined}
                  onChange={(e) => {
                    setJoinKey(e.target.value);
                    if (joinError) setJoinError(null);
                  }}
                  placeholder="e.g. SB-4K8M-9P2X"
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 font-mono-data uppercase text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="join-group-nickname"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Group Name (optional)
                </label>
                <input
                  id="join-group-nickname"
                  type="text"
                  value={joinNickname}
                  onChange={(e) => {
                    setJoinNickname(e.target.value);
                    if (joinError) setJoinError(null);
                  }}
                  placeholder="e.g. Sharma Family"
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
                />
              </div>

              {joinError && (
                <p
                  id="join-group-error"
                  role="alert"
                  className="text-sm font-medium text-red-700 dark:text-red-400"
                >
                  {joinError}
                </p>
              )}

              <button
                type="submit"
                className="min-h-[48px] px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <KeyRound className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Join Family Group</span>
              </button>
            </form>
          )}
        </section>
      )}

      {/* Active Family Group Dashboard */}
      {activeGroup && (
        <div className="space-y-6">
          {/* Switch between multiple groups if user has >1 */}
          {groups.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Your Groups:
              </span>
              {groups.map((grp) => {
                const isSelected = grp.id === activeGroup.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => {
                      setActiveGroupId(grp.id);
                      setConfirmLeave(false);
                      setVerifyStatus('idle');
                      setSpokenCode('');
                    }}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-sm font-semibold border transition-colors ${
                      isSelected
                        ? 'bg-blue-700 dark:bg-blue-600 border-blue-700 dark:border-blue-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {grp.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* This Week's Secret Code Card */}
          <section
            aria-label="Weekly Family Safe Code"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">
                  {activeGroup.name}
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50 mt-0.5">
                  This Week&apos;s Family Safe Code
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                  Changes automatically every Monday ({weekWindow.daysLeft}d {weekWindow.hoursLeft}h
                  left)
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setCodeVisible((prev) => !prev)}
                  aria-label={codeVisible ? 'Hide weekly family code' : 'Show weekly family code'}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  {codeVisible ? (
                    <>
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4" aria-hidden="true" />
                      <span>Show</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleRotateNow}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>New Code</span>
                </button>
              </div>
            </div>

            <div className="bg-blue-50/80 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800/80 rounded-2xl p-6 text-center space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-800 dark:text-blue-300">
                Ask callers to say this code aloud
              </p>
              <p
                data-testid="weekly-family-code"
                className="text-3xl sm:text-4xl font-bold font-mono-data tracking-wider text-blue-950 dark:text-blue-100 select-all"
              >
                {codeVisible ? weeklyCode : '••••••-•••'}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                Never repeat last week&apos;s code. Only share this code verbally with trusted
                family members.
              </p>
            </div>

            {/* Invite Key Sync Strip */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Family Invite Key (for other family members&apos; phones)
                </p>
                <p className="text-base font-bold font-mono-data text-slate-900 dark:text-slate-50">
                  {activeGroup.inviteKey}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                {copiedInvite ? (
                  <>
                    <Check
                      className="w-4 h-4 text-green-700 dark:text-green-400"
                      aria-hidden="true"
                    />
                    <span className="text-green-800 dark:text-green-300">Invite Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy
                      className="w-4 h-4 text-slate-600 dark:text-slate-300"
                      aria-hidden="true"
                    />
                    <span>Copy Family Invite</span>
                  </>
                )}
              </button>
            </div>

            {/* Family Members List */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Family Members in This Group
              </h3>

              {activeGroup.members.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {activeGroup.members.map((member) => (
                    <span
                      key={member}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-sm font-medium"
                    >
                      <span>{member}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(member)}
                        aria-label={`Remove member ${member}`}
                        className="text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No members listed yet. Add names like Maa, Papa, or siblings to keep track.
                </p>
              )}

              <form onSubmit={handleAddMember} className="flex flex-col sm:flex-row gap-2">
                <label htmlFor="add-member-input" className="sr-only">
                  Add family member name
                </label>
                <input
                  id="add-member-input"
                  type="text"
                  value={newMemberName}
                  aria-invalid={Boolean(memberError)}
                  aria-describedby={memberError ? 'add-member-error' : undefined}
                  onChange={(e) => {
                    setNewMemberName(e.target.value);
                    if (memberError) setMemberError(null);
                  }}
                  placeholder="Add member name (e.g. Papa)"
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Add Member</span>
                </button>
              </form>
              {memberError && (
                <p
                  id="add-member-error"
                  role="alert"
                  className="text-sm font-medium text-red-700 dark:text-red-400"
                >
                  {memberError}
                </p>
              )}
            </div>

            {/* Leave Group Footer inside active group card */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              {!confirmLeave ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    No longer want this group on your phone? You can leave anytime.
                  </p>
                  <button
                    type="button"
                    onClick={() => setConfirmLeave(true)}
                    className="self-start sm:self-auto min-h-[44px] px-4 py-2 rounded-xl border border-red-200 dark:border-red-800/80 bg-red-50/50 dark:bg-red-950/40 hover:bg-red-100/70 dark:hover:bg-red-950/70 text-red-700 dark:text-red-300 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Leave Family Group</span>
                  </button>
                </div>
              ) : (
                <div
                  role="alertdialog"
                  aria-label={`Confirm leaving ${activeGroup.name}`}
                  className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 space-y-3"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-red-900 dark:text-red-200">
                      Leave &ldquo;{activeGroup.name}&rdquo;?
                    </p>
                    <p className="text-xs sm:text-sm text-red-800 dark:text-red-300">
                      This removes the group from your device and stops showing its weekly code. You
                      can always rejoin later with Invite Key{' '}
                      <span className="font-mono-data font-semibold">{activeGroup.inviteKey}</span>.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleLeaveGroup}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Yes, Leave Group</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmLeave(false)}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Verify Caller's Code Tool */}
          <section
            aria-label="Verify caller family code"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                Verify Someone Calling You Right Now
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                If a caller sounds like a relative asking for urgent money, ask them for this
                week&apos;s Family Code and type what they say below.
              </p>
            </div>

            <form onSubmit={handleVerifyCaller} className="flex flex-col sm:flex-row gap-3">
              <label htmlFor="verify-caller-input" className="sr-only">
                Enter the code the caller said
              </label>
              <input
                id="verify-caller-input"
                type="text"
                value={spokenCode}
                aria-invalid={Boolean(verifyInputError)}
                aria-describedby={verifyInputError ? 'verify-caller-error' : undefined}
                onChange={(e) => {
                  setSpokenCode(e.target.value);
                  if (verifyInputError) setVerifyInputError(null);
                  if (verifyStatus !== 'idle') setVerifyStatus('idle');
                }}
                placeholder="Type what the caller said (e.g. MANGO-482)"
                className="flex-1 min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 font-mono-data uppercase text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
              />
              <button
                type="submit"
                className="min-h-[48px] px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-base font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                Verify Code
              </button>
            </form>

            {verifyInputError && (
              <p
                id="verify-caller-error"
                role="alert"
                className="text-sm font-medium text-red-700 dark:text-red-400"
              >
                {verifyInputError}
              </p>
            )}

            {verifyStatus === 'match' && (
              <div
                role="status"
                className="p-4 rounded-xl bg-green-50 dark:bg-green-950/50 border border-green-200 dark:border-green-800 text-green-900 dark:text-green-200 flex items-start gap-3"
              >
                <ShieldCheck
                  className="w-5 h-5 text-green-700 dark:text-green-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-bold text-sm sm:text-base">
                    Code matches this week&apos;s Family Safe Code
                  </p>
                  <p className="text-sm text-green-800 dark:text-green-300">
                    The caller knows this week&apos;s secret code. For large money transfers, still
                    take a calm pause and confirm on your saved contact number.
                  </p>
                </div>
              </div>
            )}

            {verifyStatus === 'mismatch' && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-900 dark:text-red-200 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <ShieldAlert
                    className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-bold text-sm sm:text-base">
                      Wrong code! Hang up immediately — possible AI voice-clone scam
                    </p>
                    <p className="text-sm text-red-800 dark:text-red-300">
                      Do not send money or share any OTP. Call your family member back directly on
                      their saved phone number.
                    </p>
                  </div>
                </div>
                <a
                  href="tel:1930"
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold transition-colors"
                >
                  <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Call 1930 Helpline</span>
                </a>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
