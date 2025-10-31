import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, Bot, User, ArrowLeft, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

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
  const [sessionId] = useState(() => `session-${Date.now()}`);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [assessmentId, setAssessmentId] = useState<string | null>(null);

  // Fetch recent clinical assessment
  const { data: assessments } = useQuery<ClinicalAssessment[]>({
    queryKey: ['/api/assessments/recent'],
    queryFn: async () => {
      const response = await fetch('/api/assessments/recent?limit=1');
      if (!response.ok) throw new Error('Failed to fetch assessments');
      return response.json();
    },
  });

  // Set assessment ID when data is loaded
  useEffect(() => {
    if (assessments && assessments.length > 0) {
      setAssessmentId(assessments[0].id);
    }
  }, [assessments]);

  // Generate personalized initial message based on clinical data
  const getInitialMessage = (): string => {
    if (!assessments || assessments.length === 0) {
      return 'Hello! I\'m your PCOS lifestyle assistant. I can help you with personalized recommendations for diet, exercise, stress management, and answer any questions about managing PCOS.\n\nTo provide you with the most personalized advice, I\'d love to know more about you. Have you completed a clinical assessment yet?';
    }

    const assessment = assessments[0];
    let greeting = 'Hello! I\'m your PCOS lifestyle assistant. ';
    
    if (assessment.hasPcos !== undefined) {
      if (assessment.hasPcos) {
        greeting += `I see from your clinical assessment that PCOS was detected. I'm here to help you manage your symptoms and improve your quality of life through personalized lifestyle recommendations.\n\n`;
      } else {
        greeting += `I see from your clinical assessment that PCOS was not detected. I can still help you maintain hormonal balance and overall wellness.\n\n`;
      }
    }

    greeting += 'I can provide guidance on:\n';
    greeting += '• **Diet and nutrition** tailored to your needs\n';
    greeting += '• **Exercise routines** that work for you\n';
    greeting += '• **Stress management** techniques\n';
    greeting += '• **Sleep optimization** strategies\n\n';
    greeting += 'What would you like to know more about?';

    return greeting;
  };

  const [messages, setMessages] = useState<Message[]>([]);

  // Update initial message when assessment loads
  useEffect(() => {
    if (assessments !== undefined) {
      setMessages([{
        role: 'assistant',
        content: getInitialMessage()
      }]);
    }
  }, [assessments]);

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

  const chatMutation = useMutation({
    mutationFn: async (userMessage: string) => {
      const response = await apiRequest("POST", "/api/chat", {
        sessionId,
        message: userMessage,
        assessmentId: assessmentId || undefined,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.message,
        retrievedContext: data.retrievedContext
      }]);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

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

  // Quick topic suggestions
  const quickTopics = [
    { label: "Diet Tips", query: "What diet changes can help with PCOS?" },
    { label: "Exercise Plan", query: "What exercises are best for PCOS?" },
    { label: "Stress Management", query: "How can I manage stress with PCOS?" },
    { label: "Sleep Habits", query: "How does sleep affect PCOS?" },
  ];

  const handleQuickTopic = (query: string) => {
    setMessages(prev => [...prev, { role: 'user', content: query }]);
    chatMutation.mutate(query);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back-home">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div className="flex-1">
              <h1 className="text-2xl font-bold font-heading">Lifestyle Chat</h1>
              <p className="text-sm text-muted-foreground">Get personalized PCOS lifestyle recommendations</p>
            </div>
            <Badge variant="outline" className="gap-1">
              <Sparkles className="w-3 h-3" />
              Powered by AI
            </Badge>
          </div>
        </div>
      </div>

      {/* Chat Container */}
      <div className="flex-1 overflow-hidden">
        <div className="max-w-5xl mx-auto h-full flex flex-col">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6" data-testid="chat-messages">
            {messages.length === 1 && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold mb-4">Quick Topics</h2>
                <div className="grid grid-cols-2 gap-3">
                  {quickTopics.map((topic, idx) => (
                    <Button
                      key={idx}
                      variant="outline"
                      className="justify-start h-auto py-3 px-4 text-left"
                      onClick={() => handleQuickTopic(topic.query)}
                      disabled={chatMutation.isPending}
                      data-testid={`button-quick-topic-${idx}`}
                    >
                      <div>
                        <div className="font-medium">{topic.label}</div>
                        <div className="text-xs text-muted-foreground mt-1">{topic.query}</div>
                      </div>
                    </Button>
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

                  {msg.retrievedContext && msg.retrievedContext.length > 0 && (
                    <div className="mt-2 text-xs text-muted-foreground">
                      <details className="cursor-pointer">
                        <summary className="hover:text-foreground">
                          Based on {msg.retrievedContext.length} relevant source{msg.retrievedContext.length > 1 ? 's' : ''}
                        </summary>
                        <div className="mt-2 space-y-1 pl-2">
                          {msg.retrievedContext.map((ctx, i) => (
                            <div key={i} className="text-xs">
                              • {ctx.source} (relevance: {(ctx.relevance * 100).toFixed(0)}%)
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
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-muted rounded-lg px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm text-muted-foreground">Thinking...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t bg-card p-6">
            <form onSubmit={handleSubmit(onSubmit)} className="flex gap-3">
              <Textarea
                {...register('message')}
                placeholder="Ask me anything about managing PCOS..."
                className="min-h-[60px] max-h-[120px] resize-none"
                onKeyDown={handleKeyPress}
                disabled={chatMutation.isPending}
                data-testid="input-chat-message"
              />
              <Button
                type="submit"
                size="icon"
                className="h-[60px] w-[60px] flex-shrink-0"
                disabled={!message.trim() || chatMutation.isPending}
                data-testid="button-send-message"
              >
                <Send className="w-5 h-5" />
              </Button>
            </form>
            <p className="text-xs text-muted-foreground mt-3 text-center">
              AI-generated responses may contain inaccuracies. Always consult healthcare providers for medical advice.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
