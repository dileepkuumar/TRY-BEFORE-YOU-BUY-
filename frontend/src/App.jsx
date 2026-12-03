import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import Search from './pages/Search.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import NearbyStores from './pages/NearbyStores.jsx';
import Reservation from './pages/Reservation.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Wishlist from './pages/Wishlist.jsx';
import StoreDashboard from './pages/StoreDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import ImageSearch from './pages/ImageSearch.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/search" element={<Search />} />
          <Route path="/image-search" element={<ImageSearch />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/product/:id/stores" element={<NearbyStores />} />

          <Route
            path="/reserve/:productId/:storeId"
            element={
              <ProtectedRoute roles={['customer', 'admin']}>
                <Reservation />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/wishlist"
            element={
              <ProtectedRoute>
                <Wishlist />
              </ProtectedRoute>
            }
          />
          <Route
            path="/store"
            element={
              <ProtectedRoute roles={['store_owner', 'admin']}>
                <StoreDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
