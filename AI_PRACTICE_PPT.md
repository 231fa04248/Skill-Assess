# AI Practice Lab PPT Content

## Slide 1: Title
AI-Powered Practice Lab for Online Exam Portal

- Project: Online Exam Portal
- Feature: Student AI Practice Dashboard
- Built with local AI using Ollama
- Practice only, not counted as official exam

## Slide 2: Problem Statement

- Students need extra preparation support before real exams.
- Normal exam modules only allow official tests.
- There was no intelligent practice area for topic-based learning.
- Students needed:
  - Topic explanation
  - Quick revision content
  - Small practice quiz
  - Exam-like submission flow

## Slide 3: Objective

- Add an advanced practice section in the student dashboard.
- Allow students to type any topic.
- Generate full study material on that topic.
- Add a small practice exam at the end.
- Keep practice separate from official exam results.

## Slide 4: Final Solution

- Added a new AI Practice Lab in the student dashboard.
- Student enters a topic like:
  - Photosynthesis
  - Binary Search
  - Java Inheritance
- AI generates:
  - Topic title
  - Overview
  - Study guide sections
  - Key takeaways
  - 3 to 5 MCQ practice questions
- Student submits answers and gets instant score.

## Slide 5: Technologies Used

- Frontend:
  - React
  - React Router
  - CSS
  - localStorage
- Backend:
  - Node.js
  - Express.js
  - JWT authentication
- AI:
  - Ollama
  - Local model: `gemma3:1b`
- API Communication:
  - Fetch API
  - JSON structured response

## Slide 6: Why We Used Ollama

- No API key required
- No billing or quota issue
- Works locally on the system
- Faster for offline/private use
- Good for student practice and project demo

## Slide 7: Frontend Changes

- Updated student dashboard practice card
- Added new route:
  - `/practice-lab`
- Created new screen:
  - `src/PracticeLab.js`
- Added styling:
  - `src/PracticeLab.css`
- Added local practice history:
  - `src/utils/practiceHistory.js`

## Slide 8: Backend Changes

- Added AI practice route:
  - `backend/routes/practiceRoutes.js`
- Added AI generation helper:
  - `backend/utils/aiPractice.js`
- Updated server routing:
  - `backend/server.js`
- Added environment settings:
  - `backend/.env`

## Slide 9: AI Workflow

1. Student opens Practice Lab
2. Student types a topic
3. Frontend sends topic to backend
4. Backend calls Ollama local API
5. AI returns structured JSON
6. Frontend displays:
   - Explanation
   - Study sections
   - Key takeaways
   - Practice questions
7. Student submits answers
8. Score is shown immediately

## Slide 10: Request Flow

- Student request:
  - Topic entered in Practice Lab
- Frontend API call:
  - `POST /api/practice/generate`
- Backend authorization:
  - Student must be logged in
- AI generation:
  - Ollama chat API
- Response format:
  - Topic content + MCQ quiz

## Slide 11: Structured Output Format

The AI returns structured JSON with:

- `topicTitle`
- `difficulty`
- `estimatedMinutes`
- `overview`
- `studyGuide`
- `keyTakeaways`
- `practiceQuestions`

Each question includes:

- `id`
- `question`
- `options`
- `answerIndex`
- `explanation`

## Slide 12: How Practice Is Different From Real Exam

- Practice is not stored as official result
- Practice does not affect exam analytics
- Practice is only for learning
- Real exams still use the existing exam flow
- Practice scores are stored locally for reference only

## Slide 13: Authentication and Security

- Used existing JWT-based authentication
- Only logged-in students can access Practice Lab
- Route protected on frontend and backend
- Practice generation route uses:
  - `authenticateToken`
  - `authorizeRoles("student")`

## Slide 14: Local Storage Usage

We used localStorage to save:

- Practice attempts
- Topic practiced
- Score
- Submission time

This helps students revisit their recent practice history.

## Slide 15: Environment Configuration

Important `.env` settings:

- `AI_PROVIDER=ollama`
- `OLLAMA_BASE_URL=http://127.0.0.1:11434`
- `OLLAMA_MODEL=gemma3:1b`

Optional fallback:

- `OPENAI_API_KEY`
- `OPENAI_MODEL`

## Slide 16: Model Used

- AI provider: Ollama
- Local model used: `gemma3:1b`
- Why this model:
  - Lightweight
  - Runs locally
  - Good for demo and practice generation

## Slide 17: Challenges Faced

- OpenAI API quota error during initial testing
- Need for free AI without API key
- Ollama server existed but had no local model installed
- Needed reliable structured output for quiz generation

## Slide 18: How We Solved the Challenges

- Replaced OpenAI-first flow with Ollama-first flow
- Installed local model `gemma3:1b`
- Added clear error handling for missing models
- Used structured JSON schema so frontend can render safely

## Slide 19: Output Seen by Student

Student sees:

- AI topic explanation
- Multiple study sections
- Key takeaways
- Mini practice exam
- Submit button
- Instant score
- Answer explanations after submission

## Slide 20: Demo Flow

For demo in PPT or viva:

1. Login as student
2. Open Student Dashboard
3. Click `Start` in AI Practice Lab
4. Enter a topic like `Binary Search`
5. Generate practice
6. Show study content
7. Attempt MCQs
8. Submit and show score

## Slide 21: Benefits

- Improves student preparation
- Gives topic-wise revision instantly
- Makes dashboard more advanced
- Supports self-learning
- Gives exam-like confidence before real tests

## Slide 22: Future Enhancements

- Add subject-wise recommendations
- Add long-answer practice
- Add difficulty selection
- Save practice history in database
- Add voice-based AI tutor
- Add explanation in regional languages

## Slide 23: Important Files

- `src/StudentDashboard.js`
- `src/PracticeLab.js`
- `src/PracticeLab.css`
- `src/utils/practiceHistory.js`
- `backend/routes/practiceRoutes.js`
- `backend/utils/aiPractice.js`
- `backend/server.js`
- `backend/.env`

## Slide 24: Testing and Verification

- Backend syntax checked
- Frontend build passed successfully
- Ollama server checked locally
- Model `gemma3:1b` downloaded and tested
- Practice generation verified with sample topic

## Slide 25: Conclusion

- We successfully added an AI-powered practice system to the student dashboard.
- The feature provides topic-based learning and mini practice exams.
- It works locally using Ollama, so no paid API key is required.
- This makes the exam portal smarter, more useful, and more student-friendly.

## Short Viva Summary

We added a new AI Practice Lab in the student dashboard of the Online Exam Portal. Students can enter any topic, and the system generates study material plus a mini practice exam. This practice is not counted as an official test. The frontend was built using React, and the backend was built using Node.js and Express. For AI generation, we used Ollama with the local `gemma3:1b` model, so no API key is required. This feature improves revision, supports self-learning, and makes the dashboard more advanced.
