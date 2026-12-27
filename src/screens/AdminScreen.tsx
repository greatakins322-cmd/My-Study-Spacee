import React, { useEffect, useState } from 'react';
import { Check, Database, ShieldAlert, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { SubPageHeader } from '../components/ui';
import {
  adminFetchReports,
  adminSavePricing,
  adminSeedDemoCatalog,
  adminVerifyTutor,
} from '../lib/db';

export function AdminScreen() {
  const { goBack, isAdmin, firebaseUser, tutors, pricing, refreshAllData, showToast } = useStudy();
  const [formPricing, setFormPricing] = useState(pricing);
  const [reports, setReports] = useState<Array<Record<string, unknown> & { id: string }>>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setFormPricing(pricing);
  }, [pricing]);

  useEffect(() => {
    if (!isAdmin) return;
    adminFetchReports()
      .then(setReports)
      .catch(() => setReports([]));
  }, [isAdmin]);

  if (!isAdmin || !firebaseUser) {
    return (
      <div className="min-h-screen bg-[#FFFDFC]">
        <SubPageHeader title="Restricted" onBack={goBack} />
        <div className="max-w-md mx-auto p-6 text-center space-y-2">
          <ShieldAlert className="w-8 h-8 text-[#B91C1C] mx-auto" />
          <h2 className="text-lg font-bold text-[#242126]">Administrator access required</h2>
          <p className="text-sm text-[#77717D]">This console is restricted to authorised administrators.</p>
        </div>
      </div>
    );
  }

  const handleSeed = async () => {
    setBusy(true);
    try {
      await adminSeedDemoCatalog(firebaseUser.uid);
      await refreshAllData();
      showToast('Seeded demo tutors, study groups, SkillSwap offers, and default pricing.', 'success');
    } catch {
      showToast('Could not seed catalog.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adminSavePricing(firebaseUser.uid, formPricing);
      await refreshAllData();
      showToast('Platform pricing updated.', 'success');
    } catch {
      showToast('Could not save pricing.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDFC] pb-16">
      <SubPageHeader title="Administration Console" onBack={goBack} />
      <div className="max-w-4xl mx-auto px-4 lg:px-8 py-6 space-y-6">
        <div className="rounded-2xl bg-[#F1EAF6] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-[#2D0648] inline-flex items-center gap-2">
              <Database className="w-4 h-4 text-[#4B0B78]" /> Demo Marketplace Setup
            </div>
            <p className="text-xs text-[#77717D] mt-0.5">
              Seeds clearly-labelled demo tutors, study circles, and SkillSwap listings into Firestore.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleSeed}
            className="px-4 py-2.5 rounded-xl bg-[#4B0B78] text-white text-xs font-semibold disabled:opacity-60"
          >
            Seed Demo Catalog
          </button>
        </div>

        {/* Tutor Verification Queue */}
        <div className="bg-white border border-[#E8E5EA] rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-bold text-[#242126]">Tutor Verification Queue</h2>
          <div className="space-y-2.5">
            {tutors.map((t) => (
              <div key={t.id} className="border-t border-[#E8E5EA] pt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <div className="font-bold text-[#242126]">{t.name}</div>
                  <div className="text-xs text-[#77717D]">
                    {t.title} · Status: <strong className="capitalize">{t.verificationStatus}</strong>
                    {t.isDemo ? ' · Demo' : ''}
                  </div>
                </div>
                {!t.id.startsWith('preview-') && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await adminVerifyTutor(firebaseUser.uid, t.id, 'approved');
                        await refreshAllData();
                        showToast(`Approved ${t.name}.`, 'success');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#EAF6EF] text-[#31966A] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Verify
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminVerifyTutor(firebaseUser.uid, t.id, 'rejected');
                        await refreshAllData();
                        showToast(`Rejected ${t.name}.`, 'info');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#FDF2F2] text-[#B91C1C] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Configurable Pricing */}
        <form onSubmit={handleSavePricing} className="bg-white border border-[#E8E5EA] rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-bold text-[#242126]">Configurable Pricing (₦ NGN)</h2>
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            {(
              [
                ['quickHelpBaseNgn', 'Quick Help (15m)'],
                ['peerTutor30MinNgn', 'Peer Tutor (30m)'],
                ['peerTutor60MinNgn', 'Peer Tutor (60m)'],
                ['groupStudyNgn', 'Group Study'],
                ['plusMonthlyNgn', 'Study Space Plus / mo'],
                ['schoolMonthlyNgn', 'School Access / mo'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block">
                <span className="font-semibold text-[#242126] mb-1 block">{label}</span>
                <input
                  type="number"
                  min={0}
                  value={formPricing[key]}
                  onChange={(e) => setFormPricing((p) => ({ ...p, [key]: Number(e.target.value) }))}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E8E5EA] text-sm tabular-nums"
                />
              </label>
            ))}
          </div>
          <button type="submit" disabled={busy} className="px-5 py-2.5 rounded-xl bg-[#4B0B78] text-white text-xs font-semibold">
            Save Pricing
          </button>
        </form>

        {/* Safety Reports */}
        <div className="bg-white border border-[#E8E5EA] rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-bold text-[#242126]">Safety &amp; Moderation Reports</h2>
          {reports.length === 0 ? (
            <p className="text-xs text-[#77717D]">No open reports.</p>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="border-t border-[#E8E5EA] pt-2.5 text-xs">
                <div className="font-bold text-[#242126]">{String(r.reason || 'Report')}</div>
                <div className="text-[#77717D]">
                  Target: {String(r.targetType)}/{String(r.targetId)} · Status: {String(r.status)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
