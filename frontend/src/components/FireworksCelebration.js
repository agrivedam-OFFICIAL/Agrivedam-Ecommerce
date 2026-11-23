"use client";

import React, { useEffect, useRef } from 'react';

export default function FireworksCelebration({ active, onComplete }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const colors = [
      '#FFD700', // Gold
      '#01422e', // Forest Green
      '#10B981', // Emerald
      '#F59E0B', // Amber
      '#EF4444', // Red / Patakha
      '#EC4899', // Pink
      '#3B82F6', // Royal Blue
      '#FFFFFF'  // White glitter
    ];

    const particles = [];
    const rockets = [];

    class Rocket {
      constructor(targetX, targetY) {
        this.x = width * 0.2 + Math.random() * width * 0.6;
        this.y = height + 10;
        this.targetX = targetX;
        this.targetY = targetY;
        const angle = Math.atan2(targetY - this.y, targetX - this.x);
        const speed = 12 + Math.random() * 5;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.color = colors[Math.floor(Math.random() * colors.length)];
        this.trail = [];
      }

      update() {
        this.trail.push({ x: this.x, y: this.y, alpha: 1 });
        if (this.trail.length > 5) this.trail.shift();
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.05; // slight gravity

        // Check if reached apex or target
        if (this.vy >= 0 || this.y <= this.targetY) {
          explode(this.x, this.y, this.color);
          return false;
        }
        return true;
      }

      draw() {
        // Draw trail
        for (let i = 0; i < this.trail.length; i++) {
          const pt = this.trail[i];
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 215, 0, ${i / this.trail.length})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      }
    }

    class Particle {
      constructor(x, y, color) {
        this.x = x;
        this.y = y;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 8 + 2;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.friction = 0.95;
        this.gravity = 0.18;
        this.color = color;
        this.alpha = 1;
        this.decay = Math.random() * 0.02 + 0.015;
        this.size = Math.random() * 3 + 1.5;
        this.sparkle = Math.random() > 0.5;
      }

      update() {
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
        return this.alpha > 0;
      }

      draw() {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.sparkle && Math.random() > 0.4 ? '#FFFFFF' : this.color;
        ctx.shadowBlur = 6;
        ctx.shadowColor = this.color;
        ctx.fill();
        ctx.restore();
      }
    }

    function explode(x, y, baseColor) {
      const count = 60 + Math.floor(Math.random() * 30);
      for (let i = 0; i < count; i++) {
        const pColor = Math.random() > 0.3 ? baseColor : colors[Math.floor(Math.random() * colors.length)];
        particles.push(new Particle(x, y, pColor));
      }
    }

    // Launch initial bursts
    let rocketLaunchCount = 0;
    const maxRockets = 7;

    const launchInterval = setInterval(() => {
      if (rocketLaunchCount < maxRockets) {
        const tx = width * 0.2 + Math.random() * width * 0.6;
        const ty = height * 0.15 + Math.random() * height * 0.35;
        rockets.push(new Rocket(tx, ty));
        rocketLaunchCount++;
      } else {
        clearInterval(launchInterval);
      }
    }, 280);

    // Initial direct pop burst
    explode(width * 0.5, height * 0.3, '#FFD700');
    explode(width * 0.35, height * 0.25, '#10B981');
    explode(width * 0.65, height * 0.25, '#EF4444');

    const startTime = Date.now();
    const duration = 4000; // 4 seconds of celebration

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // Update & draw rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        if (!rockets[i].update()) {
          rockets.splice(i, 1);
        } else {
          rockets[i].draw();
        }
      }

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        if (!particles[i].update()) {
          particles.splice(i, 1);
        } else {
          particles[i].draw();
        }
      }

      if (Date.now() - startTime < duration || particles.length > 0 || rockets.length > 0) {
        animationId = requestAnimationFrame(animate);
      } else {
        if (onComplete) onComplete();
      }
    };

    animationId = requestAnimationFrame(animate);

    return () => {
      clearInterval(launchInterval);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
    };
  }, [active, onComplete]);

  if (!active) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 flex items-start justify-center pt-24 animate-in fade-in duration-300">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
      
      {/* Celebration Pop Banner */}
      <div className="relative z-10 px-6 py-3.5 bg-[#01422e]/95 text-agri-gold border-2 border-agri-gold rounded-2xl shadow-2xl backdrop-blur-md flex items-center gap-3 animate-bounce">
        <span className="text-2xl animate-spin">✨</span>
        <div className="text-center">
          <p className="text-xs font-black tracking-widest uppercase text-emerald-300">
            Congratulations Patron!
          </p>
          <p className="font-serif font-bold text-sm sm:text-base text-white">
            🎉 FREE EXPRESS DELIVERY UNLOCKED! 🚚💨
          </p>
        </div>
        <span className="text-2xl animate-spin">🎆</span>
      </div>
    </div>
  );
}
