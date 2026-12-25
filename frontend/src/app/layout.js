import './globals.css';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import AuthModal from '../components/AuthModal';
import ToastNotification from '../components/ToastNotification';
import MobileBottomNav from '../components/MobileBottomNav';
import WhatsAppFloatingButton from '../components/WhatsAppFloatingButton';

export const metadata = {
  title: 'AGRIVEDAM | Pure Desi Ghee, Chakki Fresh Aata & Organic Masale',
  description: 'Pure Traditional Bilona A2 Gir Cow Ghee, MP Sharbati Stone-ground Chakki Aata & Organic sun-dried Indian Spices. Certified organic farm fresh purity.',
  icons: {
    icon: '/logo.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Merriweather:wght@400;500;600;700;900&family=Source+Sans+3:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script src="https://checkout.razorpay.com/v1/checkout.js" async></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (window.location.pathname.startsWith('/admin')) {
                  document.documentElement.classList.remove('dark');
                } else {
                  const t = localStorage.getItem('agrivedam_theme');
                  if (t === 'dark' || (!t && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col font-sans bg-[#fcfbf9] dark:bg-[#0b130f] text-gray-900 dark:text-gray-100 antialiased selection:bg-agri-gold selection:text-agri-green pb-20 md:pb-0 overflow-x-clip transition-colors duration-200">
        <AuthProvider>
          <CartProvider>
            {children}
            <MobileBottomNav />
            <WhatsAppFloatingButton />
            <AuthModal />
            <ToastNotification />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
