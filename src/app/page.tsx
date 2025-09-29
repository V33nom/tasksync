"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-provider';
import Header from '@/components/layout/header';
import TaskList from '@/components/tasks/task-list';
import { PageSkeleton } from '@/components/layout/page-skeleton';

export default function Home() {
  const { user, appUser, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push('/login');
      } else if (appUser?.role === 'admin') {
        router.push('/admin/dashboard');
      }
    }
  }, [user, appUser, loading, router]);

  if (loading || !user || appUser?.role === 'admin') {
    return <PageSkeleton />;
  }
  
  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex flex-1 flex-col items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
        <TaskList />
      </main>
    </div>
  );
}
