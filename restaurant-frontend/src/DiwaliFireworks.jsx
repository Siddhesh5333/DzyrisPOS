// src/Components/DiwaliFireworks.jsx
import React, { useEffect, useRef } from "react";

const DiwaliFireworks = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", resize);

    // -------- FIREWORK PARTICLE --------
    class Particle {
      constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.radius = Math.random() * 2 + 1;
        this.color = color;
        this.angle = Math.random() * 2 * Math.PI;
        this.speed = Math.random() * 4 + 1;
        this.life = 100;
      }
      update() {
        this.x += Math.cos(this.angle) * this.speed;
        this.y += Math.sin(this.angle) * this.speed;
        this.life--;
        this.radius *= 0.96;
      }
      draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, 2 * Math.PI);
        ctx.fillStyle = this.color;
        ctx.fill();
      }
    }

    // -------- TEXT EFFECT --------
    class TextEffect {
      constructor(x, y, text) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.life = 250; // longer visible
      }
      draw(ctx) {
        ctx.save();
        ctx.font = "bold 36px 'Poppins'";
        ctx.textAlign = "center";
        ctx.fillStyle = `rgba(255, 215, 0, ${this.life / 300})`;
        ctx.shadowColor = "#ffbb3c";
        ctx.shadowBlur = 25;
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
        this.life--;
      }
    }

    // -------- DIYA EFFECT --------
    class FloatingDiya {
      constructor(x, y) {
        this.x = x;
        this.y = y;
        this.flicker = Math.random() * Math.PI * 2;
        this.life = 300;
      }
      draw(ctx) {
        const opacity = this.life / 300;
        const flickerSize = 25 + Math.sin(Date.now() / 300 + this.flicker) * 2;

        ctx.save();
        ctx.globalAlpha = opacity;

        const gradient = ctx.createRadialGradient(
          this.x,
          this.y - 10,
          5,
          this.x,
          this.y - 10,
          60
        );
        gradient.addColorStop(0, "rgba(255, 204, 0, 0.6)");
        gradient.addColorStop(1, "rgba(255, 231, 122, 0)");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y - 10, 60, 0, 2 * Math.PI);
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(this.x, this.y, 25, 10, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#ff9933";
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 10);
        ctx.quadraticCurveTo(
          this.x,
          this.y - flickerSize,
          this.x,
          this.y - 30
        );
        ctx.strokeStyle = "#ffcc00";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#ffcc00";
        ctx.shadowBlur = 12;
        ctx.stroke();

        ctx.restore();
        ctx.shadowBlur = 0;
        this.life--;
      }
    }

    const particles = [];
    const texts = [];
    const diyas = [];

    const createFirework = (x, y) => {
      const colors = ["#FFD700", "#FFA500", "#FFF8DC", "#FFDF00"];
      for (let i = 0; i < 70; i++) {
        particles.push(
          new Particle(x, y, colors[Math.floor(Math.random() * colors.length)])
        );
      }
    };

    const createText = () => {
      texts.push(
        new TextEffect(
          Math.random() * width,
          Math.random() * height * 0.7,
          "✨ Happy Diwali ✨"
        )
      );
    };

    const createDiya = () => {
      diyas.push(
        new FloatingDiya(
          Math.random() * width * 0.9 + 40,
          Math.random() * height * 0.8 + 50
        )
      );
    };

    const animate = () => {
      ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
      ctx.fillRect(0, 0, width, height);

      particles.forEach((p, i) => {
        p.update();
        p.draw(ctx);
        if (p.life <= 0 || p.radius <= 0.1) particles.splice(i, 1);
      });

      diyas.forEach((d, i) => {
        d.draw(ctx);
        if (d.life <= 0) diyas.splice(i, 1);
      });

      texts.forEach((t, i) => {
        t.draw(ctx);
        if (t.life <= 0) texts.splice(i, 1);
      });

      requestAnimationFrame(animate);
    };
    animate();

    // Slower + more spaced events
    const interval = setInterval(() => {
      createFirework(Math.random() * width, Math.random() * height * 0.7);
      if (Math.random() > 0.75) createText(); // less frequent text
      if (Math.random() > 0.8) createDiya();  // less frequent diyas
    }, 1500);

    return () => {
      clearInterval(interval);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        zIndex: -1,
        pointerEvents: "none",
        backgroundColor: "black",
      }}
    />
  );
};

export default DiwaliFireworks;
