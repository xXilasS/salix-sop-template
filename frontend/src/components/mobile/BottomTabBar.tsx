import React from 'react';
import { motion } from 'framer-motion';
import { themeClasses } from '../../utils/themeClasses';

interface TabItem {
  id: string;
  label: string;
  icon: string;
  badge?: number;
  onClick: () => void;
}

interface BottomTabBarProps {
  activeTab: string;
  tabs: TabItem[];
}

const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, tabs }) => {
  return (
    <nav className={`fixed bottom-0 left-0 right-0 ${themeClasses.bg.primary} backdrop-blur-sm border-t ${themeClasses.border.light} z-50 sm:hidden mobile-safe-area mobile-bottom-bar-compact`}>
      <div className="flex justify-around items-center py-1 xs:py-2 px-0.5 xs:px-1">
        {tabs.map((tab) => (
          <motion.button
            key={tab.id}
            whileTap={{ scale: 0.95 }}
            onClick={tab.onClick}
            className={`flex flex-col items-center justify-center p-1 xs:p-2 rounded-lg transition-all duration-200 min-w-0 flex-1 mobile-touch-target ${
              activeTab === tab.id
                ? `${themeClasses.text.teal} bg-teal-light font-medium`
                : `${themeClasses.text.secondary} hover:${themeClasses.text.primary} hover:bg-teal-light`
            }`}
          >
            <div className="relative">
              <i className={`${tab.icon} text-lg xs:text-xl mb-0.5 xs:mb-1`}></i>
              {tab.badge && tab.badge > 0 && (
                <span className={`absolute -top-0.5 xs:-top-1 -right-0.5 xs:-right-1 ${themeClasses.badge.error} text-xs rounded-full h-4 w-4 xs:h-5 xs:w-5 flex items-center justify-center font-medium`}>
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              )}
            </div>
            <span className={`text-xs font-medium mobile-text-ellipsis max-w-full mobile-text-responsive ${
              activeTab === tab.id ? themeClasses.text.teal : themeClasses.text.secondary
            }`}>
              {tab.label}
            </span>
          </motion.button>
        ))}
      </div>
    </nav>
  );
};

export default BottomTabBar;
