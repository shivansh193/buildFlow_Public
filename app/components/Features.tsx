'use client';

import { motion } from 'framer-motion';

const features = [
  {
    title: 'Chat Your Idea',
    description: 'Type it, explain it, choose feedback tone. AI responds with detailed thoughts and additions.',
    icon: '💭'
  },
  {
    title: 'Refine & Plan',
    description: 'Select features, break into tasks. AI organizes everything into a project board.',
    icon: '🎯'
  },
  {
    title: 'Collaborate & Build',
    description: 'Work with your team asynchronously. Track, assign, complete, and ship.',
    icon: '🚀'
  }
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.2
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5
    }
  }
};

export default function Features() {
  return (
    <section className="py-24 bg-zinc-950" id="features">
      <div className="container mx-auto px-4">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={containerVariants}
          className="max-w-6xl mx-auto"
        >
          <div className="text-center mb-16">
            <motion.h2 
              variants={itemVariants}
              className="text-4xl font-bold text-white mb-4"
            >
              How It Works
            </motion.h2>
            <motion.p 
              variants={itemVariants}
              className="text-xl text-zinc-400"
            >
              Transform your ideas into reality in three simple steps
            </motion.p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="bg-zinc-900/50 backdrop-blur-sm border border-zinc-800/50 p-8 rounded-2xl hover:bg-zinc-900/70 transition-all duration-300"
              >
                <div className="text-4xl mb-4 transform transition-transform duration-300 hover:scale-110">
                  {feature.icon}
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">{feature.title}</h3>
                <p className="text-zinc-400 leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
} 