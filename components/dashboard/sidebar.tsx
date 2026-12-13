'use client';

import {
  Archive,
  ChevronRight,
  CircleHelp,
  CopyCheck,
  FileStack,
  FolderTree,
  HardDrive,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Brand } from '@/components/brand-mark';
import type { SummaryData } from '@/lib/types';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';

export type DashboardView = 'overview' | 'explorer' | 'files' | 'hogs' | 'duplicates';

const navigation: { id: DashboardView; label: string; Icon: typeof FolderTree }[] = [
  { id: 'overview', label: 'Overview', Icon: HardDrive },
  { id: 'explorer', label: 'Explorer', Icon: FolderTree },
  { id: 'files', label: 'Largest files', Icon: FileStack },
  { id: 'hogs', label: 'Space hogs', Icon: Archive },
  { id: 'duplicates', label: 'Duplicates', Icon: CopyCheck },
];

export function DashboardSidebar({
  summary,
  view,
  onNavigate,
}: {
  summary: SummaryData;
  view: DashboardView;
  onNavigate: (view: DashboardView) => void;
}) {
  const safeBytes = summary.hogs
    .filter((hog) => hog.level === 'safe')
    .reduce((total, hog) => total + hog.size, 0);

  return (
    <Sidebar>
      <SidebarHeader>
        <Brand compact />
        <span className="sidebar-workspace">LOCAL WORKSPACE <span className="local-led" /></span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>YOUR STORAGE</SidebarGroupLabel>
          <SidebarMenu>
            {navigation.map(({ id, label, Icon }) => (
              <SidebarMenuItem key={id}>
                <SidebarMenuButton isActive={view === id} onClick={() => onNavigate(id)}>
                  <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
                  {id === 'hogs' && safeBytes > 0 && <small className="nav-count">{Math.round(safeBytes / 1024 ** 2)} MB</small>}
                  {view === id && <ChevronRight className="nav-current" size={14} />}
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        <div className="sidebar-note">
          <span className="sidebar-note-icon"><ShieldCheck size={16} /></span>
          <b>Private by design</b>
          <p>Scan results stay on this computer.</p>
        </div>
      </SidebarContent>
      <SidebarFooter>
        <div className="scanned-root">
          <span className="scanned-root-icon"><HardDrive size={15} /></span>
          <span className="scanned-root-copy"><small>SCANNED LOCATION</small><b title={summary.root}>{summary.root}</b></span>
        </div>
        <a className="sidebar-new-scan" href="/scan"><Plus size={16} /> New scan</a>
        <div className="sidebar-help"><Sparkles size={14} /><span>Space, understood.</span><button type="button" title="SpaceScope local disk analyzer"><CircleHelp size={15} /></button></div>
      </SidebarFooter>
    </Sidebar>
  );
}
