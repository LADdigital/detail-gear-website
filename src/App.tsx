import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CartProvider } from './cart/CartContext';
import { AuthProvider } from './contexts/AuthContext';
import AppShell from './components/layout/AppShell';
import AdminLayout from './components/admin/AdminLayout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AdminRoute from './components/auth/AdminRoute';
import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import CategoryPage from './pages/CategoryPage';
import ProductPage from './pages/ProductPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import StoreInfoPage from './pages/StoreInfoPage';
import SearchPage from './pages/SearchPage';
import PoliciesPage from './pages/PoliciesPage';
import AccountPage from './pages/account/AccountPage';
import LoginPage from './pages/account/LoginPage';
import RegisterPage from './pages/account/RegisterPage';
import ConfirmEmailPage from './pages/account/ConfirmEmailPage';
import BusinessPage from './pages/account/BusinessPage';
import SetPasswordPage from './pages/account/SetPasswordPage';
import BusinessAccountPage from './pages/account/BusinessAccountPage';
import AdminPage from './pages/AdminPage';
import OrderCompletePage from './pages/OrderCompletePage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';
import BusinessApplicationSubmittedPage from './pages/BusinessApplicationSubmittedPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import ApplicationsPage from './pages/admin/ApplicationsPage';
import CustomersPage from './pages/admin/CustomersPage';
import SettingsPage from './pages/admin/SettingsPage';
import OrdersPage from './pages/admin/OrdersPage';
import DiscountsPage from './pages/admin/DiscountsPage';
import OrderHistoryPage from './pages/account/OrderHistoryPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import ScrollToTop from './components/ScrollToTop';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
        <ScrollToTop />
        <Routes>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route element={<AdminRoute><AdminLayout /></AdminRoute>}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/applications" element={<ApplicationsPage />} />
            <Route path="/admin/applications/:id" element={<ApplicationsPage />} />
            <Route path="/admin/customers" element={<CustomersPage />} />
            <Route path="/admin/customers/:id" element={<CustomersPage />} />
            <Route path="/admin/settings" element={<SettingsPage />} />
            <Route path="/admin/orders" element={<OrdersPage />} />
            <Route path="/admin/discounts" element={<DiscountsPage />} />
          </Route>
          <Route element={<AppShell />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/shop/:category" element={<CategoryPage />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/store-info" element={<StoreInfoPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/policies" element={<PoliciesPage />} />
            <Route path="/sign-up" element={<Navigate to="/account/register" replace />} />
            <Route path="/confirm-email" element={<ConfirmEmailPage />} />
            <Route
              path="/account"
              element={
                <ProtectedRoute>
                  <AccountPage />
                </ProtectedRoute>
              }
            />
            <Route path="/account/login" element={<LoginPage />} />
            <Route path="/account/register" element={<RegisterPage />} />
            <Route path="/account/business" element={<BusinessPage />} />
            <Route path="/account/set-password" element={<SetPasswordPage />} />
            <Route
              path="/account/business-account"
              element={
                <ProtectedRoute>
                  <BusinessAccountPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account/orders"
              element={
                <ProtectedRoute>
                  <OrderHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route path="/business-application-submitted" element={<BusinessApplicationSubmittedPage />} />
            <Route path="/admin-legacy" element={<AdminPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-confirmation" element={<OrderConfirmationPage />} />
            <Route path="/order/complete" element={<OrderCompletePage />} />
          </Route>
        </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
