import {
  Bell,
  BellOff,
  CheckCheck,
  Clock,
  Info,
  Loader2,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Save,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { PageTransition } from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  markNotificationReadDoc,
  subscribeNotifications,
  type FSNotification,
} from '../../services/firestoreService';
import {
  createDefaultReminderPreferences,
  loadReminderPreferences,
  saveReminderPreferences,
  syncSimulatedDailyReminders,
  type ReminderCategories,
  type ReminderFrequency,
  type ReminderPreferences,
} from '../../services/reminderService';

const CATEGORY_LABELS: Array<{ key: keyof ReminderCategories; title: string; detail: string }> = [
  { key: 'nextStep', title: 'Daily next step', detail: 'One contextual action toward your first ₹500.' },
  { key: 'deadlines', title: 'Active gig deadlines', detail: 'Heads-up when a selected gig is due soon.' },
  { key: 'revisions', title: 'Revision requests', detail: 'Immediate reminder when a provider shares feedback.' },
  { key: 'savedGigs', title: 'Saved gigs closing soon', detail: 'Nudges before bookmarked gigs expire.' },
  { key: 'profileTips', title: 'Profile & Mentor tips', detail: 'Helpful nudges for unfinished drafts or samples.' },
];

export function StudentReminders() {
  const { student, applications, savedGigIds, publishedGigs, earningsTotals, pushToast } = useApp();
  const { user } = useAuth();
  const uid = user?.uid || '';

  const [prefs, setPrefs] = useState<ReminderPreferences>(() =>
    createDefaultReminderPreferences(uid || 'guest'),
  );
  const [loading, setLoading] = useState(Boolean(uid));
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [firestoreNotifs, setFirestoreNotifs] = useState<FSNotification[]>([]);

  useEffect(() => {
    if (!uid) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    loadReminderPreferences(uid)
      .then((loaded) => {
        if (!active) return;
        setPrefs(loaded || createDefaultReminderPreferences(uid));
      })
      .catch((err) => {
        console.warn('Could not load reminder preferences:', err);
        if (active) setPrefs(createDefaultReminderPreferences(uid));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsub = subscribeNotifications(uid, (items) => {
      const sorted = [...items].sort((a, b) => {
        const ta = (a.createdAt as { toMillis?: () => number })?.toMillis?.() || 0;
        const tb = (b.createdAt as { toMillis?: () => number })?.toMillis?.() || 0;
        return tb - ta;
      });
      setFirestoreNotifs(sorted);
    });

    return () => {
      active = false;
      unsub();
    };
  }, [uid]);

  const handleSave = async () => {
    if (!uid) return;
    setSaving(true);
    try {
      await saveReminderPreferences(prefs, !prefs.existsInFirestore);
      setPrefs((prev) => ({ ...prev, existsInFirestore: true }));
      pushToast('Preferences saved', 'Your smart reminder settings are synced to Firestore.', 'teal');
    } catch (err) {
      pushToast('Could not save settings', err instanceof Error ? err.message : 'Please try again.', 'brand');
    } finally {
      setSaving(false);
    }
  };

  const handleRunCheckNow = async () => {
    if (!uid) return;
    setChecking(true);
    try {
      const result = await syncSimulatedDailyReminders({
        uid,
        prefs,
        student,
        applications,
        savedGigIds,
        gigs: publishedGigs,
        earningsTotal: earningsTotals.totalEarned,
        force: true,
      });
      setPrefs((prev) => ({ ...prev, existsInFirestore: true }));
      if (result.created > 0) {
        pushToast(
          `${result.created} smart ${result.created === 1 ? 'reminder' : 'reminders'} added`,
          'Duplicate alerts are automatically prevented.',
          'teal',
        );
      } else {
        pushToast(
          'All caught up',
          'No new reminders needed right now (duplicates are skipped).',
          'neutral',
        );
      }
    } catch (err) {
      pushToast('Check failed', err instanceof Error ? err.message : 'Please try again.', 'brand');
    } finally {
      setChecking(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationReadDoc(id);
    } catch (err) {
      console.warn('Could not mark notification read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    const unread = firestoreNotifs.filter((n) => !n.read);
    await Promise.all(unread.map((n) => markNotificationReadDoc(n.id).catch(() => undefined)));
    if (unread.length > 0) {
      pushToast('All marked read', `${unread.length} notifications cleared.`, 'neutral');
    }
  };

  return (
    <PageTransition className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F5F2]">
            Reminders &amp; Notifications
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-1">
            Stay on top of deadlines, revisions, and your next step toward ₹500.
          </p>
        </div>

        <Button
          variant="secondary"
          size="md"
          disabled={checking || !uid}
          onClick={() => void handleRunCheckNow()}
        >
          {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          <span>Check reminders now</span>
        </Button>
      </header>

      {/* Honest scheduling disclosure */}
      <div className="rounded-2xl bg-[#48CBB4]/8 border border-[#48CBB4]/25 px-4 py-3 flex items-start gap-3">
        <Info className="h-4 w-4 text-[#48CBB4] shrink-0 mt-0.5" />
        <p className="text-xs text-[#D6D8DF] leading-relaxed">
          <span className="font-semibold text-[#48CBB4]">Simulated in-app daily scheduler:</span>{' '}
          Background push notifications and scheduled Cloud Functions are not enabled in this runtime.
          Reminders are evaluated inside the app using your real Firestore activity with duplicate
          prevention.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Preferences */}
        <section className="lg:col-span-6 rounded-2xl bg-[#16181D] border border-[#F6F5F2]/10 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#F6F5F2]">Preferences</h2>
            {loading && <Loader2 className="h-4 w-4 animate-spin text-[#A5A8B0]" />}
          </div>

          {/* Master enable + Pause toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPrefs((p) => ({ ...p, enabled: !p.enabled }))}
              className={`p-3.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-colors ${
                prefs.enabled
                  ? 'bg-[#48C78E]/10 border-[#48C78E]/35 text-[#F6F5F2]'
                  : 'bg-[#101114] border-[#F6F5F2]/10 text-[#A5A8B0]'
              }`}
            >
              {prefs.enabled ? (
                <Bell className="h-4 w-4 text-[#48C78E] shrink-0" />
              ) : (
                <BellOff className="h-4 w-4 text-[#737781] shrink-0" />
              )}
              <div>
                <div className="text-xs font-semibold">
                  {prefs.enabled ? 'Reminders ON' : 'Reminders OFF'}
                </div>
                <div className="text-[11px] text-[#A5A8B0]">Master switch</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPrefs((p) => ({ ...p, paused: !p.paused }))}
              className={`p-3.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-colors ${
                prefs.paused
                  ? 'bg-[#F5B441]/10 border-[#F5B441]/35 text-[#F6F5F2]'
                  : 'bg-[#101114] border-[#F6F5F2]/10 text-[#A5A8B0]'
              }`}
            >
              {prefs.paused ? (
                <PauseCircle className="h-4 w-4 text-[#F5B441] shrink-0" />
              ) : (
                <PlayCircle className="h-4 w-4 text-[#48CBB4] shrink-0" />
              )}
              <div>
                <div className="text-xs font-semibold">
                  {prefs.paused ? 'Paused' : 'Active'}
                </div>
                <div className="text-[11px] text-[#A5A8B0]">Mute during exams</div>
              </div>
            </button>
          </div>

          {/* Schedule & quiet hours */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F6F5F2]/8">
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#A5A8B0] inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Preferred time
              </span>
              <input
                type="time"
                value={prefs.preferredTime}
                onChange={(e) => setPrefs((p) => ({ ...p, preferredTime: e.target.value }))}
                className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/12 px-3 text-sm text-[#F6F5F2] focus:outline-none focus:border-[#F04452]"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#A5A8B0]">Frequency</span>
              <select
                value={prefs.frequency}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, frequency: e.target.value as ReminderFrequency }))
                }
                className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/12 px-3 text-sm text-[#F6F5F2] focus:outline-none focus:border-[#F04452]"
              >
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays (Mon–Fri)</option>
                <option value="twice_weekly">Twice a week (Mon &amp; Thu)</option>
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#A5A8B0]">Quiet hours start</span>
              <input
                type="time"
                value={prefs.quietHoursStart}
                onChange={(e) => setPrefs((p) => ({ ...p, quietHoursStart: e.target.value }))}
                className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/12 px-3 text-sm text-[#F6F5F2] focus:outline-none focus:border-[#F04452]"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#A5A8B0]">Quiet hours end</span>
              <input
                type="time"
                value={prefs.quietHoursEnd}
                onChange={(e) => setPrefs((p) => ({ ...p, quietHoursEnd: e.target.value }))}
                className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/12 px-3 text-sm text-[#F6F5F2] focus:outline-none focus:border-[#F04452]"
              />
            </label>
          </div>

          {/* Categories */}
          <div className="space-y-2.5 pt-2 border-t border-[#F6F5F2]/8">
            <div className="text-xs font-semibold text-[#F6F5F2]">Reminder categories</div>
            {CATEGORY_LABELS.map((cat) => {
              const checked = prefs.categories[cat.key];
              return (
                <label
                  key={cat.key}
                  className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#20232A] cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        categories: { ...p.categories, [cat.key]: e.target.checked },
                      }))
                    }
                    className="mt-0.5 accent-[#F04452] h-4 w-4"
                  />
                  <div>
                    <div className="text-xs font-medium text-[#F6F5F2]">{cat.title}</div>
                    <div className="text-[11px] text-[#A5A8B0]">{cat.detail}</div>
                  </div>
                </label>
              );
            })}
          </div>

          <Button
            variant="primary"
            size="md"
            className="w-full"
            disabled={saving || !uid}
            onClick={() => void handleSave()}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Save reminder preferences</span>
          </Button>
        </section>

        {/* Right: Notification History */}
        <section className="lg:col-span-6 rounded-2xl bg-[#16181D] border border-[#F6F5F2]/10 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F6F5F2]">
                Notification history
              </h2>
              <p className="text-xs text-[#A5A8B0]">
                {firestoreNotifs.filter((n) => !n.read).length} unread in Firestore
              </p>
            </div>
            {firestoreNotifs.some((n) => !n.read) && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          {firestoreNotifs.length === 0 ? (
            <div className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-8 text-center space-y-2">
              <Bell className="h-5 w-5 text-[#737781] mx-auto" />
              <p className="text-xs text-[#A5A8B0]">
                No notifications yet. Click &ldquo;Check reminders now&rdquo; to generate personalized
                reminders from your current gigs and profile.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F6F5F2]/8 max-h-[520px] overflow-y-auto pr-1">
              {firestoreNotifs.map((item) => (
                <div
                  key={item.id}
                  className={`py-3.5 first:pt-1 last:pb-1 space-y-1.5 ${
                    item.read ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {!item.read && (
                        <span className="h-2 w-2 rounded-full bg-[#F04452] shrink-0" />
                      )}
                      <span className="text-xs font-semibold text-[#F6F5F2] truncate">
                        {item.title}
                      </span>
                    </div>
                    {!item.read && (
                      <button
                        type="button"
                        onClick={() => void handleMarkRead(item.id)}
                        className="text-[11px] text-[#A5A8B0] hover:text-[#F6F5F2] whitespace-nowrap cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#A5A8B0] leading-relaxed">{item.detail}</p>
                  <div className="flex items-center gap-3 pt-0.5">
                    {item.route && (
                      <Link
                        to={item.route}
                        onClick={() => {
                          if (!item.read) void handleMarkRead(item.id);
                        }}
                        className="text-[11px] font-semibold text-[#48CBB4] hover:underline"
                      >
                        Open →
                      </Link>
                    )}
                    {item.category && (
                      <span className="text-[10px] uppercase tracking-wider text-[#737781]">
                        {item.category}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </PageTransition>
  );
}
