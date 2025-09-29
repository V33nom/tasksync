
"use client";

import { Rocket } from 'lucide-react';
import Link from 'next/link';
import { UserNav } from './user-nav';
import { useEffect, useState } from 'react';

export default function Header({ children }: { children?: React.ReactNode }) {
  const [userCount, setUserCount] = useState(1);

  useEffect(() => {
    // Mocked user count logic
    const initial = Math.floor(Math.random() * 10) + 1;
    setUserCount(initial);

    const interval = setInterval(() => {
      setUserCount(prev => {
        const change = Math.random() > 0.5 ? 1 : -1;
        const newCount = prev + change;
        return newCount < 1 ? 1 : newCount;
      });
    }, 3000 + Math.random() * 2000);

    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 sm:px-6">
      <div className="flex items-center gap-2">
        {children}
        <Link
          href="#"
          className="flex items-center gap-2 text-lg font-semibold md:text-base"
        >
          <Rocket className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-bold font-headline text-foreground">TaskFlow</h1>
        </Link>
      </div>
      
      <div className="flex-1 flex justify-center items-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground animate-pulse">
            <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
            Live • {userCount} users online
        </div>
      </div>

      <div className="ml-auto">
        <UserNav />
      </div>
    </header>
  );
}
