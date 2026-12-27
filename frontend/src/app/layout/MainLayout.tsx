import Header from './Header';
import Footer from './Footer';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-shell">
      <Header />
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</main>
      <Footer />
    </div>
  );
}
