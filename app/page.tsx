'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { FiMic, FiBarChart2, FiClock, FiPlay, FiSquare, FiSearch, FiChevronDown, FiChevronUp, FiDownload, FiRefreshCw, FiAlertTriangle, FiTrendingUp, FiTrendingDown, FiMinus, FiStar, FiCheck, FiX, FiPhoneCall, FiPhoneOff, FiMicOff, FiLoader, FiInfo } from 'react-icons/fi'

// ============ CONSTANTS ============

const VOICE_AGENT_ID = '69930c1dcb2b470c78df0018'
const ANALYZER_AGENT_ID = '69930bfe3f10687c1b7335fa'

const COURSES = [
  'Introduction to AI',
  'Data Science 101',
  'Web Development',
  'Machine Learning',
  'Cloud Computing',
]

const AGENTS = [
  { id: VOICE_AGENT_ID, name: 'Feedback Interviewer Agent', purpose: 'Conducts adaptive voice-based course feedback interviews' },
  { id: ANALYZER_AGENT_ID, name: 'Feedback Analyzer Agent', purpose: 'Analyzes feedback trends, sentiment, and generates summary reports' },
]

// ============ TYPES ============

interface TranscriptEntry {
  role: 'agent' | 'user'
  text: string
  timestamp: string
}

interface SentimentBreakdown {
  positive: number
  neutral: number
  negative: number
}

interface KeyTheme {
  name: string
  count: number
  sentiment: string
  description: string
}

interface Trend {
  metric: string
  direction: string
  details: string
}

interface TopIssue {
  issue: string
  severity: string
  affected_count: number
}

interface Highlight {
  highlight: string
  supporting_data: string
}

interface RatingDistribution {
  [key: string]: number
}

interface FiltersApplied {
  date_range: string
  course: string
  rating_range: string
}

interface AnalyzerResponse {
  summary?: string
  total_sessions?: number
  average_rating?: number
  completion_rate?: number
  sentiment_breakdown?: SentimentBreakdown
  key_themes?: KeyTheme[]
  trends?: Trend[]
  recommendations?: string[]
  top_issues?: TopIssue[]
  highlights?: Highlight[]
  rating_distribution?: RatingDistribution
  filters_applied?: FiltersApplied
}

interface MockSession {
  id: string
  date: string
  courseName: string
  studentId: string
  rating: number
  completed: boolean
  duration: string
  questionCount: number
  transcript: TranscriptEntry[]
}

// ============ MOCK DATA ============

const MOCK_SESSIONS: MockSession[] = [
  {
    id: 'SES-001',
    date: '2025-02-14',
    courseName: 'Introduction to AI',
    studentId: 'STU-2847',
    rating: 8,
    completed: true,
    duration: '6m 32s',
    questionCount: 7,
    transcript: [
      { role: 'agent', text: 'Welcome! I would like to ask you about your experience with the Introduction to AI course. On a scale of 1 to 10, how would you rate the overall course?', timestamp: '0:00' },
      { role: 'user', text: 'I would give it an 8. The content was really engaging and the hands-on labs were great.', timestamp: '0:15' },
      { role: 'agent', text: 'That is a strong rating. What specific aspect of the labs did you find most valuable?', timestamp: '0:28' },
      { role: 'user', text: 'The neural network lab where we built a classifier from scratch. It really helped me understand backpropagation.', timestamp: '0:42' },
      { role: 'agent', text: 'Excellent. Were there any areas where you felt the course could improve?', timestamp: '1:05' },
      { role: 'user', text: 'The pace in the first two weeks was a bit slow. I think we could have gotten to the interesting stuff faster.', timestamp: '1:18' },
      { role: 'agent', text: 'Thank you for that feedback. How was the instructor support when you had questions?', timestamp: '1:40' },
      { role: 'user', text: 'Very responsive. The teaching assistants were always available in office hours.', timestamp: '1:52' },
    ],
  },
  {
    id: 'SES-002',
    date: '2025-02-13',
    courseName: 'Data Science 101',
    studentId: 'STU-1293',
    rating: 6,
    completed: true,
    duration: '8m 15s',
    questionCount: 9,
    transcript: [
      { role: 'agent', text: 'Hello! Let us discuss your experience with Data Science 101. How would you rate the course overall from 1 to 10?', timestamp: '0:00' },
      { role: 'user', text: 'About a 6. It was okay but I expected more practical projects.', timestamp: '0:12' },
      { role: 'agent', text: 'I understand. Can you tell me more about what kind of projects you were hoping for?', timestamp: '0:25' },
      { role: 'user', text: 'Real-world datasets. We mostly worked with toy datasets and I wanted to tackle something messy and real.', timestamp: '0:38' },
      { role: 'agent', text: 'That is valuable feedback. How did you find the balance between theory and practice?', timestamp: '0:55' },
      { role: 'user', text: 'Too heavy on theory. The statistical foundations section dragged on for three weeks.', timestamp: '1:08' },
    ],
  },
  {
    id: 'SES-003',
    date: '2025-02-12',
    courseName: 'Web Development',
    studentId: 'STU-4521',
    rating: 9,
    completed: true,
    duration: '5m 48s',
    questionCount: 6,
    transcript: [
      { role: 'agent', text: 'Welcome! I would love to hear your feedback on the Web Development course. What rating would you give it?', timestamp: '0:00' },
      { role: 'user', text: 'A solid 9! Best course I have taken. The project-based approach was amazing.', timestamp: '0:10' },
      { role: 'agent', text: 'That is wonderful to hear. What made the project-based approach work so well for you?', timestamp: '0:22' },
      { role: 'user', text: 'We built a real application week by week. By the end I had a portfolio piece I could show employers.', timestamp: '0:35' },
    ],
  },
  {
    id: 'SES-004',
    date: '2025-02-11',
    courseName: 'Machine Learning',
    studentId: 'STU-7834',
    rating: 4,
    completed: false,
    duration: '3m 22s',
    questionCount: 4,
    transcript: [
      { role: 'agent', text: 'Hi there! Can you share your thoughts on the Machine Learning course? How would you rate it?', timestamp: '0:00' },
      { role: 'user', text: 'Honestly, a 4. The prerequisites were not clearly stated and I felt lost from week two.', timestamp: '0:14' },
      { role: 'agent', text: 'I am sorry to hear that. Can you elaborate on which topics felt most challenging?', timestamp: '0:30' },
      { role: 'user', text: 'The math. I was not prepared for the level of linear algebra and calculus required.', timestamp: '0:45' },
    ],
  },
  {
    id: 'SES-005',
    date: '2025-02-10',
    courseName: 'Cloud Computing',
    studentId: 'STU-5612',
    rating: 7,
    completed: true,
    duration: '7m 05s',
    questionCount: 8,
    transcript: [
      { role: 'agent', text: 'Hello! I would like to gather your feedback on the Cloud Computing course. What is your overall rating?', timestamp: '0:00' },
      { role: 'user', text: 'I would say 7. Good content but the cloud credits ran out too quickly.', timestamp: '0:12' },
      { role: 'agent', text: 'That is a common concern. How did the credit limitation affect your learning?', timestamp: '0:25' },
      { role: 'user', text: 'I could not experiment freely. I had to be very careful about which services I tried.', timestamp: '0:38' },
    ],
  },
  {
    id: 'SES-006',
    date: '2025-02-09',
    courseName: 'Introduction to AI',
    studentId: 'STU-9103',
    rating: 7,
    completed: true,
    duration: '6m 10s',
    questionCount: 7,
    transcript: [
      { role: 'agent', text: 'Welcome! Please share your feedback on Introduction to AI. How do you rate the course?', timestamp: '0:00' },
      { role: 'user', text: 'A 7. Solid fundamentals but I wish there were more advanced elective topics.', timestamp: '0:11' },
      { role: 'agent', text: 'What advanced topics would you have liked to see covered?', timestamp: '0:24' },
      { role: 'user', text: 'Reinforcement learning and generative AI. Those are the hottest areas right now.', timestamp: '0:36' },
    ],
  },
]

const SAMPLE_ANALYZER_DATA: AnalyzerResponse = {
  summary: '## Course Feedback Analysis Report\n\nAcross **47 feedback sessions** collected over the past month, student sentiment is predominantly positive with an **average rating of 7.2/10**. Key strengths include hands-on lab experiences and responsive instructor support. Areas for improvement center around course pacing, prerequisite clarity, and access to real-world datasets.\n\n### Key Findings\n- Web Development consistently receives the highest ratings\n- Machine Learning shows declining satisfaction due to prerequisite gaps\n- Students strongly prefer project-based learning approaches',
  total_sessions: 47,
  average_rating: 7.2,
  completion_rate: 82.5,
  sentiment_breakdown: { positive: 63, neutral: 22, negative: 15 },
  key_themes: [
    { name: 'Hands-on Labs', count: 34, sentiment: 'positive', description: 'Students highly value practical, hands-on lab exercises that reinforce theoretical concepts' },
    { name: 'Course Pacing', count: 28, sentiment: 'negative', description: 'Multiple students report issues with pacing - either too slow at start or too fast during advanced topics' },
    { name: 'Instructor Support', count: 22, sentiment: 'positive', description: 'Teaching assistants and office hours receive consistently positive feedback' },
    { name: 'Real-world Projects', count: 19, sentiment: 'positive', description: 'Project-based courses with real-world applications are preferred over theory-heavy formats' },
    { name: 'Prerequisites', count: 15, sentiment: 'negative', description: 'Unclear or insufficient prerequisite guidance leads to frustration in advanced courses' },
  ],
  trends: [
    { metric: 'Overall Satisfaction', direction: 'improving', details: 'Average rating increased from 6.8 to 7.2 over the past 3 months' },
    { metric: 'Completion Rate', direction: 'stable', details: 'Hovering around 82-84% consistently' },
    { metric: 'ML Course Rating', direction: 'declining', details: 'Dropped from 6.5 to 4.8 as course difficulty increased without matching support' },
    { metric: 'Web Dev Satisfaction', direction: 'improving', details: 'Rose to 9.1 after switching to project-based curriculum' },
  ],
  recommendations: [
    'Add prerequisite assessment quizzes for Machine Learning and Data Science courses',
    'Expand cloud computing credits allocation by 50% to enable more experimentation',
    'Implement project-based learning modules across all courses following Web Development success model',
    'Restructure course pacing to front-load engaging content and integrate theory incrementally',
    'Create a student mentorship program pairing advanced students with beginners',
  ],
  top_issues: [
    { issue: 'Insufficient prerequisite guidance for advanced courses', severity: 'high', affected_count: 15 },
    { issue: 'Cloud computing credits exhausted before course completion', severity: 'medium', affected_count: 12 },
    { issue: 'Theory-heavy sections without practical application', severity: 'high', affected_count: 18 },
    { issue: 'Slow pacing in introductory weeks', severity: 'low', affected_count: 8 },
  ],
  highlights: [
    { highlight: 'Web Development course rated 9.1/10 average', supporting_data: '95% of students cited project-based approach as the primary driver' },
    { highlight: 'Teaching assistant responsiveness rated excellent', supporting_data: 'Average response time under 2 hours during business days' },
    { highlight: 'Neural network lab is most popular assignment', supporting_data: '89% of AI course students rated it as their favorite learning experience' },
  ],
  rating_distribution: { '1': 1, '2': 2, '3': 3, '4': 5, '5': 4, '6': 6, '7': 10, '8': 8, '9': 5, '10': 3 },
  filters_applied: { date_range: 'Last 30 days', course: 'All Courses', rating_range: '1-10' },
}

// ============ HELPERS ============

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-[hsl(160,35%,8%)]">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-[hsl(160,35%,8%)]">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-[hsl(160,35%,8%)]">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm text-[hsl(160,25%,40%)]">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm text-[hsl(160,25%,40%)]">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-[hsl(160,25%,40%)] leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold text-[hsl(160,35%,8%)]">{part}</strong> : part
  )
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

// ============ SUB-COMPONENTS ============

function WaveformBars({ active, isSpeaking }: { active: boolean; isSpeaking: boolean }) {
  const barCount = 24
  const [heights, setHeights] = useState<number[]>(Array(barCount).fill(8))

  useEffect(() => {
    if (!active) {
      setHeights(Array(barCount).fill(8))
      return
    }
    const interval = setInterval(() => {
      setHeights(prev => prev.map(() => Math.max(8, Math.floor(Math.random() * 56) + 8)))
    }, 200)
    return () => clearInterval(interval)
  }, [active])

  return (
    <div className="flex items-center justify-center gap-[3px] h-16">
      {heights.map((h, i) => (
        <div
          key={i}
          className="w-[3px] rounded-full transition-all duration-200"
          style={{
            height: `${h}px`,
            backgroundColor: isSpeaking ? 'hsl(160, 85%, 35%)' : 'hsl(160, 25%, 65%)',
          }}
        />
      ))}
    </div>
  )
}

function SeverityBadge({ severity }: { severity: string }) {
  const s = (severity || '').toLowerCase()
  if (s === 'high') return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[hsl(0,84%,95%)] text-[hsl(0,84%,40%)]">High</span>
  if (s === 'medium') return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[hsl(45,95%,90%)] text-[hsl(45,70%,30%)]">Medium</span>
  return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[hsl(160,30%,90%)] text-[hsl(160,50%,30%)]">Low</span>
}

function TrendIcon({ direction }: { direction: string }) {
  const d = (direction || '').toLowerCase()
  if (d === 'improving' || d === 'up') return <FiTrendingUp className="text-[hsl(160,85%,35%)]" size={16} />
  if (d === 'declining' || d === 'down') return <FiTrendingDown className="text-[hsl(0,84%,60%)]" size={16} />
  return <FiMinus className="text-[hsl(160,25%,40%)]" size={16} />
}

function RatingBadge({ rating }: { rating: number }) {
  let color = 'bg-[hsl(160,85%,35%)] text-white'
  if (rating < 5) color = 'bg-[hsl(0,84%,60%)] text-white'
  else if (rating < 7) color = 'bg-[hsl(45,95%,50%)] text-[hsl(45,70%,15%)]'
  return <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold ${color}`}>{rating}</span>
}

function SkeletonCard() {
  return (
    <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-5 animate-pulse">
      <div className="h-4 bg-[hsl(160,25%,85%)] rounded w-1/3 mb-3" />
      <div className="h-3 bg-[hsl(160,25%,88%)] rounded w-full mb-2" />
      <div className="h-3 bg-[hsl(160,25%,88%)] rounded w-2/3" />
    </div>
  )
}

function MetricCard({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) {
  return (
    <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-[hsl(160,25%,40%)] uppercase tracking-wider">{label}</span>
        <span className="text-[hsl(160,85%,35%)]">{icon}</span>
      </div>
      <div className="text-2xl font-semibold text-[hsl(160,35%,8%)] tracking-tight">{value}</div>
    </div>
  )
}

// ============ MAIN COMPONENT ============

export default function Page() {
  // Navigation
  const [activeScreen, setActiveScreen] = useState<'feedback' | 'dashboard' | 'history'>('feedback')
  const [sampleData, setSampleData] = useState(false)

  // Voice call state
  const [selectedCourse, setSelectedCourse] = useState(COURSES[0])
  const [callState, setCallState] = useState<'idle' | 'connecting' | 'active' | 'complete' | 'error'>('idle')
  const [isMuted, setIsMuted] = useState(false)
  const isMutedRef = useRef(false)
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false)
  const [elapsedTime, setElapsedTime] = useState(0)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [isThinking, setIsThinking] = useState(false)
  const [callError, setCallError] = useState('')
  const [questionCount, setQuestionCount] = useState(0)

  // Voice refs
  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const nextPlayTimeRef = useRef(0)
  const sampleRateRef = useRef(24000)
  const playbackContextRef = useRef<AudioContext | null>(null)

  // Dashboard state
  const [analyzerData, setAnalyzerData] = useState<AnalyzerResponse | null>(null)
  const [analyzerLoading, setAnalyzerLoading] = useState(false)
  const [analyzerError, setAnalyzerError] = useState('')
  const [filterCourse, setFilterCourse] = useState('All Courses')
  const [filterDateFrom, setFilterDateFrom] = useState('')
  const [filterDateTo, setFilterDateTo] = useState('')
  const [filterRatingMin, setFilterRatingMin] = useState(1)
  const [filterRatingMax, setFilterRatingMax] = useState(10)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // History state
  const [selectedSession, setSelectedSession] = useState<MockSession | null>(null)
  const [historySearch, setHistorySearch] = useState('')
  const [historySortBy, setHistorySortBy] = useState<'date' | 'rating' | 'course'>('date')

  // ============ VOICE CALL LOGIC ============

  const startCall = useCallback(async () => {
    setCallState('connecting')
    setCallError('')
    setTranscript([])
    setElapsedTime(0)
    setQuestionCount(0)
    setIsAgentSpeaking(false)
    setIsThinking(false)
    nextPlayTimeRef.current = 0

    try {
      // Step 1: Start session
      const sessionRes = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID }),
      })

      if (!sessionRes.ok) {
        throw new Error(`Session start failed: ${sessionRes.status}`)
      }

      const sessionData = await sessionRes.json()
      const wsUrl = sessionData?.wsUrl
      const serverSampleRate = sessionData?.audioConfig?.sampleRate || 24000
      sampleRateRef.current = serverSampleRate

      if (!wsUrl) throw new Error('No WebSocket URL received')

      // Step 2: Get microphone
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaStreamRef.current = stream

      // Step 3: Create audio context for capture
      const captureCtx = new AudioContext({ sampleRate: serverSampleRate })
      audioContextRef.current = captureCtx

      // Step 4: Create playback context
      const playbackCtx = new AudioContext({ sampleRate: serverSampleRate })
      playbackContextRef.current = playbackCtx

      // Step 5: Connect WebSocket
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setCallState('active')
        setActiveAgentId(VOICE_AGENT_ID)

        // Start timer
        timerRef.current = setInterval(() => {
          setElapsedTime(prev => prev + 1)
        }, 1000)

        // Set up audio capture
        const source = captureCtx.createMediaStreamSource(stream)
        const processor = captureCtx.createScriptProcessor(4096, 1, 1)
        processorRef.current = processor

        // Silent gain to prevent echo
        const silentGain = captureCtx.createGain()
        silentGain.gain.value = 0
        silentGain.connect(captureCtx.destination)

        source.connect(processor)
        processor.connect(silentGain)

        processor.onaudioprocess = (e) => {
          if (isMutedRef.current) return
          if (ws.readyState !== WebSocket.OPEN) return

          const float32Data = e.inputBuffer.getChannelData(0)
          const int16Data = new Int16Array(float32Data.length)
          for (let i = 0; i < float32Data.length; i++) {
            const s = Math.max(-1, Math.min(1, float32Data[i]))
            int16Data[i] = s < 0 ? s * 0x8000 : s * 0x7fff
          }

          const uint8Array = new Uint8Array(int16Data.buffer)
          let binary = ''
          for (let i = 0; i < uint8Array.length; i++) {
            binary += String.fromCharCode(uint8Array[i])
          }
          const base64 = btoa(binary)

          ws.send(JSON.stringify({
            type: 'audio',
            audio: base64,
            sampleRate: serverSampleRate,
          }))
        }
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)

          if (msg.type === 'audio' && msg.audio) {
            setIsAgentSpeaking(true)
            // Decode base64 to Int16 and play
            const binaryStr = atob(msg.audio)
            const bytes = new Uint8Array(binaryStr.length)
            for (let i = 0; i < binaryStr.length; i++) {
              bytes[i] = binaryStr.charCodeAt(i)
            }
            const int16 = new Int16Array(bytes.buffer)
            const float32 = new Float32Array(int16.length)
            for (let i = 0; i < int16.length; i++) {
              float32[i] = int16[i] / 32768
            }

            const pCtx = playbackContextRef.current
            if (pCtx && pCtx.state !== 'closed') {
              const audioBuffer = pCtx.createBuffer(1, float32.length, sampleRateRef.current)
              audioBuffer.getChannelData(0).set(float32)
              const sourceNode = pCtx.createBufferSource()
              sourceNode.buffer = audioBuffer

              sourceNode.connect(pCtx.destination)

              const now = pCtx.currentTime
              const startTime = Math.max(now, nextPlayTimeRef.current)
              sourceNode.start(startTime)
              nextPlayTimeRef.current = startTime + audioBuffer.duration

              sourceNode.onended = () => {
                if (pCtx.currentTime >= nextPlayTimeRef.current - 0.05) {
                  setIsAgentSpeaking(false)
                }
              }
            }
          } else if (msg.type === 'transcript') {
            const role = msg.role === 'user' ? 'user' : 'agent'
            const now = new Date()
            const ts = `${now.getMinutes()}:${now.getSeconds().toString().padStart(2, '0')}`
            setTranscript(prev => [...prev, { role, text: msg.text || msg.transcript || '', timestamp: ts }])
            if (role === 'agent') {
              setQuestionCount(prev => prev + 1)
            }
            setIsThinking(false)
          } else if (msg.type === 'thinking') {
            setIsThinking(true)
          } else if (msg.type === 'clear') {
            setIsThinking(false)
          } else if (msg.type === 'error') {
            setCallError(msg.message || msg.error || 'Voice agent error')
            setCallState('error')
          }
        } catch {
          // ignore parse errors for non-JSON frames
        }
      }

      ws.onerror = () => {
        setCallError('WebSocket connection error')
        setCallState('error')
      }

      ws.onclose = () => {
        if (callState !== 'error') {
          setCallState('complete')
        }
        cleanupCall()
      }
    } catch (err: any) {
      setCallError(err?.message || 'Failed to start call')
      setCallState('error')
      cleanupCall()
    }
  }, [])

  const endCall = useCallback(() => {
    setCallState('complete')
    setActiveAgentId(null)
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.close()
    }
    cleanupCall()
  }, [])

  const cleanupCall = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop())
      mediaStreamRef.current = null
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    if (playbackContextRef.current && playbackContextRef.current.state !== 'closed') {
      playbackContextRef.current.close().catch(() => {})
      playbackContextRef.current = null
    }
    nextPlayTimeRef.current = 0
    wsRef.current = null
  }, [])

  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      isMutedRef.current = !prev
      return !prev
    })
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close()
      cleanupCall()
    }
  }, [cleanupCall])

  // ============ ANALYZER LOGIC ============

  const generateSummary = useCallback(async () => {
    setAnalyzerLoading(true)
    setAnalyzerError('')
    setActiveAgentId(ANALYZER_AGENT_ID)

    try {
      const courseFilter = filterCourse !== 'All Courses' ? ` for the course "${filterCourse}"` : ''
      const dateFilter = filterDateFrom && filterDateTo ? ` from ${filterDateFrom} to ${filterDateTo}` : ''
      const ratingFilter = filterRatingMin > 1 || filterRatingMax < 10 ? ` with ratings between ${filterRatingMin} and ${filterRatingMax}` : ''

      const message = `Generate a comprehensive summary of all course feedback sessions${courseFilter}${dateFilter}${ratingFilter}. Analyze trends, sentiment patterns, and provide actionable recommendations.`

      const result = await callAIAgent(message, ANALYZER_AGENT_ID)

      if (result.success) {
        const parsed = parseLLMJson(result.response)
        const data = parsed?.result || parsed || {}
        setAnalyzerData({
          summary: data?.summary ?? '',
          total_sessions: data?.total_sessions ?? 0,
          average_rating: data?.average_rating ?? 0,
          completion_rate: data?.completion_rate ?? 0,
          sentiment_breakdown: data?.sentiment_breakdown ?? { positive: 0, neutral: 0, negative: 0 },
          key_themes: Array.isArray(data?.key_themes) ? data.key_themes : [],
          trends: Array.isArray(data?.trends) ? data.trends : [],
          recommendations: Array.isArray(data?.recommendations) ? data.recommendations : [],
          top_issues: Array.isArray(data?.top_issues) ? data.top_issues : [],
          highlights: Array.isArray(data?.highlights) ? data.highlights : [],
          rating_distribution: data?.rating_distribution ?? {},
          filters_applied: data?.filters_applied ?? { date_range: '', course: '', rating_range: '' },
        })
      } else {
        setAnalyzerError(result?.error || 'Failed to generate summary')
      }
    } catch (err: any) {
      setAnalyzerError(err?.message || 'An error occurred')
    } finally {
      setAnalyzerLoading(false)
      setActiveAgentId(null)
    }
  }, [filterCourse, filterDateFrom, filterDateTo, filterRatingMin, filterRatingMax])

  // ============ HISTORY LOGIC ============

  const filteredSessions = MOCK_SESSIONS.filter(s => {
    if (historySearch) {
      const q = historySearch.toLowerCase()
      return s.courseName.toLowerCase().includes(q) || s.studentId.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)
    }
    return true
  }).sort((a, b) => {
    if (historySortBy === 'date') return b.date.localeCompare(a.date)
    if (historySortBy === 'rating') return b.rating - a.rating
    return a.courseName.localeCompare(b.courseName)
  })

  const exportTranscript = useCallback((session: MockSession) => {
    const lines = session.transcript.map(t => `[${t.timestamp}] ${t.role === 'agent' ? 'Agent' : 'Student'}: ${t.text}`)
    const content = `Session: ${session.id}\nCourse: ${session.courseName}\nStudent: ${session.studentId}\nDate: ${session.date}\nRating: ${session.rating}/10\n\n--- Transcript ---\n\n${lines.join('\n\n')}`
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `transcript-${session.id}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }, [])

  // Sample data effect
  useEffect(() => {
    if (sampleData) {
      if (activeScreen === 'dashboard' && !analyzerData) {
        setAnalyzerData(SAMPLE_ANALYZER_DATA)
      }
      if (activeScreen === 'history' && !selectedSession) {
        setSelectedSession(MOCK_SESSIONS[0])
      }
      if (activeScreen === 'feedback' && callState === 'idle') {
        setTranscript([
          { role: 'agent', text: 'Welcome! I would like to ask you about your experience with the Introduction to AI course. On a scale of 1 to 10, how would you rate the overall course?', timestamp: '0:00' },
          { role: 'user', text: 'I would give it an 8. The content was really engaging and the hands-on labs were great.', timestamp: '0:15' },
          { role: 'agent', text: 'That is a strong rating. What specific aspect of the labs did you find most valuable?', timestamp: '0:28' },
        ])
        setQuestionCount(2)
      }
    } else {
      if (activeScreen === 'dashboard') {
        setAnalyzerData(null)
      }
      if (activeScreen === 'feedback' && callState === 'idle') {
        setTranscript([])
        setQuestionCount(0)
      }
    }
  }, [sampleData, activeScreen])

  // ============ DISPLAY DATA ============

  const displayData = sampleData && !analyzerData ? SAMPLE_ANALYZER_DATA : analyzerData

  const sentimentTotal = (displayData?.sentiment_breakdown?.positive ?? 0) + (displayData?.sentiment_breakdown?.neutral ?? 0) + (displayData?.sentiment_breakdown?.negative ?? 0)

  const ratingDist = displayData?.rating_distribution ?? {}
  const maxRating = Math.max(...Object.values(ratingDist).map(v => typeof v === 'number' ? v : 0), 1)

  // ============ RENDER ============

  const navItems = [
    { key: 'feedback' as const, label: 'Student Feedback', icon: <FiMic size={18} /> },
    { key: 'dashboard' as const, label: 'Admin Dashboard', icon: <FiBarChart2 size={18} /> },
    { key: 'history' as const, label: 'Session History', icon: <FiClock size={18} /> },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-[hsl(160,40%,94%)] via-[hsl(180,35%,93%)] to-[hsl(140,40%,94%)] text-[hsl(160,35%,8%)] font-sans tracking-tight leading-relaxed">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="w-64 backdrop-blur-[16px] bg-white/75 border-r border-white/[0.18] flex flex-col shrink-0">
          {/* Logo */}
          <div className="p-6 border-b border-[hsl(160,28%,88%)]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[0.875rem] bg-[hsl(160,85%,35%)] flex items-center justify-center">
                <FiMic className="text-white" size={18} />
              </div>
              <div>
                <h1 className="text-lg font-semibold tracking-tight text-[hsl(160,35%,8%)]">CourseVoice</h1>
                <p className="text-xs text-[hsl(160,25%,40%)]">AI Feedback Agent</p>
              </div>
            </div>
          </div>

          {/* Nav items */}
          <nav className="flex-1 p-4 space-y-1">
            {navItems.map(item => (
              <button
                key={item.key}
                onClick={() => setActiveScreen(item.key)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-[0.875rem] text-sm font-medium transition-all duration-200 ${activeScreen === item.key ? 'bg-[hsl(160,85%,35%)] text-white shadow-md shadow-[hsl(160,85%,35%)]/20' : 'text-[hsl(160,25%,40%)] hover:bg-[hsl(160,30%,93%)]'}`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          {/* Agent Info */}
          <div className="p-4 border-t border-[hsl(160,28%,88%)]">
            <div className="flex items-center gap-2 mb-3">
              <FiInfo size={14} className="text-[hsl(160,25%,40%)]" />
              <span className="text-xs font-medium text-[hsl(160,25%,40%)] uppercase tracking-wider">Agents</span>
            </div>
            {AGENTS.map(agent => (
              <div key={agent.id} className="mb-2 last:mb-0">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${activeAgentId === agent.id ? 'bg-[hsl(45,95%,50%)] animate-pulse' : 'bg-[hsl(160,85%,35%)]'}`} />
                  <span className="text-xs font-medium text-[hsl(160,35%,8%)] truncate">{agent.name}</span>
                </div>
                <p className="text-[10px] text-[hsl(160,25%,50%)] ml-4 leading-tight mt-0.5">{agent.purpose}</p>
              </div>
            ))}
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* Header */}
          <header className="backdrop-blur-[16px] bg-white/75 border-b border-white/[0.18] px-8 py-4 flex items-center justify-between shrink-0">
            <div>
              <h2 className="text-xl font-semibold text-[hsl(160,35%,8%)] tracking-tight">
                {activeScreen === 'feedback' && 'Student Feedback'}
                {activeScreen === 'dashboard' && 'Admin Dashboard'}
                {activeScreen === 'history' && 'Session History'}
              </h2>
              <p className="text-sm text-[hsl(160,25%,40%)]">
                {activeScreen === 'feedback' && 'Submit your course feedback via voice interview'}
                {activeScreen === 'dashboard' && 'Analyze and review aggregated feedback data'}
                {activeScreen === 'history' && 'Browse and review past feedback sessions'}
              </p>
            </div>
            <div className="flex items-center gap-4">
              {/* Sample Data Toggle */}
              <label className="flex items-center gap-2 cursor-pointer">
                <span className="text-xs font-medium text-[hsl(160,25%,40%)]">Sample Data</span>
                <button
                  onClick={() => setSampleData(prev => !prev)}
                  className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${sampleData ? 'bg-[hsl(160,85%,35%)]' : 'bg-[hsl(160,25%,80%)]'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${sampleData ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </label>
              {/* Role indicator */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[hsl(160,30%,93%)]">
                <div className="w-2 h-2 rounded-full bg-[hsl(160,85%,35%)]" />
                <span className="text-xs font-medium text-[hsl(160,35%,8%)]">
                  {activeScreen === 'feedback' ? 'Student' : 'Administrator'}
                </span>
              </div>
            </div>
          </header>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-8">
            {/* ============ FEEDBACK SCREEN ============ */}
            {activeScreen === 'feedback' && (
              <div className="max-w-3xl mx-auto space-y-6">
                {/* Course Selector */}
                <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6">
                  <label className="block text-sm font-medium text-[hsl(160,35%,8%)] mb-2">Select Course</label>
                  <div className="relative">
                    <select
                      value={selectedCourse}
                      onChange={e => setSelectedCourse(e.target.value)}
                      disabled={callState === 'active' || callState === 'connecting'}
                      className="w-full appearance-none bg-[hsl(160,35%,96%)] border border-[hsl(160,25%,85%)] rounded-[0.875rem] px-4 py-3 text-sm text-[hsl(160,35%,8%)] focus:outline-none focus:ring-2 focus:ring-[hsl(160,85%,35%)] disabled:opacity-50"
                    >
                      {COURSES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <FiChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[hsl(160,25%,40%)]" size={16} />
                  </div>
                </div>

                {/* Call Panel */}
                <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6">
                  {/* Idle State */}
                  {callState === 'idle' && (
                    <div className="text-center py-8">
                      <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[hsl(160,30%,93%)] flex items-center justify-center">
                        <FiPhoneCall className="text-[hsl(160,85%,35%)]" size={32} />
                      </div>
                      <h3 className="text-lg font-semibold text-[hsl(160,35%,8%)] mb-2">Ready to Share Your Feedback</h3>
                      <p className="text-sm text-[hsl(160,25%,40%)] mb-6 max-w-md mx-auto">
                        Start a voice call with our AI interviewer. You will be asked 5-10 questions about your experience with {selectedCourse}. The conversation adapts based on your responses.
                      </p>
                      <button
                        onClick={startCall}
                        className="inline-flex items-center gap-2 px-8 py-3 bg-[hsl(160,85%,35%)] text-white rounded-[0.875rem] font-medium text-sm hover:shadow-lg hover:shadow-[hsl(160,85%,35%)]/25 transition-all duration-300 hover:scale-[1.02]"
                      >
                        <FiPlay size={16} />
                        Start Feedback Call
                      </button>

                      {/* Sample transcript preview */}
                      {sampleData && transcript.length > 0 && (
                        <div className="mt-8 text-left">
                          <h4 className="text-sm font-medium text-[hsl(160,25%,40%)] mb-3">Sample Conversation Preview</h4>
                          <div className="space-y-3">
                            {transcript.map((entry, i) => (
                              <div key={i} className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] px-4 py-3 rounded-[0.875rem] text-sm ${entry.role === 'agent' ? 'bg-[hsl(160,30%,93%)] text-[hsl(160,35%,8%)]' : 'bg-[hsl(160,85%,35%)] text-white'}`}>
                                  <p>{entry.text}</p>
                                  <span className={`text-[10px] mt-1 block ${entry.role === 'agent' ? 'text-[hsl(160,25%,50%)]' : 'text-white/70'}`}>{entry.timestamp}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Connecting State */}
                  {callState === 'connecting' && (
                    <div className="text-center py-12">
                      <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[hsl(160,30%,93%)] flex items-center justify-center">
                        <FiLoader className="text-[hsl(160,85%,35%)] animate-spin" size={32} />
                      </div>
                      <h3 className="text-lg font-semibold text-[hsl(160,35%,8%)] mb-2">Connecting...</h3>
                      <p className="text-sm text-[hsl(160,25%,40%)]">Setting up your voice interview session</p>
                    </div>
                  )}

                  {/* Active Call State */}
                  {callState === 'active' && (
                    <div className="space-y-6">
                      {/* Call Info Bar */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full bg-[hsl(0,84%,60%)] animate-pulse" />
                          <span className="text-sm font-medium text-[hsl(160,35%,8%)]">Live Interview</span>
                          <span className="text-xs text-[hsl(160,25%,40%)] bg-[hsl(160,30%,93%)] px-2 py-0.5 rounded-full">{selectedCourse}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-sm font-mono text-[hsl(160,25%,40%)]">{formatTime(elapsedTime)}</span>
                          <span className="text-xs text-[hsl(160,25%,40%)] bg-[hsl(160,30%,93%)] px-2 py-0.5 rounded-full">Q{questionCount}</span>
                        </div>
                      </div>

                      {/* Waveform */}
                      <div className="py-4">
                        <WaveformBars active={true} isSpeaking={isAgentSpeaking} />
                        <p className="text-center text-xs text-[hsl(160,25%,40%)] mt-2">
                          {isThinking ? 'Agent is thinking...' : isAgentSpeaking ? 'Agent is speaking' : 'Listening to you'}
                        </p>
                      </div>

                      {/* Live Transcript */}
                      {transcript.length > 0 && (
                        <div className="max-h-64 overflow-y-auto space-y-3 border-t border-[hsl(160,28%,88%)] pt-4">
                          {transcript.map((entry, i) => (
                            <div key={i} className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                              <div className={`max-w-[80%] px-4 py-3 rounded-[0.875rem] text-sm ${entry.role === 'agent' ? 'bg-[hsl(160,30%,93%)] text-[hsl(160,35%,8%)]' : 'bg-[hsl(160,85%,35%)] text-white'}`}>
                                <p>{entry.text}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Call Controls */}
                      <div className="flex items-center justify-center gap-4 pt-4 border-t border-[hsl(160,28%,88%)]">
                        <button
                          onClick={toggleMute}
                          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 ${isMuted ? 'bg-[hsl(0,84%,60%)] text-white' : 'bg-[hsl(160,30%,93%)] text-[hsl(160,35%,8%)] hover:bg-[hsl(160,25%,85%)]'}`}
                        >
                          {isMuted ? <FiMicOff size={20} /> : <FiMic size={20} />}
                        </button>
                        <button
                          onClick={endCall}
                          className="w-14 h-14 rounded-full bg-[hsl(0,84%,60%)] text-white flex items-center justify-center hover:shadow-lg hover:shadow-[hsl(0,84%,60%)]/25 transition-all duration-200"
                        >
                          <FiPhoneOff size={22} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Complete State */}
                  {callState === 'complete' && (
                    <div className="text-center py-8">
                      <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[hsl(160,30%,93%)] flex items-center justify-center">
                        <FiCheck className="text-[hsl(160,85%,35%)]" size={32} />
                      </div>
                      <h3 className="text-lg font-semibold text-[hsl(160,35%,8%)] mb-2">Thank You for Your Feedback!</h3>
                      <p className="text-sm text-[hsl(160,25%,40%)] mb-2">Your voice interview for {selectedCourse} has been completed.</p>
                      <div className="inline-flex items-center gap-4 bg-[hsl(160,30%,93%)] rounded-[0.875rem] px-6 py-3 my-4">
                        <div className="text-center">
                          <p className="text-xs text-[hsl(160,25%,40%)]">Duration</p>
                          <p className="text-sm font-semibold text-[hsl(160,35%,8%)]">{formatTime(elapsedTime)}</p>
                        </div>
                        <div className="w-px h-8 bg-[hsl(160,28%,88%)]" />
                        <div className="text-center">
                          <p className="text-xs text-[hsl(160,25%,40%)]">Questions</p>
                          <p className="text-sm font-semibold text-[hsl(160,35%,8%)]">{questionCount}</p>
                        </div>
                        <div className="w-px h-8 bg-[hsl(160,28%,88%)]" />
                        <div className="text-center">
                          <p className="text-xs text-[hsl(160,25%,40%)]">Topics</p>
                          <p className="text-sm font-semibold text-[hsl(160,35%,8%)]">{transcript.length}</p>
                        </div>
                      </div>

                      {/* Transcript from call */}
                      {transcript.length > 0 && (
                        <div className="mt-6 text-left max-h-64 overflow-y-auto space-y-3">
                          <h4 className="text-sm font-medium text-[hsl(160,25%,40%)] mb-3">Interview Transcript</h4>
                          {transcript.map((entry, i) => (
                            <div key={i} className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                              <div className={`max-w-[80%] px-4 py-3 rounded-[0.875rem] text-sm ${entry.role === 'agent' ? 'bg-[hsl(160,30%,93%)] text-[hsl(160,35%,8%)]' : 'bg-[hsl(160,85%,35%)] text-white'}`}>
                                <p>{entry.text}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-6">
                        <button
                          onClick={() => { setCallState('idle'); setTranscript([]); setQuestionCount(0); setElapsedTime(0) }}
                          className="inline-flex items-center gap-2 px-6 py-2.5 bg-[hsl(160,85%,35%)] text-white rounded-[0.875rem] font-medium text-sm hover:shadow-lg hover:shadow-[hsl(160,85%,35%)]/25 transition-all duration-200"
                        >
                          <FiRefreshCw size={14} />
                          Start New Session
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Error State */}
                  {callState === 'error' && (
                    <div className="text-center py-8">
                      <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[hsl(0,84%,95%)] flex items-center justify-center">
                        <FiAlertTriangle className="text-[hsl(0,84%,60%)]" size={32} />
                      </div>
                      <h3 className="text-lg font-semibold text-[hsl(160,35%,8%)] mb-2">Connection Error</h3>
                      <p className="text-sm text-[hsl(0,84%,60%)] mb-6">{callError || 'Unable to establish voice connection. Please check your microphone permissions and try again.'}</p>
                      <button
                        onClick={() => { setCallState('idle'); setCallError('') }}
                        className="inline-flex items-center gap-2 px-6 py-2.5 bg-[hsl(160,85%,35%)] text-white rounded-[0.875rem] font-medium text-sm hover:shadow-lg hover:shadow-[hsl(160,85%,35%)]/25 transition-all duration-200"
                      >
                        <FiRefreshCw size={14} />
                        Try Again
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ============ DASHBOARD SCREEN ============ */}
            {activeScreen === 'dashboard' && (
              <div className="space-y-6">
                {/* Metrics Row */}
                {displayData && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <MetricCard label="Total Sessions" value={displayData?.total_sessions ?? 0} icon={<FiBarChart2 size={20} />} />
                    <MetricCard label="Avg Rating" value={`${displayData?.average_rating ?? 0}/10`} icon={<FiStar size={20} />} />
                    <MetricCard label="Completion Rate" value={`${displayData?.completion_rate ?? 0}%`} icon={<FiCheck size={20} />} />
                    <MetricCard
                      label="Top Sentiment"
                      value={
                        (displayData?.sentiment_breakdown?.positive ?? 0) >= (displayData?.sentiment_breakdown?.negative ?? 0)
                          ? 'Positive'
                          : 'Negative'
                      }
                      icon={<FiTrendingUp size={20} />}
                    />
                  </div>
                )}

                {/* Filters */}
                <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-5">
                  <div className="flex flex-wrap items-end gap-4">
                    <div className="flex-1 min-w-[160px]">
                      <label className="block text-xs font-medium text-[hsl(160,25%,40%)] mb-1">Course</label>
                      <select
                        value={filterCourse}
                        onChange={e => setFilterCourse(e.target.value)}
                        className="w-full bg-[hsl(160,35%,96%)] border border-[hsl(160,25%,85%)] rounded-[0.875rem] px-3 py-2 text-sm text-[hsl(160,35%,8%)] focus:outline-none focus:ring-2 focus:ring-[hsl(160,85%,35%)]"
                      >
                        <option>All Courses</option>
                        {COURSES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div className="min-w-[130px]">
                      <label className="block text-xs font-medium text-[hsl(160,25%,40%)] mb-1">From</label>
                      <input
                        type="date"
                        value={filterDateFrom}
                        onChange={e => setFilterDateFrom(e.target.value)}
                        className="w-full bg-[hsl(160,35%,96%)] border border-[hsl(160,25%,85%)] rounded-[0.875rem] px-3 py-2 text-sm text-[hsl(160,35%,8%)] focus:outline-none focus:ring-2 focus:ring-[hsl(160,85%,35%)]"
                      />
                    </div>
                    <div className="min-w-[130px]">
                      <label className="block text-xs font-medium text-[hsl(160,25%,40%)] mb-1">To</label>
                      <input
                        type="date"
                        value={filterDateTo}
                        onChange={e => setFilterDateTo(e.target.value)}
                        className="w-full bg-[hsl(160,35%,96%)] border border-[hsl(160,25%,85%)] rounded-[0.875rem] px-3 py-2 text-sm text-[hsl(160,35%,8%)] focus:outline-none focus:ring-2 focus:ring-[hsl(160,85%,35%)]"
                      />
                    </div>
                    <div className="min-w-[100px]">
                      <label className="block text-xs font-medium text-[hsl(160,25%,40%)] mb-1">Rating {filterRatingMin}-{filterRatingMax}</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={1}
                          max={10}
                          value={filterRatingMin}
                          onChange={e => setFilterRatingMin(Number(e.target.value))}
                          className="w-full accent-[hsl(160,85%,35%)]"
                        />
                        <input
                          type="range"
                          min={1}
                          max={10}
                          value={filterRatingMax}
                          onChange={e => setFilterRatingMax(Number(e.target.value))}
                          className="w-full accent-[hsl(160,85%,35%)]"
                        />
                      </div>
                    </div>
                    <button
                      onClick={generateSummary}
                      disabled={analyzerLoading}
                      className="inline-flex items-center gap-2 px-6 py-2.5 bg-[hsl(160,85%,35%)] text-white rounded-[0.875rem] font-medium text-sm hover:shadow-lg hover:shadow-[hsl(160,85%,35%)]/25 transition-all duration-200 disabled:opacity-50"
                    >
                      {analyzerLoading ? <FiLoader className="animate-spin" size={16} /> : <FiBarChart2 size={16} />}
                      Generate Summary
                    </button>
                  </div>
                </div>

                {/* Loading */}
                {analyzerLoading && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                  </div>
                )}

                {/* Error */}
                {analyzerError && (
                  <div className="backdrop-blur-[16px] bg-white/75 border border-[hsl(0,84%,85%)] rounded-[0.875rem] p-5 flex items-center gap-3">
                    <FiAlertTriangle className="text-[hsl(0,84%,60%)] shrink-0" size={20} />
                    <div>
                      <p className="text-sm font-medium text-[hsl(0,84%,40%)]">Analysis Error</p>
                      <p className="text-xs text-[hsl(0,84%,50%)]">{analyzerError}</p>
                    </div>
                  </div>
                )}

                {/* Empty state */}
                {!displayData && !analyzerLoading && !analyzerError && (
                  <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-12 text-center">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[hsl(160,30%,93%)] flex items-center justify-center">
                      <FiBarChart2 className="text-[hsl(160,85%,35%)]" size={28} />
                    </div>
                    <h3 className="text-lg font-semibold text-[hsl(160,35%,8%)] mb-2">No Analysis Generated Yet</h3>
                    <p className="text-sm text-[hsl(160,25%,40%)] max-w-md mx-auto">
                      Apply filters and click "Generate Summary" to analyze feedback data. The AI agent will process all sessions and produce a comprehensive report with trends, themes, and recommendations.
                    </p>
                  </div>
                )}

                {/* Analysis Results */}
                {displayData && !analyzerLoading && (
                  <div className="space-y-6">
                    {/* Executive Summary */}
                    {displayData?.summary && (
                      <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6">
                        <h3 className="text-sm font-semibold text-[hsl(160,35%,8%)] uppercase tracking-wider mb-4">Executive Summary</h3>
                        {renderMarkdown(displayData.summary)}
                      </div>
                    )}

                    {/* Sentiment Breakdown + Rating Distribution */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Sentiment */}
                      <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6">
                        <h3 className="text-sm font-semibold text-[hsl(160,35%,8%)] uppercase tracking-wider mb-4">Sentiment Breakdown</h3>
                        <div className="space-y-4">
                          {[
                            { label: 'Positive', value: displayData?.sentiment_breakdown?.positive ?? 0, color: 'hsl(160, 85%, 35%)' },
                            { label: 'Neutral', value: displayData?.sentiment_breakdown?.neutral ?? 0, color: 'hsl(45, 95%, 50%)' },
                            { label: 'Negative', value: displayData?.sentiment_breakdown?.negative ?? 0, color: 'hsl(0, 84%, 60%)' },
                          ].map(item => (
                            <div key={item.label}>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm text-[hsl(160,25%,40%)]">{item.label}</span>
                                <span className="text-sm font-semibold text-[hsl(160,35%,8%)]">{item.value}%</span>
                              </div>
                              <div className="h-3 bg-[hsl(160,25%,90%)] rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-700"
                                  style={{ width: `${sentimentTotal > 0 ? (item.value / sentimentTotal) * 100 : 0}%`, backgroundColor: item.color }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Rating Distribution */}
                      <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6">
                        <h3 className="text-sm font-semibold text-[hsl(160,35%,8%)] uppercase tracking-wider mb-4">Rating Distribution</h3>
                        <div className="space-y-2">
                          {Array.from({ length: 10 }, (_, i) => i + 1).map(r => {
                            const val = typeof ratingDist[String(r)] === 'number' ? ratingDist[String(r)] : 0
                            return (
                              <div key={r} className="flex items-center gap-3">
                                <span className="w-5 text-xs text-[hsl(160,25%,40%)] text-right font-medium">{r}</span>
                                <div className="flex-1 h-4 bg-[hsl(160,25%,90%)] rounded-full overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: `${maxRating > 0 ? (val / maxRating) * 100 : 0}%`,
                                      backgroundColor: r <= 3 ? 'hsl(0, 84%, 60%)' : r <= 6 ? 'hsl(45, 95%, 50%)' : 'hsl(160, 85%, 35%)',
                                    }}
                                  />
                                </div>
                                <span className="w-6 text-xs text-[hsl(160,25%,40%)] font-medium">{val}</span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Key Themes */}
                    {Array.isArray(displayData?.key_themes) && displayData.key_themes.length > 0 && (
                      <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6">
                        <h3 className="text-sm font-semibold text-[hsl(160,35%,8%)] uppercase tracking-wider mb-4">Key Themes</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {displayData.key_themes.map((theme, i) => (
                            <div key={i} className="bg-[hsl(160,35%,96%)] rounded-[0.875rem] p-4 border border-[hsl(160,28%,88%)]">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="text-sm font-semibold text-[hsl(160,35%,8%)]">{theme?.name ?? 'Unknown'}</h4>
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${(theme?.sentiment || '').toLowerCase() === 'positive' ? 'bg-[hsl(160,85%,92%)] text-[hsl(160,85%,25%)]' : (theme?.sentiment || '').toLowerCase() === 'negative' ? 'bg-[hsl(0,84%,95%)] text-[hsl(0,84%,40%)]' : 'bg-[hsl(45,95%,90%)] text-[hsl(45,70%,30%)]'}`}>
                                  {theme?.sentiment ?? 'neutral'}
                                </span>
                              </div>
                              <p className="text-xs text-[hsl(160,25%,40%)] mb-2">{theme?.description ?? ''}</p>
                              <div className="text-xs font-medium text-[hsl(160,85%,35%)]">{theme?.count ?? 0} mentions</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Trends */}
                    {Array.isArray(displayData?.trends) && displayData.trends.length > 0 && (
                      <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6">
                        <h3 className="text-sm font-semibold text-[hsl(160,35%,8%)] uppercase tracking-wider mb-4">Trends</h3>
                        <div className="space-y-3">
                          {displayData.trends.map((trend, i) => (
                            <div key={i} className="flex items-start gap-3 bg-[hsl(160,35%,96%)] rounded-[0.875rem] p-4 border border-[hsl(160,28%,88%)]">
                              <div className="mt-0.5">
                                <TrendIcon direction={trend?.direction ?? ''} />
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-sm font-semibold text-[hsl(160,35%,8%)]">{trend?.metric ?? ''}</span>
                                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${(trend?.direction || '').toLowerCase() === 'improving' ? 'bg-[hsl(160,85%,92%)] text-[hsl(160,85%,25%)]' : (trend?.direction || '').toLowerCase() === 'declining' ? 'bg-[hsl(0,84%,95%)] text-[hsl(0,84%,40%)]' : 'bg-[hsl(160,25%,90%)] text-[hsl(160,25%,40%)]'}`}>
                                    {trend?.direction ?? 'stable'}
                                  </span>
                                </div>
                                <p className="text-xs text-[hsl(160,25%,40%)]">{trend?.details ?? ''}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Recommendations + Top Issues */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Recommendations */}
                      {Array.isArray(displayData?.recommendations) && displayData.recommendations.length > 0 && (
                        <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6">
                          <h3 className="text-sm font-semibold text-[hsl(160,35%,8%)] uppercase tracking-wider mb-4">Recommendations</h3>
                          <ol className="space-y-3">
                            {displayData.recommendations.map((rec, i) => (
                              <li key={i} className="flex gap-3">
                                <span className="w-6 h-6 shrink-0 rounded-full bg-[hsl(160,85%,35%)] text-white text-xs flex items-center justify-center font-semibold">{i + 1}</span>
                                <p className="text-sm text-[hsl(160,25%,40%)] leading-relaxed">{rec ?? ''}</p>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {/* Top Issues */}
                      {Array.isArray(displayData?.top_issues) && displayData.top_issues.length > 0 && (
                        <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6">
                          <h3 className="text-sm font-semibold text-[hsl(160,35%,8%)] uppercase tracking-wider mb-4">Top Issues</h3>
                          <div className="space-y-3">
                            {displayData.top_issues.map((issue, i) => (
                              <div key={i} className="flex items-start gap-3 bg-[hsl(160,35%,96%)] rounded-[0.875rem] p-4 border border-[hsl(160,28%,88%)]">
                                <FiAlertTriangle className="text-[hsl(160,25%,40%)] shrink-0 mt-0.5" size={16} />
                                <div className="flex-1">
                                  <div className="flex items-center justify-between mb-1">
                                    <p className="text-sm font-medium text-[hsl(160,35%,8%)]">{issue?.issue ?? ''}</p>
                                    <SeverityBadge severity={issue?.severity ?? 'low'} />
                                  </div>
                                  <p className="text-xs text-[hsl(160,25%,40%)]">{issue?.affected_count ?? 0} students affected</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Highlights */}
                    {Array.isArray(displayData?.highlights) && displayData.highlights.length > 0 && (
                      <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6">
                        <h3 className="text-sm font-semibold text-[hsl(160,35%,8%)] uppercase tracking-wider mb-4">Highlights</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {displayData.highlights.map((hl, i) => (
                            <div key={i} className="bg-gradient-to-br from-[hsl(160,85%,92%)] to-[hsl(160,30%,95%)] rounded-[0.875rem] p-4 border border-[hsl(160,50%,85%)]">
                              <div className="flex items-center gap-2 mb-2">
                                <FiStar className="text-[hsl(45,95%,50%)]" size={14} />
                                <h4 className="text-sm font-semibold text-[hsl(160,35%,8%)]">{hl?.highlight ?? ''}</h4>
                              </div>
                              <p className="text-xs text-[hsl(160,25%,40%)]">{hl?.supporting_data ?? ''}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Filters Applied */}
                    {displayData?.filters_applied && (
                      <div className="flex items-center gap-2 text-xs text-[hsl(160,25%,50%)]">
                        <span className="font-medium">Filters:</span>
                        {displayData.filters_applied.date_range && <span className="bg-[hsl(160,30%,93%)] px-2 py-0.5 rounded-full">{displayData.filters_applied.date_range}</span>}
                        {displayData.filters_applied.course && <span className="bg-[hsl(160,30%,93%)] px-2 py-0.5 rounded-full">{displayData.filters_applied.course}</span>}
                        {displayData.filters_applied.rating_range && <span className="bg-[hsl(160,30%,93%)] px-2 py-0.5 rounded-full">Rating: {displayData.filters_applied.rating_range}</span>}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ============ HISTORY SCREEN ============ */}
            {activeScreen === 'history' && (
              <div className="flex gap-6 h-[calc(100vh-140px)]">
                {/* Session List */}
                <div className="w-96 shrink-0 flex flex-col backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] overflow-hidden">
                  {/* Search & Sort */}
                  <div className="p-4 border-b border-[hsl(160,28%,88%)] space-y-3">
                    <div className="relative">
                      <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[hsl(160,25%,60%)]" size={14} />
                      <input
                        type="text"
                        placeholder="Search sessions..."
                        value={historySearch}
                        onChange={e => setHistorySearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 bg-[hsl(160,35%,96%)] border border-[hsl(160,25%,85%)] rounded-[0.875rem] text-sm text-[hsl(160,35%,8%)] placeholder:text-[hsl(160,25%,60%)] focus:outline-none focus:ring-2 focus:ring-[hsl(160,85%,35%)]"
                      />
                    </div>
                    <div className="flex gap-1">
                      {(['date', 'rating', 'course'] as const).map(s => (
                        <button
                          key={s}
                          onClick={() => setHistorySortBy(s)}
                          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${historySortBy === s ? 'bg-[hsl(160,85%,35%)] text-white' : 'bg-[hsl(160,30%,93%)] text-[hsl(160,25%,40%)] hover:bg-[hsl(160,25%,85%)]'}`}
                        >
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Session Cards */}
                  <div className="flex-1 overflow-y-auto p-3 space-y-2">
                    {filteredSessions.length === 0 && (
                      <div className="text-center py-8">
                        <p className="text-sm text-[hsl(160,25%,40%)]">No sessions found</p>
                      </div>
                    )}
                    {filteredSessions.map(session => (
                      <button
                        key={session.id}
                        onClick={() => setSelectedSession(session)}
                        className={`w-full text-left p-4 rounded-[0.875rem] border transition-all duration-200 ${selectedSession?.id === session.id ? 'bg-[hsl(160,85%,95%)] border-[hsl(160,85%,35%)] shadow-sm' : 'bg-white/50 border-[hsl(160,28%,88%)] hover:bg-[hsl(160,30%,95%)]'}`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-[hsl(160,25%,40%)]">{session.id}</span>
                          <RatingBadge rating={session.rating} />
                        </div>
                        <h4 className="text-sm font-semibold text-[hsl(160,35%,8%)] mb-1">{session.courseName}</h4>
                        <div className="flex items-center gap-3 text-xs text-[hsl(160,25%,50%)]">
                          <span>{session.date}</span>
                          <span>{session.studentId}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${session.completed ? 'bg-[hsl(160,85%,92%)] text-[hsl(160,85%,25%)]' : 'bg-[hsl(45,95%,90%)] text-[hsl(45,70%,30%)]'}`}>
                            {session.completed ? 'Completed' : 'Incomplete'}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Session Detail */}
                <div className="flex-1 backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] overflow-hidden flex flex-col">
                  {!selectedSession ? (
                    <div className="flex-1 flex items-center justify-center">
                      <div className="text-center">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[hsl(160,30%,93%)] flex items-center justify-center">
                          <FiClock className="text-[hsl(160,85%,35%)]" size={28} />
                        </div>
                        <h3 className="text-lg font-semibold text-[hsl(160,35%,8%)] mb-2">Select a Session</h3>
                        <p className="text-sm text-[hsl(160,25%,40%)]">Choose a feedback session from the list to view its details</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Detail Header */}
                      <div className="p-6 border-b border-[hsl(160,28%,88%)]">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h3 className="text-lg font-semibold text-[hsl(160,35%,8%)]">{selectedSession.courseName}</h3>
                            <p className="text-sm text-[hsl(160,25%,40%)]">{selectedSession.id} -- {selectedSession.studentId}</p>
                          </div>
                          <button
                            onClick={() => exportTranscript(selectedSession)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[hsl(160,30%,93%)] text-[hsl(160,35%,8%)] rounded-[0.875rem] text-sm font-medium hover:bg-[hsl(160,25%,85%)] transition-colors"
                          >
                            <FiDownload size={14} />
                            Export
                          </button>
                        </div>
                        {/* Metadata */}
                        <div className="flex items-center gap-6">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-[hsl(160,25%,40%)]">Date</span>
                            <span className="text-sm font-medium text-[hsl(160,35%,8%)]">{selectedSession.date}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-[hsl(160,25%,40%)]">Duration</span>
                            <span className="text-sm font-medium text-[hsl(160,35%,8%)]">{selectedSession.duration}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-[hsl(160,25%,40%)]">Questions</span>
                            <span className="text-sm font-medium text-[hsl(160,35%,8%)]">{selectedSession.questionCount}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-[hsl(160,25%,40%)]">Rating</span>
                            <RatingBadge rating={selectedSession.rating} />
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-[hsl(160,25%,40%)]">Status</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${selectedSession.completed ? 'bg-[hsl(160,85%,92%)] text-[hsl(160,85%,25%)]' : 'bg-[hsl(45,95%,90%)] text-[hsl(45,70%,30%)]'}`}>
                              {selectedSession.completed ? 'Completed' : 'Incomplete'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Transcript */}
                      <div className="flex-1 overflow-y-auto p-6">
                        <h4 className="text-sm font-semibold text-[hsl(160,35%,8%)] uppercase tracking-wider mb-4">Interview Transcript</h4>
                        <div className="space-y-4">
                          {Array.isArray(selectedSession?.transcript) && selectedSession.transcript.map((entry, i) => (
                            <div key={i} className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                              <div className={`max-w-[75%] rounded-[0.875rem] px-4 py-3 ${entry.role === 'agent' ? 'bg-[hsl(160,30%,93%)]' : 'bg-[hsl(160,85%,35%)] text-white'}`}>
                                <div className="flex items-center gap-2 mb-1">
                                  <span className={`text-[10px] font-semibold uppercase ${entry.role === 'agent' ? 'text-[hsl(160,85%,35%)]' : 'text-white/80'}`}>
                                    {entry.role === 'agent' ? 'Interviewer' : 'Student'}
                                  </span>
                                  <span className={`text-[10px] ${entry.role === 'agent' ? 'text-[hsl(160,25%,50%)]' : 'text-white/60'}`}>
                                    {entry.timestamp}
                                  </span>
                                </div>
                                <p className={`text-sm leading-relaxed ${entry.role === 'agent' ? 'text-[hsl(160,35%,8%)]' : 'text-white'}`}>
                                  {entry.text}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
