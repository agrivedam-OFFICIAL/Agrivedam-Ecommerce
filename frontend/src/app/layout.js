import './globals.css';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import AuthModal from '../components/AuthModal';
import ToastNotification from '../components/ToastNotification';
import MobileBottomNav from '../components/MobileBottomNav';

export const metadata = {
  title: 'AGRIVEDAM | Pure Desi Ghee, Chakki Fresh Aata & Organic Masale',
  description: 'Pure Traditional Bilona A2 Gir Cow Ghee, MP Sharbati Stone-ground Chakki Aata & Organic sun-dried Indian Spices. Certified organic farm fresh purity.',
  icons: {
    icon: '/logo.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col font-sans bg-[#fcfbf9] text-gray-900 antialiased selection:bg-agri-gold selection:text-agri-green pb-20 md:pb-0 overflow-x-clip">
        <AuthProvider>
          <CartProvider>
            {children}
            <MobileBottomNav />
            <AuthModal />
            <ToastNotification />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
