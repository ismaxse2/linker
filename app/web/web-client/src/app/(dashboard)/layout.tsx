import { AuthGuard } from '@/features/auth/session';
import { DashboardNavigation } from '@/shared/ui/dashboard-navigation';

type DashboardLayoutProps = {
  children: React.ReactNode;
};

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <AuthGuard>
      <div className="flex h-dvh flex-col overflow-hidden">
        <DashboardNavigation />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {children}
        </div>
      </div>
    </AuthGuard>
  );
}
