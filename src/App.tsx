import { Authenticated, Unauthenticated } from "convex/react";
import { SignInForm } from "./SignInForm";
import { Toaster } from "sonner";
import { PrayerTimesApp } from "./PrayerTimesApp";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Authenticated>
        <PrayerTimesApp />
      </Authenticated>
      <Unauthenticated>
        <div className="min-h-screen flex flex-col bg-gradient-to-br from-gold-50 via-amber-50 to-yellow-100 dark:from-gray-900 dark:via-gray-800 dark:to-amber-900">
          {/* Decorative background elements */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-20 left-10 w-40 h-40 bg-gold-200/20 rounded-full floating"></div>
            <div className="absolute top-40 right-20 w-24 h-24 bg-amber-300/30 rounded-full floating" style={{ animationDelay: '2s' }}></div>
            <div className="absolute bottom-20 left-1/4 w-32 h-32 bg-yellow-200/25 rounded-full floating" style={{ animationDelay: '1s' }}></div>
          </div>

          <header className="sticky top-0 z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm h-16 flex justify-between items-center border-b border-gold-200 dark:border-gold-700 shadow-sm px-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🕌</span>
              <h2 className="text-xl font-semibold gradient-text">SalatHub</h2>
            </div>
            <div className="text-sm text-gold-600 dark:text-gold-400 font-arabic" dir="rtl">
              صلاة هب
            </div>
          </header>

          <main className="flex-1 flex items-center justify-center p-8 relative z-10">
            <div className="w-full max-w-md mx-auto">
              <div className="text-center mb-8 animate-fadeInUp">
                <h1 className="text-6xl font-bold gradient-text mb-4 animate-bounce-gentle">SalatHub</h1>
                <p className="text-2xl text-gold-600 dark:text-gold-300 mb-2 font-arabic" dir="rtl">صلاة هب</p>
                <p className="text-lg text-gray-600 dark:text-gray-300">Your companion for prayer times</p>
                <div className="mt-4 flex justify-center space-x-2">
                  <span className="text-2xl animate-bounce" style={{ animationDelay: '0s' }}>🌙</span>
                  <span className="text-2xl animate-bounce" style={{ animationDelay: '0.2s' }}>⭐</span>
                  <span className="text-2xl animate-bounce" style={{ animationDelay: '0.4s' }}>🕌</span>
                  <span className="text-2xl animate-bounce" style={{ animationDelay: '0.6s' }}>⭐</span>
                  <span className="text-2xl animate-bounce" style={{ animationDelay: '0.8s' }}>🌙</span>
                </div>
              </div>
              <div className="animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
                <SignInForm />
              </div>
            </div>
          </main>
        </div>
      </Unauthenticated>
      <Toaster 
        position="top-center"
        toastOptions={{
          style: {
            background: 'rgba(255, 255, 255, 0.9)',
            border: '1px solid #fbbf24',
            color: '#92400e',
          },
        }}
      />
    </div>
  );
}
