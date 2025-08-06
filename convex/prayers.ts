import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api } from "./_generated/api";

// More accurate prayer time calculation using astronomical formulas
function calculatePrayerTimes(latitude: number, longitude: number, date: Date) {
  const lat = latitude * Math.PI / 180;
  const dayOfYear = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86400000);
  
  // Solar declination
  const declination = 23.45 * Math.sin((360 * (284 + dayOfYear) / 365) * Math.PI / 180) * Math.PI / 180;
  
  // Equation of time (in minutes)
  const B = 2 * Math.PI * (dayOfYear - 81) / 365;
  const E = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  
  // Solar noon
  const solarNoon = 12 - longitude / 15 - E / 60;
  
  // Calculate hour angles for different prayers
  const calculateHourAngle = (angle: number) => {
    const cosH = (Math.sin(angle) - Math.sin(lat) * Math.sin(declination)) / (Math.cos(lat) * Math.cos(declination));
    if (cosH > 1 || cosH < -1) return 0; // Handle extreme latitudes
    return Math.acos(cosH) * 180 / Math.PI / 15;
  };
  
  // Prayer angles
  const fajrAngle = -18 * Math.PI / 180; // 18 degrees below horizon
  const sunriseAngle = -0.833 * Math.PI / 180; // Civil twilight
  const maghribAngle = -0.833 * Math.PI / 180; // Same as sunrise
  const ishaAngle = -17 * Math.PI / 180; // 17 degrees below horizon
  
  // Asr calculation (Hanafi method)
  const asrShadowRatio = 1 + Math.tan(Math.abs(lat - declination));
  const asrAngle = Math.atan(1 / asrShadowRatio);
  
  const fajrTime = solarNoon - calculateHourAngle(fajrAngle);
  const sunriseTime = solarNoon - calculateHourAngle(sunriseAngle);
  const dhuhrTime = solarNoon + 2/60; // 2 minutes after solar noon
  const asrTime = solarNoon + calculateHourAngle(asrAngle);
  const maghribTime = solarNoon + calculateHourAngle(maghribAngle);
  const ishaTime = solarNoon + calculateHourAngle(ishaAngle);
  
  const formatTime = (hours: number) => {
    let h = Math.floor(hours);
    let m = Math.floor((hours - h) * 60);
    
    // Handle negative hours (previous day)
    if (h < 0) {
      h += 24;
    }
    // Handle hours >= 24 (next day)
    if (h >= 24) {
      h -= 24;
    }
    
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };
  
  return {
    fajr: formatTime(fajrTime),
    sunrise: formatTime(sunriseTime),
    dhuhr: formatTime(dhuhrTime),
    asr: formatTime(asrTime),
    maghrib: formatTime(maghribTime),
    isha: formatTime(ishaTime),
  };
}

// Calculate Qibla direction from any location to Mecca
function calculateQiblaDirection(latitude: number, longitude: number) {
  const meccaLat = 21.4225 * Math.PI / 180; // Mecca latitude in radians
  const meccaLng = 39.8262 * Math.PI / 180; // Mecca longitude in radians
  const lat = latitude * Math.PI / 180;
  const lng = longitude * Math.PI / 180;
  
  const deltaLng = meccaLng - lng;
  
  const y = Math.sin(deltaLng) * Math.cos(meccaLat);
  const x = Math.cos(lat) * Math.sin(meccaLat) - Math.sin(lat) * Math.cos(meccaLat) * Math.cos(deltaLng);
  
  let bearing = Math.atan2(y, x) * 180 / Math.PI;
  bearing = (bearing + 360) % 360; // Normalize to 0-360
  
  return bearing;
}

export const getUserSettings = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    
    const settings = await ctx.db
      .query("userSettings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    
    return settings;
  },
});

export const updateUserSettings = mutation({
  args: {
    city: v.string(),
    country: v.string(),
    latitude: v.number(),
    longitude: v.number(),
    calculationMethod: v.string(),
    theme: v.union(v.literal("light"), v.literal("dark")),
    notificationsEnabled: v.boolean(),
    language: v.union(v.literal("ar"), v.literal("en")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    
    const existing = await ctx.db
      .query("userSettings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    
    if (existing) {
      await ctx.db.patch(existing._id, args);
    } else {
      await ctx.db.insert("userSettings", { userId, ...args });
    }
  },
});

export const getTodayPrayerTimes = query({
  args: {
    latitude: v.number(),
    longitude: v.number(),
    city: v.string(),
  },
  handler: async (ctx, args) => {
    const today = new Date().toISOString().split('T')[0];
    
    const prayerTimes = await ctx.db
      .query("prayerTimes")
      .withIndex("by_date_city", (q) => q.eq("date", today).eq("city", args.city))
      .unique();
    
    if (prayerTimes) {
      return prayerTimes;
    }
    
    // If no prayer times found, calculate and return them
    const times = calculatePrayerTimes(args.latitude, args.longitude, new Date());
    return {
      date: today,
      city: args.city,
      ...times,
    };
  },
});

export const getNextPrayer = query({
  args: {
    latitude: v.number(),
    longitude: v.number(),
    city: v.string(),
  },
  handler: async (ctx, args) => {
    const prayerTimes: any = await ctx.runQuery(api.prayers.getTodayPrayerTimes, args);
    if (!prayerTimes) return null;
    
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    const prayers = [
      { name: 'Fajr', time: prayerTimes.fajr, nameAr: 'الفجر' },
      { name: 'Sunrise', time: prayerTimes.sunrise, nameAr: 'الشروق' },
      { name: 'Dhuhr', time: prayerTimes.dhuhr, nameAr: 'الظهر' },
      { name: 'Asr', time: prayerTimes.asr, nameAr: 'العصر' },
      { name: 'Maghrib', time: prayerTimes.maghrib, nameAr: 'المغرب' },
      { name: 'Isha', time: prayerTimes.isha, nameAr: 'العشاء' },
    ];
    
    for (const prayer of prayers) {
      if (prayer.time > currentTime) {
        return prayer;
      }
    }
    
    // If no prayer found today, return Fajr of tomorrow
    return { ...prayers[0], isTomorrow: true };
  },
});

export const getQiblaDirection = query({
  args: {
    latitude: v.number(),
    longitude: v.number(),
  },
  handler: async (ctx, args) => {
    const direction = calculateQiblaDirection(args.latitude, args.longitude);
    
    // Convert to compass direction
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const directionsAr = ['ش', 'ش ش ق', 'ش ق', 'ق ش ق', 'ق', 'ق ج ق', 'ج ق', 'ج ج ق', 'ج', 'ج ج غ', 'ج غ', 'غ ج غ', 'غ', 'غ ش غ', 'ش غ', 'ش ش غ'];
    
    const index = Math.round(direction / 22.5) % 16;
    
    return {
      degrees: Math.round(direction),
      direction: directions[index],
      directionAr: directionsAr[index],
    };
  },
});

export const markPrayerCompleted = mutation({
  args: {
    prayerName: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    
    const today = new Date().toISOString().split('T')[0];
    
    const existing = await ctx.db
      .query("prayerTracking")
      .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("date", today))
      .filter((q) => q.eq(q.field("prayerName"), args.prayerName))
      .unique();
    
    if (existing) {
      await ctx.db.patch(existing._id, {
        completed: true,
        completedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("prayerTracking", {
        userId,
        date: today,
        prayerName: args.prayerName,
        completed: true,
        completedAt: Date.now(),
      });
    }
  },
});

export const getTodayPrayerTracking = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    
    const today = new Date().toISOString().split('T')[0];
    
    return await ctx.db
      .query("prayerTracking")
      .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("date", today))
      .collect();
  },
});

export const updateDhikrCounter = mutation({
  args: {
    dhikrText: v.string(),
    increment: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    
    const today = new Date().toISOString().split('T')[0];
    
    const existing = await ctx.db
      .query("dhikrCounter")
      .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("date", today))
      .filter((q) => q.eq(q.field("dhikrText"), args.dhikrText))
      .unique();
    
    if (existing) {
      await ctx.db.patch(existing._id, {
        count: existing.count + args.increment,
      });
    } else {
      await ctx.db.insert("dhikrCounter", {
        userId,
        dhikrText: args.dhikrText,
        count: args.increment,
        date: today,
      });
    }
  },
});

export const getTodayDhikrCount = query({
  args: {
    dhikrText: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return 0;
    
    const today = new Date().toISOString().split('T')[0];
    
    const dhikr = await ctx.db
      .query("dhikrCounter")
      .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("date", today))
      .filter((q) => q.eq(q.field("dhikrText"), args.dhikrText))
      .unique();
    
    return dhikr?.count || 0;
  },
});

export const getDailyQuranVerse = query({
  args: {},
  handler: async (ctx) => {
    // Return a daily verse (simplified - in real app you'd have a proper rotation)
    const verses = [
      {
        textArabic: "وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ وَارْكَعُوا مَعَ الرَّاكِعِينَ",
        textEnglish: "And establish prayer and give zakah and bow with those who bow.",
        reference: "Al-Baqarah 2:43"
      },
      {
        textArabic: "إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ",
        textEnglish: "Indeed, prayer prohibits immorality and wrongdoing.",
        reference: "Al-Ankabut 29:45"
      },
      {
        textArabic: "وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ",
        textEnglish: "And seek help through patience and prayer.",
        reference: "Al-Baqarah 2:45"
      }
    ];
    
    const dayOfYear = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
    return verses[dayOfYear % verses.length];
  },
});
