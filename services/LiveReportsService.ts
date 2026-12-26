import { supabase } from './supabaseClient';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface LiveReport {
    id: string;
    created_at: string;
    expires_at: string;
    user_id: string;
    area: string;
    category: 'traffic' | 'alert';
    severity: 'heavy' | 'moderate' | 'light' | 'warning' | 'info' | 'success';
    title: string;
    location?: string;
    estimated_delay?: string;
    profiles?: {
        full_name: string;
        avatar_url?: string;
    };
}

export interface CreateLiveReportInput {
    area: string;
    category: 'traffic' | 'alert';
    severity: LiveReport['severity'];
    title: string;
    location?: string;
    estimated_delay?: string;
    ttlMinutes?: number;
}

export const LiveReportsService = {
    async getReports(category: 'traffic' | 'alert', area?: string): Promise<LiveReport[]> {
        let query = supabase
            .from('live_reports')
            .select(`
                *,
                profiles:user_id (
                    full_name,
                    avatar_url
                )
            `)
            .eq('category', category)
            .gt('expires_at', new Date().toISOString())
            .order('created_at', { ascending: false })
            .limit(10);

        if (area && area.toLowerCase() !== 'chennai') {
            query = query.ilike('area', `%${area}%`);
        }

        const { data, error } = await query;
        if (error) throw error;
        return (data || []) as LiveReport[];
    },

    async createReport(input: CreateLiveReportInput, userId: string): Promise<LiveReport> {
        const defaultTtl = input.category === 'traffic' ? 120 : 360;
        const expiresAt = new Date(Date.now() + (input.ttlMinutes ?? defaultTtl) * 60_000).toISOString();

        const { data, error } = await supabase
            .from('live_reports')
            .insert({
                user_id: userId,
                area: input.area || 'Chennai',
                category: input.category,
                severity: input.severity,
                title: input.title.trim(),
                location: input.location?.trim() || null,
                estimated_delay: input.estimated_delay?.trim() || null,
                expires_at: expiresAt,
            })
            .select(`
                *,
                profiles:user_id (
                    full_name,
                    avatar_url
                )
            `)
            .single();

        if (error) throw error;
        return data as LiveReport;
    },

    subscribeToReports(
        category: 'traffic' | 'alert',
        onChange: () => void
    ): RealtimeChannel {
        return supabase
            .channel(`live_reports_${category}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'live_reports',
                    filter: `category=eq.${category}`,
                },
                onChange
            )
            .subscribe();
    },

    unsubscribe(channel: RealtimeChannel) {
        supabase.removeChannel(channel);
    },
};
