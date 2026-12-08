import React from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NotificationsView() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useAuth();
  const items = notifications?.items || [];

  return (
    <div className="pt-28 pb-20 max-w-3xl mx-auto px-4 sm:px-6 text-left">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#dfa06e]">Activity & Alerts</span>
          <h1 className="text-3xl font-extrabold text-[#f6f2ec] mt-1">Notifications</h1>
        </div>
        {items.length > 0 && (
          <button
            onClick={markAllNotificationsRead}
            className="px-4 py-2 rounded-full bg-[#1b1612] border border-[#dfa06e]/30 text-xs font-semibold text-[#dfa06e] cursor-pointer"
          >
            Mark All Read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="p-12 rounded-3xl glass-card border border-white/10 text-center space-y-2">
          <Bell className="w-8 h-8 text-[#dfa06e] mx-auto" />
          <p className="text-sm font-semibold text-[#f6f2ec]">You’re all caught up!</p>
          <p className="text-xs text-[#787067]">Jam updates, bookings, payment receipts, and band approvals will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.isRead && markNotificationRead(n.id)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-4 ${
                n.isRead ? 'bg-[#14110e] border-white/5' : 'bg-[#1b1612] border-[#dfa06e]/30'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#dfa06e]" />}
                  <h3 className="text-sm font-bold text-[#f6f2ec]">{n.title}</h3>
                </div>
                <p className="text-xs text-[#b5aba0]">{n.message}</p>
                <span className="text-[10px] text-[#787067] block">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>
              {n.isRead && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
