import { toast } from 'sonner';
import { mascotSrc, type MascotMood } from '@/components/mascot/Mascot';

function MascotIcon({ mood }: { mood: MascotMood }) {
  return (
    <img
      src={mascotSrc(mood)}
      alt=""
      aria-hidden="true"
      width={40}
      height={40}
      className="h-10 w-10 object-contain"
      onError={(e) => {
        e.currentTarget.style.display = 'none';
      }}
    />
  );
}

export const notify = {
  success(message: string, options: { description?: string; mood?: MascotMood } = {}) {
    toast.success(message, {
      description: options.description,
      icon: <MascotIcon mood={options.mood ?? 'comemorando'} />,
    });
  },
  error(message: string, options: { description?: string; mood?: MascotMood } = {}) {
    toast.error(message, {
      description: options.description,
      icon: <MascotIcon mood={options.mood ?? 'surpreso'} />,
    });
  },
  info(message: string, options: { description?: string; mood?: MascotMood } = {}) {
    toast(message, {
      description: options.description,
      icon: <MascotIcon mood={options.mood ?? 'principal'} />,
    });
  },
};
