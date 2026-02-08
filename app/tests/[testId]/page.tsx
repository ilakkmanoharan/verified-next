"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getTestDoc, getQuestionDoc, createTestAttempt } from "@/lib/firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import type { Test, Question } from "@/types/test";

function levelLabel(level: string): string {
  return level
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

type TestState = "loading" | "taking" | "submitted";

interface UserAnswer {
  questionIndex: number;
  selectedOptionIndex: number | null;
}

export default function TestDetailPage() {
  const params = useParams();
  const testId = typeof params.testId === "string" ? params.testId : "";
  const { user } = useAuth();

  const [test, setTest] = useState<(Test & { id: string }) | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [testState, setTestState] = useState<TestState>("loading");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Map<number, number>>(new Map());
  const [startTime] = useState<number>(Date.now());
  const [elapsedTime, setElapsedTime] = useState(0);
  const [saving, setSaving] = useState(false);

  // Load test and questions
  useEffect(() => {
    if (!testId) {
      setLoading(false);
      setLoadError("No test ID provided");
      return;
    }

    let cancelled = false;

    async function loadTestAndQuestions() {
      try {
        // Load test
        const testDoc = await getTestDoc(testId);
        if (cancelled) return;

        if (!testDoc) {
          setLoadError("Test not found");
          setLoading(false);
          return;
        }

        setTest({ ...testDoc, id: testId });

        // Load all questions
        const questionIds = testDoc.questionIds || [];
        if (questionIds.length === 0) {
          setLoadError("Test has no questions");
          setLoading(false);
          return;
        }

        const loadedQuestions: Question[] = [];
        for (const qId of questionIds) {
          const q = await getQuestionDoc(qId);
          if (q) {
            loadedQuestions.push(q);
          } else {
            console.warn(`Question ${qId} not found`);
          }
        }

        if (!cancelled) {
          if (loadedQuestions.length === 0) {
            setLoadError("No questions could be loaded");
          } else {
            setQuestions(loadedQuestions);
            setTestState("taking");
          }
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError((error as Error).message || "Failed to load test");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadTestAndQuestions();
    return () => { cancelled = true; };
  }, [testId]);

  // Timer
  useEffect(() => {
    if (testState !== "taking") return;

    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [testState, startTime]);

  const selectAnswer = (questionIndex: number, optionIndex: number) => {
    if (testState !== "taking") return;

    setUserAnswers(prev => {
      const next = new Map(prev);
      next.set(questionIndex, optionIndex);
      return next;
    });
  };

  const goToQuestion = (index: number) => {
    if (index >= 0 && index < questions.length) {
      setCurrentQuestionIndex(index);
    }
  };

  const submitTest = async () => {
    if (testState !== "taking") return;
    setTestState("submitted");

    // Save test attempt to Firestore if user is logged in
    if (user && test) {
      setSaving(true);
      try {
        const score = calculateScore();
        const passed = (score.correct / score.total) >= 0.6; // 60% pass threshold
        await createTestAttempt(user.uid, {
          testId: test.id,
          testTitle: test.title,
          score: score.correct,
          total: score.total,
          passed,
        });
      } catch (error) {
        console.error("Failed to save test attempt:", error);
        // Don't block the UI on error - user can still see results
      } finally {
        setSaving(false);
      }
    }
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach((q, index) => {
      const selectedIndex = userAnswers.get(index);
      if (selectedIndex !== undefined && selectedIndex !== null) {
        if (q.options[selectedIndex]?.correct) {
          correct++;
        }
      }
    });
    return { correct, total: questions.length };
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  // Error state
  if (loadError || !test) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-xl font-semibold text-white">
          {loadError || "Test not found"}
        </h1>
        <Link href="/tests" className="mt-4 inline-block text-blue-400 hover:underline">
          Back to tests
        </Link>
      </div>
    );
  }

  // Review/Results state
  if (testState === "submitted") {
    const score = calculateScore();
    const percentage = Math.round((score.correct / score.total) * 100);

    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-2xl font-bold text-white">{test.title}</h1>
        <p className="mt-2 text-zinc-400">
          {test.questionIds?.length ?? 0} questions · {levelLabel(test.level)} · {test.focusArea === "java" ? "Java" : "Python"}
        </p>

        {/* Score Summary */}
        <div className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
          <h2 className="text-3xl font-bold text-white">{percentage}%</h2>
          <p className="mt-2 text-lg text-zinc-300">
            You got {score.correct} out of {score.total} correct
          </p>
          <p className="mt-2 text-sm text-zinc-500">
            Time: {formatTime(elapsedTime)}
          </p>
        </div>

        {/* Per-Question Review */}
        <div className="mt-8 space-y-6">
          <h3 className="text-lg font-semibold text-white">Review</h3>
          {questions.map((question, qIndex) => {
            const selectedIndex = userAnswers.get(qIndex);
            const correctIndex = question.options.findIndex(opt => opt.correct);
            const isCorrect = selectedIndex === correctIndex;
            const wasAnswered = selectedIndex !== undefined && selectedIndex !== null;

            return (
              <div
                key={qIndex}
                className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-zinc-500">
                        Question {qIndex + 1}
                      </span>
                      {isCorrect ? (
                        <span className="rounded-full bg-green-500/10 px-2 py-0.5 text-xs font-medium text-green-400">
                          Correct
                        </span>
                      ) : wasAnswered ? (
                        <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-400">
                          Incorrect
                        </span>
                      ) : (
                        <span className="rounded-full bg-zinc-700 px-2 py-0.5 text-xs font-medium text-zinc-400">
                          Not answered
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-white">{question.question}</p>

                    {question.imageUrl && (
                      <img
                        src={question.imageUrl}
                        alt="Question"
                        className="mt-4 rounded-lg border border-zinc-700"
                      />
                    )}
                  </div>
                </div>

                {/* Options Review */}
                <div className="mt-4 space-y-2">
                  {question.options.map((option, optIndex) => {
                    const isSelected = selectedIndex === optIndex;
                    const isCorrectOption = optIndex === correctIndex;

                    let optionClass = "rounded-lg border p-3 text-sm ";
                    if (isCorrectOption) {
                      optionClass += "border-green-500 bg-green-500/10 text-green-100";
                    } else if (isSelected && !isCorrectOption) {
                      optionClass += "border-red-500 bg-red-500/10 text-red-100";
                    } else {
                      optionClass += "border-zinc-700 bg-zinc-800/50 text-zinc-400";
                    }

                    return (
                      <div key={optIndex} className={optionClass}>
                        <div className="flex items-center justify-between">
                          <span>{option.text}</span>
                          {isCorrectOption && (
                            <span className="text-xs font-medium text-green-400">
                              ✓ Correct answer
                            </span>
                          )}
                          {isSelected && !isCorrectOption && (
                            <span className="text-xs font-medium text-red-400">
                              Your answer
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Explanation */}
                {question.explanation && (
                  <div className="mt-4 rounded-lg border border-zinc-700 bg-zinc-800/50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Explanation
                    </p>
                    <p className="mt-2 text-sm text-zinc-300">{question.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="mt-8 flex gap-3">
          <Link
            href="/tests"
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
          >
            Back to tests
          </Link>
          <button
            onClick={() => {
              setTestState("taking");
              setCurrentQuestionIndex(0);
              setUserAnswers(new Map());
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Retry test
          </button>
        </div>
      </div>
    );
  }

  // Taking test state
  const currentQuestion = questions[currentQuestionIndex];
  const selectedOptionIndex = userAnswers.get(currentQuestionIndex);
  const answeredCount = userAnswers.size;
  const allAnswered = answeredCount === questions.length;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      {/* Header */}
      <h1 className="text-2xl font-bold text-white">{test.title}</h1>
      <p className="mt-2 text-zinc-400">
        {test.questionIds?.length ?? 0} questions · {levelLabel(test.level)} · {test.focusArea === "java" ? "Java" : "Python"}
      </p>

      {/* Progress & Timer */}
      <div className="mt-6 flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
        <div className="text-sm text-zinc-400">
          Question {currentQuestionIndex + 1} of {questions.length} · {answeredCount} answered
        </div>
        <div className="text-sm font-mono text-zinc-400">
          {formatTime(elapsedTime)}
        </div>
      </div>

      {/* Question Card */}
      <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <div className="mb-4 text-sm font-medium text-zinc-500">
          Question {currentQuestionIndex + 1}
        </div>

        <h2 className="text-lg font-medium text-white">{currentQuestion.question}</h2>

        {currentQuestion.imageUrl && (
          <img
            src={currentQuestion.imageUrl}
            alt="Question"
            className="mt-4 rounded-lg border border-zinc-700"
          />
        )}

        {/* Options */}
        <div className="mt-6 space-y-3">
          {currentQuestion.options.map((option, optIndex) => {
            const isSelected = selectedOptionIndex === optIndex;

            return (
              <button
                key={optIndex}
                onClick={() => selectAnswer(currentQuestionIndex, optIndex)}
                className={`w-full rounded-lg border p-4 text-left transition-colors ${
                  isSelected
                    ? "border-blue-500 bg-blue-500/10 text-white"
                    : "border-zinc-700 bg-zinc-800/50 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`h-5 w-5 rounded-full border-2 ${
                      isSelected
                        ? "border-blue-500 bg-blue-500"
                        : "border-zinc-600 bg-transparent"
                    }`}
                  >
                    {isSelected && (
                      <div className="flex h-full items-center justify-center">
                        <div className="h-2 w-2 rounded-full bg-white" />
                      </div>
                    )}
                  </div>
                  <span className="flex-1">{option.text}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Question Navigation Dots */}
      <div className="mt-6 flex justify-center gap-2">
        {questions.map((_, qIndex) => {
          const isAnswered = userAnswers.has(qIndex);
          const isCurrent = qIndex === currentQuestionIndex;

          return (
            <button
              key={qIndex}
              onClick={() => goToQuestion(qIndex)}
              className={`h-2 w-2 rounded-full transition-all ${
                isCurrent
                  ? "w-8 bg-blue-500"
                  : isAnswered
                  ? "bg-zinc-500"
                  : "bg-zinc-700"
              }`}
              title={`Question ${qIndex + 1}${isAnswered ? " (answered)" : ""}`}
            />
          );
        })}
      </div>

      {/* Navigation & Submit */}
      <div className="mt-8 flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => goToQuestion(currentQuestionIndex - 1)}
            disabled={currentQuestionIndex === 0}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <button
            onClick={() => goToQuestion(currentQuestionIndex + 1)}
            disabled={currentQuestionIndex === questions.length - 1}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>

        <div className="flex gap-2">
          <Link
            href="/tests"
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
          >
            Cancel
          </Link>
          <button
            onClick={submitTest}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${
              allAnswered
                ? "bg-blue-600 hover:bg-blue-700"
                : "bg-zinc-700 hover:bg-zinc-600"
            }`}
          >
            Submit {allAnswered ? "" : `(${answeredCount}/${questions.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}
