import { motion } from 'motion/react';
import { NEPAL_PROVINCE_PATHS } from '../nepalMapData';

export const NepalMap = ({ 
  hdi, 
  onProvinceHover, 
  onProvinceClick,
  selectedProvince 
}: { 
  hdi: number, 
  onProvinceHover: (id: string | null) => void,
  onProvinceClick?: (id: string) => void,
  selectedProvince?: string | null
}) => {
  const mapBorderColor = "#000000";

  return (
    <svg viewBox="0 0 683.4537 345.6" className="w-full h-full transition-all duration-1000">
      {/* Background set to white */}
      <rect width="683.4537" height="345.6" fill="#ffffff" />
      
      {/* Layer 1: Bold Outer Border (Bottom Layer) */}
      <g>
        {NEPAL_PROVINCE_PATHS.map((p) => (
          <path
            key={`outer-${p.id}`}
            d={p.d}
            stroke={mapBorderColor}
            strokeWidth="2"
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
      </g>

      {/* Layer 2: Interactive Provinces with Thin Borders (Top Layer) */}
      <g>
        {NEPAL_PROVINCE_PATHS.map((p) => {
          // Heuristic for province-level variation
          const provinceOffsets: Record<string, number> = {
            'patch_3': 0.1,  // Bagmati (Higher)
            'patch_4': -0.05, // Madhesh
            'patch_5': 0.05,  // Gandaki
            'patch_6': -0.15, // Karnali (Lower)
            'patch_7': -0.1,  // Sudurpashchim
            'patch_8': 0.02,  // Koshi
            'patch_9': -0.02, // Lumbini
          };
          const provinceScore = Math.max(0.1, Math.min(0.95, hdi + (provinceOffsets[p.id] || 0)));
          
          // Color scale: Red (low) -> Yellow -> Green (high)
          const getHeatColor = (score: number) => {
            if (score > 0.75) return "#22c55e"; // Success Green
            if (score > 0.5) return "#eab308";  // Warning Yellow
            return "#ef4444";                    // Danger Red
          };

          const baseColor = getHeatColor(provinceScore);

          return (
            <motion.path
              key={p.id}
              d={p.d}
              stroke={mapBorderColor}
              strokeWidth={selectedProvince === p.id ? "3" : "1.5"}
              fill={selectedProvince === p.id ? "#3b82f6" : baseColor}
              whileHover={{ 
                fill: "#3b82f6", 
                strokeWidth: 3, 
                transition: { duration: 0.1 } 
              }}
              onMouseEnter={() => onProvinceHover(p.id)}
              onMouseLeave={() => onProvinceHover(null)}
              onClick={() => onProvinceClick?.(p.id)}
              className="cursor-pointer transition-all"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          );
        })}
      </g>
    </svg>
  );
};
