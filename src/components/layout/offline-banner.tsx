"use client";

import { useState, useEffect } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    if (typeof window !== 'undefined' && typeof window.navigator !== 'undefined') {
        if (!window.navigator.onLine) {
            setIsOffline(true);
        }
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
    }
    
    return () => {
      if (typeof window !== 'undefined' && typeof window.navigator !== 'undefined') {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      }
    };
  }, []);

  if (!isOffline) {
    return null;
  }

  return (
    <div className="bg-destructive text-destructive-foreground p-2 text-center text-sm flex items-center justify-center gap-2 z-50 sticky top-0">
      <WifiOff className="h-4 w-4" />
      <span>You're offline. Changes will sync when you're back.</span>
    </div>
  );
}
