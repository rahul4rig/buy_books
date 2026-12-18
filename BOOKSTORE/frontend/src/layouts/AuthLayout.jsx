import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/navigation/Navbar.jsx';
import { CartDrawer } from '../features/cart/CartDrawer.jsx';

export function AuthLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-ivory text-slate">
      <Navbar />
      <main className="flex-1 flex items-center justify-center">
        <div className="w-full">
          <Outlet />
        </div>
      </main>
      <CartDrawer />
    </div>
  );
}
