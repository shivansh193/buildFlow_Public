'use client';

import { motion } from 'framer-motion';

const projects = [
  {
    name: 'TaskMaster Pro',
    stack: ['React', 'Node.js', 'MongoDB'],
    timeToComplete: '4 weeks',
    preview: '🎯'
  },
  {
    name: 'DesignFlow AI',
    stack: ['Next.js', 'Python', 'AWS'],
    timeToComplete: '6 weeks',
    preview: '🎨'
  },
  {
    name: 'CryptoTracker',
    stack: ['Vue.js', 'Express', 'PostgreSQL'],
    timeToComplete: '3 weeks',
    preview: '📊'
  },
  {
    name: 'SmartHome Hub',
    stack: ['React Native', 'Firebase', 'IoT'],
    timeToComplete: '8 weeks',
    preview: '🏠'
  }
];

export default function Portfolio() {
  return (
    <section className="py-24 bg-slate-50">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl font-bold text-slate-900 mb-4">
            Explore What Builders Like You Have Created
          </h2>
          <p className="text-xl text-slate-600">
            Get inspired by successful projects built with BuildFlow
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
          {projects.map((project, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden"
            >
              <div className="aspect-square bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
                <span className="text-6xl">{project.preview}</span>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-slate-900 mb-2">{project.name}</h3>
                <div className="flex flex-wrap gap-2 mb-3">
                  {project.stack.map((tech, techIndex) => (
                    <span
                      key={techIndex}
                      className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-1 rounded-full"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
                <p className="text-sm text-slate-500">
                  ⏱️ Completed in {project.timeToComplete}
                </p>
                <button className="mt-4 text-emerald-500 hover:text-emerald-600 text-sm font-semibold">
                  View Demo →
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
} 