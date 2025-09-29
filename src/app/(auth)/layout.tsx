import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Rocket } from 'lucide-react';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authImage = PlaceHolderImages.find(p => p.id === 'auth-illustration');
  
  return (
    <div className="w-full min-h-screen lg:grid lg:grid-cols-2">
       <div className="hidden bg-muted lg:block relative">
        {authImage && (
          <Image
            src={authImage.imageUrl}
            alt={authImage.description}
            width="1200"
            height="1200"
            className="h-full w-full object-cover dark:brightness-[0.3] dark:grayscale"
            data-ai-hint={authImage.imageHint}
            priority
          />
        )}
        <div className="absolute top-8 left-8 text-white bg-black/20 p-4 rounded-lg backdrop-blur-sm">
            <div className="flex items-center gap-2 text-lg font-semibold">
                <Rocket className="h-6 w-6" />
                <span className="text-2xl font-bold font-headline">TaskFlow</span>
            </div>
            <p className="mt-2 text-base">Your shared canvas for tasks. Real-time, all the time.</p>
        </div>
      </div>
      <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}
