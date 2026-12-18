import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { ToastProvider } from '../context/ToastContext.jsx';
import { AuthProvider, useAuth } from '../context/AuthContext.jsx';
import { CartProvider } from '../context/CartContext.jsx';
import { StoreSettingsProvider } from '../context/StoreSettingsContext.jsx';
import { MainLayout } from '../layouts/MainLayout.jsx';
import { AuthLayout } from '../layouts/AuthLayout.jsx';

const HomePage = lazy(() =>
  import('../features/home/HomePage.jsx').then((m) => ({ default: m.HomePage }))
);
const MarketplacePage = lazy(() =>
  import('../features/books/MarketplacePage.jsx').then((m) => ({ default: m.MarketplacePage }))
);
const BookDetailsPage = lazy(() =>
  import('../features/books/BookDetailsPage.jsx').then((m) => ({ default: m.BookDetailsPage }))
);
const CartPage = lazy(() =>
  import('../features/cart/CartPage.jsx').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('../features/checkout/CheckoutPage.jsx').then((m) => ({ default: m.CheckoutPage }))
);
const LoginPage = lazy(() =>
  import('../features/account/LoginPage.jsx').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('../features/account/RegisterPage.jsx').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('../features/account/ForgotPasswordPage.jsx').then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const AccountLayout = lazy(() =>
  import('../features/account/AccountLayout.jsx').then((m) => ({ default: m.AccountLayout }))
);
const ProfilePage = lazy(() =>
  import('../features/account/ProfilePage.jsx').then((m) => ({ default: m.ProfilePage }))
);
const AddressesPage = lazy(() =>
  import('../features/account/AddressesPage.jsx').then((m) => ({ default: m.AddressesPage }))
);
const OrdersPage = lazy(() =>
  import('../features/account/OrdersPage.jsx').then((m) => ({ default: m.OrdersPage }))
);
const OrderDetailsPage = lazy(() =>
  import('../features/account/OrderDetailsPage.jsx').then((m) => ({ default: m.OrderDetailsPage }))
);
const WishlistPage = lazy(() =>
  import('../features/account/WishlistPage.jsx').then((m) => ({ default: m.WishlistPage }))
);
const DigitalLibraryPage = lazy(() =>
  import('../features/account/DigitalLibraryPage.jsx').then((m) => ({
    default: m.DigitalLibraryPage,
  }))
);

// Admin Portal (Role-Based Access)
const AdminLayout = lazy(() =>
  import('../features/admin/AdminLayout.jsx').then((m) => ({ default: m.AdminLayout }))
);
const AdminDashboardPage = lazy(() =>
  import('../features/admin/AdminDashboardPage.jsx').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminProductsPage = lazy(() =>
  import('../features/admin/AdminProductsPage.jsx').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('../features/admin/AdminCategoriesPage.jsx').then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminInventoryPage = lazy(() =>
  import('../features/admin/AdminInventoryPage.jsx').then((m) => ({
    default: m.AdminInventoryPage,
  }))
);
const AdminOrdersPage = lazy(() =>
  import('../features/admin/AdminOrdersPage.jsx').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminUsersPage = lazy(() =>
  import('../features/admin/AdminUsersPage.jsx').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminPaymentsPage = lazy(() =>
  import('../features/admin/AdminPaymentsPage.jsx').then((m) => ({ default: m.AdminPaymentsPage }))
);
const AdminDiscountsPage = lazy(() =>
  import('../features/admin/AdminDiscountsPage.jsx').then((m) => ({
    default: m.AdminDiscountsPage,
  }))
);
const AdminDigitalBooksPage = lazy(() =>
  import('../features/admin/AdminDigitalBooksPage.jsx').then((m) => ({
    default: m.AdminDigitalBooksPage,
  }))
);
const AdminReviewsPage = lazy(() =>
  import('../features/admin/AdminReviewsPage.jsx').then((m) => ({ default: m.AdminReviewsPage }))
);
const AdminAnalyticsPage = lazy(() =>
  import('../features/admin/AdminAnalyticsPage.jsx').then((m) => ({
    default: m.AdminAnalyticsPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('../features/admin/AdminSettingsPage.jsx').then((m) => ({ default: m.AdminSettingsPage }))
);

function RouteFallback() {
  return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="w-7 h-7 animate-spin text-violet" />
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <RouteFallback />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

function AdminRoute({ children }) {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return <RouteFallback />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ToastProvider>
          <StoreSettingsProvider>
            <AuthProvider>
              <CartProvider>
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route element={<AuthLayout />}>
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    </Route>
                    <Route element={<MainLayout />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/books" element={<MarketplacePage />} />
                      <Route path="/books/:idOrSlug" element={<BookDetailsPage />} />
                      <Route path="/cart" element={<CartPage />} />
                      <Route
                        path="/checkout"
                        element={
                          <ProtectedRoute>
                            <CheckoutPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/account"
                        element={
                          <ProtectedRoute>
                            <AccountLayout />
                          </ProtectedRoute>
                        }
                      >
                        <Route index element={<ProfilePage />} />
                        <Route path="orders" element={<OrdersPage />} />
                        <Route path="orders/:id" element={<OrderDetailsPage />} />
                        <Route path="library" element={<DigitalLibraryPage />} />
                        <Route path="wishlist" element={<WishlistPage />} />
                        <Route path="addresses" element={<AddressesPage />} />
                      </Route>
                    </Route>
                    <Route
                      path="/admin"
                      element={
                        <AdminRoute>
                          <AdminLayout />
                        </AdminRoute>
                      }
                    >
                      <Route index element={<AdminDashboardPage />} />
                      <Route path="products" element={<AdminProductsPage />} />
                      <Route path="categories" element={<AdminCategoriesPage />} />
                      <Route path="inventory" element={<AdminInventoryPage />} />
                      <Route path="orders" element={<AdminOrdersPage />} />
                      <Route path="users" element={<AdminUsersPage />} />
                      <Route path="payments" element={<AdminPaymentsPage />} />
                      <Route path="discounts" element={<AdminDiscountsPage />} />
                      <Route path="digital-books" element={<AdminDigitalBooksPage />} />
                      <Route path="reviews" element={<AdminReviewsPage />} />
                      <Route path="analytics" element={<AdminAnalyticsPage />} />
                      <Route path="settings" element={<AdminSettingsPage />} />
                    </Route>
                  </Routes>
                </Suspense>
              </CartProvider>
            </AuthProvider>
          </StoreSettingsProvider>
        </ToastProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
