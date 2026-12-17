import SiteNav from '@/components/SiteNav';
import SiteFooter from '@/components/SiteFooter';
import './site.css';

// Shared shell for every page that isn't the home page. New pages: add a folder in app/(site)/.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site">
      <SiteNav />
      <main className="smain">{children}</main>
      <SiteFooter />
    </div>
  );
}
