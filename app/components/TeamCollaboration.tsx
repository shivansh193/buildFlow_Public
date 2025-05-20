'use client';

import { motion } from 'framer-motion';

const features = [
  {
    title: 'Add teammates',
    description: 'Invite your team members and collaborate seamlessly',
    icon: '👥'
  },
  {
    title: 'Auto-split work',
    description: 'AI intelligently divides tasks into parallel modules',
    icon: '🔄'
  },
  {
    title: 'Smart assignments',
    description: 'Automatically assign cards based on skills and availability',
    icon: '📋'
  },
  {
    title: 'Progress tracking',
    description: 'View real-time progress and team productivity at a glance',
    icon: '📊'
  }
];

export default function TeamCollaboration() {
  return (
    <section className="py-24 bg-gradient-to-b from-slate-900 to-slate-800">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-white mb-4">Built for Async Dream Teams</h2>
            <p className="text-xl text-slate-300">Collaborate effectively, no matter where or when you work</p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="bg-slate-800/50 backdrop-blur-lg p-6 rounded-xl border border-slate-700"
              >
                <div className="text-3xl mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-slate-400">{feature.description}</p>
              </motion.div>
            ))}
          </div>

          {/* Mockup Preview */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-16 p-6 bg-slate-800/30 backdrop-blur-lg rounded-2xl border border-slate-700"
          >
            <div className="aspect-video bg-slate-900 rounded-lg overflow-hidden">
              {/* This is where you would add your Kanban board preview/mockup */}
              <div className="w-full h-full flex items-center justify-center text-slate-500">
                Kanban Board Preview
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
} 