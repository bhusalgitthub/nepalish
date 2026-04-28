import React, { useEffect } from 'react';
import { motion, useScroll, useTransform, useSpring, useMotionValue } from 'motion/react';
import { Mail } from 'lucide-react';
import jatrasCardImage from '../assets/images/home/jatras-card.jpg';
import { cn } from '@/lib/utils';
import { getPageHref, navigateToPage } from '../lib/site';

export const HomePage = () => {
  const { scrollY } = useScroll();
  const rawY = useTransform(scrollY, [0, 500], [0, -40]);
  const bounceY = useSpring(rawY, { stiffness: 400, damping: 15 });

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const eyeX = useSpring(useTransform(mouseX, [0, typeof window !== 'undefined' ? window.innerWidth : 1000], [-3, 3]), { stiffness: 500, damping: 30 });
  const eyeY = useSpring(useTransform(mouseY, [0, typeof window !== 'undefined' ? window.innerHeight : 1000], [-2, 2]), { stiffness: 500, damping: 30 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY]);

  const games = [
    {
      id: 'simulator',
      name: 'Development Simulator',
      img: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?q=80&w=2071&auto=format&fit=crop',
    },
    {
      id: 'wealth',
      name: 'Ko Dhani?',
      img: 'https://images.unsplash.com/photo-1580519542036-c47de6196ba5?q=80&w=2071&auto=format&fit=crop',
    },
    {
      id: 'settle',
      name: 'Kun Ho Ta?',
      img: 'https://images.unsplash.com/photo-1619120238346-978e07731e77?q=80&w=2070&auto=format&fit=crop',
    },
    {
      id: 'jatras',
      name: 'Jatras',
      img: jatrasCardImage,
    },
    {
      id: 'wonders',
      name: 'Street View Nepal',
      img: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?q=80&w=2094&auto=format&fit=crop',
    },
    {
      id: 'debate',
      name: 'The Great Debate',
      img: 'https://images.unsplash.com/photo-1541873676947-9c87b89e2621?q=80&w=2070&auto=format&fit=crop',
    },
  ] as const;

  const handleNavigate = (id: (typeof games)[number]['id']) => {
    navigateToPage(id === 'simulator' ? 'simulator' : id);
  };

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white pb-24 relative overflow-x-hidden">
      <div className="absolute top-4 right-4 hidden md:flex items-center gap-2 z-50">
        <a
          href="https://instagram.com/bhusal.sh/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 bg-white border border-[#b5b5b5] rounded-xl px-4 py-2 cursor-pointer hover:bg-[#fffdf3] hover:scale-[1.03] transition-all group shadow-sm active:scale-95 no-underline text-black"
        >
          <Mail size={18} className="text-black" />
          <span className="text-[17px] font-roboto-light">Suggestions</span>
        </a>
      </div>

      <header className="w-full pt-[64px] pb-16 px-6 flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center"
        >
          <div className="flex flex-wrap items-center justify-center gap-0 select-none text-center">
            <h1 className="text-7xl sm:text-8xl md:text-[130px] font-flavina tracking-normal text-black flex items-end justify-center select-none lowercase leading-none">
              <span>nepal</span>
              <div className="flex flex-col items-center px-1 md:px-2">
                <motion.div
                  initial={{ y: -20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    type: 'spring',
                    stiffness: 300,
                    damping: 10,
                    restDelta: 0.001,
                  }}
                  whileHover={{
                    y: -30,
                    transition: { type: 'spring', stiffness: 400, damping: 10 },
                  }}
                  style={{ y: bounceY }}
                  className="relative cursor-pointer"
                >
                  <div className="absolute -top-3 md:-top-7 left-1/2 -translate-x-1/2 z-10 w-8 md:w-16 h-4 md:h-8 overflow-hidden">
                    <div className="w-full h-full bg-[#8b0000] relative rounded-t-sm" style={{ clipPath: 'polygon(0% 100%, 10% 0%, 90% 10%, 100% 100%)' }}>
                      <div className="absolute inset-0 opacity-40 bg-[repeating-linear-gradient(45deg,#fff,#fff_2px,transparent_2px,transparent_4px)]" />
                      <div className="absolute inset-0 opacity-20 bg-[repeating-linear-gradient(-45deg,#000,#000_1px,transparent_1px,transparent_3px)]" />
                    </div>
                  </div>

                  <div className="w-8 h-8 md:w-16 md:h-16 bg-white rounded-full border-[3px] md:border-[6px] border-black flex items-center justify-center relative mb-1 md:mb-3 shadow-sm">
                    <div className="flex gap-1.5 md:gap-2.5 -translate-y-1">
                      <motion.div style={{ x: eyeX, y: eyeY }} className="w-1.5 md:w-2.5 h-1.5 md:h-2.5 bg-black rounded-full" />
                      <motion.div style={{ x: eyeX, y: eyeY }} className="w-1.5 md:w-2.5 h-1.5 md:h-2.5 bg-black rounded-full" />
                    </div>
                    <div className="absolute w-4 h-1 md:w-7 md:h-3 border-b-[3px] md:border-b-[4px] border-black rounded-full translate-y-1.5 md:translate-y-2" />
                  </div>
                </motion.div>
                <div className="w-4 md:w-7 h-10 md:h-[68px] bg-black rounded-full" />
              </div>
              <span>sh</span>
            </h1>
          </div>
          <p className="mt-4 text-[20px] md:text-[24px] font-roboto-light text-black opacity-80">simulators and stuff by bhusal</p>
        </motion.div>
      </header>

      <main className="w-full px-4 md:px-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 md:gap-8">
          {games.map((game, idx) => (
            <motion.a
              key={game.id}
              href={getPageHref(game.id)}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.05 }}
              whileHover={{ scale: 1.023 }}
              whileTap={{ scale: 1.011 }}
              onClick={(event) => {
                event.preventDefault();
                handleNavigate(game.id);
              }}
              className={cn(
                'group relative bg-[#e7e7e7] rounded-[15px] overflow-hidden cursor-pointer transition-all aspect-[285/107] flex items-center justify-center hover:shadow-[3px_6px_6px_0_rgba(0,0,0,0.11)]',
              )}
            >
              <div className="absolute inset-0">
                <img
                  src={game.img}
                  alt={game.name}
                  className="w-full h-full object-cover transition-all duration-500 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                <div className={cn(
                  'absolute inset-0 transition-colors duration-500',
                  game.id === 'jatras' ? 'bg-black/40' : 'bg-black/15 group-hover:bg-transparent',
                )} />
              </div>

              <div className="relative z-10 flex flex-col items-center justify-center p-4 text-center pointer-events-none">
                <h3 className={cn(
                  'text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] tracking-tight text-5xl md:text-7xl',
                  game.id === 'jatras' ? 'font-flavina' : 'font-sans font-semibold',
                )}>
                  {game.name}
                </h3>
              </div>
            </motion.a>
          ))}
        </div>
      </main>

      <footer className="max-w-4xl mx-auto mt-24 px-6 flex flex-col items-center text-center">
        <div className="bg-white p-6 space-y-4 w-full">
          <p className="text-[21px] font-roboto-light leading-relaxed">
            hi this is Bhusal. This is where I make stuff on the web. Obligatory links:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
            <a href="mailto:contact@nepalish.com" className="flex items-center justify-center gap-3 border border-[#b5b5b5] rounded-xl px-4 py-3 hover:bg-[#fffdf3] hover:scale-[1.03] transition-all cursor-pointer shadow-sm active:scale-95 no-underline text-black">
              <Mail size={20} className="text-black" />
              <span className="text-[20px] font-roboto-light">Mail</span>
            </a>
            <a href="https://www.instagram.com/bhusal.sh/" target="_blank" rel="noreferrer" className="flex items-center justify-center gap-3 border border-[#b5b5b5] rounded-xl px-4 py-3 hover:bg-[#fff5f5] hover:scale-[1.03] transition-all cursor-pointer no-underline text-black shadow-sm active:scale-95">
              <div className="w-5 h-5 flex items-center justify-center bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 rounded-md">
                <div className="w-3 h-3 border-2 border-white rounded-sm relative after:content-[''] after:absolute after:top-0.5 after:right-0.5 after:w-0.5 after:h-0.5 after:bg-white after:rounded-full" />
              </div>
              <span className="text-[20px] font-roboto-light">Instagram</span>
            </a>
          </div>

          <div className="mt-8 space-y-2 opacity-100">
            <div className="text-[16px] font-roboto-light text-black/50">Contact - <a href="mailto:contact@nepalish.com" className="text-black no-underline hover:underline">contact@nepalish.com</a></div>
            <a href="#" className="inline-block text-[16px] font-roboto-light text-black/50 no-underline mt-2 hover:text-black transition-colors">Privacy policy</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
