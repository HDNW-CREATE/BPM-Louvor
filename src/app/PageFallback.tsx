import { Skeleton } from '@/components/ui/skeleton';

/** Esqueleto marrom enquanto uma tela carrega. */
export function PageFallback() {
  return (
    <div aria-busy="true" aria-label="Carregando">
      <Skeleton className="h-10 w-2/3 rounded-full" />
      <Skeleton className="mt-3 h-4 w-1/2 rounded-full" />
      <div className="mt-8 grid grid-cols-2 gap-4">
        <Skeleton className="aspect-square rounded-[22px]" />
        <Skeleton className="aspect-square rounded-[22px]" />
      </div>
    </div>
  );
}
