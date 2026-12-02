import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useMapStore } from '../../store/useMapStore';

interface MobileFloorSwitcherProps {
  orientation?: 'vertical' | 'horizontal';
  className?: string;
}

export const MobileFloorSwitcher: React.FC<MobileFloorSwitcherProps> = ({
  orientation = 'vertical',
  className = '',
}) => {
  const { floors, selectedFloorId, setFloor } = useMapStore(
    useShallow((s) => ({
      floors: s.floors,
      selectedFloorId: s.selectedFloorId,
      setFloor: s.setFloor,
    }))
  );

  if (floors.length <= 1) return null;

  const formatShortFloor = (name?: string) =>
    (name || '')
      .replace(/^Floor\s+/i, '')
      .replace(/^Level\s+/i, '')
      .replace(/Ground.*/i, 'G')
      .replace(/Basement.*/i, 'B')
      .trim()
      .slice(0, 3);

  if (orientation === 'horizontal') {
    return (
      <div
        className={`flex md:hidden items-center pointer-events-auto bg-white/95 backdrop-blur-md px-1.5 py-1 rounded-2xl shadow-lg border border-gray-200/80 gap-1 max-w-full overflow-x-auto no-scrollbar animate-fadeIn ${className}`}
      >
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-1.5 select-none">
          Floor
        </span>
        {floors.map((floor) => {
          const isSelected = floor.id === selectedFloorId;
          const shortLabel = formatShortFloor(floor.name);
          return (
            <button
              key={floor.id}
              onClick={() => setFloor(floor.id)}
              title={`Floor ${floor.name}`}
              className={`min-w-8 h-7 px-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center flex-shrink-0 ${
                isSelected
                  ? 'bg-[#d9232e] text-white shadow-xs'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              {shortLabel || floor.name}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={`flex md:hidden flex-col pointer-events-auto bg-white/95 backdrop-blur-md p-1 rounded-2xl shadow-lg border border-gray-200/80 gap-1 max-h-[38vh] overflow-y-auto no-scrollbar animate-fadeIn ${className}`}
    >
      {floors.map((floor) => {
        const isSelected = floor.id === selectedFloorId;
        const shortLabel = formatShortFloor(floor.name);
        return (
          <button
            key={floor.id}
            onClick={() => setFloor(floor.id)}
            title={`Floor ${floor.name}`}
            className={`w-9 h-8 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center flex-shrink-0 ${
              isSelected
                ? 'bg-[#d9232e] text-white shadow-xs'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            {shortLabel || floor.name}
          </button>
        );
      })}
    </div>
  );
};
