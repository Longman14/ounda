export interface DiskStats {
  total: number;
  free: number;
  used: number;
}

export interface BootData {
  platform: 'darwin' | 'win32' | 'linux' | string;
  sep: string;
  home: string;
  host: string;
  roots: { home: string; disk: string };
  disk: DiskStats | null;
  diskAll: DiskStats | null;
  preset: string | null;
}

export interface FolderListing {
  path: string;
  parentPath: string | null;
  directories: { name: string; path: string }[];
}

export type ScanState = 'idle' | 'scanning' | 'done' | 'cancelled' | 'error';

export interface ScanStatus {
  state: ScanState;
  root?: string;
  files?: number;
  dirs?: number;
  bytes?: number;
  errors?: number;
  cur?: string;
  startedAt?: number;
  finishedAt?: number | null;
  catSize?: number[];
  error?: string | null;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  size: number;
}

export interface TopFile {
  p: string;
  s: number;
  m: number;
  c: number;
}

export interface SpaceHog {
  path: string;
  name: string;
  size: number;
  files: number;
  id: string;
  label: string;
  desc: string;
  level: 'safe' | 'caution' | 'manual';
  mode: 'contents' | 'self';
  deletable: boolean;
}

export interface TopFolder {
  n: string;
  p: string;
  s: number;
  c: number;
}

export interface SummaryData {
  root: string;
  state: 'done';
  files: number;
  dirs: number;
  bytes: number;
  errors: number;
  startedAt: number;
  finishedAt: number;
  disk: DiskStats | null;
  categories: Category[];
  top: TopFile[];
  hogs: SpaceHog[];
  topFolders: TopFolder[];
  looseBytes: number;
}

export interface TreeItem {
  t: 'd' | 'f';
  n: string;
  p: string;
  s: number;
  f?: number;
  m?: number;
  c: number;
}

export interface DirectoryData {
  path: string;
  name: string;
  size: number;
  files: number;
  other: { s: number; c: number };
  items: TreeItem[];
  isRoot: boolean;
  cat: number[];
}

export interface DuplicateFile {
  p: string;
  m: number;
}

export interface DuplicateGroup {
  size: number;
  wasted: number;
  files: DuplicateFile[];
}

export interface DuplicateStatus {
  state: 'idle' | 'running' | 'done' | 'cancelled' | 'error';
  phase?: string;
  total?: number;
  done?: number;
  groups: DuplicateGroup[];
  error?: string | null;
}

export interface DeletionResult {
  p: string;
  ok?: boolean;
  gone?: boolean;
  partial?: boolean;
  freed?: number;
  effective?: 'trash' | 'permanent';
  error?: string;
}

export interface DeleteResponse {
  results: DeletionResult[];
  disk?: DiskStats;
  diskBefore?: DiskStats;
}

export interface SelectedItem {
  p: string;
  s: number;
  n: string;
  kind: 'file' | 'dir';
  fp?: boolean;
  hog?: boolean;
}
