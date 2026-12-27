import React, { useMemo, useState } from 'react';
import { CalendarDays, Plus, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { EmptyState, SubPageHeader } from '../components/ui';
import { addCalendarEvent, deleteCalendarEvent } from '../lib/db';
import { formatShortDate, todayLagosIso } from '../lib/utils';
import { SUBJECT_LIST } from '../shared/catalog';
import type { CalendarEventDoc } from '../shared/types';

export function CalendarScreen() {
  const { goBack, firebaseUser, calendarEvents, refreshAllData, showToast } = useStudy();
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<CalendarEventDoc['type']>('lecture');
  const [subject, setSubject] = useState(SUBJECT_LIST[0]);
  const [date, setDate] = useState(todayLagosIso());
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [location, setLocation] = useState('');
  const [saving, setSaving] = useState(false);

  const today = todayLagosIso();

  const filteredEvents = useMemo(() => {
    if (viewMode === 'daily') return calendarEvents.filter((e) => e.date === today);
    if (viewMode === 'weekly') {
      const end = new Date();
      end.setDate(end.getDate() + 7);
      const endIso = end.toISOString().slice(0, 10);
      return calendarEvents.filter((e) => e.date >= today && e.date <= endIso);
    }
    return calendarEvents;
  }, [calendarEvents, viewMode, today]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !title.trim()) return;
    setSaving(true);
    try {
      await addCalendarEvent(firebaseUser.uid, {
        title: title.trim().slice(0, 120),
        type,
        subject,
        date,
        startTime,
        endTime,
        location: location.trim().slice(0, 120),
        notes: '',
        source: 'manual',
        status: 'scheduled',
      });
      await refreshAllData();
      setTitle('');
      setLocation('');
      setShowForm(false);
      showToast('Added to your academic calendar.', 'success');
    } catch {
      showToast('Could not save calendar event.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCalendarEvent(id);
      await refreshAllData();
      showToast('Event removed.', 'info');
    } catch {
      showToast('Could not remove event.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDFC]">
      <SubPageHeader
        title="Academic Calendar"
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            aria-label="Add event"
            className="w-10 h-10 rounded-full bg-[#4B0B78] text-white flex items-center justify-center"
          >
            <Plus className="w-5 h-5" />
          </button>
        }
      />

      <div className="max-w-3xl mx-auto px-4 lg:px-8 py-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 p-1 rounded-xl bg-[#F5F4F6]">
            {(['daily', 'weekly', 'monthly'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  viewMode === m ? 'bg-white text-[#4B0B78]' : 'text-[#77717D]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#77717D]">Timezone: Africa/Lagos (WAT)</span>
        </div>

        {showForm && (
          <form onSubmit={handleAdd} className="bg-white border border-[#E8E5EA] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#2D0648]">Add lecture, exam, deadline, or study block</h2>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. MTH 201 Lecture or Chemistry Lab"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E8E5EA] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={type}
                onChange={(e) => setType(e.target.value as CalendarEventDoc['type'])}
                className="min-h-[44px] px-3 rounded-xl border border-[#E8E5EA] text-sm bg-white"
              >
                <option value="lecture">Lecture</option>
                <option value="practical">Practical</option>
                <option value="exam">Exam / Test</option>
                <option value="deadline">Assignment Deadline</option>
                <option value="study">Personal Study</option>
                <option value="group">Group Study</option>
                <option value="reminder">Reminder</option>
              </select>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl border border-[#E8E5EA] text-sm bg-white"
              >
                {SUBJECT_LIST.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-[44px] px-2.5 rounded-xl border border-[#E8E5EA] text-xs" />
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="min-h-[44px] px-2.5 rounded-xl border border-[#E8E5EA] text-xs" />
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="min-h-[44px] px-2.5 rounded-xl border border-[#E8E5EA] text-xs" />
            </div>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (optional, e.g. Faculty Hall A)"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E8E5EA] text-sm"
            />
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl bg-[#F5F4F6] text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[#4B0B78] text-white text-xs font-semibold disabled:opacity-60">
                {saving ? 'Saving...' : 'Save Event'}
              </button>
            </div>
          </form>
        )}

        {filteredEvents.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="w-6 h-6" />}
            title="No events in this view"
            body="Add your university lectures, exams, or assignment deadlines so the AI Study Assistant schedules around them."
            action={
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="px-4 py-2.5 rounded-xl bg-[#4B0B78] text-white text-xs font-semibold"
              >
                Add First Event
              </button>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {filteredEvents.map((ev) => (
              <div
                key={ev.id}
                className="bg-white border border-[#E8E5EA] rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs text-[#4B0B78] font-semibold capitalize">
                    {ev.type} · {ev.subject || 'General'}
                    {ev.source === 'ai_approved' ? ' · AI planned' : ev.source === 'booking' ? ' · Tutor booking' : ''}
                  </div>
                  <div className="text-sm font-bold text-[#242126] truncate mt-0.5">{ev.title}</div>
                  <div className="text-xs text-[#77717D] tabular-nums mt-0.5">
                    {formatShortDate(ev.date)} · {ev.startTime} – {ev.endTime}
                    {ev.location ? ` · ${ev.location}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(ev.id)}
                  aria-label="Remove event"
                  className="w-9 h-9 rounded-lg hover:bg-[#FDF2F2] text-[#77717D] hover:text-[#DC2626] flex items-center justify-center shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
