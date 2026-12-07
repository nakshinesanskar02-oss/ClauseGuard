import React from "react";
import { motion } from "framer-motion";

interface LogoProps {
  size?: number;
  showText?: boolean;
}

export const ClauseGuardLogo: React.FC<LogoProps> = ({
  size = 64,
  showText = true,
}) => {
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: "12px" }}>
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        {/* Outer Shield in Warm Rich Brown (No Black) */}
        <path
          d="M60 10L100 25V58C100 84 82 103 60 112C38 103 20 84 20 58V25L60 10Z"
          fill="#F4EDE1"
          stroke="#4E3629"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />

        {/* Inner Soft Border */}
        <path
          d="M60 17L93 29.5V57.5C93 79.5 78 96 60 104C42 96 27 79.5 27 57.5V29.5L60 17Z"
          fill="#FDFBF7"
          stroke="#5E713A"
          strokeWidth="2"
        />

        {/* Document Page in Pistachio & Cream */}
        <path
          d="M41 33H68L78 43V83C78 85.2 76.2 87 74 87H41C38.8 87 37 85.2 37 83V37C37 34.8 38.8 33 41 33Z"
          fill="#E6EEDB"
          stroke="#5E713A"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />

        {/* Folded Page Corner */}
        <path
          d="M68 33V43H78"
          fill="#F4EDE1"
          stroke="#5E713A"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Document Clause Lines */}
        <line x1="45" y1="51" x2="66" y2="51" stroke="#5E713A" strokeWidth="3" strokeLinecap="round" />
        <line x1="45" y1="60" x2="70" y2="60" stroke="#5E713A" strokeWidth="3" strokeLinecap="round" />
        <line x1="45" y1="69" x2="64" y2="69" stroke="#7A6254" strokeWidth="3" strokeLinecap="round" />
        <line x1="45" y1="78" x2="58" y2="78" stroke="#7A6254" strokeWidth="3" strokeLinecap="round" />

        {/* Animated Four-Point Star Sparkle Above Magnifying Glass */}
        <motion.g
          animate={{
            scale: [0.75, 1.45, 0.85, 1.45, 0.75],
            rotate: [0, 35, -25, 30, 0],
            x: [-3, 4, -2, 3, -3],
            y: [1, -6, 2, -5, 1],
          }}
          transition={{
            duration: 3.2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ originX: "48px", originY: "41px" }}
        >
          <path
            d="M48 34L49.8 39.2L55 41L49.8 42.8L48 48L46.2 42.8L41 41L46.2 39.2L48 34Z"
            fill="#3F4F22"
          />
        </motion.g>

        {/* Animated Moving Magnifying Glass */}
        <motion.g
          animate={{
            x: [-8, 10, -6, 9, -8],
            y: [-6, 8, 5, -5, -6],
            rotate: [-8, 9, -5, 7, -8],
          }}
          transition={{
            duration: 4.2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ originX: "62px", originY: "62px" }}
        >
          {/* Glass Lens */}
          <circle
            cx="60"
            cy="61"
            r="15"
            fill="#FDFBF7"
            fillOpacity="0.65"
            stroke="#4E3629"
            strokeWidth="4"
          />
          <circle
            cx="60"
            cy="61"
            r="11.5"
            stroke="#3F4F22"
            strokeWidth="2"
          />
          {/* Lens Shine */}
          <path
            d="M53 55C54.8 52.8 57.5 52 60 52"
            stroke="#3F4F22"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Handle in Warm Brown & Dark Olive */}
          <line
            x1="71"
            y1="72"
            x2="86"
            y2="87"
            stroke="#4E3629"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <line
            x1="73"
            y1="74"
            x2="84"
            y2="85"
            stroke="#3F4F22"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </motion.g>
      </motion.svg>

      {showText && (
        <div>
          <h1
            style={{
              fontSize: "1.75rem",
              fontWeight: 700,
              color: "#4E3629",
              letterSpacing: "0.4px",
              lineHeight: 1.1,
            }}
          >
            ClauseGuard
          </h1>
          <p
            style={{
              marginTop: "3px",
              fontSize: "0.88rem",
              color: "#3F4F22",
              fontWeight: 700,
              letterSpacing: "0.35px",
            }}
          >
            Contract &amp; Terms Risk Analyzer
          </p>
        </div>
      )}
    </div>
  );
};