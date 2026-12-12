import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useAppAuth } from '@/lib/AppAuthContext';
import { ExternalLink, CheckCircle, Clock, Search, Loader2, ClipboardList } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const QC_SUBMISSION_COLUMNS = [
  'id',
  'tutor_id',
  'tutor_name',
  'period',
  'period_month',
  'period_year',
  'recording_url',
  'notes',
  'status',
  'submission_date',
  'created_date',
].join(', ');

const ITEMS_PER_PAGE = 6;

export default function QCRecords() {
  const { currentUser } = useAppAuth();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const isTutorOnly = currentUser?.role === 'Tutor';
  const shouldFetch = isTutorOnly || search.trim().length > 0;

  useEffect(() => {
    if (!currentUser?.id) return;
    if (!shouldFetch) {
      setSubmissions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        let query = supabase
          .from('QCSubmission')
          .select(QC_SUBMISSION_COLUMNS)
          .order('created_date', { ascending: false })
          .limit(100);

        if (isTutorOnly) {
          query = query.eq('tutor_id', currentUser.id);
        } else if (search.trim()) {
          const q = search.trim();
          query = query.or(`tutor_name.ilike.%${q}%,notes.ilike.%${q}%`);
        }

        const { data, error } = await query;
        if (error) throw error;
        setSubmissions(data || []);
        setPage(1);
      } catch (err) {
        console.error('Error fetching QC submissions:', err.message);
      } finally {
        setLoading(false);
      }
    }, isTutorOnly ? 0 : 300);

    return () => clearTimeout(timer);
  }, [currentUser?.id, isTutorOnly, search, shouldFetch]);

  const totalPages = Math.ceil(submissions.length / ITEMS_PER_PAGE) || 1;
  const paginated = submissions.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">QC Submissions List</h1>
        <p className="text-sm text-muted-foreground mt-1">Review submitted recording & document playlists from tutors.</p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tutor name or notes to load submissions..."
            className="pl-9"
          />
        </div>
      </div>

      {!shouldFetch ? (
        <div className="bg-card border border-dashed border-border rounded-2xl p-12 text-center space-y-2">
          <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div className="font-semibold text-foreground text-sm">Enter a tutor name or keyword</div>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Type a tutor name or note in the search box above to load QC submissions.
          </p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : paginated.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">No QC submissions found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-secondary/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Tutor</th>
                    <th className="px-4 py-3 font-medium">Period</th>
                    <th className="px-4 py-3 font-medium">Playlist / Recording URL</th>
                    <th className="px-4 py-3 font-medium">Notes</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Submitted Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginated.map((item) => (
                    <tr key={item.id || item.created_date} className="hover:bg-secondary/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-foreground">{item.tutor_name || '—'}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        Period {item.period || 1} ({item.period_month}/{item.period_year})
                      </td>
                      <td className="px-4 py-3">
                        {item.recording_url ? (
                          <a
                            href={item.recording_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary hover:underline flex items-center gap-1.5 text-xs font-medium"
                          >
                            Open Link <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground max-w-[200px] truncate">
                        {item.notes || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium capitalize ${
                          item.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-amber-500/15 text-amber-400'
                        }`}>
                          {item.status === 'completed' ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          {item.status || 'pending'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {item.submission_date || item.created_date?.slice(0, 10) || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border text-xs text-muted-foreground">
              <span>Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
                <Button size="sm" variant="outline" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}