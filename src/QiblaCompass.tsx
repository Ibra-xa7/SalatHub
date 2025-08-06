interface QiblaCompassProps {
  qiblaDirection: {
    degrees: number;
    direction: string;
    directionAr: string;
  } | null | undefined;
  deviceOrientation: number;
  language: 'ar' | 'en';
}

export function QiblaCompass({ qiblaDirection, deviceOrientation, language }: QiblaCompassProps) {
  return (
    <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-xl p-8 shadow-xl border border-gold-200 dark:border-gold-700">
      <h3 className="text-xl font-semibold text-gray-800 dark:text-white mb-6 text-center">
        {language === 'ar' ? 'اتجاه القبلة' : 'Qibla Direction'}
      </h3>
      <div className="text-center">
        <div className="relative w-40 h-40 mx-auto mb-4">
          {/* Compass background */}
          <div className="absolute inset-0 rounded-full border-4 border-gold-300 dark:border-gold-600 shadow-lg"></div>
          <div className="absolute inset-2 rounded-full bg-gradient-to-br from-gold-100 to-amber-100 dark:from-gold-800 dark:to-amber-800"></div>
          
          {/* Compass markings */}
          <div className="absolute inset-0">
            {[0, 90, 180, 270].map((angle) => (
              <div
                key={angle}
                className="absolute w-0.5 h-4 bg-gold-600 dark:bg-gold-400"
                style={{
                  top: '8px',
                  left: '50%',
                  transformOrigin: '50% 72px',
                  transform: `translateX(-50%) rotate(${angle}deg)`,
                }}
              />
            ))}
          </div>
          
          {/* Qibla direction arrow */}
          {qiblaDirection && (
            <div 
              className="absolute top-4 left-1/2 w-1 h-16 bg-red-600 transform -translate-x-1/2 origin-bottom shadow-lg transition-transform duration-300"
              style={{ 
                transform: `translateX(-50%) rotate(${qiblaDirection.degrees - deviceOrientation}deg)`,
              }}
            >
              <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 text-red-600">
                🕌
              </div>
            </div>
          )}
          
          {/* North indicator */}
          <div 
            className="absolute top-2 left-1/2 transform -translate-x-1/2 text-xs font-bold text-gold-700 dark:text-gold-300"
            style={{ transform: `translateX(-50%) rotate(${-deviceOrientation}deg)` }}
          >
            N
          </div>
          
          {/* Center compass */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-3 h-3 bg-gold-600 dark:bg-gold-400 rounded-full shadow-lg"></div>
          </div>
        </div>
        
        {qiblaDirection && (
          <>
            <p className="text-lg font-semibold text-gold-700 dark:text-gold-300">
              {language === 'ar' ? qiblaDirection.directionAr : qiblaDirection.direction}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {qiblaDirection.degrees}° {language === 'ar' ? 'من الشمال' : 'from North'}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              {language === 'ar' ? 'اتجاه الكعبة المشرفة' : 'Direction to Kaaba'}
            </p>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
              {language === 'ar' ? 'أدر هاتفك لرؤية الاتجاه' : 'Rotate phone to see direction'}
            </p>
          </>
        )}
        
        {!qiblaDirection && (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {language === 'ar' ? 'جاري حساب الاتجاه...' : 'Calculating direction...'}
          </p>
        )}
      </div>
    </div>
  );
}
