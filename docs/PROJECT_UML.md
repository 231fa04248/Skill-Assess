# Online Exam Portal UML

This document captures the current project structure and key runtime flows from the codebase in `src/`, `backend/`, and `electron/`.

These diagrams use Mermaid, so they can be previewed in editors and Markdown viewers that support Mermaid rendering.

## 1. Domain Class Diagram

```mermaid
classDiagram
direction LR

class User {
  +String name
  +String email
  +String password
  +String role
  +String approvalStatus
  +Date approvalReviewedAt
  +String approvalReviewedBy
  +String college
  +String branch
  +String year
  +Boolean isActive
  +comparePassword(enteredPassword)
}

class Exam {
  +String examName
  +String description
  +String createdBy
  +String date
  +String startTime
  +String endTime
  +Number duration
  +String examType
  +Number totalMarks
  +String instructions
  +String status
}

class Question {
  +String examName
  +String type
  +String question
  +String[] options
  +String answer
  +Number marks
  +Number negativeMarks
  +String title
  +String description
  +String inputFormat
  +String outputFormat
  +String constraints
  +Object[] sampleCases
  +Object[] hiddenCases
  +String difficulty
  +String createdBy
}

class CodingDetail {
  +String questionId
  +String title
  +String language
  +Number passed
  +Number total
}

class CodingSubmission {
  +String questionId
  +String title
  +String language
  +String code
  +Date submittedAt
}

class ProctorIncident {
  +String type
  +String message
  +Number severity
  +Date occurredAt
}

class ProctoringSummary {
  +Number riskScore
  +Number warnings
  +String riskLevel
  +String cameraStatus
  +String faceStatus
  +Boolean detectorSupported
  +String phoneStatus
  +Number phoneCount
  +Object eventCounts
}

class Result {
  +String email
  +String examName
  +Number score
  +Number total
  +Number percentage
  +Number mcqScore
  +Number codingScore
  +Number warnings
  +Boolean isMalpractice
  +String status
  +Date submittedAt
}

User "1" --> "0..*" Result : submits
Exam "1" --> "0..*" Question : contains
Exam "1" --> "0..*" Result : produces
Result "1" *-- "0..*" CodingDetail
Result "1" *-- "0..*" CodingSubmission
Result "1" *-- "1" ProctoringSummary
ProctoringSummary "1" *-- "0..*" ProctorIncident
```

Note: the current MongoDB schemas link `User`, `Exam`, `Question`, and `Result` logically through fields such as `email` and `examName`, rather than through Mongoose object references.

## 2. Application Structure Diagram

```mermaid
classDiagram
direction TB

class ReactClient {
  +publicPages()
  +studentPortal()
  +adminPortal()
  +facultyPortal()
  +examPages()
}

class ApiClient {
  +apiFetch()
  +apiJson()
  +authHeaders()
}

class AuthUtils {
  +saveSession()
  +clearSession()
  +bootstrapSessionFromLaunchUrl()
}

class ExamLockdownHook {
  +useExamLockdown()
}

class ProctoringHook {
  +useProctoringMonitor()
}

class FaceDetectionHook {
  +useFaceDetection()
}

class TensorflowModels {
  +BlazeFace
  +CocoSsd
}

class ExpressServer {
  +mountAuthRoutes()
  +mountExamRoutes()
  +mountQuestionRoutes()
  +mountResultRoutes()
  +mountPracticeRoutes()
  +mountSecureBrowserRoutes()
  +runCode()
  +submitCode()
}

class AuthMiddleware {
  +authenticateToken()
  +authorizeRoles()
}

class AuthRoutes {
  +requestRegisterOtp()
  +verifyRegisterOtp()
  +login()
  +facultyRequests()
}

class ExamRoutes {
  +create()
  +list()
  +getByName()
  +update()
  +delete()
}

class QuestionRoutes {
  +add()
  +list()
  +byExam()
  +importFromDocument()
  +delete()
}

class ResultRoutes {
  +add()
  +list()
  +userResults()
  +examResults()
  +analytics()
  +insights()
}

class PracticeRoutes {
  +generate()
}

class SecureBrowserRoutes {
  +launch()
}

class MongoModels {
  +UserModel
  +ExamModel
  +QuestionModel
  +ResultModel
}

class QuestionImportService {
  +importQuestionsFromDocument()
}

class AiPracticeService {
  +generatePracticeSession()
}

class PlagiarismService {
  +analyzePlagiarismMatches()
}

class ElectronMain {
  +createWindow()
  +applyExamMode()
  +blockShortcuts()
}

class PreloadBridge {
  +getState()
  +setExamMode()
  +onViolation()
}

class AiProviders {
  +Ollama
  +OpenAIResponses
}

ReactClient --> ApiClient
ReactClient --> AuthUtils
ReactClient --> ExamLockdownHook
ReactClient --> ProctoringHook
ProctoringHook --> FaceDetectionHook
FaceDetectionHook --> TensorflowModels
ApiClient --> ExpressServer
ExpressServer --> AuthMiddleware
ExpressServer --> AuthRoutes
ExpressServer --> ExamRoutes
ExpressServer --> QuestionRoutes
ExpressServer --> ResultRoutes
ExpressServer --> PracticeRoutes
ExpressServer --> SecureBrowserRoutes
AuthRoutes --> MongoModels
ExamRoutes --> MongoModels
QuestionRoutes --> MongoModels
ResultRoutes --> MongoModels
QuestionRoutes --> QuestionImportService
ResultRoutes --> PlagiarismService
PracticeRoutes --> AiPracticeService
QuestionImportService --> AiProviders
AiPracticeService --> AiProviders
SecureBrowserRoutes --> ElectronMain : spawns launch.js
ElectronMain --> PreloadBridge
PreloadBridge --> ReactClient : secureBrowser API
```

## 3. Sequence Diagram: Secured Exam Attempt

```mermaid
sequenceDiagram
actor Student
participant Dashboard as StudentDashboard
participant SecureRoute as SecureBrowserRoutes
participant Electron as ElectronSecureBrowser
participant App as ReactApp
participant ExamApi as ExamRoutes
participant QuestionApi as QuestionRoutes
participant RunApi as RunAndSubmitCode
participant ResultApi as ResultRoutes
database DB as MongoDB

Student->>Dashboard: Click Start Exam
Dashboard->>SecureRoute: POST launch(examName, JWT)
SecureRoute->>DB: Read Exam
SecureRoute-->>Dashboard: Launch confirmed
SecureRoute->>Electron: Spawn electron/launch.js
Electron->>App: Open app with token in hash URL
App->>App: bootstrapSessionFromLaunchUrl()
Student->>App: Start from Instructions page
App->>ExamApi: GET exam by name
ExamApi-->>App: Exam details
App->>QuestionApi: GET questions for exam
QuestionApi-->>App: MCQ and coding questions
App->>App: Enable lockdown and proctoring

loop Optional code run
  Student->>App: Run code sample
  App->>RunApi: POST /api/run
  RunApi-->>App: Output or runtime error
end

Student->>App: Submit exam
App->>RunApi: POST /api/submit-code
RunApi-->>App: Hidden testcase verdicts
App->>ResultApi: POST /api/results/add
ResultApi->>DB: Save Result document
ResultApi-->>App: Result stored
App-->>Student: Navigate to Result page
```

## 4. State Diagram: Faculty Signup Approval

```mermaid
stateDiagram-v2
[*] --> OtpRequested : request-register-otp
OtpRequested --> StudentApproved : verify-register-otp / role=student
OtpRequested --> FacultyPending : verify-register-otp / role=faculty

StudentApproved --> LoginAllowed

FacultyPending --> LoginBlocked : faculty tries login
FacultyPending --> FacultyApproved : admin approves
FacultyPending --> FacultyRejected : admin rejects

FacultyApproved --> LoginAllowed
FacultyRejected --> LoginBlocked
FacultyRejected --> FacultyApproved : admin approves later
```
