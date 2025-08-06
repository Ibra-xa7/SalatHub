import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  userSettings: defineTable({
    userId: v.id("users"),
    city: v.string(),
    country: v.string(),
    latitude: v.number(),
    longitude: v.number(),
    calculationMethod: v.string(),
    theme: v.union(v.literal("light"), v.literal("dark")),
    notificationsEnabled: v.boolean(),
    language: v.union(v.literal("ar"), v.literal("en")),
  }).index("by_user", ["userId"]),
  
  prayerTimes: defineTable({
    date: v.string(), // YYYY-MM-DD format
    city: v.string(),
    fajr: v.string(),
    sunrise: v.string(),
    dhuhr: v.string(),
    asr: v.string(),
    maghrib: v.string(),
    isha: v.string(),
  }).index("by_date_city", ["date", "city"]),

  prayerTracking: defineTable({
    userId: v.id("users"),
    date: v.string(), // YYYY-MM-DD format
    prayerName: v.string(),
    completed: v.boolean(),
    completedAt: v.optional(v.number()),
  }).index("by_user_date", ["userId", "date"])
    .index("by_user_prayer", ["userId", "prayerName"]),

  dhikrCounter: defineTable({
    userId: v.id("users"),
    dhikrText: v.string(),
    count: v.number(),
    date: v.string(), // YYYY-MM-DD format
  }).index("by_user_date", ["userId", "date"]),

  quranVerses: defineTable({
    surah: v.number(),
    ayah: v.number(),
    textArabic: v.string(),
    textEnglish: v.string(),
    category: v.string(), // "daily", "prayer", "dhikr"
  }).index("by_category", ["category"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
