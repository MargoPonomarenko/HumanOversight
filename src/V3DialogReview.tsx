import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export type FeedbackRating = 'like' | 'dislike';
export type FeedbackTargetType = 'phrase' | 'response';

export type V3FeedbackEntry = {
  text: string;
  kind: 'feedback' | 'approved';
  createdAt: string;
  topic?: string;
  mode?: 'v0' | 'v1' | 'v2' | 'v3';
  targetMessageKey?: string;
  rating?: FeedbackRating;
  targetType?: FeedbackTargetType;
  targetQuote?: string;
  voiceDuration?: number;
  transcript?: string;
};

export type FocusFeedbackTarget = {
  id: string;
  entry: V3FeedbackEntry;
  nonce: number;
};

export type V3QuestionItem = {
  title: string;
  problem: string;
  student: string;
  tutor: string;
  answer: string;
  followUps: readonly [string, string][];
};

type MessageItem = {
  key: string;
  role: 'student' | 'tutor';
  label: string;
  text: string;
  hasDetails?: boolean;
};

type SelectionPopover = {
  messageKey: string;
  phrase: string;
  top: number;
  left: number;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6ef2] focus-visible:ring-offset-1';

function formatTime(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function truncateQuote(text: string, max = 56) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return `“${clean}”`;
  return `“… ${clean.slice(0, max - 6).trim()} …”`;
}

function IconChat({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h7A2.5 2.5 0 0 1 16 5.5v5a2.5 2.5 0 0 1-2.5 2.5H9l-3.5 3v-3H6.5A2.5 2.5 0 0 1 4 10.5v-5Z" />
    </svg>
  );
}

function IconUsers({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="7.5" cy="6.5" r="2.5" />
      <path d="M3 15.5c0-2.3 2-4 4.5-4s4.5 1.7 4.5 4" />
      <circle cx="14" cy="7" r="2" />
      <path d="M13 11.7c2 0 4 1.3 4 3.3" />
    </svg>
  );
}

function IconThumbUp({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M7 9.5 10.2 3.5a1.5 1.5 0 0 1 2.7.9V8h2.9a1.7 1.7 0 0 1 1.6 2.1l-1.1 4.8A2 2 0 0 1 14.4 16.5H7V9.5Z" />
      <path d="M7 9.5H4a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h3" />
    </svg>
  );
}

function IconThumbDown({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M13 10.5 9.8 16.5a1.5 1.5 0 0 1-2.7-.9V12H4.2a1.7 1.7 0 0 1-1.6-2.1l1.1-4.8A2 2 0 0 1 5.6 3.5H13v7Z" />
      <path d="M13 10.5h3a1 1 0 0 0 1-1v-5a1 1 0 0 0-1-1h-3" />
    </svg>
  );
}

function IconMic({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="7.5" y="2.5" width="5" height="9" rx="2.5" />
      <path d="M4.5 9.5a5.5 5.5 0 0 0 11 0" />
      <path d="M10 15v2.5M7.5 17.5h5" />
    </svg>
  );
}

function IconSend({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m17.5 2.5-7 15-2.5-6-6-2.5 15.5-6.5Z" />
      <path d="m17.5 2.5-9.5 9" />
    </svg>
  );
}

function IconInfo({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 9.2v4.3M10 6.5h.01" />
    </svg>
  );
}

function IconClose({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className}>
      <path d="m5 5 10 10M15 5 5 15" />
    </svg>
  );
}

function IconChevron({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m5 12.5 5-5 5 5" />
    </svg>
  );
}

function IconPlay({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className={className}>
      <path d="M6.5 4.3a.8.8 0 0 1 1.2-.7l8.5 5.7a.8.8 0 0 1 0 1.4l-8.5 5.7a.8.8 0 0 1-1.2-.7V4.3Z" />
    </svg>
  );
}

function IconPause({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className={className}>
      <rect x="5" y="4" width="3.5" height="12" rx="1" />
      <rect x="11.5" y="4" width="3.5" height="12" rx="1" />
    </svg>
  );
}

function IconTrash({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M4.5 6h11M8 6V4.5A1.5 1.5 0 0 1 9.5 3h1A1.5 1.5 0 0 1 12 4.5V6M6 6l.7 9.5A1.5 1.5 0 0 0 8.2 17h3.6a1.5 1.5 0 0 0 1.5-1.5L14 6" />
    </svg>
  );
}

function IconPencil({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M13.8 3.6a1.8 1.8 0 0 1 2.6 2.6l-8.9 8.9-3.6 1 1-3.6 8.9-8.9Z" />
    </svg>
  );
}

function IconDots({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className={className}>
      <circle cx="4.5" cy="10" r="1.5" />
      <circle cx="10" cy="10" r="1.5" />
      <circle cx="15.5" cy="10" r="1.5" />
    </svg>
  );
}

function renderHighlightedText(text: string, phrase: string, isStudent: boolean): ReactNode {
  if (!phrase) return text;
  const idx = text.indexOf(phrase);
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + phrase.length);
  const after = text.slice(idx + phrase.length);
  return (
    <>
      {before}
      <mark
        className={
          isStudent
            ? 'rounded bg-[#b5d7ff] px-0.5 text-[#0f294a]'
            : 'rounded bg-[#dbeafe] px-0.5 text-[#0b5bd3]'
        }
      >
        {match}
      </mark>
      {after}
    </>
  );
}

const MAX_RECORD_SECONDS = 300; // 5 min

export function V3DialogReview({
  questions,
  entries,
  onSave,
  focusFeedback,
  onClearFocus,
  onBackToDashboard,
}: {
  questions: V3QuestionItem[];
  entries: V3FeedbackEntry[];
  onSave: (entry: V3FeedbackEntry) => boolean;
  focusFeedback?: FocusFeedbackTarget | null;
  onClearFocus?: () => void;
  onBackToDashboard?: () => void;
}) {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [problemOpen, setProblemOpen] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'feedback' | 'mine'>('feedback');
  const [menuOpenKey, setMenuOpenKey] = useState<string | null>(null);
  const [targetInfoOpen, setTargetInfoOpen] = useState(false);
  const [highlightedFocus, setHighlightedFocus] = useState<{
    id: string;
    messageKey: string;
    phrase: string;
    text: string;
    rating?: FeedbackRating;
    voiceDuration?: number;
  } | null>(null);

  // Feedback target & draft state
  const [targetType, setTargetType] = useState<FeedbackTargetType>('response');
  const [targetMessageKey, setTargetMessageKey] = useState<string>('t-0');
  const [selectedPhrase, setSelectedPhrase] = useState('');
  const [quickRating, setQuickRating] = useState<FeedbackRating | null>(null);
  const [messageRatings, setMessageRatings] = useState<Record<string, FeedbackRating | undefined>>({});
  const [feedbackText, setFeedbackText] = useState('');
  const [notice, setNotice] = useState<{ text: string; tone: 'neutral' | 'error' | 'success' } | null>(null);

  // Text selection popover state
  const [popover, setPopover] = useState<SelectionPopover | null>(null);
  const conversationRef = useRef<HTMLElement>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const transcriptRef = useRef<HTMLTextAreaElement>(null);

  // Voice recording & transcript state
  const [transcriptOpen, setTranscriptOpen] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedDuration, setRecordedDuration] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isSimulatedAudio, setIsSimulatedAudio] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSeconds, setPlaybackSeconds] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [editingTranscript, setEditingTranscript] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const speechRef = useRef<SpeechRecognitionLike | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const simPlayTimerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recordingSecondsRef = useRef(0);

  const question = questions[questionIndex];

  const messages = useMemo<MessageItem[]>(() => {
    const list: MessageItem[] = [
      { key: 's-0', role: 'student', label: 'Student message', text: question.student },
      { key: 't-0', role: 'tutor', label: 'AI tutor message', text: question.tutor, hasDetails: true },
      { key: 's-1', role: 'student', label: 'Student message', text: question.answer },
    ];
    question.followUps.forEach(([tutorText, studentText], idx) => {
      list.push({ key: `t-${idx + 1}`, role: 'tutor', label: 'AI tutor message', text: tutorText });
      list.push({ key: `s-${idx + 2}`, role: 'student', label: 'Student message', text: studentText });
    });
    return list;
  }, [question]);

  const weeklyCount = useMemo(
    () =>
      entries.filter(entry => {
        const age = Date.now() - new Date(entry.createdAt).getTime();
        return entry.kind === 'feedback' && age >= 0 && age < 7 * 24 * 60 * 60 * 1000;
      }).length,
    [entries],
  );

  // Revoke audio blob URL when replaced or unmounted
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  // Stop any ongoing timers/streams on unmount
  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (simPlayTimerRef.current) window.clearInterval(simPlayTimerRef.current);
      streamRef.current?.getTracks().forEach(track => track.stop());
      try {
        speechRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  // Dismiss popover when clicking outside conversation messages
  useEffect(() => {
    if (!popover) return;
    function handleOutside(event: MouseEvent) {
      const target = event.target as Node | null;
      if (target && (target as Element).closest?.('[data-selection-popover]')) return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) setPopover(null);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [popover]);

  // Close ellipsis menu on outside click
  useEffect(() => {
    if (!menuOpenKey) return;
    function handleOutside(event: MouseEvent) {
      const target = event.target as Element | null;
      if (target?.closest?.('[data-bubble-menu]')) return;
      setMenuOpenKey(null);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpenKey]);

  // Jump to exact question & message when arriving from Dashboard (or My Feedback click)
  function jumpToEntry(id: string, entry: V3FeedbackEntry) {
    const matchedIdx = entry.topic
      ? questions.findIndex(item => item.title === entry.topic)
      : -1;
    const nextIdx = matchedIdx >= 0 ? matchedIdx : questionIndex;
    const nextQ = questions[nextIdx];
    const nextMessages: MessageItem[] = [
      { key: 's-0', role: 'student', label: 'Student message', text: nextQ.student },
      { key: 't-0', role: 'tutor', label: 'AI tutor message', text: nextQ.tutor },
      { key: 's-1', role: 'student', label: 'Student message', text: nextQ.answer },
    ];
    nextQ.followUps.forEach(([tText, sText], idx) => {
      nextMessages.push({ key: `t-${idx + 1}`, role: 'tutor', label: 'AI tutor message', text: tText });
      nextMessages.push({ key: `s-${idx + 2}`, role: 'student', label: 'Student message', text: sText });
    });

    const quote = entry.targetQuote ?? '';
    const resolvedKey =
      (entry.targetMessageKey && nextMessages.some(m => m.key === entry.targetMessageKey)
        ? entry.targetMessageKey
        : undefined) ??
      (quote ? nextMessages.find(m => m.text.includes(quote))?.key : undefined) ??
      't-0';

    setQuestionIndex(nextIdx);
    setProblemOpen(true);
    setDetailsOpen(false);
    setMenuOpenKey(null);
    setPopover(null);
    setPanelOpen(true);
    setTargetMessageKey(resolvedKey);
    if (entry.targetType === 'phrase' && quote) {
      setTargetType('phrase');
      setSelectedPhrase(quote);
    } else {
      setTargetType('response');
      setSelectedPhrase(quote);
    }
    setHighlightedFocus({
      id,
      messageKey: resolvedKey,
      phrase: quote,
      text: entry.text,
      rating: entry.rating,
      voiceDuration: entry.voiceDuration,
    });
    window.setTimeout(() => {
      messageRefs.current[resolvedKey]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  }

  useEffect(() => {
    if (!focusFeedback) return;
    jumpToEntry(focusFeedback.id, focusFeedback.entry);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusFeedback?.nonce]);

  function stopRecording() {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    try {
      speechRef.current?.stop();
    } catch {
      // ignore
    }
    speechRef.current = null;

    const duration = Math.max(1, recordingSecondsRef.current);
    setRecordedDuration(duration);
    setIsRecording(false);
    setTranscriptOpen(true);

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
      mediaRecorderRef.current = null;
    } else {
      setIsSimulatedAudio(true);
      setAudioUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setTranscript(prev =>
        prev.trim()
          ? prev
          : 'The explanation is clear, but it would be helpful to briefly explain why this step works before moving on.',
      );
      setVoiceNote('Prototype voice preview recorded (microphone unavailable in this browser).');
    }
  }

  async function startRecording() {
    if (isRecording) {
      stopRecording();
      return;
    }
    setPanelOpen(true);
    setActiveTab('feedback');
    setTranscriptOpen(true);
    setVoiceNote(null);
    setIsPlaying(false);
    setPlaybackSeconds(0);
    if (simPlayTimerRef.current) {
      window.clearInterval(simPlayTimerRef.current);
      simPlayTimerRef.current = null;
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setIsSimulatedAudio(false);
    setRecordingSeconds(0);
    recordingSecondsRef.current = 0;
    setRecordedDuration(0);
    setIsRecording(true);

    // Try real microphone recording + optional browser speech recognition
    const SpeechCtor = (window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor })
      .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: SpeechRecognitionCtor }).webkitSpeechRecognition;

    if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        chunksRef.current = [];
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = event => {
          if (event.data.size > 0) chunksRef.current.push(event.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          const url = URL.createObjectURL(blob);
          setAudioUrl(prev => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
          setIsSimulatedAudio(false);
          stream.getTracks().forEach(track => track.stop());
          streamRef.current = null;
          setTranscript(prev =>
            prev.trim() ? prev : 'Voice note recorded. Click the edit icon to add or refine the transcript.',
          );
        };
        recorder.start();

        if (SpeechCtor) {
          try {
            const recognition = new SpeechCtor();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'en-US';
            recognition.onresult = event => {
              const parts: string[] = [];
              for (let i = 0; i < event.results.length; i += 1) {
                parts.push(event.results[i][0].transcript);
              }
              setTranscript(parts.join(' ').trim());
            };
            recognition.onerror = () => {
              // ignore speech recognition errors, audio still records
            };
            recognition.start();
            speechRef.current = recognition;
          } catch {
            // ignore
          }
        }
      } catch {
        setVoiceNote('Microphone access denied — using prototype recording timer.');
      }
    } else {
      setVoiceNote('Using prototype recording timer (microphone API unavailable).');
    }

    recordTimerRef.current = window.setInterval(() => {
      recordingSecondsRef.current += 1;
      setRecordingSeconds(recordingSecondsRef.current);
      if (recordingSecondsRef.current >= MAX_RECORD_SECONDS) {
        stopRecording();
      }
    }, 1000);
  }

  function clearRecording() {
    if (isRecording) stopRecording();
    if (simPlayTimerRef.current) {
      window.clearInterval(simPlayTimerRef.current);
      simPlayTimerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setIsSimulatedAudio(false);
    setRecordedDuration(0);
    setRecordingSeconds(0);
    recordingSecondsRef.current = 0;
    setPlaybackSeconds(0);
    setIsPlaying(false);
    setTranscript('');
    setEditingTranscript(false);
    setVoiceNote(null);
  }

  function togglePlayback() {
    if (recordedDuration <= 0) return;
    if (audioUrl && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        void audioRef.current.play();
        setIsPlaying(true);
      }
      return;
    }
    // Simulated playback progress
    if (isPlaying) {
      if (simPlayTimerRef.current) {
        window.clearInterval(simPlayTimerRef.current);
        simPlayTimerRef.current = null;
      }
      setIsPlaying(false);
    } else {
      const startFrom = playbackSeconds >= recordedDuration ? 0 : playbackSeconds;
      setPlaybackSeconds(startFrom);
      setIsPlaying(true);
      simPlayTimerRef.current = window.setInterval(() => {
        setPlaybackSeconds(prev => {
          if (prev + 1 >= recordedDuration) {
            if (simPlayTimerRef.current) {
              window.clearInterval(simPlayTimerRef.current);
              simPlayTimerRef.current = null;
            }
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
  }

  function handleSeek(nextSec: number) {
    setPlaybackSeconds(nextSec);
    if (audioUrl && audioRef.current) {
      audioRef.current.currentTime = nextSec;
    }
  }

  function handleMessageSelection(messageKey: string) {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      setPopover(null);
      return;
    }
    const text = selection.toString().trim();
    if (text.length < 2) {
      setPopover(null);
      return;
    }
    const message = messages.find(item => item.key === messageKey);
    if (!message || !message.text.includes(text)) {
      setPopover(null);
      return;
    }
    const containerRect = conversationRef.current?.getBoundingClientRect();
    if (!containerRect || selection.rangeCount === 0) return;
    const rangeRect = selection.getRangeAt(0).getBoundingClientRect();
    const scrollTop = conversationRef.current?.scrollTop ?? 0;
    const rawLeft = rangeRect.left - containerRect.left + rangeRect.width / 2;
    const clampedLeft = Math.min(Math.max(rawLeft, 155), containerRect.width - 155);
    const top = Math.max(8, rangeRect.top - containerRect.top + scrollTop - 48);
    setPopover({ messageKey, phrase: text, top, left: clampedLeft });
  }

  function applySelectionAction(action: 'like' | 'dislike' | 'feedback' | 'record') {
    if (!popover) return;
    setTargetType('phrase');
    setTargetMessageKey(popover.messageKey);
    setSelectedPhrase(popover.phrase);
    setPanelOpen(true);
    setActiveTab('feedback');
    setNotice(null);
    if (action === 'like' || action === 'dislike') {
      setQuickRating(action);
      setMessageRatings(prev => ({ ...prev, [popover.messageKey]: action }));
    } else if (action === 'feedback') {
      window.setTimeout(() => textareaRef.current?.focus({ preventScroll: true }), 40);
    } else if (action === 'record') {
      void startRecording();
    }
    window.getSelection()?.removeAllRanges();
    setPopover(null);
  }

  function handleMessageAction(messageKey: string, action: 'like' | 'dislike' | 'feedback' | 'record') {
    setTargetMessageKey(messageKey);
    setTargetType('response');
    setPanelOpen(true);
    setActiveTab('feedback');
    setNotice(null);
    if (action === 'like' || action === 'dislike') {
      const nextRating = messageRatings[messageKey] === action ? undefined : action;
      setMessageRatings(prev => ({ ...prev, [messageKey]: nextRating }));
      setQuickRating(nextRating ?? null);
    } else if (action === 'feedback') {
      window.setTimeout(() => textareaRef.current?.focus({ preventScroll: true }), 40);
    } else if (action === 'record') {
      void startRecording();
    }
  }

  function resetDraft() {
    clearRecording();
    setFeedbackText('');
    setQuickRating(null);
    setTargetType('response');
    setSelectedPhrase('');
    setPopover(null);
    setNotice(null);
  }

  function handleSubmit() {
    const written = feedbackText.trim();
    const spoken = transcript.trim();
    if (!written && !spoken && !quickRating) {
      setNotice({
        text: 'Write feedback, record a voice note, or select Like/Dislike before submitting.',
        tone: 'error',
      });
      textareaRef.current?.focus({ preventScroll: true });
      return;
    }

    const combinedText =
      written ||
      spoken ||
      (quickRating === 'like'
        ? 'Marked as helpful (Like).'
        : 'Flagged issue (Dislike).');

    const targetedMsg = messages.find(item => item.key === targetMessageKey);
    const quote =
      targetType === 'phrase' && selectedPhrase
        ? selectedPhrase
        : targetedMsg
          ? targetedMsg.text.slice(0, 120)
          : undefined;

    const saved = onSave({
      text: combinedText,
      kind: 'feedback',
      createdAt: new Date().toISOString(),
      topic: question.title,
      mode: 'v3',
      targetMessageKey,
      rating: quickRating ?? undefined,
      targetType,
      targetQuote: quote,
      voiceDuration: recordedDuration > 0 ? recordedDuration : undefined,
      transcript: spoken || undefined,
    });

    resetDraft();
    setNotice({
      text: saved
        ? 'Feedback saved locally and added to My Feedback & Dashboard.'
        : 'Saved for this session only (browser storage unavailable).',
      tone: 'success',
    });
  }

  function handleQuestionChange(nextIndex: number) {
    setQuestionIndex(nextIndex);
    setProblemOpen(true);
    setDetailsOpen(false);
    setMenuOpenKey(null);
    setMessageRatings({});
    setPopover(null);
    setHighlightedFocus(null);
    onClearFocus?.();
    resetDraft();
  }

  const targetedMessage = messages.find(item => item.key === targetMessageKey) ?? messages[1];
  const hasVoiceOrTranscript = recordedDuration > 0 || transcript.trim().length > 0 || isRecording;

  return (
    <main
      aria-label="Dialog Review"
      className={`grid min-h-full min-w-0 bg-[#f4f6f9] ${
        panelOpen ? 'xl:grid-cols-[minmax(0,1fr)_380px]' : 'xl:grid-cols-1'
      }`}
    >
      {/* Hidden audio element for real microphone playback */}
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onTimeUpdate={e => setPlaybackSeconds(e.currentTarget.currentTime)}
          onEnded={() => {
            setIsPlaying(false);
            setPlaybackSeconds(0);
          }}
        />
      )}

      {/* Left Column: Coding question selector + conversation */}
      <div className="min-w-0 px-4 py-6 md:px-6 2xl:px-10">
        <h1 className="sr-only">Dialog Review — v3</h1>
        <article className="mx-auto max-w-[960px] overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-xs">
          {/* Jumped-from-Dashboard banner */}
          {highlightedFocus && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#bfdbfe] bg-[#eff6ff] px-5 py-2.5 text-xs text-[#1e3a8a]">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                {onBackToDashboard && (
                  <button
                    type="button"
                    onClick={() => {
                      setHighlightedFocus(null);
                      onClearFocus?.();
                      onBackToDashboard();
                    }}
                    className={`${focusRing} shrink-0 cursor-pointer rounded-md border border-[#93c5fd] bg-white px-2.5 py-1 font-bold text-[#0b5bd3] hover:bg-blue-50`}
                  >
                    ← Dashboard
                  </button>
                )}
                <span className="font-bold">Viewing feedback #{highlightedFocus.id}</span>
                {highlightedFocus.rating && (
                  <span className="rounded-full bg-white px-2 py-0.5 font-semibold text-[#0b5bd3]">
                    {highlightedFocus.rating === 'like' ? '👍 Like' : '👎 Dislike'}
                  </span>
                )}
                <span className="truncate italic text-[#1e40af]">"{highlightedFocus.text}"</span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    messageRefs.current[highlightedFocus.messageKey]?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    })
                  }
                  className={`${focusRing} cursor-pointer rounded-md border border-[#93c5fd] bg-white px-2 py-1 font-semibold text-[#0b5bd3] hover:bg-blue-50`}
                >
                  Jump to part ↓
                </button>
                <button
                  type="button"
                  aria-label="Clear feedback highlight"
                  onClick={() => {
                    setHighlightedFocus(null);
                    onClearFocus?.();
                  }}
                  className={`${focusRing} flex h-6 w-6 cursor-pointer items-center justify-center rounded hover:bg-blue-100`}
                >
                  <IconClose className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Question bar (same as v2) */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8eaed] px-5 py-3 lg:px-6">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="review-question-v3" className="font-semibold text-slate-900">
                Coding question
              </label>
              <select
                id="review-question-v3"
                value={questionIndex}
                onChange={event => handleQuestionChange(Number(event.target.value))}
                className={`${focusRing} h-10 rounded-md border border-[#d9dee6] bg-white px-3 py-0 text-sm leading-none`}
              >
                {questions.map((item, index) => (
                  <option key={item.title} value={index}>
                    {item.title}
                  </option>
                ))}
              </select>
            </div>
            {!panelOpen && (
              <button
                type="button"
                onClick={() => setPanelOpen(true)}
                className={`${focusRing} inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#bfdbfe] bg-[#eff6ff] px-3 py-1.5 text-xs font-semibold text-[#0b5bd3] hover:bg-[#dbeafe]`}
              >
                <IconChat className="h-3.5 w-3.5" />
                Open Feedback ({entries.length})
              </button>
            )}
          </div>

          {/* Problem statement */}
          <section className="border-b-[3px] border-[#e8eaed] p-5 lg:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[#3f444a]">{question.title}</h2>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-sm bg-[#dceeff] px-1.5 py-0.5 text-xs font-semibold text-blue-700">
                    CODING
                  </span>
                  <span className="rounded-sm bg-[#e8f7dc] px-1.5 py-0.5 text-xs font-semibold text-green-800">
                    PYTHON
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label={problemOpen ? 'Collapse problem' : 'Expand problem'}
                aria-expanded={problemOpen}
                aria-controls="review-problem-v3"
                onClick={() => setProblemOpen(!problemOpen)}
                className={`${focusRing} -mt-1.5 flex min-h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center rounded text-slate-500 hover:bg-slate-100`}
              >
                <IconChevron className={`h-4 w-4 transition-transform ${problemOpen ? '' : 'rotate-180'}`} />
              </button>
            </div>
            {problemOpen && (
              <div id="review-problem-v3" className="mt-2 text-sm leading-6 text-[#5f6368]">
                <p>{question.problem}</p>
              </div>
            )}
          </section>

          {/* Conversation */}
          <section
            ref={conversationRef}
            key={question.title}
            aria-label="Student and AI tutor conversation"
            className="relative flex max-h-[64dvh] flex-col items-end gap-5 overflow-y-auto p-5 lg:p-6"
          >
            {/* Floating selection popover */}
            {popover && (
              <div
                data-selection-popover
                style={{ top: popover.top, left: popover.left }}
                className="absolute z-30 -translate-x-1/2 rounded-lg border border-[#dbe3ef] bg-white px-1.5 py-1 shadow-lg"
              >
                <div className="flex items-center gap-0.5 whitespace-nowrap text-xs font-medium text-slate-700">
                  <button
                    type="button"
                    aria-label="Like selected phrase"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => applySelectionAction('like')}
                    className={`${focusRing} flex cursor-pointer items-center justify-center rounded px-2 py-1 hover:bg-[#eff6ff] hover:text-[#1d6ef2]`}
                  >
                    <IconThumbUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Dislike selected phrase"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => applySelectionAction('dislike')}
                    className={`${focusRing} flex cursor-pointer items-center justify-center rounded px-2 py-1 hover:bg-red-50 hover:text-red-600`}
                  >
                    <IconThumbDown className="h-3.5 w-3.5" />
                  </button>
                  <span className="mx-0.5 h-4 w-px bg-[#e2e8f0]" />
                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => applySelectionAction('feedback')}
                    className={`${focusRing} flex cursor-pointer items-center gap-1.5 rounded px-2 py-1 hover:bg-[#eff6ff] hover:text-[#1d6ef2]`}
                  >
                    <IconChat className="h-3.5 w-3.5" />
                    Give feedback
                  </button>
                  <span className="mx-0.5 h-4 w-px bg-[#e2e8f0]" />
                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => applySelectionAction('record')}
                    className={`${focusRing} flex cursor-pointer items-center gap-1.5 rounded px-2 py-1 hover:bg-[#eff6ff] hover:text-[#1d6ef2]`}
                  >
                    <IconMic className="h-3.5 w-3.5" />
                    Record
                  </button>
                </div>
                <span className="pointer-events-none absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-[#dbe3ef] bg-white" />
              </div>
            )}

            {messages.map(msg => {
              const isStudent = msg.role === 'student';
              const activeRating = messageRatings[msg.key];
              const isFocusMessage = highlightedFocus?.messageKey === msg.key;
              const activeHighlightPhrase =
                isFocusMessage && highlightedFocus.phrase
                  ? highlightedFocus.phrase
                  : targetType === 'phrase' && targetMessageKey === msg.key && selectedPhrase
                    ? selectedPhrase
                    : '';
              const isTargetedWhole = targetType === 'response' && targetMessageKey === msg.key && panelOpen;
              return (
                <div
                  key={msg.key}
                  ref={el => {
                    messageRefs.current[msg.key] = el;
                  }}
                  className={`flex w-full scroll-mt-16 flex-col ${isStudent ? 'items-end' : 'items-start'}`}
                >
                  {isFocusMessage && (
                    <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-[#1d6ef2] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                      You gave feedback here (#{highlightedFocus.id})
                    </span>
                  )}
                  <div
                    aria-label={msg.label}
                    className={`relative w-full md:w-[84%] ${
                      isStudent
                        ? `rounded-[14px] bg-[#087cfa] px-[18px] py-[16px] pr-10 text-sm leading-[1.6] text-white ${
                            isFocusMessage
                              ? 'ring-2 ring-amber-400 ring-offset-2'
                              : isTargetedWhole
                                ? 'ring-2 ring-[#93c5fd] ring-offset-2'
                                : ''
                          }`
                        : `rounded-lg bg-[#f4f6f9] px-[18px] py-[16px] pr-10 text-[#3f444a] ${
                            isFocusMessage
                              ? 'ring-2 ring-[#1d6ef2] ring-offset-2'
                              : isTargetedWhole
                                ? 'ring-2 ring-[#bfdbfe]'
                                : ''
                          }`
                    }`}
                  >
                    {/* Ellipsis menu button */}
                    <div data-bubble-menu className="absolute right-2 top-2">
                      <button
                        type="button"
                        aria-label="Message options"
                        onClick={() => setMenuOpenKey(prev => (prev === msg.key ? null : msg.key))}
                        className={`${focusRing} flex h-7 w-7 cursor-pointer items-center justify-center rounded-md ${
                          isStudent
                            ? 'text-white/80 hover:bg-white/15 hover:text-white'
                            : 'text-slate-400 hover:bg-slate-200/70 hover:text-slate-700'
                        }`}
                      >
                        <IconDots className="h-4 w-4" />
                      </button>
                      {menuOpenKey === msg.key && (
                        <div className="absolute right-0 top-8 z-20 w-44 rounded-lg border border-[#e2e8f0] bg-white py-1 text-xs font-medium text-slate-700 shadow-lg">
                          <button
                            type="button"
                            onClick={() => {
                              handleMessageAction(msg.key, 'feedback');
                              setMenuOpenKey(null);
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left hover:bg-[#eff6ff] hover:text-[#1d6ef2]"
                          >
                            <IconChat className="h-3.5 w-3.5" />
                            Add feedback
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleMessageAction(msg.key, 'record');
                              setMenuOpenKey(null);
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left hover:bg-[#eff6ff] hover:text-[#1d6ef2]"
                          >
                            <IconMic className="h-3.5 w-3.5" />
                            Record voice feedback
                          </button>
                        </div>
                      )}
                    </div>

                    <p
                      onMouseUp={() => handleMessageSelection(msg.key)}
                      onKeyUp={() => handleMessageSelection(msg.key)}
                      className={`select-text ${isStudent ? 'text-sm leading-[1.6]' : 'text-[15px] leading-[1.55]'}`}
                    >
                      {renderHighlightedText(msg.text, activeHighlightPhrase, isStudent)}
                    </p>

                    {msg.hasDetails && (
                      <>
                        <button
                          type="button"
                          onClick={() => setDetailsOpen(!detailsOpen)}
                          aria-expanded={detailsOpen}
                          aria-controls="model-details-v3"
                          className={`${focusRing} mt-3 flex min-h-10 w-full cursor-pointer items-center gap-2 border-t border-[#e2e8f0] pt-2 text-left text-slate-600`}
                        >
                          <IconChevron
                            className={`h-3.5 w-3.5 transition-transform ${detailsOpen ? 'rotate-180' : 'rotate-90'}`}
                          />
                          <span className="rounded bg-[#e5e9f0] px-1.5 py-0.5 text-xs font-medium text-slate-700">
                            model
                          </span>
                          <span className="text-xs font-bold text-slate-700">
                            {detailsOpen ? 'Hide Details' : 'View Details'}
                          </span>
                        </button>
                        {detailsOpen && (
                          <div id="model-details-v3" className="space-y-1 border-t border-[#e2e8f0] pt-2.5 text-xs text-slate-600">
                            <p><strong>Response type:</strong> Socratic hint</p>
                            <p><strong>Exercise:</strong> {question.title}</p>
                            <p>Highlight any phrase in a message to give targeted feedback, or use the buttons below.</p>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Inline action row under each message (matches recreated design) */}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleMessageAction(msg.key, 'like')}
                      className={`${focusRing} inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-2xs transition ${
                        activeRating === 'like'
                          ? 'border-[#3b82f6] bg-[#eff6ff] text-[#1d6ef2]'
                          : 'border-[#e2e8f0] bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <IconThumbUp className="h-3.5 w-3.5" />
                      Like
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMessageAction(msg.key, 'dislike')}
                      className={`${focusRing} inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-2xs transition ${
                        activeRating === 'dislike'
                          ? 'border-red-400 bg-red-50 text-red-700'
                          : 'border-[#e2e8f0] bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <IconThumbDown className="h-3.5 w-3.5" />
                      Dislike
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMessageAction(msg.key, 'feedback')}
                      className={`${focusRing} inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d6ef2]`}
                    >
                      <IconChat className="h-3.5 w-3.5" />
                      Add feedback
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMessageAction(msg.key, 'record')}
                      className={`${focusRing} inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d6ef2]`}
                    >
                      <IconMic className="h-3.5 w-3.5" />
                      Record feedback
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        </article>
      </div>

      {/* Right Column: Recreated AI Response Feedback Panel */}
      {panelOpen && (
        <aside
          aria-label="Provide feedback"
          className="flex min-w-0 flex-col border-t border-[#e2e8f0] bg-white xl:border-l xl:border-t-0"
        >
          {/* Tabs header */}
          <div className="flex items-center justify-between border-b border-[#e2e8f0] px-3">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setActiveTab('feedback')}
                className={`${focusRing} inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-3 text-[13px] font-semibold transition ${
                  activeTab === 'feedback'
                    ? 'border-[#1d6ef2] text-[#1d6ef2]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <IconChat className="h-4 w-4" />
                Feedback
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mine')}
                className={`${focusRing} inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-3 text-[13px] font-semibold transition ${
                  activeTab === 'mine'
                    ? 'border-[#1d6ef2] text-[#1d6ef2]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <IconUsers className="h-4 w-4" />
                My Feedback ({entries.length})
              </button>
            </div>
            <button
              type="button"
              aria-label="Close feedback panel"
              onClick={() => setPanelOpen(false)}
              className={`${focusRing} flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800`}
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>

          {activeTab === 'feedback' ? (
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
              {/* Heading */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Provide feedback</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Give feedback on the selected part of the AI response.
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#eef4fd] px-2.5 py-0.5 text-xs font-semibold text-[#0b5bd3]">
                  {weeklyCount} / 10
                </span>
              </div>

              {/* Target Card */}
              <section className="rounded-xl border border-[#e2e8f0] bg-white p-3.5">
                <div className="relative mb-2.5 flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-slate-800">Target</h3>
                  <button
                    type="button"
                    aria-label="How target selection works"
                    onClick={() => setTargetInfoOpen(prev => !prev)}
                    className={`${focusRing} cursor-pointer rounded-full text-slate-400 hover:text-slate-600`}
                  >
                    <IconInfo className="h-3.5 w-3.5" />
                  </button>
                  {targetInfoOpen && (
                    <div className="absolute left-0 top-6 z-20 w-64 rounded-lg border border-[#dbe3ef] bg-white p-2.5 text-xs text-slate-600 shadow-md">
                      Highlight any phrase inside a message to give targeted feedback, or choose Entire AI response.
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition ${
                      targetType === 'phrase'
                        ? 'border-[#93c5fd] bg-[#eff6ff]/70'
                        : 'border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="feedback-target-v3"
                      checked={targetType === 'phrase'}
                      onChange={() => setTargetType('phrase')}
                      className="mt-0.5 accent-[#1d6ef2]"
                    />
                    <div className="min-w-0">
                      <span
                        className={`block text-xs font-semibold ${
                          targetType === 'phrase' ? 'text-[#1d6ef2]' : 'text-slate-800'
                        }`}
                      >
                        Selected phrase
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-slate-500">
                        {selectedPhrase
                          ? truncateQuote(selectedPhrase, 44)
                          : 'Highlight text in any message to select a phrase'}
                      </span>
                    </div>
                  </label>

                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition ${
                      targetType === 'response'
                        ? 'border-[#93c5fd] bg-[#eff6ff]/70'
                        : 'border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="feedback-target-v3"
                      checked={targetType === 'response'}
                      onChange={() => setTargetType('response')}
                      className="mt-0.5 accent-[#1d6ef2]"
                    />
                    <div className="min-w-0">
                      <span
                        className={`block text-xs font-semibold ${
                          targetType === 'response' ? 'text-[#1d6ef2]' : 'text-slate-800'
                        }`}
                      >
                        Entire AI response
                      </span>
                      {targetType === 'response' && targetedMessage && (
                        <span className="mt-0.5 block truncate text-xs text-slate-500">
                          {truncateQuote(targetedMessage.text, 44)}
                        </span>
                      )}
                    </div>
                  </label>
                </div>
              </section>

              {/* Quick Rating Card */}
              <section className="rounded-xl border border-[#e2e8f0] bg-white p-3.5">
                <h3 className="mb-2.5 text-xs font-bold text-slate-800">Quick rating</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    aria-pressed={quickRating === 'like'}
                    onClick={() => setQuickRating(prev => (prev === 'like' ? null : 'like'))}
                    className={`${focusRing} inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border text-xs font-semibold transition ${
                      quickRating === 'like'
                        ? 'border-[#3b82f6] bg-[#eff6ff] text-[#1d6ef2]'
                        : 'border-[#dbe3ef] bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <IconThumbUp className="h-4 w-4" />
                    Like
                  </button>
                  <button
                    type="button"
                    aria-pressed={quickRating === 'dislike'}
                    onClick={() => setQuickRating(prev => (prev === 'dislike' ? null : 'dislike'))}
                    className={`${focusRing} inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border text-xs font-semibold transition ${
                      quickRating === 'dislike'
                        ? 'border-red-400 bg-red-50 text-red-700'
                        : 'border-[#dbe3ef] bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <IconThumbDown className="h-4 w-4" />
                    Dislike
                  </button>
                </div>
              </section>

              {/* Your Feedback + Voice + Transcript Card */}
              <section className="space-y-3 rounded-xl border border-[#e2e8f0] bg-white p-3.5">
                <h3 className="text-xs font-bold text-slate-800">Your feedback</h3>
                <textarea
                  ref={textareaRef}
                  aria-label="Write your feedback"
                  value={feedbackText}
                  onChange={e => {
                    setFeedbackText(e.target.value);
                    if (notice?.tone === 'error') setNotice(null);
                  }}
                  placeholder="Write your feedback..."
                  className={`${focusRing} min-h-[88px] w-full resize-y rounded-lg border border-[#dbe3ef] bg-white p-3 text-xs leading-5 text-slate-800 placeholder:text-slate-400`}
                />

                {/* "or" divider */}
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span className="h-px flex-1 bg-[#e2e8f0]" />
                  <span>or</span>
                  <span className="h-px flex-1 bg-[#e2e8f0]" />
                </div>

                {/* Record voice feedback button */}
                <button
                  type="button"
                  onClick={() => void startRecording()}
                  className={`${focusRing} flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border px-3 py-3 text-center transition ${
                    isRecording
                      ? 'border-red-300 bg-red-50 hover:bg-red-100/70'
                      : 'border-[#93c5fd] bg-[#eff6ff] hover:bg-[#dbeafe]/70'
                  }`}
                >
                  <span
                    className={`inline-flex items-center gap-2 text-xs font-bold ${
                      isRecording ? 'text-red-700' : 'text-[#1d6ef2]'
                    }`}
                  >
                    {isRecording ? (
                      <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />
                    ) : (
                      <IconMic className="h-4 w-4" />
                    )}
                    {isRecording ? 'Stop recording' : 'Record voice feedback'}
                  </span>
                  <span className="mt-1 text-[11px] text-slate-500">
                    {isRecording
                      ? `${formatTime(recordingSeconds)} / 5:00 — recording in progress`
                      : 'Click to start recording (max 5 min)'}
                  </span>
                </button>
                {voiceNote && <p className="text-[11px] text-slate-500">{voiceNote}</p>}

                {/* Transcript section */}
                <div className="border-t border-[#e8ecf2] pt-3">
                  <button
                    type="button"
                    aria-expanded={transcriptOpen}
                    onClick={() => setTranscriptOpen(prev => !prev)}
                    className={`${focusRing} flex w-full cursor-pointer items-center justify-between text-xs font-bold text-slate-800`}
                  >
                    <span>Transcript</span>
                    <IconChevron className={`h-4 w-4 text-slate-500 transition-transform ${transcriptOpen ? '' : 'rotate-180'}`} />
                  </button>

                  {transcriptOpen && (
                    <div className="mt-3 space-y-2.5">
                      {hasVoiceOrTranscript && recordedDuration > 0 && (
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            aria-label={isPlaying ? 'Pause voice feedback' : 'Play voice feedback'}
                            onClick={togglePlayback}
                            className={`${focusRing} flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#93c5fd] bg-white text-[#1d6ef2] hover:bg-[#eff6ff]`}
                          >
                            {isPlaying ? <IconPause /> : <IconPlay />}
                          </button>
                          <span className="shrink-0 font-mono text-[11px] text-slate-600">
                            {formatTime(playbackSeconds)} / {formatTime(recordedDuration)}
                          </span>
                          <input
                            type="range"
                            aria-label="Audio playback progress"
                            min={0}
                            max={Math.max(1, recordedDuration)}
                            step={0.1}
                            value={Math.min(playbackSeconds, recordedDuration)}
                            onChange={e => handleSeek(Number(e.target.value))}
                            className="h-1 flex-1 cursor-pointer accent-[#1d6ef2]"
                          />
                          <button
                            type="button"
                            aria-label="Delete voice recording"
                            onClick={clearRecording}
                            className={`${focusRing} flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded text-slate-500 hover:bg-red-50 hover:text-red-600`}
                          >
                            <IconTrash className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      <div className="relative rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-2.5 pr-8">
                        <textarea
                          ref={transcriptRef}
                          aria-label="Voice feedback transcript"
                          value={transcript}
                          onFocus={() => setEditingTranscript(true)}
                          onBlur={() => setEditingTranscript(false)}
                          onChange={e => setTranscript(e.target.value)}
                          placeholder={
                            isSimulatedAudio || recordedDuration > 0
                              ? 'Edit transcript...'
                              : 'Transcript appears here after recording voice feedback (or click edit to type)...'
                          }
                          rows={3}
                          className={`w-full resize-none bg-transparent text-xs leading-5 text-slate-700 placeholder:text-slate-400 focus:outline-none ${
                            editingTranscript ? 'rounded bg-white' : ''
                          }`}
                        />
                        <button
                          type="button"
                          aria-label="Edit transcript"
                          onClick={() => {
                            setEditingTranscript(true);
                            transcriptRef.current?.focus();
                          }}
                          className={`${focusRing} absolute right-2 top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded text-slate-500 hover:bg-slate-200/70 hover:text-slate-800`}
                        >
                          <IconPencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {notice && (
                <p
                  role="status"
                  className={`rounded-lg px-3 py-2 text-xs font-medium ${
                    notice.tone === 'error'
                      ? 'bg-red-50 text-red-700'
                      : notice.tone === 'success'
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {notice.text}
                </p>
              )}

              {/* Bottom action buttons */}
              <div className="mt-auto grid grid-cols-[1.5fr_1fr] gap-2.5 border-t border-[#e2e8f0] pt-4">
                <button
                  type="button"
                  onClick={handleSubmit}
                  className={`${focusRing} inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1d6ef2] px-3 text-xs font-semibold text-white hover:bg-[#1557c7]`}
                >
                  <IconSend className="h-4 w-4" />
                  Submit feedback
                </button>
                <button
                  type="button"
                  onClick={resetDraft}
                  className={`${focusRing} min-h-10 cursor-pointer rounded-lg border border-[#d9e2ef] bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50`}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            /* My Feedback Tab */
            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">My Feedback ({entries.length})</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Feedback saved locally in this browser. Also visible on the Dashboard.
                </p>
              </div>

              {entries.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] p-5 text-center text-xs text-slate-500">
                  No feedback submitted yet. Highlight a phrase or use the Feedback tab to submit your first review.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {entries
                    .slice()
                    .reverse()
                    .map((entry, idx) => {
                      const entryId = `RPT-${String(8 + (entries.length - 1 - idx)).padStart(3, '0')}`;
                      return (
                        <button
                          key={`${entry.createdAt}-${idx}`}
                          type="button"
                          onClick={() => jumpToEntry(entryId, entry)}
                          className={`${focusRing} w-full cursor-pointer space-y-2 rounded-xl border border-[#e2e8f0] bg-white p-3.5 text-left text-xs transition hover:border-[#93c5fd] hover:bg-[#eff6ff]/40`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-slate-700">{entry.topic || 'Coding Question'}</span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {entry.rating && (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                    entry.rating === 'like'
                                      ? 'bg-[#eff6ff] text-[#1d6ef2]'
                                      : 'bg-red-50 text-red-700'
                                  }`}
                                >
                                  {entry.rating === 'like' ? (
                                    <IconThumbUp className="h-3 w-3" />
                                  ) : (
                                    <IconThumbDown className="h-3 w-3" />
                                  )}
                                  {entry.rating === 'like' ? 'Like' : 'Dislike'}
                                </span>
                              )}
                              {entry.voiceDuration && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                  <IconMic className="h-3 w-3" />
                                  {formatTime(entry.voiceDuration)}
                                </span>
                              )}
                            </div>
                          </div>

                          {entry.targetQuote && (
                            <p className="rounded border-l-2 border-[#93c5fd] bg-[#f8fafc] px-2.5 py-1.5 text-[11px] italic text-slate-600">
                              {entry.targetType === 'phrase' ? 'Selected phrase: ' : 'Target: '}
                              {truncateQuote(entry.targetQuote, 90)}
                            </p>
                          )}

                          <p className="whitespace-pre-wrap break-words text-slate-800">{entry.text}</p>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-slate-400">
                              {new Date(entry.createdAt).toLocaleString()}
                            </span>
                            <span className="font-semibold text-[#1d6ef2]">Go to message →</span>
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </aside>
      )}
    </main>
  );
}
