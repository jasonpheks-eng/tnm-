import React, { useEffect, useState } from 'react';
import { CheckCheck, Mail, MessageSquare } from 'lucide-react';
import { SubScreenHeader } from '../components/SubScreenHeader';
import { EmptyAlertsBubbleIcon } from '../components/VideoIcons';
import { useApp } from '../context/AppContext';
import { NotificationItem } from '../types';

export const NotificationsScreen: React.FC = () => {
  const { state, markNotificationRead, markAllNotificationsRead, navigate, openIphoneMessages } = useApp();
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<NotificationItem | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 240);
    return () => window.clearTimeout(t);
  }, []);

  const unreadCount = state.notifications.filter((n) => n.unread).length;
  const dateGroups = Array.from(new Set(state.notifications.map((n) => n.dateGroup)));

  return (
    <div className="flex flex-col h-full bg-[#2BA823]">
      <SubScreenHeader
        title="Notifications"
        rightSlot={
          unreadCount > 0 ? (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="px-2.5 h-8 rounded-full bg-white/25 hover:bg-white/35 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Read All
            </button>
          ) : null
        }
      />

      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F3F4F6] rounded-t-[24px] px-5 pt-4 pb-10 space-y-4">
        {loading ? (
          /* Skeleton shimmer matching video 00:33 */
          <div className="space-y-3 pt-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-[16px] p-4 space-y-2">
                <div className="h-4 w-2/3 rounded skeleton-shimmer" />
                <div className="h-3 w-full rounded skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {selected && (
              <div className="bg-white rounded-[16px] border border-[#28A322] p-4 shadow-xs space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[14px] font-bold text-[#1D7D18]">{selected.title}</h3>
                    <p className="text-[11px] text-[#6B7280] tabular-nums">{selected.timestamp}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="text-[12px] font-semibold text-[#6B7280] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <p className="text-[13px] text-[#111111] leading-relaxed whitespace-pre-line">{selected.fullBody}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {selected.title.startsWith('MPAMBA SMS to ') && (
                    <button
                      type="button"
                      onClick={openIphoneMessages}
                      className="h-9 px-3.5 rounded-xl bg-[#1C1C1E] hover:bg-black text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#34C759]" />
                      <span>Open in iPhone Messages</span>
                    </button>
                  )}
                  {selected.ctaRoute && (
                    <button
                      type="button"
                      onClick={() => navigate(selected.ctaRoute!)}
                      className="h-9 px-4 rounded-xl bg-[#28A322] text-white text-[12px] font-bold cursor-pointer"
                    >
                      {selected.ctaLabel || 'Open'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {state.notifications.length === 0 ? (
              /* Empty state matching video 00:34 */
              <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
                <EmptyAlertsBubbleIcon className="w-28 h-24" />
                <p className="text-[13.5px] text-[#6B7280]">
                  New notifications will be displayed here.
                </p>
              </div>
            ) : (
              dateGroups.map((group) => (
                <section key={group} className="space-y-2.5">
                  <h2 className="text-[14px] font-medium text-[#6B7280]">{group}</h2>
                  <div className="bg-white rounded-[16px] shadow-[0_1px_6px_rgba(0,0,0,0.03)] divide-y divide-[#ECEEF1] overflow-hidden">
                    {state.notifications
                      .filter((n) => n.dateGroup === group)
                      .map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.title.startsWith('MPAMBA SMS to ')) {
                              openIphoneMessages();
                            } else {
                              setSelected(n);
                            }
                          }}
                          className="w-full px-4 py-3.5 text-left flex items-start gap-3 hover:bg-[#F3F4F6]/50 transition-colors cursor-pointer"
                        >
                          <div className="w-9 h-9 rounded-lg bg-[#DFF3DE] text-[#28A322] flex items-center justify-center shrink-0 mt-0.5">
                            <Mail className="w-4.5 h-4.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[14px] font-bold text-[#28A322] truncate">
                                {n.title}
                              </p>
                              {n.unread && (
                                <span className="w-2 h-2 rounded-full bg-[#28A322] shrink-0" />
                              )}
                            </div>
                            <p className="text-[12px] text-[#374151] line-clamp-2 mt-0.5 leading-snug">
                              {n.preview}
                            </p>
                            <div className="flex items-center justify-between mt-1.5">
                              <span className="text-[12px] font-medium text-[#28A322]">
                                View more
                              </span>
                              <span className="text-[11px] text-[#6B7280] tabular-nums">
                                {n.timestamp}
                              </span>
                            </div>
                          </div>
                        </button>
                      ))}
                  </div>
                </section>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
};
