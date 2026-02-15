import { useState, useRef, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Loader2, Send, Bot, User, ArrowLeft, Sparkles,
  Mic, MicOff, Volume2, VolumeX, Square, RotateCcw, Pause, Play
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useI18n } from "@/lib/i18n";
import { useVoice } from "@/hooks/use-voice";

interface Message {
  role: 'user' | 'assistant';
  content: string;
  retrievedContext?: Array<{
    source: string;
    content: string;
    relevance: number;
  }>;
}

interface ClinicalAssessment {
  id: string;
  age: number;
  weight: number;
  height: number;
  bmi?: number;
  hasPcos?: boolean;
  confidence?: number;
  cycleRegularity: string;
  hairGrowth: boolean;
  pimples: boolean;
  hairLoss: boolean;
  weightGain: boolean;
  skinDarkening: boolean;
  marriageStatus: number;
  fastFood: boolean;
}

export default function LifestyleChat() {
  const { toast } = useToast();
  const { t, language } = useI18n();
  const [sessionId] = useState(() => `session-${Date.now()}`);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  const handleVoiceTranscript = useCallback((text: string) => {
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    chatMutationRef.current?.(text);
  }, []);

  const voice = useVoice({
    language,
    onTranscript: handleVoiceTranscript,
  });

  const chatMutationRef = useRef<((msg: string) => void) | null>(null);

  const { data: assessments } = useQuery<ClinicalAssessment[]>({
    queryKey: ['/api/assessments/recent'],
    queryFn: async () => {
      const response = await fetch('/api/assessments/recent?limit=1');
      if (!response.ok) throw new Error('Failed to fetch assessments');
      return response.json();
    },
  });

  useEffect(() => {
    if (assessments && assessments.length > 0) {
      setAssessmentId(assessments[0].id);
    }
  }, [assessments]);

  const getInitialMessage = (): string => {
    if (!assessments || assessments.length === 0) {
      return t("chat.greetingIntro") + t("chat.greetingNoAssessment");
    }

    const assessment = assessments[0];
    let greeting = t("chat.greetingIntro");

    if (assessment.hasPcos !== undefined) {
      if (assessment.hasPcos) {
        greeting += t("chat.greetingPcosDetected") + '\n\n';
      } else {
        greeting += t("chat.greetingNoPcos") + '\n\n';
      }
    }

    greeting += t("chat.greetingGuidance") + '\n';
    greeting += '\u2022 ' + t("chat.greetingDiet") + '\n';
    greeting += '\u2022 ' + t("chat.greetingExercise") + '\n';
    greeting += '\u2022 ' + t("chat.greetingStress") + '\n';
    greeting += '\u2022 ' + t("chat.greetingSleep") + '\n\n';
    greeting += t("chat.greetingAsk");

    return greeting;
  };

  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    if (assessments !== undefined) {
      setMessages([{
        role: 'assistant',
        content: getInitialMessage()
      }]);
    }
  }, [assessments, language]);

  const { register, handleSubmit, reset, watch } = useForm({
    defaultValues: {
      message: ''
    }
  });

  const message = watch('message');

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (voice.sttError) {
      toast({
        title: t("common.error"),
        description: t(voice.sttError),
        variant: "destructive",
      });
    }
  }, [voice.sttError]);

  const chatMutation = useMutation({
    mutationFn: async (userMessage: string) => {
      const response = await apiRequest("POST", "/api/chat", {
        sessionId,
        message: userMessage,
        assessmentId: assessmentId || undefined,
        language,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.message,
        retrievedContext: data.retrievedContext
      }]);
      voice.speak(data.message);
    },
    onError: (error: Error) => {
      toast({
        title: t("common.error"),
        description: error.message || t("common.error"),
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    chatMutationRef.current = (msg: string) => chatMutation.mutate(msg);
  }, [chatMutation.mutate]);

  const onSubmit = (data: { message: string }) => {
    if (!data.message.trim()) return;

    const userMessage = data.message.trim();
    setMessages(prev => [...prev, {
      role: 'user',
      content: userMessage
    }]);

    reset();
    chatMutation.mutate(userMessage);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(onSubmit)();
    }
  };

  const quickTopics = [
    { label: t("chat.topicDiet"), query: t("chat.topicDietQuery") },
    { label: t("chat.topicExercise"), query: t("chat.topicExerciseQuery") },
    { label: t("chat.topicStress"), query: t("chat.topicStressQuery") },
    { label: t("chat.topicSleep"), query: t("chat.topicSleepQuery") },
  ];

  const handleQuickTopic = (query: string) => {
    setMessages(prev => [...prev, { role: 'user', content: query }]);
    chatMutation.mutate(query);
  };

  useEffect(() => {
    if (!voice.isSpeaking) setIsPaused(false);
  }, [voice.isSpeaking]);

  const handlePauseResume = () => {
    if (isPaused) {
      voice.resumeSpeaking();
      setIsPaused(false);
    } else {
      voice.pauseSpeaking();
      setIsPaused(true);
    }
  };

  const handleStopSpeaking = () => {
    voice.stopSpeaking();
    setIsPaused(false);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="border-b bg-card">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon" data-testid="button-back-home">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div className="flex-1">
              <h1 className="text-2xl font-bold font-heading" data-testid="text-chat-title">{t("chat.title")}</h1>
              <p className="text-sm text-muted-foreground" data-testid="text-chat-subtitle">{t("chat.subtitle")}</p>
            </div>
            <div className="flex items-center gap-2">
              {voice.ttsSupported && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={voice.toggleMute}
                  data-testid="button-toggle-mute"
                  aria-label={voice.isMuted ? t("voice.unmute") : t("voice.mute")}
                >
                  {voice.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </Button>
              )}
              <Badge variant="outline" className="gap-1" data-testid="badge-ai-powered">
                <Sparkles className="w-3 h-3" />
                {t("chat.poweredByAI")}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <div className="max-w-5xl mx-auto h-full flex flex-col">
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6" data-testid="chat-messages">
            {messages.length === 1 && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold mb-4" data-testid="text-quick-topics">{t("chat.quickTopics")}</h2>
                <div className="grid grid-cols-2 gap-3">
                  {quickTopics.map((topic, idx) => (
                    <Card
                      key={idx}
                      className="cursor-pointer hover-elevate active-elevate-2"
                      onClick={() => !chatMutation.isPending && handleQuickTopic(topic.query)}
                      data-testid={`button-quick-topic-${idx}`}
                    >
                      <CardContent className="p-4">
                        <div className="font-medium">{topic.label}</div>
                        <div className="text-xs text-muted-foreground mt-1">{topic.query}</div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                data-testid={`message-${msg.role}-${idx}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted'
                }`}>
                  {msg.role === 'user' ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>

                <div className={`flex-1 max-w-3xl ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                  <div className={`rounded-lg px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  }`}>
                    {msg.role === 'assistant' ? (
                      <div className="text-sm prose prose-sm dark:prose-invert max-w-none prose-p:leading-relaxed prose-ul:my-2 prose-li:my-1">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    )}
                  </div>

                  {msg.role === 'assistant' && idx > 0 && voice.ttsSupported && (
                    <div className="mt-1 flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => voice.speak(msg.content)}
                        aria-label={t("voice.replay")}
                        data-testid={`button-replay-${idx}`}
                      >
                        <RotateCcw className="w-3 h-3" />
                      </Button>
                    </div>
                  )}

                  {msg.retrievedContext && msg.retrievedContext.length > 0 && (
                    <div className="mt-2 text-xs text-muted-foreground">
                      <details className="cursor-pointer">
                        <summary className="hover:text-foreground" data-testid={`text-sources-${idx}`}>
                          {msg.retrievedContext.length === 1
                            ? t("chat.basedOnSources").replace("{count}", String(msg.retrievedContext.length))
                            : t("chat.basedOnSourcesPlural").replace("{count}", String(msg.retrievedContext.length))
                          }
                        </summary>
                        <div className="mt-2 space-y-1 pl-2">
                          {msg.retrievedContext.map((ctx, i) => (
                            <div key={i} className="text-xs">
                              {'\u2022'} {ctx.source} (relevance: {(ctx.relevance * 100).toFixed(0)}%)
                            </div>
                          ))}
                        </div>
                      </details>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {chatMutation.isPending && (
              <div className="flex gap-3" data-testid="chat-thinking">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-muted rounded-lg px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm text-muted-foreground">{t("chat.thinking")}</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {voice.isSpeaking && (
            <div className="border-t bg-muted/50 px-6 py-2">
              <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-primary animate-pulse" />
                  <span className="text-sm text-muted-foreground" data-testid="text-speaking-status">{t("voice.speaking")}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handlePauseResume}
                    data-testid="button-pause-resume"
                    aria-label={isPaused ? t("voice.resume") : t("voice.pause")}
                  >
                    {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleStopSpeaking}
                    data-testid="button-stop-speaking"
                    aria-label={t("voice.stop")}
                  >
                    <Square className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="border-t bg-card p-6">
            {voice.isListening && (
              <div className="flex items-center justify-center gap-2 mb-3" data-testid="voice-listening-indicator">
                <div className="w-3 h-3 bg-destructive rounded-full animate-pulse" />
                <span className="text-sm font-medium text-destructive">{t("voice.listening")}</span>
              </div>
            )}
            <form onSubmit={handleSubmit(onSubmit)} className="flex items-end gap-2">
              <Textarea
                {...register('message')}
                placeholder={t("chat.placeholder")}
                className="resize-none flex-1"
                rows={2}
                onKeyDown={handleKeyPress}
                disabled={chatMutation.isPending || voice.isListening}
                data-testid="input-chat-message"
              />
              {voice.sttSupported && (
                <Button
                  type="button"
                  variant={voice.isListening ? "destructive" : "outline"}
                  size="icon"
                  onClick={voice.isListening ? voice.stopListening : voice.startListening}
                  disabled={chatMutation.isPending}
                  data-testid="button-mic"
                  aria-label={voice.isListening ? t("voice.stopListening") : t("voice.tapToSpeak")}
                >
                  {voice.isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </Button>
              )}
              <Button
                type="submit"
                size="icon"
                disabled={!message.trim() || chatMutation.isPending || voice.isListening}
                data-testid="button-send-message"
              >
                <Send className="w-5 h-5" />
              </Button>
            </form>
            <p className="text-xs text-muted-foreground mt-3 text-center" data-testid="text-chat-disclaimer">
              {t("chat.disclaimer")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
