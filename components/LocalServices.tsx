import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { ChennaiIcons } from './IllustratedIcon';
import { PremiumIcon } from './PremiumIcons';
import { MapPin, Star, Phone, Navigation, Search, X, Plus, ShieldCheck, Briefcase, CheckCircle2 } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { useLocation } from '../services/LocationService';
import { BusinessService, type BusinessProfile } from '../services/BusinessService';
import { useAuth } from './auth/SupabaseAuthProvider';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';
import { ServicesScreenBackground } from './BackgroundAnimations';
import SEO from './SEO';

interface LocalServicesProps {
  userLocation?: any;
}

interface DynamicCategory {
  id: string;
  name: string;
  count: string;
  iconSrc: string;
  iconEmoji: string;
}

export function LocalServices({ userLocation }: LocalServicesProps) {
  const { user } = useAuth();
  const { currentLocation, setLocationModalOpen } = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([]);
  const [categories, setCategories] = useState<DynamicCategory[]>([]);
  const [loading, setLoading] = useState(true);

  // Dialog States
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);
  const [isPartnerOpen, setIsPartnerOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedBusinessForReview, setSelectedBusinessForReview] = useState<BusinessProfile | null>(null);

  // Partner Form State
  const [partnerForm, setPartnerForm] = useState({
    business_name: '',
    category: '',
    location: '',
    contact_number: '',
    description: '',
    price_range: ''
  });

  // Review Form State
  const [reviewForm, setReviewForm] = useState({
    rating: '5',
    review_text: ''
  });

  // Use location from context if available, otherwise use prop
  const activeLocation = currentLocation || userLocation;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "itemListElement": businesses.map((biz, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "item": {
        "@type": "LocalBusiness",
        "name": biz.business_name,
        "description": biz.description,
        "telephone": biz.contact_number,
        "address": {
          "@type": "PostalAddress",
          "streetAddress": biz.location,
          "addressLocality": "Chennai",
          "addressRegion": "TN",
          "addressCountry": "IN"
        },
        "priceRange": biz.price_range || "$$",
        "image": biz.image_url
      }
    }))
  };

  // SEO Data
  const seoData = {
    title: "Local Services - Find Trusted Pros in Chennai",
    description: "Connect with trusted local service providers in Chennai. From plumbers to electricians, find verified professionals near you.",
    canonical: "/services",
    ogType: "website" as const,
    keywords: ['Chennai local services', 'plumbers in Chennai', 'electricians Chennai', 'trusted local businesses Chennai'],
    jsonLd: [
      jsonLd,
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://chenn-ai.vercel.app/' },
          { '@type': 'ListItem', position: 2, name: 'Local Services', item: 'https://chenn-ai.vercel.app/services' },
        ],
      },
    ],
  };

  const [filterMode, setFilterMode] = useState<'all' | 'local'>('all');

  useEffect(() => {
    fetchData();
  }, [selectedCategory, activeLocation?.area, filterMode]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Filter by location if 'local' mode is selected
      const area = filterMode === 'local' ? activeLocation?.area : undefined;
      const [fetchedBusinesses, fetchedCategories] = await Promise.all([
        BusinessService.getBusinesses(selectedCategory || undefined, area),
        BusinessService.getCategories()
      ]);

      setBusinesses(fetchedBusinesses);
      setCategories(
        fetchedCategories.map((cat) => ({
          id: cat.id,
          name: cat.name,
          count: cat.count,
          iconSrc: '',
          iconEmoji: '🛠️',
        }))
      );
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load services.");
    } finally {
      setLoading(false);
    }
  };

  const filteredBusinesses = businesses.filter(b => {
    const matchesSearch = searchQuery
      ? b.business_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.location.toLowerCase().includes(searchQuery.toLowerCase())
      : true;

    return matchesSearch;
  });

  const handleCall = (phoneNumber: string) => {
    toast.info(`Calling ${phoneNumber}...`);
    window.location.href = `tel:${phoneNumber}`;
  };

  // Suggest Form State
  const [suggestForm, setSuggestForm] = useState({
    business_name: '',
    category: '',
    location: '',
    description: ''
  });

  const handleSuggestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in to suggest a business!");
      return;
    }

    try {
      await BusinessService.createBusiness({
        user_id: user.id,
        business_name: suggestForm.business_name,
        category: suggestForm.category,
        location: suggestForm.location,
        description: suggestForm.description,
        contact_number: '',
        price_range: 'moderate' // Default
      });
      setIsSuggestOpen(false);
      toast.success("Thanks! We'll verify and list this business soon.");
      setSuggestForm({
        business_name: '',
        category: '',
        location: '',
        description: ''
      });
    } catch (error) {
      console.error(error);
      toast.error("Failed to submit suggestion.");
    }
  };

  const handlePartnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in to register your business!");
      return;
    }

    try {
      await BusinessService.createBusiness({
        user_id: user.id,
        business_name: partnerForm.business_name,
        category: partnerForm.category,
        location: partnerForm.location,
        contact_number: partnerForm.contact_number,
        description: partnerForm.description,
        price_range: partnerForm.price_range
      });
      setIsPartnerOpen(false);
      toast.success("Business registered successfully! We will verify it shortly.");
      setPartnerForm({
        business_name: '',
        category: '',
        location: '',
        contact_number: '',
        description: '',
        price_range: ''
      });
      fetchData(); // Refresh list
    } catch (error) {
      console.error(error);
      toast.error("Failed to register business. Please try again.");
    }
  };

  const openReviewModal = (business: BusinessProfile) => {
    setSelectedBusinessForReview(business);
    setReviewModalOpen(true);
  };

  const getCategoryIconName = (categoryName: string): any => {
    const lower = categoryName.toLowerCase();
    if (lower.includes('food') || lower.includes('mess') || lower.includes('hotel')) return 'Food';
    if (lower.includes('auto') || lower.includes('transport') || lower.includes('travel')) return 'Auto';
    if (lower.includes('repair') || lower.includes('mechanic') || lower.includes('service')) return 'Repair';
    if (lower.includes('medical') || lower.includes('doctor') || lower.includes('clinic')) return 'Medical';
    if (lower.includes('education') || lower.includes('tuition') || lower.includes('school')) return 'Education';
    if (lower.includes('shop') || lower.includes('grocery') || lower.includes('store')) return 'Shop';
    if (lower.includes('cinema') || lower.includes('movie') || lower.includes('theater')) return 'Cinema';
    return 'Services';
  };

  const handleReviewSubmit = async () => {
    if (!user || !selectedBusinessForReview) {
      toast.error("Please sign in to review!");
      return;
    }

    try {
      await BusinessService.addReview({
        business_id: selectedBusinessForReview.id,
        user_id: user.id,
        rating: parseInt(reviewForm.rating),
        review_text: reviewForm.review_text,
        is_verified_visit: false // Could be true if we had booking integration
      });
      toast.success("Review submitted! Thanks for helping the community.");
      setReviewModalOpen(false);
      setReviewForm({ rating: '5', review_text: '' });
      fetchData(); // Refresh to show new rating
    } catch (error) {
      console.error(error);
      toast.error("Failed to submit review.");
    }
  };

  // Helper to determine trust badge
  const getTrustBadge = (business: BusinessProfile) => {
    if (business.is_verified) {
      return (
        <Badge className="bg-green-100 text-green-700 border-green-200 text-[10px] px-1.5 flex items-center gap-1">
          <ShieldCheck className="w-3 h-3" /> Verified Partner
        </Badge>
      );
    }
    if (business.rating >= 4.5 && business.review_count > 5) {
      return (
        <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 text-[10px] px-1.5 flex items-center gap-1">
          <Star className="w-3 h-3 fill-current" /> Community Choice
        </Badge>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-24 md:pb-10 relative">
      <SEO {...seoData} />

      <div className="relative z-10">
        {/* Clean Modern Madras Marketplace Header */}
        <header className="bg-gradient-to-br from-zinc-900 via-zinc-900 to-amber-950 px-5 sm:px-8 py-6 md:mt-4 md:rounded-3xl shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <span className="inline-block bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[11px] font-semibold px-2.5 py-0.5 rounded-full mb-2 uppercase tracking-wider">
                Chennai Marketplace
              </span>
              <h1 className="text-white text-2xl sm:text-3xl font-extrabold flex items-center gap-2 tracking-tight">
                நம்ம Area கடை <span>🏪</span>
              </h1>
              <div className="flex items-center gap-2 mt-2.5">
                <div className="bg-white/10 rounded-xl px-3 py-1.5 flex items-center gap-2 border border-white/10">
                  <MapPin className="w-4 h-4 text-amber-400" />
                  <p className="text-white font-medium text-sm">
                    {activeLocation ? activeLocation.area : 'Chennai'}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Edit location"
                  className="h-8 w-8 p-0 rounded-xl bg-white/10 text-amber-300 hover:bg-white/20"
                  onClick={() => setLocationModalOpen(true)}
                >
                  <Navigation className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="flex gap-2">
              <Dialog open={isPartnerOpen} onOpenChange={setIsPartnerOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-orange-600 text-white hover:bg-orange-700 font-semibold border-none shadow-sm rounded-xl">
                    <Briefcase className="w-4 h-4 mr-1" /> Partner
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Partner with Us</DialogTitle>
                    <DialogDescription>
                      Register your Chennai business to reach local neighbors.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handlePartnerSubmit} className="space-y-3 py-2">
                    <div className="space-y-1">
                      <Label htmlFor="partner-name">Business Name</Label>
                      <Input
                        id="partner-name"
                        value={partnerForm.business_name}
                        onChange={(e) => setPartnerForm({ ...partnerForm, business_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="partner-category">Category</Label>
                      <Input
                        id="partner-category"
                        placeholder="e.g. Plumber, Electrician, Mess"
                        value={partnerForm.category}
                        onChange={(e) => setPartnerForm({ ...partnerForm, category: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="partner-location">Area / Location</Label>
                      <Input
                        id="partner-location"
                        value={partnerForm.location}
                        onChange={(e) => setPartnerForm({ ...partnerForm, location: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="partner-phone">Contact Number</Label>
                      <Input
                        id="partner-phone"
                        type="tel"
                        value={partnerForm.contact_number}
                        onChange={(e) => setPartnerForm({ ...partnerForm, contact_number: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="partner-price">Price Range</Label>
                      <Select
                        value={partnerForm.price_range}
                        onValueChange={(v) => setPartnerForm({ ...partnerForm, price_range: v })}
                      >
                        <SelectTrigger id="partner-price">
                          <SelectValue placeholder="Select price range" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="budget">Budget (₹)</SelectItem>
                          <SelectItem value="moderate">Moderate (₹₹)</SelectItem>
                          <SelectItem value="premium">Premium (₹₹₹)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="partner-desc">Description</Label>
                      <Textarea
                        id="partner-desc"
                        value={partnerForm.description}
                        onChange={(e) => setPartnerForm({ ...partnerForm, description: e.target.value })}
                      />
                    </div>
                    <DialogFooter>
                      <Button type="submit" className="bg-orange-500 hover:bg-orange-600 text-white">
                        Submit Business
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>

              <Dialog open={isSuggestOpen} onOpenChange={setIsSuggestOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-white/20 hover:bg-white/30 text-white border-none backdrop-blur-sm">
                    <Plus className="w-4 h-4 mr-1" /> Suggest
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Suggest a Local Business</DialogTitle>
                    <DialogDescription>
                      Recommend a trusted shop or service in your area. We will verify it before listing.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSuggestSubmit} className="space-y-3 py-2">
                    <div className="space-y-1">
                      <Label htmlFor="suggest-name">Business Name</Label>
                      <Input
                        id="suggest-name"
                        value={suggestForm.business_name}
                        onChange={(e) => setSuggestForm({ ...suggestForm, business_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="suggest-category">Category</Label>
                      <Input
                        id="suggest-category"
                        placeholder="e.g. Auto, Repair, Food"
                        value={suggestForm.category}
                        onChange={(e) => setSuggestForm({ ...suggestForm, category: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="suggest-location">Area / Street</Label>
                      <Input
                        id="suggest-location"
                        value={suggestForm.location}
                        onChange={(e) => setSuggestForm({ ...suggestForm, location: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="suggest-desc">Notes</Label>
                      <Textarea
                        id="suggest-desc"
                        value={suggestForm.description}
                        onChange={(e) => setSuggestForm({ ...suggestForm, description: e.target.value })}
                      />
                    </div>
                    <DialogFooter>
                      <Button type="submit" className="bg-orange-500 hover:bg-orange-600 text-white">
                        Send Suggestion
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
            <div className="flex gap-2">
              <button
                onClick={() => setFilterMode('all')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${filterMode === 'all'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'bg-white/10 text-zinc-300 hover:bg-white/20'
                  }`}
              >
                All Chennai
              </button>
              <button
                onClick={() => setFilterMode('local')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${filterMode === 'local'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'bg-white/10 text-zinc-300 hover:bg-white/20'
                  }`}
              >
                My Area
              </button>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {activeLocation && (
                <span className="text-emerald-300 text-xs bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-400/20">Verified area</span>
              )}
              <span className="text-amber-200 text-xs bg-amber-500/15 px-2.5 py-0.5 rounded-full border border-amber-400/20">Community verified</span>
            </div>
          </div>

          {/* Search bar */}
          <div className="mt-4">
            <div className="bg-white rounded-2xl px-4 py-3 flex items-center gap-3 shadow-sm border border-stone-200/80">
              <Search className="text-zinc-400 w-5 h-5" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="இங்கே என்ன வேணும்? Search local services..."
                className="flex-1 outline-none text-zinc-800 placeholder:text-zinc-400 text-sm"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="text-zinc-400 hover:text-zinc-600">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Service Categories */}
        <div className="px-6 py-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-800">Browse Categories</h2>
            {selectedCategory && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedCategory(null)}
                className="text-orange-600 hover:text-orange-700 h-auto p-0 text-xs"
              >
                Clear Filter
              </Button>
            )}
          </div>
          {categories.length > 0 ? (
            <div className="grid grid-cols-2 gap-4">
              {categories.map((category, index) => (
                <motion.div
                  key={category.name}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.4 }}
                >
                  <Card
                    onClick={() => setSelectedCategory(selectedCategory === category.name ? null : category.name)}
                    className={`p-4 transition-all cursor-pointer rounded-2xl border ${selectedCategory === category.name
                      ? 'bg-orange-50 border-orange-500 shadow-sm'
                      : 'bg-white border-stone-200/80 hover:border-orange-300 shadow-sm'
                      }`}
                  >
                    <motion.div className="flex items-center justify-center mb-3" whileHover={{ scale: 1.1 }}>
                      <PremiumIcon
                        icon={getCategoryIconName(category.name)}
                        className="w-12 h-12"
                        color="#FF6B35"
                        animated={true}
                      />
                    </motion.div>
                    <h3 className="text-sm font-bold text-center mb-1 text-gray-800 capitalize">{category.name}</h3>
                    <p className="text-xs text-gray-500 text-center mb-1">{category.count}</p>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500 bg-white/50 rounded-lg border border-dashed border-gray-300">
              <p>No categories yet. Be the first to register!</p>
            </div>
          )}
        </div>

        {/* Featured services */}
        <div className="px-6 pb-24">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-800">
              {selectedCategory ? 'Filtered Results' : 'Trusted Nearby'}
            </h2>
            <Badge className="bg-green-100 text-green-700 border-green-200">
              ✅ Community Verified
            </Badge>
          </div>

          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-10">Loading services...</div>
            ) : filteredBusinesses.length === 0 ? (
              <div className="text-center py-10 bg-white/50 rounded-xl border border-dashed border-gray-300">
                <p className="text-gray-500">No services found matching your criteria.</p>
                <Button
                  variant="link"
                  onClick={() => { setSearchQuery(''); setSelectedCategory(null); }}
                  className="text-orange-500"
                >
                  Clear all filters
                </Button>
              </div>
            ) : (
              filteredBusinesses.map((service) => (
                <motion.div
                  key={service.id}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className="p-0 bg-white border border-stone-200/80 shadow-sm hover:shadow-md transition-all overflow-hidden rounded-2xl relative group">
                    <div className="flex h-full relative z-20">
                      {/* Service image */}
                      <div className="w-24 relative">
                        <ImageWithFallback
                          src={service.image_url || 'https://images.unsplash.com/photo-1521791136064-7986c2920216?w=400'}
                          alt={service.business_name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent"></div>
                      </div>

                      {/* Service details */}
                      <div className="flex-1 p-3 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between mb-1">
                            <div className="truncate pr-2">
                              <h3 className="font-display font-bold text-gray-900 truncate text-lg">{service.business_name}</h3>
                              <p className="text-xs font-medium text-orange-600 truncate uppercase tracking-wide">{service.category}</p>
                            </div>
                            {getTrustBadge(service)}
                          </div>

                          <div className="flex items-center gap-2 mb-2 text-xs text-gray-500">
                            <MapPin className="w-3 h-3 text-orange-400 shrink-0" />
                            <span className="truncate">{service.location}</span>
                          </div>

                          <div className="flex items-center gap-3 mb-2">
                            <div className="flex items-center gap-1 bg-yellow-100 px-1.5 py-0.5 rounded border border-yellow-200">
                              <Star className="w-3 h-3 text-yellow-600 fill-current" />
                              <span className="text-xs font-bold text-yellow-700">
                                {service.review_count > 0 && service.rating > 0 ? service.rating.toFixed(1) : 'New'}
                              </span>
                              <span className="text-[10px] text-yellow-600">({service.review_count || 0})</span>
                            </div>
                            {service.price_range && <span className="text-xs font-medium text-green-600 bg-green-50 px-1.5 py-0.5 rounded border border-green-100">{service.price_range}</span>}
                          </div>
                        </div>

                        <div className="flex gap-2 mt-2">
                          {service.contact_number && (
                            <Button
                              size="sm"
                              className="flex-1 bg-auto-black hover:bg-black text-white h-8 text-xs font-bold uppercase tracking-wide"
                              onClick={() => handleCall(service.contact_number)}
                            >
                              <Phone className="w-3 h-3 mr-1.5" />
                              Call
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 border-2 border-black text-black hover:bg-black hover:text-white h-8 text-xs font-bold uppercase tracking-wide transition-colors"
                            onClick={() => openReviewModal(service)}
                          >
                            <Star className="w-3 h-3 mr-1.5" />
                            Rate
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div >

      {/* Review Modal */}
      < Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen} >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Rate & Review</DialogTitle>
            <DialogDescription>
              Share your experience with <span className="font-bold text-gray-900">{selectedBusinessForReview?.business_name}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Rating</Label>
              <Select
                value={reviewForm.rating}
                onValueChange={v => setReviewForm({ ...reviewForm, rating: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select rating" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 ⭐ - Excellent</SelectItem>
                  <SelectItem value="4">4 ⭐ - Good</SelectItem>
                  <SelectItem value="3">3 ⭐ - Average</SelectItem>
                  <SelectItem value="2">2 ⭐ - Poor</SelectItem>
                  <SelectItem value="1">1 ⭐ - Terrible</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Your Review</Label>
              <Textarea
                placeholder="How was the service? Was it worth the price?"
                value={reviewForm.review_text}
                onChange={e => setReviewForm({ ...reviewForm, review_text: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleReviewSubmit} className="bg-orange-500 hover:bg-orange-600 text-white">Submit Review</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog >
    </div >
  );
}
