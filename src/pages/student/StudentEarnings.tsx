import { Info, RotateCcw, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EarningsSummaryCard } from '../../components/cards/EarningsSummaryCard';
import { Button } from '../../components/ui/Button';
import { PageTransition } from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { subscribeStudentEarnings, type FSEarning } from '../../services/firestoreService';
import { deriveEarningsSeries, formatINR } from '../../utils/matching';

export function StudentEarnings() {
  const { user } = useAuth();
  const { studentTransactions, earningsTotals, resetDemoData } = useApp();
  const [fsEarnings, setFsEarnings] = useState<FSEarning[]>([]);

  useEffect(() => {
    if (!user) {
      setFsEarnings([]);
      return;
    }
    return subscribeStudentEarnings(user.uid, setFsEarnings);
  }, [user]);

  const liveSeries = useMemo(
    () => deriveEarningsSeries(studentTransactions),
    [studentTransactions],
  );

  const fsOnHold = fsEarnings.filter((e) => e.status === 'On hold').reduce((s, e) => s + e.amount, 0);
  const fsPayable = fsEarnings.filter((e) => e.status === 'Payable').reduce((s, e) => s + e.amount, 0);
  const fsPaid = fsEarnings.filter((e) => e.status === 'Paid').reduce((s, e) => s + e.amount, 0);

  return (
    <PageTransition className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#D6FF69] mb-1.5">
            Prototype payment simulation
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F5F2]">
            Earnings
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-1">
            Generated strictly from your approved assignments with duplicate protection. No real
            money is transferred in this prototype.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={resetDemoData}>
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset demo data</span>
        </Button>
      </div>

      {/* Explicit simulation notice */}
      <div className="rounded-xl bg-[#191B20] border border-[#D6FF69]/25 px-4 py-3 flex items-start gap-2.5 text-xs text-[#D6D8DF]">
        <Info className="h-4 w-4 text-[#D6FF69] shrink-0 mt-0.5" />
        <span>
          <strong className="text-[#F6F5F2]">Prototype payment simulation:</strong>{' '}
          All ₹ figures distinguish <strong>Pending approval</strong>,{' '}
          <strong>Approved (awaiting simulated payout)</strong>, and{' '}
          <strong>Marked as paid (simulated)</strong>. No real UPI or bank transfers occur.
        </span>
      </div>

      {/* 5 breakdown tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-5">
          <div className="text-xs text-[#A5A8B0]">Total earned</div>
          <div className="font-mono font-tabular text-2xl font-semibold text-[#F6F5F2] mt-2">
            {formatINR(earningsTotals.totalEarned)}
          </div>
          <div className="text-[11px] text-[#6E727D] mt-1">Approved + Paid (sim)</div>
        </div>

        <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-5">
          <div className="text-xs text-[#A5A8B0]">Pending earnings</div>
          <div className="font-mono font-tabular text-2xl font-semibold text-[#F04452] mt-2">
            {formatINR(earningsTotals.pendingApproval)}
          </div>
          <div className="text-[11px] text-[#6E727D] mt-1">Awaiting approval</div>
        </div>

        <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-5">
          <div className="text-xs text-[#A5A8B0]">Approved (pending payout)</div>
          <div className="font-mono font-tabular text-2xl font-semibold text-[#D6FF69] mt-2">
            {formatINR(earningsTotals.approvedAmount)}
          </div>
          <div className="text-[11px] text-[#6E727D] mt-1">Awaiting simulated release</div>
        </div>

        <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-5">
          <div className="text-xs text-[#A5A8B0]">Marked as paid</div>
          <div className="font-mono font-tabular text-2xl font-semibold text-[#48CBB4] mt-2">
            {formatINR(earningsTotals.paidAmount)}
          </div>
          <div className="text-[11px] text-[#6E727D] mt-1">Simulated release</div>
        </div>

        <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-5">
          <div className="text-xs text-[#A5A8B0]">Completed gigs</div>
          <div className="font-mono font-tabular text-2xl font-semibold text-[#F6F5F2] mt-2">
            {earningsTotals.completedGigsCount}
          </div>
          <div className="text-[11px] text-[#6E727D] mt-1">Approved assignments</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <EarningsSummaryCard
            totalEarned={earningsTotals.totalEarned}
            pendingAmount={earningsTotals.pendingApproval}
            nextMilestone={5000}
            series={liveSeries}
            ctaTo="/student/gigs"
            ctaLabel="Find next gig"
            subtitle="Live cumulative earnings (simulated)"
          />
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#F6F5F2]/8 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#F6F5F2]">
              Earnings history
            </h2>
            <span className="text-[11px] text-[#D6FF69]">
              Prototype payment simulation
            </span>
          </div>

          {studentTransactions.length === 0 ? (
            <div className="p-10 text-center space-y-1.5">
              <p className="text-sm text-[#A5A8B0]">No payment records yet.</p>
              <p className="text-xs text-[#6E727D]">
                Submit work and get provider approval to generate your first simulated earning.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-[#6E727D] border-b border-[#F6F5F2]/6">
                  <tr>
                    <th className="px-5 py-3 font-medium">Gig</th>
                    <th className="px-4 py-3 font-medium hidden sm:table-cell">Date</th>
                    <th className="px-4 py-3 font-medium">Payment status</th>
                    <th className="px-5 py-3 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F6F5F2]/6">
                  {studentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#22252B]/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-[#F6F5F2]">{tx.gigTitle}</div>
                        <div className="text-xs text-[#6E727D]">
                          {tx.providerName} · {tx.method}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#A5A8B0] hidden sm:table-cell whitespace-nowrap">
                        {tx.dateLabel}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium whitespace-nowrap">
                        <span
                          className={
                            tx.status === 'Paid'
                              ? 'text-[#48CBB4]'
                              : tx.status === 'Approved'
                                ? 'text-[#D6FF69]'
                                : 'text-[#F04452]'
                          }
                        >
                          {tx.status === 'Paid'
                            ? 'Marked as paid (sim)'
                            : tx.status === 'Approved'
                              ? 'Approved (payment pending)'
                              : 'Pending approval'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-tabular font-semibold text-[#F6F5F2] whitespace-nowrap">
                        {formatINR(tx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {/* Firestore Independent Squad & Account Earnings Ledger */}
      {user && fsEarnings.length > 0 && (
        <section className="rounded-2xl bg-[#191B20] border border-[#48CBB4]/25 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#F6F5F2]/8 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <Users className="h-4 w-4 text-[#48CBB4]" />
              <h2 className="font-display text-base font-semibold text-[#F6F5F2]">
                Live Squad &amp; Account Ledger (Simulated)
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <span className="text-[#F5B441]">On hold: {formatINR(fsOnHold)}</span>
              <span className="text-[#D6FF69]">Payable: {formatINR(fsPayable)}</span>
              <span className="text-[#48C78E]">Paid: {formatINR(fsPaid)}</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-[#6E727D] border-b border-[#F6F5F2]/6">
                <tr>
                  <th className="px-5 py-3 font-medium">Gig</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium hidden sm:table-cell">Note</th>
                  <th className="px-5 py-3 font-medium text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F6F5F2]/6">
                {fsEarnings.map((row) => (
                  <tr key={row.id} className="hover:bg-[#22252B]/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[#F6F5F2]">{row.gigTitle || row.gigId}</div>
                      <div className="text-xs text-[#6E727D]">
                        {row.providerName || 'Provider'} {row.squadId ? '· Squad Split' : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          row.status === 'Paid'
                            ? 'text-[#48C78E]'
                            : row.status === 'Payable'
                              ? 'text-[#D6FF69]'
                              : 'text-[#F5B441]'
                        }
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#A5A8B0] hidden sm:table-cell">
                      {row.note || 'Simulated ledger entry.'}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-tabular font-semibold text-[#F6F5F2] whitespace-nowrap">
                      {formatINR(row.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </PageTransition>
  );
}
