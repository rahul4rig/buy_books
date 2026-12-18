import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ToastProvider } from '../context/ToastContext.jsx';
import { AdminAuthProvider, useAdminAuth } from '../context/AdminAuthContext.jsx';
import { AdminLayout } from '../layouts/AdminLayout.jsx';

import { LoginPage } from '../features/dashboard/LoginPage.jsx';
import { DashboardPage } from '../features/dashboard/DashboardPage.jsx';
import { ProductsPage } from '../features/products/ProductsPage.jsx';
import { CategoriesPage } from '../features/categories/CategoriesPage.jsx';
import { InventoryPage } from '../features/inventory/InventoryPage.jsx';
import { OrdersPage } from '../features/orders/OrdersPage.jsx';
import { CustomersPage } from '../features/customers/CustomersPage.jsx';
import { PaymentsPage } from '../features/payments/PaymentsPage.jsx';
import { DiscountsPage } from '../features/discounts/DiscountsPage.jsx';
import { DigitalBooksPage } from '../features/digitalBooks/DigitalBooksPage.jsx';
import { ReviewsPage } from '../features/reviews/ReviewsPage.jsx';
import { AnalyticsPage } from '../features/analytics/AnalyticsPage.jsx';
import { SettingsPage } from '../features/settings/SettingsPage.jsx';

function ProtectedAdminRoute({ children }) {
  const { isAuthenticated, loading } = useAdminAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ToastProvider>
          <AdminAuthProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                element={
                  <ProtectedAdminRoute>
                    <AdminLayout />
                  </ProtectedAdminRoute>
                }
              >
                <Route path="/" element={<DashboardPage />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/inventory" element={<InventoryPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/customers" element={<CustomersPage />} />
                <Route path="/payments" element={<PaymentsPage />} />
                <Route path="/discounts" element={<DiscountsPage />} />
                <Route path="/digital-books" element={<DigitalBooksPage />} />
                <Route path="/reviews" element={<ReviewsPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AdminAuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
