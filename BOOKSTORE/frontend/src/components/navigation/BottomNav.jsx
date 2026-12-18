import { Link, useLocation, useMatch } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Home, Store, BookOpen, Tag } from 'lucide-react';

const BOTTOM_LINKS = [
  {
    label: 'Home',
    to: '/',
    icon: Home,
    isActive: (pathname) => pathname === '/',
  },
  {
    label: 'Marketplace',
    to: '/books',
    icon: Store,
    isActive: (pathname, search) =>
      pathname === '/books' &&
      !search.includes('format=digital') &&
      !search.includes('discounted=true'),
  },
  {
    label: 'Digital Books',
    to: '/books?format=digital',
    icon: BookOpen,
    isActive: (pathname, search) => pathname === '/books' && search.includes('format=digital'),
  },
  {
    label: 'Deals',
    to: '/books?discounted=true',
    icon: Tag,
    isActive: (pathname, search) => pathname === '/books' && search.includes('discounted=true'),
  },
];

/**
 * Floating glassmorphic pill bottom dock with Motion spring entrance,
 * sliding active indicator (`layoutId`), and tactile tap micro-interactions.
 */
export function BottomNav() {
  const { pathname, search } = useLocation();
  const isBookDetails = Boolean(useMatch('/books/:idOrSlug'));
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.nav
      aria-label="Primary store navigation"
      initial={prefersReducedMotion ? false : { y: 28, opacity: 0, scale: 0.96 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 340, damping: 28 }}
      className={`${
        isBookDetails ? 'hidden lg:flex' : 'flex'
      } fixed bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1rem)] items-center gap-1 sm:gap-1.5 rounded-full border border-border/90 bg-surface/90 p-1.5 shadow-[0_12px_32px_-8px_rgba(30,36,51,0.22)] ring-1 ring-white/60 backdrop-blur-xl`}
    >
      {BOTTOM_LINKS.map((item) => {
        const Icon = item.icon;
        const active = item.isActive(pathname, search);

        return (
          <Link key={item.to} to={item.to} className="relative rounded-full focus:outline-none">
            <motion.div
              whileHover={prefersReducedMotion ? undefined : { y: -1 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 450, damping: 25 }}
              className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 sm:px-4 py-2 text-[11px] sm:text-sm font-semibold transition-colors ${
                active ? 'text-white' : 'text-slate-muted hover:text-slate'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="bottom-nav-active-pill"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 32 }
                  }
                  className="absolute inset-0 rounded-full bg-violet shadow-sm"
                />
              )}

              <motion.span
                animate={
                  active && !prefersReducedMotion ? { scale: [1, 1.16, 1] } : { scale: 1 }
                }
                transition={{ duration: 0.3 }}
                className="relative z-10 flex items-center"
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              </motion.span>

              <span className="relative z-10">{item.label}</span>
            </motion.div>
          </Link>
        );
      })}
    </motion.nav>
  );
}
