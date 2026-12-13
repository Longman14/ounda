'use client';

import { createContext, useContext, useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';

interface SidebarContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) throw new Error('Sidebar components must be nested inside SidebarProvider.');
  return context;
}

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <SidebarContext.Provider value={{ open, setOpen }}>
      <div className="sidebar-provider" data-slot="sidebar-provider" data-mobile-open={open}>
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

export function Sidebar({ children }: { children: ReactNode }) {
  const { open, setOpen } = useSidebar();
  return (
    <>
      {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <aside className="app-sidebar" data-slot="sidebar" aria-label="Dashboard navigation">{children}</aside>
    </>
  );
}

export function SidebarHeader({ children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className="sidebar-header" data-slot="sidebar-header" {...props}>{children}</div>;
}

export function SidebarContent({ children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className="sidebar-content" data-slot="sidebar-content" {...props}>{children}</div>;
}

export function SidebarGroup({ children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className="sidebar-group" data-slot="sidebar-group" {...props}>{children}</div>;
}

export function SidebarGroupLabel({ children }: { children: ReactNode }) {
  return <div className="sidebar-group-label" data-slot="sidebar-group-label">{children}</div>;
}

export function SidebarMenu({ children, ...props }: HTMLAttributes<HTMLUListElement>) {
  return <ul className="sidebar-menu" data-slot="sidebar-menu" {...props}>{children}</ul>;
}

export function SidebarMenuItem({ children, ...props }: HTMLAttributes<HTMLLIElement>) {
  return <li className="sidebar-menu-item" data-slot="sidebar-menu-item" {...props}>{children}</li>;
}

export function SidebarMenuButton({
  children,
  isActive = false,
  className = '',
  onClick,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { isActive?: boolean }) {
  const { setOpen } = useSidebar();
  return (
    <button
      className={`sidebar-menu-button${isActive ? ' is-active' : ''}${className ? ` ${className}` : ''}`}
      data-slot="sidebar-menu-button"
      data-active={isActive}
      aria-current={isActive ? 'page' : undefined}
      onClick={(event) => {
        onClick?.(event);
        setOpen(false);
      }}
      {...props}
    >
      {children}
    </button>
  );
}

export function SidebarFooter({ children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className="sidebar-footer" data-slot="sidebar-footer" {...props}>{children}</div>;
}

export function SidebarInset({ children, ...props }: HTMLAttributes<HTMLElement>) {
  return <main className="sidebar-inset" data-slot="sidebar-inset" {...props}>{children}</main>;
}

export function SidebarTrigger({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { setOpen } = useSidebar();
  return (
    <button
      type="button"
      className="sidebar-trigger"
      aria-label="Open navigation"
      onClick={() => setOpen(true)}
      {...props}
    >
      {children}
    </button>
  );
}
