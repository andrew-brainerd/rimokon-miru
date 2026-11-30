import type { StreamingServiceRef } from '@/types/watch';

interface ServiceLogoProps {
  service: StreamingServiceRef;
  size?: 'sm' | 'md';
}

// Brand logos are drawn for light backgrounds, so they sit on a white chip
export const ServiceLogo = ({ service, size = 'sm' }: ServiceLogoProps) => {
  const box = size === 'sm' ? 'h-5 w-5 p-0.5' : 'h-8 w-8 p-1';
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-md bg-white text-[9px] font-bold text-black shadow ${box}`}
      title={service.name}
    >
      {service.imageUrl ? (
        <img src={service.imageUrl} alt={service.name} className="max-h-full max-w-full object-contain" />
      ) : (
        service.name.charAt(0)
      )}
    </span>
  );
};
