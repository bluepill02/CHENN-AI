import { ArrowLeft, Radio } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { WeatherPanel } from './LiveData/WeatherPanel';
import { TrafficStatusPanel } from './LiveData/TrafficStatusPanel';
import { LiveAlertsPanel } from './LiveData/LiveAlertsPanel';
import SEO from './SEO';

interface LiveUpdatesScreenProps {
    userLocation?: any;
}

export function LiveUpdatesScreen({ userLocation }: LiveUpdatesScreenProps) {
    const navigate = useNavigate();
    const locationName = userLocation?.area || userLocation?.pincode || 'Chennai';

    return (
        <div className="min-h-screen bg-[#FAF7F2] pb-20 md:pb-10">
            <SEO
                title={`Live ${locationName} Updates - Weather, Traffic & Alerts`}
                description={`Real-time updates for ${locationName}, Chennai. Live weather & air quality, community traffic reports, emergency alerts, and local news.`}
                canonical="/live"
                keywords={[`${locationName} weather`, `${locationName} traffic`, 'Chennai live alerts', 'Chennai news']}
                jsonLd={{
                    '@context': 'https://schema.org',
                    '@type': 'BreadcrumbList',
                    itemListElement: [
                        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://chenn-ai.vercel.app/' },
                        { '@type': 'ListItem', position: 2, name: 'Live Updates', item: 'https://chenn-ai.vercel.app/live' },
                    ],
                }}
            />

            {/* Clean City Pulse Header */}
            <header className="sticky top-0 z-20 bg-zinc-900 text-white px-5 sm:px-8 py-5 md:mt-4 md:rounded-3xl shadow-sm">
                <div className="flex items-center gap-3">
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Go back"
                        onClick={() => navigate(-1)}
                        className="text-white hover:bg-white/10 rounded-xl"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse" />
                            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                                City Pulse
                            </h1>
                        </div>
                        <p className="text-zinc-400 text-xs sm:text-sm mt-0.5">
                            {locationName}, Chennai • Weather, neighbor reports & news
                        </p>
                    </div>
                    <div className="hidden sm:flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full text-xs font-semibold text-emerald-300">
                        <Radio className="w-3.5 h-3.5" />
                        Live Feed
                    </div>
                </div>
            </header>

            {/* Content - Responsive Dashboard Grid */}
            <div className="p-4 sm:p-0 sm:mt-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-5">
                        <WeatherPanel userLocation={userLocation} />
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-5">
                        <TrafficStatusPanel userLocation={userLocation} />
                    </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-5">
                    <LiveAlertsPanel userLocation={userLocation} />
                </div>
            </div>
        </div>
    );
}
