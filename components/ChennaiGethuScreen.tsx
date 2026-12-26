import { ArrowLeft, Sparkles, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { ChennaiGethu } from './ChennaiGethu';

interface ChennaiGethuScreenProps {
    userLocation?: any;
}

export function ChennaiGethuScreen({ userLocation }: ChennaiGethuScreenProps) {
    const navigate = useNavigate();
    const locationName = userLocation?.area || userLocation?.pincode || 'Chennai';

    return (
        <div className="min-h-screen bg-[#FAF7F2] pb-20 md:pb-10 flex flex-col">
            {/* Header */}
            <header className="sticky top-0 z-20 bg-zinc-900 text-white px-5 sm:px-8 py-5 md:mt-4 md:rounded-3xl shadow-sm shrink-0">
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
                            <Sparkles className="w-5 h-5 text-amber-400" />
                            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Chennai Gethu</h1>
                        </div>
                        <div className="flex items-center gap-1 text-zinc-400 text-xs sm:text-sm mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-orange-400" />
                            <span>{locationName}, Chennai</span>
                        </div>
                    </div>
                </div>
            </header>

            {/* Content */}
            <div className="flex-1 p-4 sm:p-0 sm:mt-6 w-full overflow-hidden flex flex-col">
                <ChennaiGethu />
            </div>
        </div>
    );
}
