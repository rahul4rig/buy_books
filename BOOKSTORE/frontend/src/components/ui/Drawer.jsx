import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

export function Drawer({ open, onClose, title, children, side = 'right' }) {
  const isRight = side === 'right';
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/45 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: isRight ? '100%' : '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: isRight ? '100%' : '-100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            className={`relative z-10 flex h-full w-full max-w-md flex-col border-l border-zinc-200 bg-white shadow-xl ${
              isRight ? 'ml-auto' : 'mr-auto'
            }`}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
              <h3 className="text-base font-semibold text-zinc-950">{title}</h3>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
