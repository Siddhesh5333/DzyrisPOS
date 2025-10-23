import React, { useEffect, useRef } from "react";
import { Fireworks } from "fireworks-js";

const FireworksBackground = () => {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Slower, elegant Diwali-style fireworks
    const options = {
      autoresize: true,
      opacity: 0.7,
      acceleration: 1.02,
      friction: 0.97,
      gravity: 1.5,
      particles: 50,
      trace: 2,
      explosion: 4,
      hue: { min: 35, max: 55 }, // golden/orange tone
      delay: { min: 1000, max: 3000 }, // less frequent
      rocketsPoint: {
        min: 20,
        max: 80, // random horizontal positions
      },
      brightness: { min: 50, max: 80 },
      decay: { min: 0.015, max: 0.03 },
      sound: { enabled: false },
    };

    const fireworks = new Fireworks(container, options);

    fireworks.start();

    return () => fireworks.stop();
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 0,
        pointerEvents: "none",
        background: "transparent",
      }}
    />
  );
};

export default FireworksBackground;
