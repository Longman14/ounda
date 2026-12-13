import {
  Archive,
  AudioLines,
  Box,
  Code2,
  FileImage,
  FileText,
  Package,
  Video,
  type LucideIcon,
} from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  video: Video,
  audio: AudioLines,
  images: FileImage,
  docs: FileText,
  archives: Archive,
  installers: Package,
  code: Code2,
  vm: Box,
  logs: FileText,
  other: Box,
};

export function CategoryArtwork({
  id,
  className = '',
}: {
  id: string;
  className?: string;
}) {
  const Icon = icons[id] || Box;
  return (
    <span className={`category-art category-art-${id} ${className}`} aria-hidden="true">
      <Icon size={18} strokeWidth={1.75} />
      <i />
      <i />
    </span>
  );
}
