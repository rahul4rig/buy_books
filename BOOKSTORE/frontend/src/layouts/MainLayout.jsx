import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/navigation/Navbar.jsx';
import { BottomNav } from '../components/navigation/BottomNav.jsx';
import { Footer } from '../components/layout/Footer.jsx';
import { CartDrawer } from '../features/cart/CartDrawer.jsx';

export function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-ivory text-slate pb-20">
      <Navbar />
      <main className="flex-1 min-h-[calc(100dvh-4rem)]">
        <Outlet />
      </main>
      <Footer />
      <BottomNav />
      <CartDrawer />
    </div>
  );
}
