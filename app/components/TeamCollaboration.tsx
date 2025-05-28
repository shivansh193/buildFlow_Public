// app/components/landing/TeamCollaboration.tsx (or your path)
'use client';

import { motion } from 'framer-motion';
import { Users, Briefcase, CheckSquare, PlusCircle, MoreHorizontal, GripVertical, Paperclip, MessageSquare, ListChecks, UserCircle2 } from 'lucide-react';

const features = [
  {
    title: 'Add teammates',
    description: 'Invite your team members and collaborate seamlessly',
    icon: <Users className="h-8 w-8 text-blue-400" />
  },
  {
    title: 'Auto-split work',
    description: 'AI intelligently divides tasks into parallel modules',
    icon: <Briefcase className="h-8 w-8 text-purple-400" />
  },
  {
    title: 'Smart assignments',
    description: 'Automatically assign cards based on skills and availability',
    icon: <CheckSquare className="h-8 w-8 text-green-400" />
  },
  {
    title: 'Progress tracking',
    description: 'View real-time progress and team productivity at a glance',
    icon: <ListChecks className="h-8 w-8 text-pink-400" /> // Changed icon
  }
];

// Helper component for a single Kanban card (mock)
const MockKanbanCard = ({ 
  title, 
  assignees, 
  tags, 
  attachments, 
  comments,
  statusColor = "border-slate-500" // Default border color
}: { 
  title: string, 
  assignees?: string[], 
  tags?: {text: string, color: string}[], 
  attachments?: number, 
  comments?: number,
  statusColor?: string 
}) => (
  <div className={`bg-slate-700/80 p-2.5 rounded-md shadow-md mb-3 cursor-grab hover:bg-slate-600/80 transition-colors border-l-4 ${statusColor}`}>
    <div className="flex justify-between items-center mb-1">
      <h4 className="text-xs font-medium text-slate-100 line-clamp-2 leading-tight">{title}</h4>
      <MoreHorizontal size={14} className="text-slate-400 flex-shrink-0" />
    </div>
    {tags && tags.length > 0 && (
      <div className="flex flex-wrap gap-1 my-1.5">
        {tags.map((tag, i) => (
          <span key={i} className={`text-xxs px-1.5 py-0.5 rounded-full ${tag.color}`}>
            {tag.text}
          </span>
        ))}
      </div>
    )}
    <div className="flex justify-between items-center text-xxs text-slate-400 mt-1.5">
      <div className="flex -space-x-1.5">
        {assignees && assignees.length > 0 ? assignees.map((initial, i) => (
          <div key={i} className="h-5 w-5 rounded-full bg-slate-500 border-2 border-slate-700/80 flex items-center justify-center text-xxs text-white">
            {initial}
          </div>
        )) : (
            <div className="h-5 w-5 rounded-full border-2 border-dashed border-slate-600 flex items-center justify-center" title="Unassigned">
                <UserCircle2 size={10} className="text-slate-500"/>
            </div>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        {attachments && attachments > 0 && <div className="flex items-center"><Paperclip size={10} className="mr-0.5"/>{attachments}</div>}
        {comments && comments > 0 && <div className="flex items-center"><MessageSquare size={10} className="mr-0.5"/>{comments}</div>}
      </div>
    </div>
  </div>
);

// Helper component for a Kanban column (mock)
const MockKanbanColumn = ({ title, taskCount, children }: { title: string, taskCount: number, children: React.ReactNode }) => (
  <div className="bg-slate-800/50 p-3 rounded-lg w-56 sm:w-64 flex-shrink-0 h-full flex flex-col">
    <div className="flex justify-between items-center mb-3 px-1">
      <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
      <span className="text-xs text-slate-400 bg-slate-700/60 px-2 py-0.5 rounded-full">{taskCount}</span>
    </div>
    <div className="flex-grow overflow-y-auto pr-1 space-y-2 sm:space-y-3 no-scrollbar"> {/* Added space-y for card spacing */}
         {children}
    </div>
    <button className="mt-3 text-xs text-slate-400 hover:text-slate-200 flex items-center justify-center w-full p-1.5 rounded-md hover:bg-slate-700/50 transition-colors">
      <PlusCircle size={14} className="mr-1.5" /> Add task
    </button>
  </div>
);


export default function TeamCollaboration() {
  return (
    <section className="py-20 md:py-28 bg-gradient-to-b from-slate-900 to-slate-800 text-white overflow-hidden">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16 md:mb-20"
          >
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">Built for <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">Async Dream Teams</span></h2>
            <p className="text-lg md:text-xl text-slate-300 max-w-2xl mx-auto">Collaborate effectively, share progress seamlessly, and hit your goals faster—no matter where or when you work.</p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8 mb-16 md:mb-20">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.15 }}
                className="bg-slate-800/50 backdrop-blur-md p-6 rounded-xl border border-slate-700 shadow-lg hover:border-slate-600 transition-colors"
              >
                <div className="text-3xl mb-4 bg-slate-700/50 w-12 h-12 flex items-center justify-center rounded-lg">{feature.icon}</div>
                <h3 className="text-xl font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>

          {/* Mockup Preview Section - NOW USING THE HELPER COMPONENTS */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, delay: 0.3, ease: "easeOut" }}
            className="relative"
          >
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-2xl blur-xl opacity-20 group-hover:opacity-30 transition-opacity animate-pulse-slow"></div> {/* Adjusted opacity */}
            <div className="relative p-4 sm:p-6 bg-slate-900/60 backdrop-blur-xl rounded-2xl border border-slate-700 shadow-2xl">
              <div className="aspect-[16/10] md:aspect-[16/8] bg-slate-800/40 rounded-lg overflow-hidden p-3 sm:p-4">
                <div className="h-full flex space-x-3 sm:space-x-4 overflow-x-auto pb-2 no-scrollbar"> {/* Added no-scrollbar utility */}
                  
                  {/* Column 1: To Do */}
                  <MockKanbanColumn title="Product Backlog" taskCount={3}>
                    <MockKanbanCard title="Define user authentication flow" assignees={['AV']} statusColor="border-blue-500" tags={[{text: 'UX', color: 'bg-blue-500/30 text-blue-300'}]} />
                    <MockKanbanCard title="Setup CI/CD pipeline for staging" assignees={['RK']} statusColor="border-slate-500" attachments={1} />
                    <MockKanbanCard title="Draft Q4 content calendar" assignees={['LS']} statusColor="border-slate-500" comments={2} />
                  </MockKanbanColumn>

                  {/* Column 2: In Progress */}
                  <MockKanbanColumn title="Sprint - In Progress" taskCount={2}>
                    <MockKanbanCard title="Develop API endpoint for user profiles" assignees={['DB', 'SK']} statusColor="border-yellow-500" tags={[{text: 'API', color: 'bg-green-500/30 text-green-300'}, {text: 'Urgent', color: 'bg-red-500/30 text-red-300'}]} attachments={2} comments={4}/>
                    <MockKanbanCard title="Implement new settings page UI" assignees={['AV']} statusColor="border-yellow-500" tags={[{text: 'Frontend', color: 'bg-pink-500/30 text-pink-300'}]} />
                  </MockKanbanColumn>
                  
                  {/* Column 3: In Review */}
                  <MockKanbanColumn title="Ready for Review" taskCount={1}>
                    <MockKanbanCard title="Technical documentation for API v1" assignees={['DB']} statusColor="border-purple-500" tags={[{text: 'Docs', color: 'bg-purple-500/30 text-purple-300'}]} comments={1} />
                  </MockKanbanColumn>

                  {/* Column 4: Done */}
                  <MockKanbanColumn title="Completed This Sprint" taskCount={2}>
                    <MockKanbanCard title="User interviews for persona refinement" assignees={['LS', 'MJ']} statusColor="border-green-500" />
                    <MockKanbanCard title="Fix login bug on Safari" assignees={['RK']} statusColor="border-green-500" />
                  </MockKanbanColumn>
                  
                  {/* Optional: Add Column button preview */}
                  <div className="flex-shrink-0 w-56 sm:w-64 h-full flex items-center justify-center">
                    <button className="p-4 border-2 border-dashed border-slate-700 hover:border-slate-600 rounded-lg text-slate-500 hover:text-slate-400 transition-colors flex flex-col items-center">
                        <PlusCircle size={20} className="mb-1.5"/>
                        Add New Stage
                    </button>
                  </div>

                </div>
              </div>
              <div className="text-center mt-4">
                <p className="text-xs sm:text-sm text-slate-400">A glimpse into your team's organized workflow.</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
