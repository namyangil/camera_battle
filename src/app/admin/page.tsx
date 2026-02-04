'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardTitle, CardDescription } from '@/components/ui/Card';
import { Trash2, Plus, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Hardcoded PIN for simplicity as requested
const ADMIN_PIN = 'admin';

interface Question {
    id: string;
    question_text: string;
    is_correct: boolean;
    created_at: string;
}

export default function AdminPage() {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [pin, setPin] = useState('');
    const [questions, setQuestions] = useState<Question[]>([]);
    const [newQuestion, setNewQuestion] = useState('');
    const [newIsCorrect, setNewIsCorrect] = useState(true);
    const [loading, setLoading] = useState(false);

    // Load questions on auth
    useEffect(() => {
        if (isAuthenticated) {
            fetchQuestions();
        }
    }, [isAuthenticated]);

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        if (pin === ADMIN_PIN) {
            setIsAuthenticated(true);
        } else {
            alert('비밀번호가 틀렸습니다.');
        }
    };

    const fetchQuestions = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('motion_quiz_questions')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching questions:', error);
            alert('문제 목록을 불러오는데 실패했습니다.');
        } else {
            setQuestions(data || []);
        }
        setLoading(false);
    };

    const handleAddQuestion = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newQuestion.trim()) return;

        setLoading(true);
        const { error } = await supabase
            .from('motion_quiz_questions')
            .insert([{ question_text: newQuestion, is_correct: newIsCorrect }]);

        if (error) {
            console.error('Error adding question:', error);
            alert('문제를 추가하는데 실패했습니다.');
        } else {
            setNewQuestion('');
            fetchQuestions();
        }
        setLoading(false);
    };

    const handleDeleteQuestion = async (id: string) => {
        if (!confirm('정말로 이 문제를 삭제하시겠습니까?')) return;

        setLoading(true);
        const { error } = await supabase
            .from('motion_quiz_questions')
            .delete()
            .eq('id', id);

        if (error) {
            console.error('Error deleting question:', error);
            alert('문제 삭제 실패');
        } else {
            fetchQuestions();
        }
        setLoading(false);
    };

    if (!isAuthenticated) {
        return (
            <main className="min-h-screen flex items-center justify-center bg-[var(--color-grey-100)] p-4">
                <Card className="w-full max-w-md bg-white">
                    <div className="flex flex-col items-center mb-6">
                        <div className="p-4 bg-[var(--color-grey-100)] rounded-full mb-4">
                            <Lock className="w-8 h-8 text-[var(--color-grey-600)]" />
                        </div>
                        <CardTitle>관리자 로그인</CardTitle>
                        <CardDescription>PIN 번호를 입력해주세요 (초기: admin)</CardDescription>
                    </div>
                    <form onSubmit={handleLogin} className="space-y-4">
                        <Input
                            type="password"
                            placeholder="PIN 입력"
                            value={pin}
                            onChange={(e) => setPin(e.target.value)}
                            className="text-center text-lg tracking-widest"
                        />
                        <Button type="submit" fullWidth>
                            로그인
                        </Button>
                    </form>
                </Card>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-[var(--color-grey-100)] p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex justify-between items-center">
                    <h1 className="text-3xl font-bold text-[var(--color-grey-900)]">문제 관리</h1>
                    <Button variant="secondary" onClick={() => setIsAuthenticated(false)}>로그아웃</Button>
                </div>

                {/* Add Question Form */}
                <Card className="bg-white">
                    <CardTitle>새 문제 추가</CardTitle>
                    <form onSubmit={handleAddQuestion} className="flex flex-col md:flex-row gap-4 mt-4">
                        <Input
                            placeholder="문제 내용을 입력하세요 (예: 하늘은 파란색인가요?)"
                            value={newQuestion}
                            onChange={(e) => setNewQuestion(e.target.value)}
                            className="flex-1"
                        />
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => setNewIsCorrect(true)}
                                className={`px-6 py-2 rounded-2xl font-bold transition-all ${newIsCorrect ? 'bg-green-500 text-white shadow-lg scale-105' : 'bg-[var(--color-grey-200)] text-[var(--color-grey-600)]'}`}
                            >
                                O 정답
                            </button>
                            <button
                                type="button"
                                onClick={() => setNewIsCorrect(false)}
                                className={`px-6 py-2 rounded-2xl font-bold transition-all ${!newIsCorrect ? 'bg-red-500 text-white shadow-lg scale-105' : 'bg-[var(--color-grey-200)] text-[var(--color-grey-600)]'}`}
                            >
                                X 정답
                            </button>
                        </div>
                        <Button type="submit" disabled={loading} className="md:w-32">
                            <Plus className="w-5 h-5 mr-2" />
                            추가
                        </Button>
                    </form>
                </Card>

                {/* Question List */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold text-[var(--color-grey-700)]">등록된 문제 ({questions.length})</h2>
                    <AnimatePresence>
                        {questions.map((q) => (
                            <motion.div
                                key={q.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ duration: 0.2 }}
                            >
                                <Card className="flex items-center justify-between p-5 bg-white hover:shadow-md transition-shadow">
                                    <div className="flex items-center gap-4">
                                        <span className={`flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full font-bold text-lg ${q.is_correct ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                            {q.is_correct ? 'O' : 'X'}
                                        </span>
                                        <span className="text-lg text-[var(--color-grey-800)] font-medium">
                                            {q.question_text}
                                        </span>
                                    </div>
                                    <button
                                        onClick={() => handleDeleteQuestion(q.id)}
                                        className="p-2 text-[var(--color-grey-400)] hover:text-red-500 transition-colors"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </Card>
                            </motion.div>
                        ))}
                        {questions.length === 0 && !loading && (
                            <div className="text-center py-12 text-[var(--color-grey-500)]">
                                등록된 문제가 없습니다.
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </main>
    );
}
