import { File, Folder, HardDrive, Search } from 'lucide-react';

export function ScanVisualization({ files, dirs }: { files: number; dirs: number }) {
  return (
    <div className="scan-visual" aria-hidden="true">
      <div className="scan-visual-orbit orbit-outer" />
      <div className="scan-visual-orbit orbit-inner" />
      <div className="scan-visual-core"><HardDrive size={40} strokeWidth={1.5} /></div>
      <span className="scan-object scan-object-file"><File size={18} /><i /></span>
      <span className="scan-object scan-object-folder"><Folder size={19} /><i /></span>
      <span className="scan-object scan-object-search"><Search size={16} /><i /></span>
      <span className="scan-visual-caption">{files.toLocaleString()} files · {dirs.toLocaleString()} folders</span>
    </div>
  );
}
