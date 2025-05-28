'use client';

import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';

export default function CTA() {
  const router = useRouter();

  return (
    <section className="py-24 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 relative">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="max-w-4xl mx-auto text-center"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight">
            Let&apos;s turn those &quot;one day I&apos;ll build it&quot; ideas into real products.
          </h2>
          <p className="text-xl text-slate-300 mb-8">
            Start today and make your ideas come to life.
          </p>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-4 px-8 rounded-lg text-lg transition-colors duration-200"
            onClick={() => router.push('/auth')}
          >
            Start Building – It&apos;s Free
          </motion.button>

          {/* Background Elements */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-1/2 -right-1/2 w-96 h-96 bg-emerald-500/10 rounded-full filter blur-3xl"></div>
            <div className="absolute -bottom-1/2 -left-1/2 w-96 h-96 bg-blue-500/10 rounded-full filter blur-3xl"></div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
