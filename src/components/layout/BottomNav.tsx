import { House, Images, Map as MapIcon, Plus, Settings } from 'lucide-react';
import { motion } from 'motion/react';
import type { Tab } from '../../types';

const tabs: Array<{ id: Tab; label: string; icon: typeof House }> = [
  { id: 'home', label: 'Trang chủ', icon: House },
  { id: 'map', label: 'Bản đồ', icon: MapIcon },
  { id: 'gallery', label: 'Bộ sưu tập', icon: Images },
  { id: 'settings', label: 'Cài đặt', icon: Settings },
];

interface BottomNavProps {
  activeTab: Tab;
  hidden?: boolean;
  onSelectTab: (tab: Tab) => void;
  onOpenAdd: () => void;
}

export function BottomNav({
  activeTab,
  hidden = false,
  onSelectTab,
  onOpenAdd,
}: BottomNavProps) {
  return (
    <nav
      className={`bottom-nav ${hidden ? 'keyboard-hidden' : ''}`}
      aria-label="Điều hướng chính"
      aria-hidden={hidden}
    >
      {tabs.slice(0, 2).map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            type="button"
            className={`nav-item ${active ? 'active' : ''}`}
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
          >
            {active && (
              <motion.div
                layoutId="liquid-indicator"
                className="liquid-indicator"
                transition={{ type: 'spring', stiffness: 360, damping: 25 }}
              />
            )}
            <Icon size={22} strokeWidth={active ? 2.4 : 1.8} />
            <span>{tab.label}</span>
          </button>
        );
      })}

      <button
        type="button"
        className="nav-add"
        onClick={onOpenAdd}
        aria-label="Thêm mới"
      >
        <motion.span whileTap={{ scale: 0.84, rotate: 90 }}>
          <Plus size={27} strokeWidth={2.4} />
        </motion.span>
      </button>

      {tabs.slice(2).map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            type="button"
            className={`nav-item ${active ? 'active' : ''}`}
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
          >
            {active && (
              <motion.div
                layoutId="liquid-indicator"
                className="liquid-indicator"
                transition={{ type: 'spring', stiffness: 360, damping: 25 }}
              />
            )}
            <Icon size={22} strokeWidth={active ? 2.4 : 1.8} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
