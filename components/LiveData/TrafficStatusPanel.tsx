import { Car, Clock, MapPin, Loader2, Plus } from 'lucide-react';
import { useState, useEffect } from 'react';
import { LiveReportsService, type LiveReport } from '../../services/LiveReportsService';
import { useAuth } from '../auth/SupabaseAuthProvider';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { toast } from 'sonner';

interface TrafficStatusPanelProps {
  userLocation?: any;
  className?: string;
}

export function TrafficStatusPanel({ userLocation, className = '' }: TrafficStatusPanelProps) {
  const { user } = useAuth();
  const area = userLocation?.area || 'Chennai';

  const [reports, setReports] = useState<LiveReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [locationInput, setLocationInput] = useState('');
  const [severity, setSeverity] = useState<'heavy' | 'moderate' | 'light'>('moderate');
  const [delayInput, setDelayInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadReports = async () => {
    try {
      const data = await LiveReportsService.getReports('traffic', area);
      setReports(data);
    } catch (err) {
      console.error('Failed to load traffic reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadReports();
    const channel = LiveReportsService.subscribeToReports('traffic', loadReports);
    return () => LiveReportsService.unsubscribe(channel);
  }, [area]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please sign in to report traffic');
      return;
    }
    if (!locationInput.trim()) return;

    setSubmitting(true);
    try {
      await LiveReportsService.createReport(
        {
          area,
          category: 'traffic',
          severity,
          title: locationInput.trim(),
          location: locationInput.trim(),
          estimated_delay: delayInput.trim() || undefined,
          ttlMinutes: 120,
        },
        user.id
      );
      setLocationInput('');
      setDelayInput('');
      setShowForm(false);
      toast.success('Traffic report shared with neighbors');
      loadReports();
    } catch {
      toast.error('Failed to submit traffic report');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'heavy':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'moderate':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      default:
        return 'text-green-600 bg-green-50 border-green-200';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'heavy':
        return 'Heavy Traffic';
      case 'moderate':
        return 'Moderate Traffic';
      default:
        return 'Light Traffic';
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <Car className="w-5 h-5 text-blue-600" />
          Community Traffic Reports
        </h3>
        {user && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowForm((v) => !v)}
            className="h-7 text-xs"
          >
            <Plus className="w-3 h-3 mr-1" />
            Report
          </Button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="p-3 rounded-lg border bg-orange-50/60 space-y-2">
          <Input
            placeholder="Road or junction (e.g. Anna Salai)"
            value={locationInput}
            onChange={(e) => setLocationInput(e.target.value)}
            required
          />
          <div className="flex gap-2">
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as any)}
              className="border rounded-md px-2 py-1 text-xs bg-white"
            >
              <option value="heavy">Heavy</option>
              <option value="moderate">Moderate</option>
              <option value="light">Light</option>
            </select>
            <Input
              placeholder="Delay (e.g. 15 mins)"
              value={delayInput}
              onChange={(e) => setDelayInput(e.target.value)}
              className="h-8 text-xs"
            />
            <Button type="submit" size="sm" disabled={submitting} className="h-8 text-xs">
              {submitting ? 'Sending...' : 'Post'}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="p-4 rounded-lg border bg-gray-50 border-gray-200 flex items-center justify-center">
          <Loader2 className="w-5 h-5 text-orange-500 animate-spin mr-2" />
          <span className="text-gray-600 text-sm">Loading reports...</span>
        </div>
      ) : reports.length === 0 ? (
        <div className="p-4 rounded-lg border bg-gray-50 border-gray-200 text-sm text-gray-600">
          No recent traffic reports for {area}. Reports expire automatically after 2 hours.
        </div>
      ) : (
        reports.map((report) => (
          <div
            key={report.id}
            className="p-3 rounded-lg border bg-white shadow-sm hover:shadow-md transition-shadow duration-200"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-gray-500" />
                <h4 className="text-sm font-medium text-gray-800">{report.location || report.title}</h4>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(report.severity)}`}>
                {getStatusText(report.severity)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {report.estimated_delay || 'Reported live'}
                </span>
                <span>• by {report.profiles?.full_name || 'Neighbor'}</span>
              </div>
              <span className="text-gray-500">
                {new Date(report.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
