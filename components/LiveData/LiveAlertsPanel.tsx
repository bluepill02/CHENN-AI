import { AlertTriangle, CheckCircle, Info, Loader2, Plus, ExternalLink } from 'lucide-react';
import { useState, useEffect } from 'react';
import { LiveReportsService, type LiveReport } from '../../services/LiveReportsService';
import { useAuth } from '../auth/SupabaseAuthProvider';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { toast } from 'sonner';

interface NewsItem {
  title: string;
  link: string;
  pubDate: string;
  source: string;
}

interface LiveAlertsPanelProps {
  userLocation?: any;
  className?: string;
}

export function LiveAlertsPanel({ userLocation, className = '' }: LiveAlertsPanelProps) {
  const { user } = useAuth();
  const area = userLocation?.area || 'Chennai';

  const [reports, setReports] = useState<LiveReport[]>([]);
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [severity, setSeverity] = useState<'warning' | 'info' | 'success'>('info');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [userReports, newsRes] = await Promise.all([
        LiveReportsService.getReports('alert', area),
        fetch(`/api/news?area=${encodeURIComponent(area)}`).then((r) => (r.ok ? r.json() : { items: [] })).catch(() => ({ items: [] })),
      ]);
      setReports(userReports);
      setNewsItems(Array.isArray(newsRes.items) ? newsRes.items : []);
    } catch (err) {
      console.error('Failed to load alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadData();
    const channel = LiveReportsService.subscribeToReports('alert', loadData);
    return () => LiveReportsService.unsubscribe(channel);
  }, [area]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please sign in to post an alert');
      return;
    }
    if (!titleInput.trim()) return;

    setSubmitting(true);
    try {
      await LiveReportsService.createReport(
        {
          area,
          category: 'alert',
          severity,
          title: titleInput.trim(),
          location: area,
          ttlMinutes: 360,
        },
        user.id
      );
      setTitleInput('');
      setShowForm(false);
      toast.success('Community alert posted');
      loadData();
    } catch {
      toast.error('Failed to post alert');
    } finally {
      setSubmitting(false);
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0" />;
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />;
      default:
        return <Info className="w-4 h-4 text-blue-500 shrink-0" />;
    }
  };

  const getAlertBgColor = (type: string) => {
    switch (type) {
      case 'warning':
        return 'bg-orange-50 border-orange-200';
      case 'success':
        return 'bg-green-50 border-green-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">Community Alerts</h3>
        {user && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowForm((v) => !v)}
            className="h-7 text-xs"
          >
            <Plus className="w-3 h-3 mr-1" />
            Post Alert
          </Button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="p-3 rounded-lg border bg-orange-50/60 space-y-2">
          <Input
            placeholder="Share a local update (power cut, waterlogging, road work...)"
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            required
          />
          <div className="flex gap-2 justify-end">
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as any)}
              className="border rounded-md px-2 py-1 text-xs bg-white"
            >
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="success">Resolved / Clear</option>
            </select>
            <Button type="submit" size="sm" disabled={submitting} className="h-8 text-xs">
              {submitting ? 'Posting...' : 'Post'}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="p-4 rounded-lg border bg-gray-50 border-gray-200 flex items-center justify-center">
          <Loader2 className="w-5 h-5 text-orange-500 animate-spin mr-2" />
          <span className="text-gray-600 text-sm">Loading alerts and news...</span>
        </div>
      ) : (
        <>
          {reports.length === 0 ? (
            <div className="p-3 rounded-lg border bg-gray-50 border-gray-200 text-sm text-gray-600">
              No active neighbor alerts for {area}. Alerts expire automatically after 6 hours.
            </div>
          ) : (
            <div className="space-y-2">
              {reports.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-lg border ${getAlertBgColor(alert.severity)} transition-all duration-200`}
                >
                  <div className="flex items-start gap-3">
                    {getAlertIcon(alert.severity)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="text-sm font-medium text-gray-800">{alert.title}</h4>
                        <span className="text-xs text-gray-500">
                          {new Date(alert.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 flex items-center gap-2">
                        <span>📍 {alert.location || alert.area}</span>
                        <span>• Reported by {alert.profiles?.full_name || 'Neighbor'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {newsItems.length > 0 && (
            <div className="pt-2 space-y-2">
              <h4 className="text-sm font-semibold text-gray-700">Local News Feed</h4>
              {newsItems.map((item) => (
                <a
                  key={item.link}
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-3 rounded-lg border bg-white hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium text-gray-800">{item.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {item.source}{item.pubDate ? ` • ${new Date(item.pubDate).toLocaleDateString()}` : ''}
                  </div>
                </a>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
