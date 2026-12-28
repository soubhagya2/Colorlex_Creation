import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingBag, User } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import designLogo from '../assets/images/design.png';
import { DEFAULT_FALLBACK_IMAGE, handleImageError } from '../utils/imageOptimizer';

const NAV_ITEMS = [
  {
    to: '/',
    label: 'Home',
    icon: Home,
    match: (path) => path === '/',
  },
  {
    to: '/catalog',
    label: 'Catalog',
    icon: LayoutGrid,
    match: (path) => path === '/catalog' || path.startsWith('/product/'),
  },
  {
    to: '/custom-design',
    label: 'Custom',
    image: designLogo,
    featured: true,
    match: (path) => path === '/custom-design',
  },
  {
    to: '/cart',
    label: 'Cart',
    icon: ShoppingBag,
    isCart: true,
    match: (path) => path === '/cart' || path === '/checkout',
  },
  {
    to: '/account',
    label: 'Account',
    icon: User,
    isAccount: true,
    match: (path) => path === '/account' || path.startsWith('/proof/'),
  },
];

export default function MobileBottomNav() {
  const location = useLocation();
  const { cartItems } = useCart();
  const { user } = useAuth();

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartCountLabel = totalCartCount > 99 ? '99+' : totalCartCount;
  const cartAriaLabel = `Shopping cart, ${totalCartCount} item${totalCartCount !== 1 ? 's' : ''}`;

  const handleTabClick = (targetPath) => {
    if (location.pathname === targetPath) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800/90 bg-slate-950/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(2,6,23,0.75)] backdrop-blur-xl lg:hidden"
    >
      {/* Subtle top accent hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-purple-500/40 to-transparent"
      />

      <ul className="mx-auto grid h-[60px] max-w-lg grid-cols-5 items-stretch px-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, image, featured, isCart, isAccount, match }) => {
          const isActive = match(location.pathname);
          const ariaLabel = isCart
            ? cartAriaLabel
            : isAccount && user
              ? `My account: ${user.name}`
              : featured
                ? 'Custom Design Request'
                : label;

          if (featured) {
            return (
              <li key={to} className="flex">
                <Link
                  to={to}
                  onClick={() => handleTabClick(to)}
                  aria-label={ariaLabel}
                  aria-current={isActive ? 'page' : undefined}
                  className="group flex flex-1 flex-col items-center justify-end pb-1.5 text-center transition-transform active:scale-95"
                >
                  <span
                    className={`mb-1 flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl bg-slate-900 shadow-lg ring-4 transition-all duration-200 ${
                      isActive
                        ? 'scale-105 shadow-purple-500/50 ring-purple-500/40'
                        : 'shadow-purple-600/35 ring-slate-950 group-hover:scale-105'
                    }`}
                  >
                    <img
                      src={image}
                      alt=""
                      width={44}
                      height={44}
                      loading="eager"
                      decoding="async"
                      aria-hidden="true"
                      onError={(e) => handleImageError(e, DEFAULT_FALLBACK_IMAGE)}
                      className="h-full w-full scale-[1.05] object-cover"
                    />
                  </span>
                  <span
                    className={`max-w-full truncate px-0.5 text-[10px] leading-tight tracking-tight transition-colors ${
                      isActive ? 'font-bold text-purple-300' : 'font-semibold text-slate-300 group-hover:text-white'
                    }`}
                  >
                    {label}
                  </span>
                </Link>
              </li>
            );
          }

          return (
            <li key={to} className="flex">
              <Link
                to={to}
                onClick={() => handleTabClick(to)}
                aria-label={ariaLabel}
                aria-current={isActive ? 'page' : undefined}
                className="group relative flex flex-1 flex-col items-center justify-end gap-0.5 pb-1.5 pt-2 text-center transition-transform active:scale-95"
              >
                {/* Active top indicator bar */}
                <span
                  aria-hidden="true"
                  className={`absolute top-0 h-0.5 w-8 rounded-full bg-gradient-to-r from-purple-400 to-indigo-400 transition-all duration-200 ${
                    isActive ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
                  }`}
                />

                <span
                  className={`relative flex h-7 w-11 items-center justify-center rounded-full transition-colors duration-200 ${
                    isActive
                      ? 'bg-purple-500/15 text-purple-300'
                      : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 2} aria-hidden="true" />

                  {isCart && totalCartCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gradient-to-r from-purple-500 to-pink-500 px-1 text-[9px] font-extrabold leading-none text-white shadow-sm ring-2 ring-slate-950">
                      {cartCountLabel}
                    </span>
                  )}

                  {isAccount && user && (
                    <span
                      aria-hidden="true"
                      className="absolute right-2 top-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-slate-950"
                    />
                  )}
                </span>

                <span
                  className={`max-w-full truncate px-0.5 text-[10px] leading-tight tracking-tight transition-colors ${
                    isActive ? 'font-bold text-purple-300' : 'font-medium text-slate-400 group-hover:text-slate-200'
                  }`}
                >
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
