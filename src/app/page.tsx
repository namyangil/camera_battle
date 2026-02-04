'use client';

import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import PoseDetector from '@/components/PoseDetector';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Trophy, XCircle, CheckCircle, Loader2, Settings } from 'lucide-react';
import Link from 'next/link';

type GameState = 'start' | 'loading' | 'countdown' | 'playing' | 'result' | 'end';

interface Question {
  id: string;
  question_text: string;
  is_correct: boolean;
}

export default function Home() {
  const [gameState, setGameState] = useState<GameState>('start');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);

  const currentQ = useMemo(() => questions[currentQuestionIdx], [questions, currentQuestionIdx]);

  const startCountdown = useCallback(() => {
    setCountdown(3);
    setFeedback(null);
    setGameState('countdown');

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setGameState('playing');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const loadQuestions = async () => {
    setGameState('loading');
    const { data, error } = await supabase
      .from('motion_quiz_questions')
      .select('*');

    let loadedQuestions: Question[] = [];
    if (!error && data && data.length > 0) {
      loadedQuestions = data.sort(() => 0.5 - Math.random());
    } else {
      // Fallback
      loadedQuestions = [
        { id: '1', question_text: '하늘은 파란색인가요? (O 포즈를 취하세요)', is_correct: true },
        { id: '2', question_text: '지구는 네모난가요? (X 포즈를 취하세요)', is_correct: false },
      ];
    }

    setQuestions(loadedQuestions);
    setScore(0);
    setCurrentQuestionIdx(0);
    startCountdown();
  };

  const handlePoseDetected = useCallback((pose: 'O' | 'X' | null) => {
    if (gameState !== 'playing' || !pose || !currentQ) return;

    const isCorrect = (pose === 'O' && currentQ.is_correct) || (pose === 'X' && !currentQ.is_correct);

    setFeedback(isCorrect ? 'correct' : 'incorrect');
    if (isCorrect) setScore((prev) => prev + 1);
    setGameState('result');

    // Proceed after 2 seconds
    setTimeout(() => {
      if (currentQuestionIdx < questions.length - 1) {
        // Use functional update to ensure we have the latest index
        setCurrentQuestionIdx(prevIdx => {
          const nextIdx = prevIdx + 1;
          // Trigger next round
          startCountdown();
          return nextIdx;
        });
      } else {
        setGameState('end');
      }
    }, 2000);
  }, [gameState, currentQ, currentQuestionIdx, questions.length, startCountdown]);

  return (
    <main className="min-h-screen flex flex-col items-center justify-between p-4 bg-[var(--color-grey-100)] overflow-hidden">

      {/* Top Margin / Header Space */}
      <div className="h-4" />

      <AnimatePresence mode="wait">

        {/* Start Screen */}
        {gameState === 'start' && (
          <motion.div
            key="start"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="text-center space-y-8 flex-1 flex flex-col justify-center"
          >
            <h1 className="text-5xl md:text-7xl font-bold text-[var(--color-grey-900)] tracking-tighter">
              Motion <span className="text-[var(--color-primary)]">O/X</span> Quiz
            </h1>
            <p className="text-xl text-[var(--color-grey-600)]">
              온몸으로 정답을 맞춰보세요!
            </p>
            <div className="flex justify-center">
              <Button onClick={loadQuestions} className="px-12 py-6 text-2xl rounded-[32px] shadow-lg shadow-blue-500/20">
                퀴즈 시작하기
              </Button>
            </div>
          </motion.div>
        )}

        {/* Loading */}
        {gameState === 'loading' && (
          <motion.div key="loading" className="flex-1 flex flex-col items-center justify-center text-[var(--color-grey-500)]">
            <Loader2 className="w-12 h-12 animate-spin mb-4" />
            <span className="text-lg font-medium">문제를 불러오는 중...</span>
          </motion.div>
        )}

        {/* Game Area */}
        {(gameState === 'countdown' || gameState === 'playing' || gameState === 'result') && (
          <motion.div
            key="game"
            className="w-full max-w-4xl flex flex-col items-center space-y-6 flex-1 justify-center"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            {/* Header Status */}
            <div className="w-full flex justify-between items-center px-4">
              <span className="text-lg font-bold text-[var(--color-grey-600)] bg-white px-4 py-1 rounded-full shadow-sm">
                Q.{currentQuestionIdx + 1} / {questions.length}
              </span>
              <span className="text-lg font-bold text-[var(--color-primary)] bg-white px-4 py-1 rounded-full shadow-sm">
                점수: {score}
              </span>
            </div>

            {/* Question Card */}
            <Card className="w-full text-center py-10 bg-white shadow-xl border-0">
              <h2 className="text-3xl md:text-5xl font-bold leading-tight break-keep text-[var(--color-grey-900)] min-h-[1.2em]">
                {currentQ?.question_text || "문제를 불러올 수 없습니다."}
              </h2>
            </Card>

            {/* Camera / Visuals */}
            <div className="relative w-full max-w-2xl aspect-video rounded-[32px] overflow-hidden shadow-2xl bg-black border-4 border-white">

              {gameState === 'countdown' && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                  <motion.span
                    key={countdown}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1.5, opacity: 1 }}
                    className="text-9xl font-black text-white"
                  >
                    {countdown}
                  </motion.span>
                </div>
              )}

              {/* Feedback Overlay */}
              {gameState === 'result' && feedback && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 backdrop-blur-md">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="flex flex-col items-center"
                  >
                    {feedback === 'correct' ? (
                      <>
                        <CheckCircle className="w-32 h-32 text-green-400 mb-4" />
                        <span className="text-5xl font-bold text-white uppercase tracking-widest">정답!</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-32 h-32 text-red-400 mb-4" />
                        <span className="text-5xl font-bold text-white uppercase tracking-widest">오답!</span>
                      </>
                    )}
                  </motion.div>
                </div>
              )}

              <PoseDetector
                active={gameState === 'playing'}
                onPoseDetected={handlePoseDetected}
              />

              {/* Playing Status Hint */}
              {gameState === 'playing' && (
                <div className="absolute bottom-6 left-0 right-0 text-center z-10 pointer-events-none">
                  <span className="inline-block px-6 py-2 rounded-full bg-black/50 backdrop-blur-md text-white font-semibold">
                    카메라 앞에서 O 또는 X 포즈를 취하세요
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* End Screen */}
        {gameState === 'end' && (
          <motion.div
            key="end"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-8 bg-white p-12 rounded-[40px] shadow-2xl max-w-md w-full m-auto"
          >
            <div className="flex justify-center">
              <div className="p-6 bg-yellow-50 rounded-full">
                <Trophy className="w-20 h-20 text-yellow-400" />
              </div>
            </div>
            <div>
              <h2 className="text-3xl font-bold text-[var(--color-grey-900)] mb-1">참 잘했어요!</h2>
              <p className="text-xl text-[var(--color-grey-600)]">
                최종 점수: <span className="text-[var(--color-primary)] font-bold">{score} / {questions.length}</span>
              </p>
            </div>
            <div className="pt-4">
              <Button onClick={() => setGameState('start')} fullWidth className="py-4 text-lg">
                다시 시작하기
              </Button>
            </div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* Footer / Admin Link */}
      <footer className="w-full py-6 flex justify-center opacity-60 hover:opacity-100 transition-opacity">
        <Link href="/admin" className="flex items-center gap-2 text-[var(--color-grey-500)] hover:text-[var(--color-primary)] text-sm font-medium">
          <Settings className="w-4 h-4" />
          관리자 모드
        </Link>
      </footer>
    </main>
  );
}
