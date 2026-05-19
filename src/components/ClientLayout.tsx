'use client';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import Sidebar from './Sidebar';
import { ThemeProvider } from './ThemeProvider';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLogin = pathname === '/login';
  const [collapsed, setCollapsed] = useState(false);

  if (isLogin) return <ThemeProvider>{children}</ThemeProvider>;

  return (
    <ThemeProvider>
      <div className="flex min-h-screen">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
        <main
          className="flex-1 min-h-screen overflow-x-hidden"
          style={{ marginLeft: collapsed ? 64 : 240, transition: 'margin-left 0.25s cubic-bezier(0.16,1,0.3,1)' }}
        >
          <div className="p-6">{children}</div>
        </main>
      </div>
    </ThemeProvider>
  );
}
