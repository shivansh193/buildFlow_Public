# BuildFlow

**BuildFlow** is a project management tool designed to guide individuals and teams through the entire development lifecycle — from the first spark of an idea to a finished product. With AI-driven assistance for ideation, planning, and research, BuildFlow turns loose ideas into actionable outcomes.

---

## The Problem We're Solving

Many projects start strong with a burst of creativity, especially when using AI tools for brainstorming. But all too often, that momentum fades. Conversations get lost, important insights are scattered across different platforms, and it becomes unclear how to move forward.

We've experienced this firsthand — using AI to explore an idea only to lose track of key decisions and next steps. Without a clear structure, even the best ideas can stall before reaching execution.

**BuildFlow** was created to solve this: a centralized, structured workspace that captures and builds on your AI-driven insights — helping you stay focused, organized, and moving forward.

---

## Core Features

### AI-Assisted Ideation

Use AI to help develop your project idea. Define features, identify your target audience, and conduct basic market research — all in one place, with context retained throughout the process.

### Feature Refinement

Work solo or as a team to identify and refine the core features that will make up your Minimum Viable Product (MVP).

### Task Generation

Based on your selected features and your experience level, BuildFlow generates a personalized set of development tasks to get you started.

### Visual Progress Tracking

Use an intuitive Kanban board to organize and track progress. As tasks move to "Completed," you get a clear, visual sense of how far you’ve come.

### In-Depth Research (Sonar API)

Need to dive deeper? Use Sonar’s AI models to explore technical approaches, strategic considerations, or user experience questions, all within your project’s context. This could be used for Market research, product deep dives, understanding the competition better, etc.

### Project Showcase

Once your project is complete, you can publish it to a public profile — perfect for sharing with recruiters, investors, or future collaborators.

---

## Technical Overview

* **Frontend**: React
* **Styling**: Tailwind CSS
* **Backend & Database**: Firebase (Firestore for data, Firebase Auth for authentication)
* **AI Integration**:

  * Initially used the Gemini API for ideation and research.
  * Currently uses the Sonar API for deeper, contextual understanding and task creation.
* **UI Components**: `react-beautiful-dnd` for the drag-and-drop Kanban board.

---

## Development Insights

Building BuildFlow gave us a few valuable lessons:

* Solving a real problem we faced ourselves helped keep the product grounded and practical.
* When integrated thoughtfully, AI can move beyond assistance and become a true development partner.
* Tailoring AI output to the user’s experience level leads to more useful and actionable results.
* Implementing complex UI elements like a dynamic Kanban board comes with challenges but is a rewarding learning experience.

---

## What's Next

We’re working on a few key upgrades:

* **Real-Time Collaborative Ideation**: Currently, teams can manage tasks together — next, we want to support real-time brainstorming and planning sessions.
* **Post-Launch Analytics**: Track user engagement and project performance to guide future updates and improvements.
* **AI-Assisted Code Generation**: We're exploring the ability to generate boilerplate code or functional snippets based on defined tasks or features.

---

## Getting Started

To run BuildFlow locally:

1. **Clone the repository**

   ```bash
   git clone https://github.com/your-username/buildflow.git
   ```

2. **Navigate to the project directory**

   ```bash
   cd buildflow
   ```

3. **Install dependencies**

   ```bash
   npm install
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

Make sure to create a `.env.local` file in the root directory and add your Firebase and API keys.

---

## Environment Variables

Your `.env.local` file should include the following:

```
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_firebase_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_app_id

NEXT_PUBLIC_GEMINI_API_KEY=your_gemini_api_key
NEXT_PUBLIC_SONAR_API_KEY=your_sonar_api_key
```

---

## Contributor

**Shivansh Kalra**
Lead Developer — Product, Fullstack, AI Prompting

---

## License

This project is licensed under the [MIT License](LICENSE).

---

Let me know if you’d like a version tailored for a specific audience — such as investors, collaborators, or open-source contributors.
