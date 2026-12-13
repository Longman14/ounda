import { FileArchive, FileImage, FileText, Folder, HardDrive, Video } from 'lucide-react';

const tiles = [
  { className: 'map-tile map-tile-projects', label: 'Projects', detail: 'folders', Icon: Folder },
  { className: 'map-tile map-tile-media', label: 'Media', detail: 'images · video', Icon: FileImage },
  { className: 'map-tile map-tile-archive', label: 'Archives', detail: 'compressed files', Icon: FileArchive },
  { className: 'map-tile map-tile-docs', label: 'Documents', detail: 'notes · PDFs', Icon: FileText },
  { className: 'map-tile map-tile-video', label: 'Video', detail: 'large files', Icon: Video },
];

export function SpaceMapIllustration() {
  return (
    <div className="space-map" aria-label="Illustrative map of storage categories">
      <div className="space-map-top">
        <span className="space-map-drive"><HardDrive size={15} /> STORAGE MAP</span>
        <span className="sample-label">ILLUSTRATIVE</span>
      </div>
      <div className="space-map-grid">
        {tiles.map(({ className, label, detail, Icon }) => (
          <div className={className} key={label}>
            <Icon size={17} strokeWidth={1.8} />
            <b>{label}</b>
            <span>{detail}</span>
          </div>
        ))}
        <div className="map-tile map-tile-empty" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
      <div className="space-map-bottom">
        <span>Each block represents a place to look</span>
        <span className="map-scale"><i /> Larger files <i /> Smaller files</span>
      </div>
    </div>
  );
}
