import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronRight,
  FlaskConical,
  Send,
  Shield,
  Volume2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { DemoNote, SubPageHeader, VerifiedLabel } from '../components/ui';
import {
  createGroupPost,
  createSkillSwapOffer,
  fetchGroupMembership,
  fetchGroupPosts,
  rsvpGroupEvent,
  submitSafetyReport,
  toggleGroupMembership,
} from '../lib/db';
import { SUBJECT_LIST } from '../shared/catalog';
import type { GroupPostDoc } from '../shared/types';

export function CommunityScreen() {
  const {
    groups,
    skillSwapOffers,
    creditTransactions,
    studentProfile,
    userDoc,
    firebaseUser,
    subView,
    selectedGroupId,
    navigate,
    goBack,
    refreshAllData,
    showToast,
  } = useStudy();

  const [filterTab, setFilterTab] = useState<'recommended' | 'my_groups' | 'popular'>('recommended');
  const [groupSubTab, setGroupSubTab] = useState<'discussion' | 'resources' | 'quizzes'>('discussion');
  const [joinedMap, setJoinedMap] = useState<Record<string, boolean>>({});
  const [posts, setPosts] = useState<GroupPostDoc[]>([]);
  const [postText, setPostText] = useState('');
  const [rsvped, setRsvped] = useState(false);

  // SkillSwap Offer Modal
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [offerSkill, setOfferSkill] = useState('');
  const [offerSubject, setOfferSubject] = useState(SUBJECT_LIST[0]);
  const [offerCredits, setOfferCredits] = useState(15);

  const activeGroup = groups.find((g) => g.id === selectedGroupId) || groups[0];

  useEffect(() => {
    if (subView !== 'group_detail' || !activeGroup || !firebaseUser) return;
    if (activeGroup.id.startsWith('preview-')) {
      setPosts([
        {
          id: 'preview-1',
          authorId: 'demo-chinedu',
          authorName: 'Chinedu O. • 200L',
          authorRole: 'Student (Demo)',
          body: 'Anyone working on Question 4 from the Algebra worksheet? I eliminated y but got stuck on the negative sign.',
          type: 'discussion',
          helpfulCount: 5,
        },
        {
          id: 'preview-2',
          authorId: 'demo-tunde',
          authorName: 'Tunde Adeyemi • Peer Tutor',
          authorRole: 'Peer Tutor (Demo)',
          body: "Here's a short note walking through the sign flip when subtracting equation (2) from equation (1): distribute the minus sign to every term inside equation (2) first.",
          type: 'voice_note',
          voiceDurationSec: 32,
          fileSizeKb: 95,
          helpfulCount: 9,
        },
      ]);
      return;
    }
    void Promise.all([
      fetchGroupPosts(activeGroup.id),
      fetchGroupMembership(activeGroup.id, firebaseUser.uid),
    ]).then(([p, joined]) => {
      setPosts(p);
      setJoinedMap((prev) => ({ ...prev, [activeGroup.id]: joined }));
    });
  }, [subView, activeGroup, firebaseUser]);

  // SKILLSWAP (PDF Page 2)
  if (subView === 'skillswap') {
    const credits = studentProfile?.creditsBalance ?? 0;
    const handleCreateOffer = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!firebaseUser || !offerSkill.trim()) return;
      try {
        await createSkillSwapOffer(firebaseUser.uid, {
          ownerName: userDoc?.displayName || firebaseUser.displayName || 'Student',
          level: studentProfile?.level || '200L',
          institution: studentProfile?.institution || '',
          offers: offerSkill.trim().slice(0, 200),
          subjects: [offerSubject],
          creditsCost: offerCredits,
          availability: studentProfile?.studyWindow || 'Flexible',
        });
        setShowOfferForm(false);
        setOfferSkill('');
        await refreshAllData();
        showToast('Your SkillSwap offer is now live.', 'success');
      } catch {
        showToast('Could not post your SkillSwap offer.', 'error');
      }
    };

    return (
      <div className="min-h-screen bg-[#FFFDFC]">
        <SubPageHeader title="SkillSwap" onBack={goBack} />
        <div className="max-w-4xl mx-auto px-4 lg:px-8 py-6 space-y-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2D0648] tracking-tight text-balance">
              Share what you know. Learn something new.
            </h2>
            <p className="text-sm text-[#77717D] mt-1">
              Help another student and earn learning credits to spend on tutor sessions and activities.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F1EAF6] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-[#77717D]">Available balance</div>
              <div className="text-2xl font-extrabold text-[#2D0648] mt-0.5 tabular-nums">
                {credits} learning credits
              </div>
              <p className="text-xs text-[#77717D] mt-1">1 credit = ₦10 discount on eligible sessions.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowOfferForm((v) => !v)}
              className="px-5 py-2.5 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-xs font-semibold transition-colors"
            >
              Offer Your Skills
            </button>
          </div>

          {showOfferForm && (
            <form onSubmit={handleCreateOffer} className="bg-white border border-[#E8E5EA] rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#2D0648]">List a skill you can help peers with</h3>
              <input
                required
                value={offerSkill}
                onChange={(e) => setOfferSkill(e.target.value)}
                placeholder="e.g. Balancing redox equations, Python loops"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E8E5EA] text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={offerSubject}
                  onChange={(e) => setOfferSubject(e.target.value)}
                  className="min-h-[44px] px-3 rounded-xl border border-[#E8E5EA] text-sm bg-white"
                >
                  {SUBJECT_LIST.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={offerCredits}
                  onChange={(e) => setOfferCredits(Number(e.target.value))}
                  className="min-h-[44px] px-3 rounded-xl border border-[#E8E5EA] text-sm tabular-nums"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button type="button" onClick={() => setShowOfferForm(false)} className="px-4 py-2 rounded-xl bg-[#F5F4F6] text-xs font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#4B0B78] text-white text-xs font-semibold">
                  Publish Offer
                </button>
              </div>
            </form>
          )}

          <div>
            <h3 className="text-base font-bold text-[#242126] mb-3">Available helpers</h3>
            <div className="grid md:grid-cols-2 gap-3">
              {skillSwapOffers.map((offer) => (
                <div key={offer.id} className="bg-white border border-[#E8E5EA] rounded-2xl p-5 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#242126]">
                        {offer.ownerName} · {offer.level}
                      </div>
                      <div className="text-xs text-[#77717D] mt-0.5">Offers: {offer.offers}</div>
                      {offer.isDemo && <DemoNote label="Demo listing" />}
                    </div>
                    {offer.isVerified && <VerifiedLabel compact />}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#E8E5EA]">
                    <span className="text-xs font-semibold text-[#242126] tabular-nums">
                      ★ {(offer.rating || 4.8).toFixed(1)} · {offer.creditsCost} credits
                    </span>
                    <button
                      type="button"
                      onClick={() => showToast(`Swap request note prepared for ${offer.ownerName}.`, 'info')}
                      className="px-3.5 py-2 rounded-xl bg-[#F1EAF6] hover:bg-[#4B0B78] hover:text-white text-[#4B0B78] text-xs font-semibold transition-colors"
                    >
                      Request Swap
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E8E5EA] rounded-2xl p-5">
            <h3 className="text-sm font-bold text-[#242126] mb-3">Learning credits ledger</h3>
            {creditTransactions.length === 0 ? (
              <p className="text-xs text-[#77717D]">Credit transactions will be recorded here as you earn and spend.</p>
            ) : (
              <div className="space-y-2">
                {creditTransactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between gap-3 py-2 border-b border-[#E8E5EA] last:border-b-0 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ArrowLeftRight className="w-3.5 h-3.5 text-[#31966A] shrink-0" />
                      <span className="text-[#242126] truncate">{tx.description}</span>
                    </div>
                    <span className={`font-bold tabular-nums shrink-0 ${tx.type === 'spent' ? 'text-[#77717D]' : 'text-[#31966A]'}`}>
                      {tx.type === 'spent' ? `−${tx.amount}` : `+${tx.amount}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // STUDY GROUP DETAIL (PDF Page 1)
  if (subView === 'group_detail' && activeGroup) {
    const isJoined = Boolean(joinedMap[activeGroup.id]);
    const handlePost = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!firebaseUser || !postText.trim()) return;
      if (activeGroup.id.startsWith('preview-')) {
        setPosts((prev) => [
          ...prev,
          {
            id: String(Date.now()),
            authorId: firebaseUser.uid,
            authorName: userDoc?.displayName || 'You',
            authorRole: studentProfile?.level || 'Student',
            body: postText.trim(),
            type: 'discussion',
            helpfulCount: 0,
          },
        ]);
        setPostText('');
        showToast('Posted in preview mode. Admin can seed live groups to persist posts.', 'info');
        return;
      }
      try {
        await createGroupPost(activeGroup.id, {
          authorId: firebaseUser.uid,
          authorName: userDoc?.displayName || firebaseUser.displayName || 'Student',
          authorRole: studentProfile?.level || 'Student',
          body: postText.trim().slice(0, 1000),
          type: 'discussion',
        });
        setPostText('');
        setPosts(await fetchGroupPosts(activeGroup.id));
        showToast('Posted to group discussion.', 'success');
      } catch {
        showToast('Could not send message.', 'error');
      }
    };

    return (
      <div className="min-h-screen bg-[#FFFDFC] flex flex-col">
        <SubPageHeader
          title={activeGroup.name}
          onBack={goBack}
          rightAction={
            <button
              type="button"
              aria-label="Report group content"
              onClick={async () => {
                if (!firebaseUser) return;
                await submitSafetyReport(firebaseUser.uid, 'group', activeGroup.id, 'Group moderation check', 'Requested from group view.');
                showToast('Safety report sent to moderators.', 'info');
              }}
              className="w-10 h-10 rounded-full bg-[#F5F4F6] flex items-center justify-center text-[#77717D]"
            >
              <Shield className="w-4 h-4" />
            </button>
          }
        />

        <div className="max-w-3xl w-full mx-auto px-4 lg:px-8 py-5 space-y-5 flex-1">
          <div className="rounded-2xl bg-[#F1EAF6] p-5 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-extrabold text-[#2D0648]">{activeGroup.name}</h2>
              <button
                type="button"
                onClick={async () => {
                  if (!firebaseUser) return;
                  if (activeGroup.id.startsWith('preview-')) {
                    setJoinedMap((prev) => ({ ...prev, [activeGroup.id]: !isJoined }));
                    showToast(!isJoined ? 'Joined circle (preview).' : 'Left circle.', 'info');
                    return;
                  }
                  await toggleGroupMembership(
                    activeGroup.id,
                    firebaseUser.uid,
                    userDoc?.displayName || 'Student',
                    studentProfile?.level || 'Student',
                    activeGroup.memberCount,
                    !isJoined,
                  );
                  setJoinedMap((prev) => ({ ...prev, [activeGroup.id]: !isJoined }));
                  await refreshAllData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                  isJoined ? 'bg-[#EAF6EF] text-[#31966A]' : 'bg-[#4B0B78] text-white'
                }`}
              >
                {isJoined ? 'Joined' : 'Join Group'}
              </button>
            </div>
            <p className="text-xs text-[#242126]">
              {activeGroup.memberCount} members · {activeGroup.rules}
            </p>
            {activeGroup.isDemo && <DemoNote label="Demo academic circle" />}
          </div>

          <div className="grid grid-cols-3 border-b border-[#E8E5EA]">
            {(['discussion', 'resources', 'quizzes'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setGroupSubTab(t)}
                className={`py-2.5 text-xs font-bold capitalize border-b-2 transition-colors ${
                  groupSubTab === t ? 'border-[#4B0B78] text-[#4B0B78]' : 'border-transparent text-[#77717D]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {activeGroup.upcomingEventTitle && groupSubTab === 'discussion' && (
            <div className="bg-white border border-[#E8E5EA] rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#4B0B78]">Upcoming Group Study</div>
                <div className="text-sm font-bold text-[#242126]">{activeGroup.upcomingEventTitle}</div>
                <div className="text-xs text-[#77717D] tabular-nums">
                  {activeGroup.upcomingEventTime} · {(activeGroup.upcomingRsvpCount || 0) + (rsvped ? 1 : 0)} attending
                </div>
              </div>
              <button
                type="button"
                disabled={rsvped}
                onClick={async () => {
                  if (!firebaseUser) return;
                  if (!activeGroup.id.startsWith('preview-')) {
                    await rsvpGroupEvent(activeGroup.id, firebaseUser.uid, userDoc?.displayName || 'Student', activeGroup.upcomingRsvpCount || 0);
                  }
                  setRsvped(true);
                  showToast('RSVP confirmed for this group study session.', 'success');
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 ${
                  rsvped ? 'bg-[#EAF6EF] text-[#31966A]' : 'bg-[#4B0B78] text-white'
                }`}
              >
                {rsvped ? 'Going' : 'RSVP'}
              </button>
            </div>
          )}

          {groupSubTab === 'discussion' && (
            <div className="space-y-3">
              {posts.map((p) => (
                <div key={p.id} className="bg-white border border-[#E8E5EA] rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#242126]">{p.authorName}</span>
                    <span className="text-[#77717D]">{p.authorRole}</span>
                  </div>
                  <p className="text-sm text-[#242126] leading-relaxed">{p.body}</p>
                  {p.type === 'voice_note' && (
                    <div className="rounded-xl bg-[#F1EAF6] px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[#4B0B78] tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <Volume2 className="w-4 h-4" /> Voice note · 0:{String(p.voiceDurationSec || 30).padStart(2, '0')}
                      </span>
                      <span className="text-[#77717D]">{p.fileSizeKb || 95} KB</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {groupSubTab === 'resources' && (
            <div className="bg-white border border-[#E8E5EA] rounded-2xl p-5 text-sm text-[#77717D]">
              Shared notes, worked PDFs, and low-data revision sheets for {activeGroup.subject} appear here.
            </div>
          )}

          {groupSubTab === 'quizzes' && (
            <div className="bg-white border border-[#E8E5EA] rounded-2xl p-5 space-y-3">
              <div className="text-sm font-bold text-[#242126]">Group Practice Drill</div>
              <p className="text-xs text-[#77717D]">
                Practice {activeGroup.subject} questions in your Learning Path and share your tricky step back here.
              </p>
              <button
                type="button"
                onClick={() => navigate('learn', 'main')}
                className="px-4 py-2 rounded-xl bg-[#4B0B78] text-white text-xs font-semibold"
              >
                Open Learning Path Quizzes
              </button>
            </div>
          )}

          {groupSubTab === 'discussion' && (
            <form onSubmit={handlePost} className="flex items-center gap-2 pt-2 sticky bottom-16 lg:bottom-4 bg-[#FFFDFC]/95 backdrop-blur py-2">
              <input
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                placeholder="Ask or share a step..."
                className="flex-1 min-h-[46px] px-4 rounded-xl border border-[#E8E5EA] bg-white text-sm"
              />
              <button
                type="submit"
                disabled={!postText.trim()}
                aria-label="Send post"
                className="w-12 h-12 rounded-xl bg-[#4B0B78] text-white flex items-center justify-center disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // COMMUNITY MAIN (PDF Page 12)
  const visibleGroups =
    filterTab === 'popular'
      ? [...groups].sort((a, b) => b.memberCount - a.memberCount)
      : filterTab === 'my_groups'
        ? groups.filter((g) => joinedMap[g.id])
        : groups;

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-5 lg:py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D0648] tracking-tight">Learn better together.</h1>
        <p className="text-sm text-[#77717D] mt-1">
          Join focused Nigerian study circles or swap skills for learning credits.
        </p>
      </div>

      {/* SkillSwap banner */}
      <div className="rounded-2xl bg-[#F1EAF6] p-5 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#4B0B78]">SkillSwap</div>
          <div className="text-base font-extrabold text-[#2D0648] mt-0.5">Share what you know</div>
          <div className="text-xs text-[#77717D] mt-0.5">Help a peer and earn credits for sessions.</div>
        </div>
        <button
          type="button"
          onClick={() => navigate('community', 'skillswap')}
          className="px-4 py-2.5 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-xs font-semibold whitespace-nowrap transition-colors"
        >
          Offer Skills
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'recommended' as const, label: 'Recommended' },
          { id: 'my_groups' as const, label: 'My groups' },
          { id: 'popular' as const, label: 'Popular' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              filterTab === tab.id ? 'bg-[#4B0B78] text-white' : 'bg-white border border-[#E8E5EA] text-[#242126]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {visibleGroups.length === 0 ? (
        <div className="bg-white border border-[#E8E5EA] rounded-2xl p-6 text-sm text-[#77717D] text-center">
          Join a study circle from Recommended to see it here.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {visibleGroups.map((g) => (
            <div key={g.id} className="bg-white border border-[#E8E5EA] rounded-2xl p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#F1EAF6] text-[#4B0B78] flex items-center justify-center shrink-0">
                    <FlaskConical className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#242126] truncate">{g.name}</h2>
                    <div className="text-xs text-[#77717D] tabular-nums">
                      {g.memberCount} members · {g.activityStatus || 'Active'}
                    </div>
                    {g.isDemo && <DemoNote label="Demo circle" />}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('community', 'group_detail', { groupId: g.id })}
                  aria-label={`Open ${g.name}`}
                  className="text-[#77717D] hover:text-[#4B0B78]"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#77717D] leading-relaxed flex-1">{g.description}</p>
              <div className="pt-3 border-t border-[#E8E5EA] flex items-center justify-between gap-3">
                <span className="text-xs text-[#77717D]">{g.moderationStatus}</span>
                <button
                  type="button"
                  onClick={() => navigate('community', 'group_detail', { groupId: g.id })}
                  className="px-4 py-2 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-xs font-semibold transition-colors"
                >
                  {joinedMap[g.id] ? 'Open' : 'Join Group'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
