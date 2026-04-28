# Online Exam Portal Project Report

## Introduction

The Online Exam Portal is a web-based and secure examination platform developed to manage the complete assessment lifecycle in a single system. The project supports student, faculty, and admin roles, and combines exam creation, question management, secure exam delivery, result processing, analytics, and proctoring support.

The application is built with a MERN-style architecture using React for the frontend, Node.js and Express for the backend, MongoDB with Mongoose for data storage, and Electron for secure-browser-based exam launch. In addition to standard MCQ exams, the system supports coding exams and mixed exams, making it suitable for academic institutions and technical screening environments.

This project also includes modern features such as OTP-based registration, JWT authentication, faculty approval by admin, AI-assisted practice generation, plagiarism-oriented analytics, and browser-based proctoring using camera and object detection.

## Problem Definition

Traditional examination methods and many basic online exam systems face several practical limitations:

- Exam creation, scheduling, and result preparation are often manual and time-consuming.
- Paper-based or simple CBT platforms do not provide strong access control for different user roles.
- Many systems do not support coding questions with execution and hidden testcase evaluation.
- Remote exams are difficult to supervise fairly without automated monitoring.
- Result analysis is often limited, making it difficult for faculty or admin to review performance patterns.
- In many institutions, faculty onboarding and exam management workflows are fragmented.

The problem addressed by this project is to design and implement a centralized, secure, and scalable online examination system that supports complete digital exam management while improving academic integrity and usability.

## Existing System

In the existing approach, institutions commonly rely on one of the following:

- Manual paper-based examinations.
- Simple web forms or basic CBT portals.
- Separate systems for registration, question entry, and result handling.
- Human invigilation without automated monitoring support.

### Limitations of the Existing System

- High administrative effort.
- Slow evaluation and result processing.
- Limited security during remote examinations.
- No integrated coding assessment environment.
- Weak auditability and analytics.
- No structured faculty approval flow.
- No AI-assisted learning or question-import support.

## Proposed System

The proposed Online Exam Portal provides an integrated role-based solution with the following capabilities:

- Student registration using email OTP verification.
- Separate dashboards for admin, faculty, and student users.
- Admin-controlled faculty approval workflow.
- Creation of MCQ, coding, and mixed exams.
- Manual and bulk document-based question import.
- Live exam access through a secure Electron browser flow.
- Lockdown measures such as fullscreen enforcement and blocked shortcuts.
- Proctoring assistance using camera monitoring, face detection, multiple-face checks, and phone detection.
- Coding question execution and hidden testcase evaluation.
- Result storage, analytics, malpractice indicators, and plagiarism similarity checks.
- AI Practice Lab for topic-based revision and practice quizzes.

The proposed system reduces manual work, improves exam integrity, and creates a better digital assessment experience for both students and administrators.

## Literature Review

Existing work in computer-based examinations shows a clear shift from paper-based assessments to digital assessment environments that reduce manual effort and speed up result processing. Earlier CBT systems focused mainly on online question delivery, automatic scoring, and central result storage.

Recent remote assessment research extends this idea by emphasizing security and fairness. Online proctoring systems increasingly use webcam monitoring, face detection, object detection, and event logging to identify suspicious behaviors such as tab switching, multiple faces, or unauthorized device usage. This project follows that direction by combining browser lockdown, camera-based monitoring, and risk-based result summaries.

Modern web engineering practices also influence the design of such systems. React supports component-based frontend development, Express provides modular routing and middleware support, Mongoose enables schema-based MongoDB data handling, and JWT provides stateless session verification for protected APIs. Electron adds a secure desktop wrapper that is useful for controlled exam delivery. In this project, these technologies are combined into a practical exam platform with both web and secure-browser workflows.

Another important trend is the use of AI-assisted learning and automation. Local or cloud-connected LLM-backed services can generate study material, practice questions, and structured question imports from uploaded documents. This project incorporates that idea through its AI Practice Lab and bulk question import module.

## System Requirements

### Functional Requirements

- The system shall allow student and faculty registration using OTP verification.
- The system shall allow only the configured admin account to access admin functions.
- The system shall allow admin to approve or reject faculty registrations.
- The system shall allow admin to create, update, and delete exams.
- The system shall allow admin and faculty to manage questions.
- The system shall support MCQ, coding, and mixed exam types.
- The system shall allow students to view only eligible live exams.
- The system shall prevent a student from submitting the same exam multiple times.
- The system shall execute coding answers and evaluate hidden testcases.
- The system shall store results and generate analytics.
- The system shall monitor exam activity and record proctoring incidents.
- The system shall provide an AI-based practice module for students.

### Non-Functional Requirements

- The system should provide role-based security.
- The system should remain responsive for typical academic usage.
- The system should support modular maintenance and future enhancement.
- The system should provide clear feedback on login, exam, and submission actions.
- The system should support secure desktop exam launch for protected sessions.
- The system should maintain data consistency in MongoDB.

## Hardware & Software Requirements

### Hardware Requirements

Minimum hardware requirements:

- Processor: Intel i3 or equivalent
- RAM: 4 GB
- Storage: 2 GB free space
- Webcam: Required for proctoring-enabled exams
- Internet connection: Stable broadband or campus network

Recommended hardware requirements:

- Processor: Intel i5/i7 or equivalent
- RAM: 8 GB or more
- Storage: SSD with 5 GB free space
- Webcam: HD camera
- Microphone: Optional for future extensions

### Software Requirements

- Operating System: Windows 10/11, Linux, or macOS
- Frontend: React 18, React Router
- Backend: Node.js, Express.js
- Database: MongoDB
- ODM: Mongoose
- Desktop wrapper: Electron
- Authentication: JSON Web Token (JWT)
- AI/ML libraries: TensorFlow.js, BlazeFace, Coco-SSD
- AI content generation: Ollama API or OpenAI Responses API
- Tools: npm, browser, code editor, MongoDB server

## Software Requirements Specifications

### Users

- Admin
- Faculty
- Student

### Inputs

- Registration details
- OTP
- Login credentials
- Exam details
- Question data
- Coding submissions
- Proctoring event data
- Practice topic input

### Outputs

- User authentication response
- Exam schedules and dashboard views
- Question lists
- Coding execution output
- Result summary
- Risk analytics
- Faculty approval status
- AI practice content

### Functional SRS

#### FR-1 Authentication

The system shall authenticate users using email and password and issue JWT-based sessions.

#### FR-2 OTP Registration

The system shall verify registration using an email OTP before account creation.

#### FR-3 Faculty Approval

The system shall mark new faculty accounts as pending until reviewed by admin.

#### FR-4 Exam Management

The system shall allow admin to create and manage exam schedules and types.

#### FR-5 Question Management

The system shall support adding, deleting, bulk importing, and retrieving questions.

#### FR-6 Secure Exam Access

The system shall allow students to start only live exams and optionally launch them in Electron secure mode.

#### FR-7 Code Execution

The system shall run candidate code for supported languages and return execution output.

#### FR-8 Result Processing

The system shall calculate scores, percentages, warnings, and malpractice indicators.

#### FR-9 Analytics

The system shall provide exam-wise result insights, plagiarism matches, and top-risk attempts.

#### FR-10 AI Practice

The system shall generate topic-based study content and practice quizzes for students.

### Non-Functional SRS

- Security: JWT-protected APIs, role authorization, and approval checks.
- Reliability: database reconnect handling and protected route flow.
- Performance: lightweight API calls and client-side updates for dashboards.
- Usability: separate dashboards and clear navigation per role.
- Maintainability: modular files for routes, models, hooks, and utilities.
- Extensibility: AI modules and proctoring logic can be enhanced further.

## System Design

The system follows a layered client-server architecture.

### Frontend Layer

The frontend is built in React and provides role-based pages such as:

- Login and Register
- Student Dashboard
- Admin Dashboard
- Faculty Dashboard
- Instructions Page
- Exam and Coding Exam Pages
- Result Page
- Analytics Page
- Practice Lab

### Backend Layer

The backend is built with Express and exposes REST APIs for:

- Authentication and user management
- Exam management
- Question management
- Result management
- AI practice generation
- Secure browser launch
- Code execution and hidden testcase evaluation

### Database Layer

MongoDB stores the main entities:

- User
- Exam
- Question
- Result

### Security Layer

Security is implemented through:

- OTP registration
- JWT authentication
- Role-based route authorization
- Faculty approval checks
- Browser lockdown hooks
- Electron exam mode
- Proctoring event collection

## Module of Systems

### 1. Authentication Module

- OTP registration
- Login
- JWT creation and validation
- Session storage and protected routes

### 2. User Management Module

- Student accounts
- Faculty accounts
- Admin account enforcement
- Faculty approval workflow

### 3. Exam Management Module

- Exam creation
- Exam scheduling
- Exam deletion
- Exam listing and status resolution

### 4. Question Management Module

- Add MCQ questions
- Add coding questions
- Add mixed questions
- Bulk document import
- Delete questions by exam or id

### 5. Student Exam Module

- Dashboard exam listing
- Instructions page
- Start exam flow
- Submit exam
- Prevent duplicate attempts

### 6. Coding Evaluation Module

- Run code for practice during exam
- Evaluate hidden testcases
- Support Python and JavaScript for hidden testcase submission
- Store coding submissions and coding details in results

### 7. Proctoring Module

- Fullscreen checks
- Tab switch detection
- Window blur detection
- Copy/paste blocking
- Face detection
- Multiple face warning
- Phone detection
- Risk scoring

### 8. Faculty Module

- View student accounts
- Open exam-wise result lists
- Open analytics

### 9. Analytics Module

- Score trends
- Risk score trends
- Event totals
- Top-risk attempts
- Plagiarism match analysis

### 10. AI Practice Module

- Topic-based study guide generation
- Multiple-choice practice set generation
- Local history of practice attempts

### 11. Secure Browser Module

- Launch Electron window
- Preload bridge communication
- Exam mode toggling
- Shortcut blocking
- Focus-lock behavior

## UML Diagrams

The UML diagrams for this project have already been prepared in a separate file:

- [UML Document](./PROJECT_UML.md)

The UML set includes:

- Domain class diagram
- Application structure diagram
- Secure exam attempt sequence diagram
- Faculty approval state diagram

## Implementation

### Frontend Implementation

The frontend uses React functional components and hooks. Routing is handled with `HashRouter`, `Routes`, and `Route`. Access to protected pages is controlled using a custom `ProtectedRoute` component that checks authentication and user role before rendering the page.

Student-facing components handle exam listing, practice sessions, instructions, MCQ attempts, coding attempts, and result display. Admin-facing components handle exam creation and faculty approval. Faculty-facing components allow result inspection and analytics access.

### Backend Implementation

The backend uses Express with modular route files. Authentication logic is implemented in `authRoutes.js`, exam operations in `examRoutes.js`, question management in `questionRoutes.js`, and result/analytics processing in `resultRoutes.js`. The server also exposes `/api/run` and `/api/submit-code` for coding execution support.

### Database Implementation

MongoDB is accessed through Mongoose models. The `User` model includes role and approval metadata, the `Exam` model stores scheduling and configuration fields, the `Question` model supports both MCQ and coding formats, and the `Result` model stores score data, coding submissions, and proctoring summary.

### Proctoring and Security Implementation

The project uses React hooks for browser lockdown and real-time proctoring. `useExamLockdown` enforces fullscreen and blocks several user actions. `useProctoringMonitor` records suspicious behavior and combines browser events with `useFaceDetection`, which uses TensorFlow.js, BlazeFace, and Coco-SSD for camera-based monitoring.

### Electron Implementation

Electron is used as a secure browser wrapper. The backend launches Electron with a URL that includes session information. The preload script exposes a controlled `secureBrowser` API to the React app using `contextBridge`, enabling exam mode toggling without exposing unsafe desktop APIs directly.

## Sample Code

### Example 1: Protected Route

```jsx
import React from "react";
import { Navigate } from "react-router-dom";
import { getStoredRole, isAuthenticated } from "./utils/auth";

export default function ProtectedRoute({ children, roleRequired }) {
  const role = getStoredRole();

  if (!isAuthenticated()) {
    return <Navigate to="/" replace />;
  }

  if (roleRequired && role !== roleRequired) {
    return <Navigate to="/" replace />;
  }

  return children;
}
```

### Example 2: Password Hashing in User Model

```js
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});
```

### Example 3: JWT-Protected Exam Route

```js
router.get("/", authenticateToken, async (req, res) => {
  try {
    const exams = await Exam.find().sort({ createdAt: -1 });
    res.json(exams);
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch exams",
    });
  }
});
```

### Example 4: Secure Browser Bridge

```js
contextBridge.exposeInMainWorld("secureBrowser", {
  getState: () => ipcRenderer.invoke("secure-browser:get-state"),
  setExamMode: (enabled) => ipcRenderer.invoke("secure-browser:set-exam-mode", enabled),
});
```

## Test Cases

The following are representative functional test cases for the project.

| Test Case ID | Test Scenario | Input / Action | Expected Result |
|---|---|---|---|
| TC-01 | Student registration | Enter valid student details and OTP | Student account is created successfully |
| TC-02 | Faculty registration | Enter valid faculty details and OTP | Faculty account is created with pending approval |
| TC-03 | Faculty login before approval | Faculty tries to log in | Access is denied with pending approval message |
| TC-04 | Admin approval | Admin approves faculty request | Faculty status changes to approved |
| TC-05 | Admin login | Use configured admin credentials | Admin dashboard opens |
| TC-06 | Create exam | Admin enters exam name, date, and type | New exam is created and listed |
| TC-07 | Add MCQ question | Admin adds question and options | Question is saved and shown in list |
| TC-08 | Add coding question | Admin enters coding statement and testcases | Coding question is saved |
| TC-09 | Import questions | Upload supported document file | Questions are extracted and saved |
| TC-10 | Student starts live exam | Click Start Exam from dashboard | Secure browser / instructions flow opens |
| TC-11 | Duplicate attempt prevention | Student tries already submitted exam | System blocks second attempt |
| TC-12 | Run code | Submit code and sample input | Output is displayed |
| TC-13 | Submit coding answer | Submit code against hidden cases | Passed and failed testcase data is returned |
| TC-14 | Submit complete exam | Finish exam and submit | Result is stored and result page opens |
| TC-15 | Proctoring incident | Switch tab or lose focus during exam | Warning and incident are recorded |
| TC-16 | Analytics access | Open analytics for an exam | Score and risk insights are displayed |
| TC-17 | Practice Lab generation | Enter topic and generate practice | AI study guide and quiz are returned |
| TC-18 | Practice submission | Answer all practice questions | Score is stored in local practice history |

Note: this report section provides designed test cases and expected outcomes. A formal execution sheet with pass/fail observations can be filled during project demonstration or QA review.

## Results

The implemented system successfully demonstrates the following outcomes:

- Secure role-based access for admin, faculty, and student users.
- OTP-based registration and admin-controlled faculty approval.
- Successful creation and management of MCQ, coding, and mixed exams.
- Controlled student access to only relevant and live exams.
- Support for coding execution and hidden testcase evaluation.
- Automatic result generation with score and percentage calculation.
- Faculty and admin access to analytics and plagiarism-oriented insights.
- Browser-based proctoring with event capture and risk scoring.
- Secure-browser exam launch using Electron.
- AI-powered study and practice generation for learners.

Overall, the project achieves the intended objective of creating a modern and practical online examination portal with security and monitoring support.

## Output Screens

For the final report or presentation, include screenshots of the following screens:

1. Login page
2. Register page with OTP flow
3. Student dashboard
4. Admin dashboard
5. Faculty approval requests section
6. Faculty dashboard
7. Exam instructions page
8. MCQ exam screen
9. Coding exam workspace
10. Result page
11. Analytics page
12. AI Practice Lab
13. Question import screen

Suggested screenshot captions:

- Figure 1: Login Screen
- Figure 2: Registration and OTP Verification
- Figure 3: Student Dashboard with Available Exams
- Figure 4: Admin Dashboard for Exam Management
- Figure 5: Faculty Approval Workflow
- Figure 6: Faculty Dashboard for Student and Result Review
- Figure 7: Exam Instructions Page
- Figure 8: MCQ Examination Interface
- Figure 9: Coding Workspace with Run Code Feature
- Figure 10: Exam Result Screen
- Figure 11: Risk and Plagiarism Analytics
- Figure 12: AI Practice Lab Interface

## Conclusion

The Online Exam Portal provides a complete digital examination workflow that improves upon conventional and basic CBT systems by combining role-based access control, automated result handling, coding support, analytics, and proctoring assistance in one platform.

The project is especially useful for institutions that want to conduct remote or lab-based examinations with better control and visibility. The use of React, Express, MongoDB, Electron, JWT, and TensorFlow.js makes the solution modular and practical for real-world academic environments.

Future enhancement areas include:

- stronger anti-cheating controls
- live admin monitoring dashboard
- richer compiler sandboxing
- email notifications for approval and exam schedules
- downloadable result reports
- cloud deployment and scaling support

## References

1. React Documentation. Built-in React Hooks. https://react.dev/reference/react/hooks
2. React Router Documentation. Routes Component Reference. https://reactrouter.com/api/components/Routes
3. Express Documentation. Routing. https://expressjs.com/en/guide/routing.html
4. Express Documentation. Using Middleware. https://expressjs.com/en/guide/using-middleware
5. Mongoose Documentation. Models. https://mongoosejs.com/docs/models.html
6. Mongoose Documentation. Middleware. https://mongoosejs.com/docs/middleware.html
7. RFC 7519. JSON Web Token (JWT). https://datatracker.ietf.org/doc/html/rfc7519
8. Electron Documentation. Using Preload Scripts. https://www.electronjs.org/docs/latest/tutorial/tutorial-preload
9. TensorFlow.js Documentation. Pre-trained Models. https://www.tensorflow.org/js/models
10. Ollama Documentation. API Introduction. https://docs.ollama.com/api
11. Ollama Documentation. Chat API. https://docs.ollama.com/api/chat
12. Atoum, Y., Chen, L., Liu, A. X., Hsu, S. D. H., and Liu, X. Automated Online Exam Proctoring. IEEE Transactions on Multimedia, 2017. https://www.researchgate.net/publication/312676827_Automated_Online_Exam_Proctoring
13. Manurung, A., Fildzah, A., and Rajagukguk, J. Computer Based Test (CBT) System for Student Academic Examination, 2019. https://www.researchgate.net/publication/336422216_Computer_Based_Test_CBT_System_for_Student_Academic_Examination
14. Beevi, H. Online Exam Proctoring: A Comprehensive Review and Critical Analysis, 2025. https://www.researchgate.net/publication/396041680_Online_Exam_Proctoring_A_Comprehensive_Review_and_Critical_Analysis
