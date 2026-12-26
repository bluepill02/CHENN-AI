import { useState } from 'react';

interface IllustratedIconProps {
  src: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  fallbackEmoji?: string;
  style?: 'circular' | 'rounded' | 'square';
}

export function IllustratedIcon({
  src,
  alt,
  size = 'md',
  className = '',
  fallbackEmoji = '🏛️',
  style = 'circular'
}: IllustratedIconProps) {
  const [hasError, setHasError] = useState(false);

  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-20 h-20'
  };

  const styleClasses = {
    circular: 'rounded-full',
    rounded: 'rounded-xl',
    square: 'rounded-lg'
  };

  return (
    <div
      className={`${sizeClasses[size]} ${styleClasses[style]} overflow-hidden bg-stone-100 ring-1 ring-stone-200/80 flex items-center justify-center shadow-sm ${className}`}
    >
      {hasError ? (
        <span className="text-xl" aria-hidden="true">
          {fallbackEmoji}
        </span>
      ) : (
        <img
          src={src}
          alt={alt}
          className="w-full h-full object-cover"
          onError={() => setHasError(true)}
        />
      )}
    </div>
  );
}

// Pre-defined illustrated icons for common Chennai community elements
export const ChennaiIcons = {
  // Food & Dining
  food: "/assets/icon_food.png",
  mess: "/assets/icon_food.png",
  restaurant: "/assets/icon_food.png",
  coffee: "/assets/icon_coffee.png",

  // Transportation
  auto: "/assets/icon_auto.png",
  bus: "/assets/icon_bus.png",
  transport: "/assets/icon_auto.png",

  // Services
  repair: "/assets/icon_repair.png",
  medical: "/assets/icon_medical.png",
  education: "/assets/icon_education.png",
  shop: "/assets/icon_grocery.png",
  grocery: "/assets/icon_grocery.png",
  salon: "/assets/icon_salon.png",

  // Community & Culture
  temple: "/assets/hero_welcome.png",
  community: "/assets/badge_neighbor.png",
  family: "/assets/avatar_female.png",
  celebration: "/assets/badge_active.png",

  // Communication
  chat: "/assets/badge_neighbor.png",
  announcement: "/assets/badge_active.png",
  group: "/assets/badge_neighbor.png",

  // Activities
  beach: "/assets/weather_sunny.png",
  festival: "/assets/badge_active.png",
  market: "/assets/bg_marketplace.png",
  cinema: "/assets/icon_cinema.png",
  quiz: "/assets/icon_quiz.png",

  // Trust & Gamification
  trust: "/assets/badge_trust.png",
  verified: "/assets/badge_trust.png",
  topHelper: "/assets/badge_active.png",
  foodie: "/assets/badge_foodie.png",
  neighbor: "/assets/badge_neighbor.png",

  // Avatars
  avatarMale: "/assets/avatar_male.png",
  avatarFemale: "/assets/avatar_female.png",

  // Mascot & Branding
  autoAnna: "/assets/mascot_auto_anna.png",
  logo: "/assets/app_logo.png",
  splashLogo: "/assets/splash_logo.png",

  // Weather
  sunny: "/assets/weather_sunny.png",
  rainy: "/assets/weather_rainy.png"
};
