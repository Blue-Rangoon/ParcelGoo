import React, { useMemo } from 'react';
import { SeasonalEffects, effects, type ScheduleRule } from 'react-season-fx';
import { useTheme } from '../context/ThemeContext';

interface SeasonalBackdropProps {
  zIndex?: number;
}

export const SeasonalBackdrop: React.FC<SeasonalBackdropProps> = ({ zIndex = 10 }) => {
  const { theme } = useTheme();

  const schedule = useMemo<ScheduleRule[]>(() => {
    const colors =
      theme === 'dark'
        ? {
            snow: ['#F8FAFC', '#DBEAFE', '#BFDBFE'],
            petals: ['#FDA4AF', '#F9A8D4', '#FBCFE8'],
            fireflies: ['#FDE68A', '#D9F99D', '#FEF08A'],
            leaves: ['#FDBA74', '#FCD34D', '#FCA5A5'],
          }
        : {
            snow: ['#64748B', '#94A3B8', '#CBD5E1'],
            petals: ['#DB2777', '#E11D48', '#C026D3'],
            fireflies: ['#B45309', '#65A30D', '#CA8A04'],
            leaves: ['#C2410C', '#A16207', '#B91C1C'],
          };

    return [
      {
        effect: effects.petals({ colors: colors.petals, size: [3, 7] }),
        from: '03-01',
        to: '05-31',
      },
      {
        effect: effects.fireflies({ colors: colors.fireflies, size: [2, 5] }),
        from: '06-01',
        to: '08-31',
      },
      {
        effect: effects.leaves({ colors: colors.leaves, size: [4, 8] }),
        from: '09-01',
        to: '11-30',
      },
      {
        effect: effects.snow({ colors: colors.snow, size: [2, 5] }),
        from: '12-01',
        to: '02-29',
      },
    ];
  }, [theme]);

  return (
    <SeasonalEffects
      schedule={schedule}
      fullScreen
      count={40}
      speed={1.5}
      size={1.05}
      wind={0.15}
      opacity={0.95}
      zIndex={zIndex}
    />
  );
};
