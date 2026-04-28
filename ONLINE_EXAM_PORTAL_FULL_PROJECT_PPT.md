# Online Exam Portal Full Project PPT Content

## Slide 1: Title
Online Exam Portal with Proctoring, Coding Evaluation, Analytics, and AI Practice Lab

- Project Name: Online Exam Portal
- Type: Web-based examination and assessment system
- Roles: Student, Admin, Faculty
- Extra Module: Local AI Practice Lab using Ollama

## Slide 2: Abstract

- This project is a complete online examination platform.
- It supports secure exam conduction for MCQ, coding, and mixed exams.
- It includes role-based dashboards for student, admin, and faculty.
- It also includes anti-cheating, risk monitoring, analytics, plagiarism detection, and AI-powered practice support.

## Slide 3: Problem Statement

- Traditional exams are difficult to manage manually.
- Manual exams require paper handling, invigilation, and result processing.
- Online exams need better security, automation, and analytics.
- Students also need topic-wise practice before real exams.

## Slide 4: Project Objective

- Build a secure online exam portal.
- Support MCQ exams, coding exams, and mixed exams.
- Provide role-based access control.
- Monitor cheating behavior during exams.
- Evaluate coding answers automatically.
- Show performance analytics to faculty and admin.
- Provide AI-based practice for revision.

## Slide 5: Main Features

- OTP-based registration
- Role-based login
- Admin exam management
- Question bank management
- Student exam dashboard
- MCQ exam engine
- Coding exam engine
- Mixed exam support
- Secure browser launch
- Fullscreen lockdown
- Proctoring monitor
- Result storage
- Risk and plagiarism analytics
- AI practice lab

## Slide 6: User Roles

- Student
  - Login and access exams
  - Attempt MCQ or coding exams
  - Use AI practice lab
- Admin
  - Create exams
  - Manage question banks
  - View analytics
  - Delete exams and users
- Faculty
  - View student performance
  - View analytics and results

## Slide 7: Technology Stack

- Frontend
  - React
  - React Router
  - CSS
  - Chart.js
- Backend
  - Node.js
  - Express.js
- Database
  - MongoDB
  - Mongoose
- Authentication
  - JWT
  - OTP email verification
- Security
  - Fullscreen lockdown
  - Secure browser integration
  - Proctoring monitor
- AI
  - Ollama
  - Local model `gemma3:1b`

## Slide 8: Frontend Modules

- `Login.js`
- `Register.js`
- `StudentDashboard.js`
- `AdminDashboard.js`
- `FacultyDashboard.js`
- `Exam.js`
- `ExamCoding.js`
- `Instructions.js`
- `Result.js`
- `Analytics.js`
- `PracticeLab.js`

## Slide 9: Backend Modules

- `server.js`
- `routes/authRoutes.js`
- `routes/examRoutes.js`
- `routes/questionRoutes.js`
- `routes/resultRoutes.js`
- `routes/practiceRoutes.js`
- `routes/secureBrowserRoutes.js`
- `utils/aiPractice.js`
- `utils/plagiarism.js`
- `middleware/auth.js`

## Slide 10: Database Collections

- `User`
- `Exam`
- `Question`
- `Result`

These collections store all important project data.

## Slide 11: User Collection

Stores:

- Name
- Email
- Password
- Role
- College
- Branch
- Year
- Active status

Used for authentication and role control.

## Slide 12: Exam Collection

Stores:

- Exam name
- Description
- Created by
- Date
- Start time
- End time
- Duration
- Exam type
- Instructions
- Anti-cheat settings
- Status

## Slide 13: Question Collection

Supports two question types:

- MCQ
  - Question
  - Options
  - Answer
  - Marks
  - Negative marks
- Coding
  - Title
  - Description
  - Input format
  - Output format
  - Constraints
  - Sample cases
  - Hidden cases

## Slide 14: Result Collection

Stores:

- Student email
- Exam name
- Score
- Total marks
- Percentage
- MCQ score
- Coding score
- Coding submissions
- Coding details
- Warning count
- Malpractice flag
- Proctoring summary
- Submitted time

## Slide 15: System Architecture

High-level architecture:

1. React frontend for UI
2. Express backend for API and logic
3. MongoDB for data storage
4. Electron secure browser for protected exam launch
5. Ollama local AI for practice lab

## Slide 16: Application Flow

1. User registers with OTP
2. User logs in based on role
3. Admin creates exam and adds questions
4. Student views live exams
5. Student starts exam in secure environment
6. System monitors risk and proctoring signals
7. System saves result
8. Faculty/Admin views analytics
9. Student can also use AI Practice Lab

## Slide 17: Registration Module

- Registration uses OTP verification
- OTP sent through email
- Email is validated before user creation
- User is created only after OTP verification
- Admin signup is disabled

## Slide 18: Login Module

- JWT-based authentication
- Roles supported:
  - student
  - faculty
  - admin
- Admin login uses dedicated configured admin account
- Protected routes are used in frontend and backend

## Slide 19: Admin Dashboard

Admin can:

- Create exams
- Set exam date and time
- Choose exam type:
  - MCQ
  - Coding
  - Mixed
- Open previous exams
- Delete exams
- View analytics

## Slide 20: Question Management

Admin and faculty can:

- Add MCQ questions
- Add coding questions
- Add mixed question sets
- Edit questions
- Delete questions
- Bulk insert questions

## Slide 21: Student Dashboard

Student dashboard shows:

- Available exams
- Completed exams
- Session status
- AI Practice Lab card
- Exam start controls

Only live exams can be started.

## Slide 22: Exam Instructions Screen

- Shows exam name
- Shows duration and rules
- Warns if secure browser is not detected
- Starts exam only from protected flow

## Slide 23: MCQ Exam Module

Features:

- Question navigation
- Timer
- MCQ option selection
- Negative marking
- Submit button
- Fullscreen lockdown
- Proctoring monitor

## Slide 24: Coding Exam Module

Features:

- Coding workspace
- Language selection
- Code editor
- Sample input execution
- Output view
- Hidden testcase evaluation
- Final submission

## Slide 25: Code Execution and Evaluation

Backend supports code run for:

- Python
- C++
- Java
- JavaScript

Hidden testcase evaluation supports:

- Python
- JavaScript

## Slide 26: Mixed Exam Support

- Same exam can contain both MCQ and coding questions
- System calculates:
  - MCQ score
  - Coding score
  - Combined result

## Slide 27: Secure Exam Features

Browser lockdown includes:

- Fullscreen enforcement
- Wake lock support
- Block copy, cut, paste
- Block right-click
- Block restricted shortcuts
- Prevent back navigation
- Prevent drag and drop

## Slide 28: Secure Browser Integration

- Electron secure browser can be launched from backend
- Student starts exam from dashboard
- Backend launches Electron app
- Session token is passed safely
- Improves exam integrity

## Slide 29: Proctoring Monitor

System tracks:

- Tab switching
- Window blur
- Fullscreen exit
- Context menu attempts
- Copy and paste attempts
- Restricted shortcuts
- Network offline events
- Camera and face detection status
- Phone detection status

## Slide 30: Risk Scoring

- Each suspicious event adds severity
- Risk score is calculated during exam
- Risk levels:
  - Low
  - Medium
  - High
  - Critical
- Malpractice can be flagged automatically

## Slide 31: Result Management

- Result is saved after exam submission
- Local result is also stored in browser storage
- Backend stores official result in MongoDB
- Includes:
  - Score
  - Warnings
  - Proctoring summary
  - Coding submission details

## Slide 32: Faculty Dashboard

Faculty can:

- View student performance
- Search results by student email
- View available exams
- Open analytics

## Slide 33: Analytics Module

Analytics provides:

- Total attempts
- Average score
- Highest score
- Average risk score
- Flagged attempts
- Plagiarism pairs
- Score vs risk graph

## Slide 34: Plagiarism Detection

- Based on normalized coding submissions
- Uses token normalization and similarity comparison
- Compares latest student coding attempts
- Highlights suspiciously similar solutions

## Slide 35: AI Practice Lab

- Added to student dashboard
- Student enters any topic
- Local AI generates:
  - Overview
  - Study guide sections
  - Key takeaways
  - Small MCQ practice quiz
- Practice is not counted as official exam

## Slide 36: Why AI Practice Lab Was Added

- Helps students revise before exams
- Gives quick topic-based learning
- Provides mini quiz after explanation
- Improves confidence and self-learning
- Makes project more advanced

## Slide 37: AI Technology Used

- AI provider: Ollama
- Type: Local AI model execution
- Model used: `gemma3:1b`
- Benefits:
  - No API key needed
  - No billing issue
  - Local and private
  - Good for project demonstration

## Slide 38: API Endpoints Used

Important APIs:

- `/api/auth/request-register-otp`
- `/api/auth/verify-register-otp`
- `/api/auth/login`
- `/api/exams`
- `/api/exams/create`
- `/api/questions`
- `/api/questions/exam/:examName`
- `/api/results/add`
- `/api/results/insights/:examName`
- `/api/run`
- `/api/submit-code`
- `/api/practice/generate`
- `/api/secure-browser/launch`

## Slide 39: Security Measures

- JWT authentication
- Role-based authorization
- Admin-only creation routes
- Student-only access to student dashboard
- Secure browser launch
- Lockdown and anti-cheat detection
- Restricted result access rules

## Slide 40: Environment Configuration

Main environment variables:

- `MONGO_URI`
- `JWT_SECRET`
- `PORT`
- `EMAIL_USER`
- `EMAIL_PASS`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `AI_PROVIDER=ollama`
- `OLLAMA_BASE_URL`
- `OLLAMA_MODEL=gemma3:1b`

## Slide 41: Important Files For Explanation

- `src/App.js`
- `src/StudentDashboard.js`
- `src/AdminDashboard.js`
- `src/FacultyDashboard.js`
- `src/Exam.js`
- `src/ExamCoding.js`
- `src/PracticeLab.js`
- `backend/server.js`
- `backend/routes/authRoutes.js`
- `backend/routes/examRoutes.js`
- `backend/routes/questionRoutes.js`
- `backend/routes/resultRoutes.js`
- `backend/routes/practiceRoutes.js`
- `backend/utils/aiPractice.js`

## Slide 42: Testing and Verification

- Frontend production build passed
- Backend syntax checks passed
- Ollama server verified
- Local model downloaded successfully
- AI practice generation tested
- Exam flow, analytics, and routing integrated

## Slide 43: Challenges Faced

- Managing different roles correctly
- Handling coding execution safely
- Preventing cheating during browser-based exams
- Dealing with API quota issue in AI module
- Need for structured AI output
- Need for plagiarism and risk analysis

## Slide 44: Solutions Implemented

- Used JWT with protected routes
- Added coding execution endpoints
- Added exam lockdown and proctoring
- Added plagiarism comparison utility
- Switched AI practice to Ollama local model
- Added structured JSON-based AI response handling

## Slide 45: Advantages of the Project

- Complete exam management in one platform
- Supports both theory and coding exams
- Improves exam security
- Reduces manual result work
- Gives useful analytics
- Adds AI-based revision support

## Slide 46: Future Enhancements

- Store AI practice attempts in database
- Add webcam recording support
- Add browser activity snapshots
- Add more coding languages for evaluation
- Add question randomization
- Add certificate generation
- Add mobile-responsive admin/faculty analytics improvements
- Add multilingual AI study support

## Slide 47: Conclusion

- This project is a complete online exam system with modern features.
- It supports secure online exams, automated result handling, and analytics.
- It also adds a local AI practice lab for smart student preparation.
- The project combines examination, security, coding assessment, and learning support in one platform.

## Slide 48: Short Viva Summary

This project is an Online Exam Portal developed using React, Node.js, Express, and MongoDB. It supports three roles: student, admin, and faculty. Admin can create MCQ, coding, and mixed exams. Students can take live exams inside a protected environment with fullscreen lockdown and proctoring. Coding answers can be executed and evaluated automatically. Results are stored with risk details, and faculty/admin can view analytics including plagiarism detection. In addition, we added an AI Practice Lab using Ollama and the local `gemma3:1b` model so students can study any topic and attempt a mini practice quiz without using paid API keys.

## Optional System Architecture Slide

Use this text diagram in PPT:

Frontend React App
-> Login / Dashboard / Exam / Analytics / AI Practice
-> Express Backend API
-> MongoDB Database
-> Electron Secure Browser
-> Ollama Local AI

## Optional Demo Flow Slide

1. Register or login
2. Login as admin and create exam
3. Add MCQ or coding questions
4. Login as student
5. Start live exam
6. Show lockdown and monitoring
7. Submit exam
8. View result
9. Login as faculty/admin
10. Show analytics and plagiarism
11. Open AI Practice Lab and generate a topic quiz

## Optional Mini Report Summary

The Online Exam Portal is designed to automate and secure the complete examination lifecycle. It begins with OTP-based student or faculty registration and role-based login. The admin is responsible for creating exams and adding questions. Students can then access live exams through the dashboard, complete MCQ or coding-based questions, and submit their answers. During the exam, the system enforces fullscreen mode, blocks restricted actions, and tracks suspicious behavior through proctoring events. Results are saved in MongoDB with detailed score and risk information. Faculty and admin users can view performance analytics and plagiarism insights. Finally, an AI Practice Lab was added so students can revise topics using a local AI model before real exams. This makes the project both an examination platform and a learning support system.
