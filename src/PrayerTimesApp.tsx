import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignOutButton } from "./SignOutButton";
import { QiblaCompass } from "./QiblaCompass";
import { toast } from "sonner";

export function PrayerTimesApp() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [language, setLanguage] = useState<'ar' | 'en'>('en');
  const [location, setLocation] = useState<{latitude: number, longitude: number, city: string} | null>(null);
  const [showAnimation, setShowAnimation] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [deviceOrientation, setDeviceOrientation] = useState(0);
  
  const userSettings = useQuery(api.prayers.getUserSettings);
  const updateSettings = useMutation(api.prayers.updateUserSettings);
  const markPrayerCompleted = useMutation(api.prayers.markPrayerCompleted);
  const updateDhikrCounter = useMutation(api.prayers.updateDhikrCounter);
  
  const prayerTimes = useQuery(
    api.prayers.getTodayPrayerTimes,
    location ? { 
      latitude: location.latitude, 
      longitude: location.longitude, 
      city: location.city 
    } : "skip"
  );
  
  const nextPrayer = useQuery(
    api.prayers.getNextPrayer,
    location ? { 
      latitude: location.latitude, 
      longitude: location.longitude, 
      city: location.city 
    } : "skip"
  );

  const prayerTracking = useQuery(api.prayers.getTodayPrayerTracking);
  const dhikrCount = useQuery(api.prayers.getTodayDhikrCount, { dhikrText: "سُبْحَانَ اللَّهِ" });
  const dailyVerse = useQuery(api.prayers.getDailyQuranVerse);
  const qiblaDirection = useQuery(
    api.prayers.getQiblaDirection,
    location ? { latitude: location.latitude, longitude: location.longitude } : "skip"
  );

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Device orientation for Qibla compass
  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.alpha !== null) {
        setDeviceOrientation(event.alpha);
      }
    };

    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', handleOrientation);
    }

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, []);

  // Initialize settings from user preferences
  useEffect(() => {
    if (userSettings) {
      setTheme(userSettings.theme);
      setLanguage(userSettings.language);
      setLocation({
        latitude: userSettings.latitude,
        longitude: userSettings.longitude,
        city: userSettings.city,
      });
    } else {
      // Get user location
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setLocation({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              city: "Your Location",
            });
          },
          () => {
            // Default to Mecca if location access denied
            setLocation({
              latitude: 21.4225,
              longitude: 39.8262,
              city: "Mecca",
            });
          }
        );
      }
    }
  }, [userSettings]);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Check for prayer time notifications
  useEffect(() => {
    if (!nextPrayer || !location) return;
    
    const checkPrayerTime = () => {
      const now = new Date();
      const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      
      // Calculate time difference in minutes
      const [prayerHour, prayerMinute] = nextPrayer.time.split(':').map(Number);
      const prayerTimeInMinutes = prayerHour * 60 + prayerMinute;
      const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();
      const timeDiff = prayerTimeInMinutes - currentTimeInMinutes;
      
      if (timeDiff === 5) {
        toast.warning(
          language === 'ar' 
            ? `٥ دقائق متبقية لصلاة ${nextPrayer.nameAr}` 
            : `5 minutes until ${nextPrayer.name} prayer`,
          { duration: 5000 }
        );
      } else if (timeDiff === 0) {
        setShowAnimation(true);
        toast.success(
          language === 'ar' 
            ? `حان وقت صلاة ${nextPrayer.nameAr}` 
            : `Time for ${nextPrayer.name} prayer`,
          { duration: 10000 }
        );
        setTimeout(() => setShowAnimation(false), 3000);
      }
    };
    
    const interval = setInterval(checkPrayerTime, 60000);
    return () => clearInterval(interval);
  }, [nextPrayer, language]);

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    
    if (location) {
      await updateSettings({
        city: location.city,
        country: "Unknown",
        latitude: location.latitude,
        longitude: location.longitude,
        calculationMethod: "ISNA",
        theme: newTheme,
        notificationsEnabled: true,
        language,
      });
    }
  };

  const toggleLanguage = async () => {
    const newLanguage = language === 'ar' ? 'en' : 'ar';
    setLanguage(newLanguage);
    
    if (location) {
      await updateSettings({
        city: location.city,
        country: "Unknown",
        latitude: location.latitude,
        longitude: location.longitude,
        calculationMethod: "ISNA",
        theme,
        notificationsEnabled: true,
        language: newLanguage,
      });
    }
  };

  const handlePrayerComplete = async (prayerName: string) => {
    await markPrayerCompleted({ prayerName });
    toast.success(
      language === 'ar' 
        ? `تم تسجيل صلاة ${getPrayerNameAr(prayerName)}` 
        : `${prayerName} prayer marked as completed`,
      { duration: 3000 }
    );
  };

  const handleDhikrIncrement = async () => {
    await updateDhikrCounter({ dhikrText: "سُبْحَانَ اللَّهِ", increment: 1 });
  };

  const getPrayerNameAr = (name: string) => {
    const mapping: Record<string, string> = {
      'Fajr': 'الفجر',
      'Sunrise': 'الشروق',
      'Dhuhr': 'الظهر',
      'Asr': 'العصر',
      'Maghrib': 'المغرب',
      'Isha': 'العشاء',
    };
    return mapping[name] || name;
  };

  if (!location || !prayerTimes) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gold-50 to-amber-100 dark:from-gray-900 dark:to-amber-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gold-600 mx-auto mb-4"></div>
          <p className="text-gold-600 dark:text-gold-400">Loading prayer times...</p>
          <p className="text-gold-600 dark:text-gold-400 text-sm">جاري تحميل أوقات الصلاة...</p>
        </div>
      </div>
    );
  }

  const prayers = [
    { name: 'Fajr', nameAr: 'الفجر', time: prayerTimes.fajr, icon: '🌅' },
    { name: 'Sunrise', nameAr: 'الشروق', time: prayerTimes.sunrise, icon: '☀️' },
    { name: 'Dhuhr', nameAr: 'الظهر', time: prayerTimes.dhuhr, icon: '🌞' },
    { name: 'Asr', nameAr: 'العصر', time: prayerTimes.asr, icon: '🌇' },
    { name: 'Maghrib', nameAr: 'المغرب', time: prayerTimes.maghrib, icon: '🌆' },
    { name: 'Isha', nameAr: 'العشاء', time: prayerTimes.isha, icon: '🌙' },
  ];

  const getCurrentPrayerStatus = () => {
    const currentTimeStr = `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;
    
    for (let i = 0; i < prayers.length; i++) {
      if (prayers[i].time > currentTimeStr) {
        return {
          current: i > 0 ? prayers[i - 1] : prayers[prayers.length - 1],
          next: prayers[i],
          isNextDay: i === 0,
        };
      }
    }
    
    return {
      current: prayers[prayers.length - 1],
      next: prayers[0],
      isNextDay: true,
    };
  };

  const prayerStatus = getCurrentPrayerStatus();
  const completedPrayers = prayerTracking?.filter(p => p.completed) || [];

  return (
    <div className={`min-h-screen transition-all duration-500 ${
      theme === 'dark' 
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-amber-900' 
        : 'bg-gradient-to-br from-gold-50 via-amber-50 to-yellow-100'
    }`}>
      {/* Prayer Time Animation Overlay */}
      {showAnimation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="text-center animate-pulse">
            <div className="text-6xl mb-4 animate-bounce-gentle">🕌</div>
            <h2 className="text-4xl font-bold text-white mb-2">
              {language === 'ar' ? 'حان وقت الصلاة' : 'Prayer Time'}
            </h2>
            <p className="text-2xl text-gold-300">
              {language === 'ar' ? nextPrayer?.nameAr : nextPrayer?.name}
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gold-200 dark:border-gold-700 shadow-lg">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="text-3xl animate-bounce-gentle">🕌</div>
            <div>
              <h1 className="text-2xl font-bold gradient-text">
                {language === 'ar' ? 'صلاة هب' : 'SalatHub'}
              </h1>
              <p className="text-sm text-gold-600 dark:text-gold-400">{location.city}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={toggleLanguage}
              className="p-3 rounded-xl bg-gold-100 dark:bg-gray-700 text-gold-600 dark:text-gold-400 hover:bg-gold-200 dark:hover:bg-gray-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              {language === 'ar' ? 'EN' : 'عر'}
            </button>
            <button
              onClick={toggleTheme}
              className="p-3 rounded-xl bg-gold-100 dark:bg-gray-700 text-gold-600 dark:text-gold-400 hover:bg-gold-200 dark:hover:bg-gray-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Current Time and Next Prayer */}
        <div className="text-center mb-8">
          <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-gold-200 dark:border-gold-700 animate-pulse-glow">
            <div className="text-5xl font-bold gradient-text mb-2">
              {currentTime.toLocaleTimeString(language === 'ar' ? 'ar-SA' : 'en-US', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </div>
            <div className="text-lg text-gray-600 dark:text-gray-300 mb-4">
              {currentTime.toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </div>
            
            {nextPrayer && (
              <div className="bg-gradient-to-r from-gold-100 to-amber-100 dark:from-gold-900/30 dark:to-amber-900/30 rounded-xl p-6 shadow-lg">
                <p className="text-sm text-gold-700 dark:text-gold-300 mb-1">
                  {language === 'ar' ? 'الصلاة القادمة' : 'Next Prayer'}
                </p>
                <div className="text-3xl font-bold text-gold-800 dark:text-gold-200">
                  {language === 'ar' ? nextPrayer.nameAr : nextPrayer.name}
                </div>
                <div className="text-2xl text-gold-600 dark:text-gold-400">
                  {nextPrayer.time}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Prayer Times Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {prayers.map((prayer, index) => {
            const isNext = nextPrayer?.name === prayer.name;
            const isCurrent = prayerStatus.current?.name === prayer.name;
            const isCompleted = completedPrayers.some(p => p.prayerName === prayer.name);
            
            return (
              <div
                key={prayer.name}
                className={`
                  prayer-card bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-xl p-6 shadow-xl border transition-all duration-300
                  ${isNext ? 'border-gold-400 ring-2 ring-gold-200 dark:ring-gold-800 animate-pulse-glow' : 'border-gold-200 dark:border-gold-700'}
                  ${isCurrent ? 'bg-gold-50 dark:bg-gold-900/20' : ''}
                  ${isCompleted ? 'bg-green-50 dark:bg-green-900/20 border-green-300' : ''}
                `}
                style={{
                  animationDelay: `${index * 100}ms`,
                }}
              >
                <div className="text-center">
                  <div className="text-4xl mb-3 floating" style={{ animationDelay: `${index * 0.5}s` }}>
                    {prayer.icon}
                  </div>
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">
                    {language === 'ar' ? prayer.nameAr : prayer.name}
                  </h3>
                  <div className="text-2xl font-bold text-gold-600 dark:text-gold-400 mb-3">
                    {prayer.time}
                  </div>
                  
                  {/* Prayer status indicators */}
                  {isNext && (
                    <div className="mb-3 text-xs text-gold-600 dark:text-gold-400 animate-pulse">
                      {language === 'ar' ? 'القادمة' : 'Next'}
                    </div>
                  )}
                  {isCurrent && (
                    <div className="mb-3 text-xs text-gold-700 dark:text-gold-300">
                      {language === 'ar' ? 'الحالية' : 'Current'}
                    </div>
                  )}
                  
                  {/* Complete prayer button */}
                  {!isCompleted && prayer.name !== 'Sunrise' && (
                    <button
                      onClick={() => handlePrayerComplete(prayer.name)}
                      className="w-full px-3 py-2 bg-gradient-to-r from-gold-500 to-amber-500 text-white text-sm rounded-lg hover:from-gold-600 hover:to-amber-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                    >
                      {language === 'ar' ? 'تم الأداء' : 'Mark Complete'}
                    </button>
                  )}
                  
                  {isCompleted && (
                    <div className="flex items-center justify-center text-green-600 dark:text-green-400 text-sm">
                      <span className="mr-1">✅</span>
                      {language === 'ar' ? 'تم الأداء' : 'Completed'}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Stats and Features Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Prayer Progress */}
          <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-xl p-6 shadow-xl border border-gold-200 dark:border-gold-700">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 text-center">
              {language === 'ar' ? 'تقدم الصلوات' : 'Prayer Progress'}
            </h3>
            <div className="text-center">
              <div className="text-3xl font-bold text-gold-600 dark:text-gold-400 mb-2">
                {completedPrayers.length}/5
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mb-2">
                <div 
                  className="bg-gradient-to-r from-gold-500 to-amber-500 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${(completedPrayers.length / 5) * 100}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {language === 'ar' ? 'صلوات اليوم' : 'Today\'s Prayers'}
              </p>
            </div>
          </div>

          {/* Dhikr Counter */}
          <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-xl p-6 shadow-xl border border-gold-200 dark:border-gold-700">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 text-center">
              {language === 'ar' ? 'عداد التسبيح' : 'Dhikr Counter'}
            </h3>
            <div className="text-center">
              <div className="text-2xl font-bold text-gold-600 dark:text-gold-400 mb-3">
                {dhikrCount || 0}
              </div>
              <button
                onClick={handleDhikrIncrement}
                className="w-full px-4 py-3 bg-gradient-to-r from-gold-500 to-amber-500 text-white rounded-lg hover:from-gold-600 hover:to-amber-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
              >
                <div className="font-arabic text-lg" dir="rtl">سُبْحَانَ اللَّهِ</div>
                <div className="text-xs mt-1">
                  {language === 'ar' ? 'اضغط للتسبيح' : 'Tap to count'}
                </div>
              </button>
            </div>
          </div>

          {/* Islamic Date */}
          <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-xl p-6 shadow-xl border border-gold-200 dark:border-gold-700">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 text-center">
              {language === 'ar' ? 'التاريخ الهجري' : 'Islamic Date'}
            </h3>
            <div className="text-center">
              <div className="text-xl font-bold text-gold-600 dark:text-gold-400 mb-2">
                {language === 'ar' ? '١٥ ربيع الأول ١٤٤٦' : '15 Rabi\' al-Awwal 1446'}
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {language === 'ar' ? 'التاريخ تقريبي' : 'Approximate date'}
              </p>
            </div>
          </div>
        </div>

        {/* Daily Quran Verse */}
        {dailyVerse && (
          <div className="mb-8 bg-gradient-to-r from-white/70 to-gold-50/70 dark:from-gray-800/70 dark:to-gold-900/30 backdrop-blur-sm rounded-xl p-8 shadow-xl border border-gold-200 dark:border-gold-700">
            <h3 className="text-xl font-semibold text-gray-800 dark:text-white mb-6 text-center">
              {language === 'ar' ? 'آية اليوم' : 'Daily Verse'}
            </h3>
            <div className="text-center">
              <div className="text-2xl font-arabic text-gold-700 dark:text-gold-300 mb-4 leading-relaxed" dir="rtl">
                {dailyVerse.textArabic}
              </div>
              <p className="text-lg text-gray-700 dark:text-gray-300 mb-3 italic">
                "{dailyVerse.textEnglish}"
              </p>
              <p className="text-sm text-gold-600 dark:text-gold-400 font-semibold">
                - {dailyVerse.reference}
              </p>
            </div>
          </div>
        )}

        {/* Qibla Direction */}
        <QiblaCompass 
          qiblaDirection={qiblaDirection} 
          deviceOrientation={deviceOrientation} 
          language={language} 
        />
      </main>
    </div>
  );
}
