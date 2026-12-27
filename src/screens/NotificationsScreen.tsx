import { Bell, CheckCheck } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { EmptyState, SubPageHeader } from '../components/ui';
import { markNotificationRead } from '../lib/db';

export function NotificationsScreen() {
  const { goBack, notifications, refreshAllData } = useStudy();

  return (
    <div className="min-h-screen bg-[#FFFDFC]">
      <SubPageHeader title="Notifications" onBack={goBack} />
      <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-6 h-6" />}
            title="You're all caught up"
            body="Booking confirmations, Quick Help responses, study milestones, and reminders appear here."
          />
        ) : (
          notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={async () => {
                if (!n.read) {
                  await markNotificationRead(n.id);
                  await refreshAllData();
                }
              }}
              className={`w-full text-left rounded-2xl border p-4 flex items-start justify-between gap-3 transition-colors ${
                n.read ? 'bg-white border-[#E8E5EA]' : 'bg-[#F1EAF6]/60 border-[#4B0B78]/30'
              }`}
            >
              <div>
                <div className="text-sm font-bold text-[#242126]">{n.title}</div>
                <p className="text-xs text-[#77717D] mt-1 leading-relaxed">{n.body}</p>
              </div>
              {n.read && <CheckCheck className="w-4 h-4 text-[#31966A] shrink-0" />}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
