// @ts-nocheck
import React, { useState, useEffect, useRef } from 'react';
import { RefreshCcw, ArrowRight, PlayCircle, Star, Trophy, RotateCcw, Home } from 'lucide-react'
// Khởi tạo Tailwind trực tiếp qua CDN để bỏ qua mọi bước cấu hình
const injectTailwind = () => {
  if (!document.getElementById('tailwind-cdn')) {
    const script = document.createElement('script');
    script.id = 'tailwind-cdn';
    script.src = 'https://cdn.tailwindcss.com';
    document.head.appendChild(script);
  }
};

const WORDS = [
  { text: 'K', label: 'Knight', meaning: 'Hiệp sĩ' },
  { text: 'S', label: 'Sun', meaning: 'Mặt trời' },
  { text: 'C', label: 'Cup', meaning: 'Chiếc cúp' },
  { text: 'H', label: 'Horse', meaning: 'Con ngựa' },
  { text: 'T', label: 'Tent', meaning: 'Cái lều' },
];

const COLORS = [
  '#f87171',
  '#fbbf24',
  '#34d399',
  '#60a5fa',
  '#a78bfa',
  '#f472b6',
];

export default function App() {
  const [mode, setMode] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [gameFinished, setGameFinished] = useState(false);
  const [score, setScore] = useState(0);
  const [isTailwindLoaded, setIsTailwindLoaded] = useState(false);

  const currentWord = WORDS[currentIndex];
  const isWordMode = mode === 'words';
  const traceText = isWordMode ? currentWord.label : currentWord.text;

  // Canvas Refs
  const displayCanvasRef = useRef(null);
  const userCanvasRef = useRef(null);
  const targetCanvasRef = useRef(null);

  // Game State Ref
  const gameState = useRef({
    isDrawing: false,
    particles: [],
    dashOffset: 0,
    completed: false,
  });

  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 450;

  // Inject Tailwind khi component mount
  useEffect(() => {
    injectTailwind();
    // Đợi 1 chút để Tailwind CDN load xong CSS tránh chớp giao diện
    const timer = setTimeout(() => setIsTailwindLoaded(true), 200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!mode || !isTailwindLoaded) return;

    const displayCanvas = displayCanvasRef.current;
    if (!displayCanvas) return;

    const userCanvas = document.createElement('canvas');
    const targetCanvas = document.createElement('canvas');

    userCanvas.width = CANVAS_WIDTH;
    userCanvas.height = CANVAS_HEIGHT;
    targetCanvas.width = CANVAS_WIDTH;
    targetCanvas.height = CANVAS_HEIGHT;

    userCanvasRef.current = userCanvas;
    targetCanvasRef.current = targetCanvas;

    const displayCtx = displayCanvas.getContext('2d');
    const userCtx = userCanvas.getContext('2d');
    const targetCtx = targetCanvas.getContext('2d');

    let fontSize = isWordMode ? 220 : 280;
    targetCtx.font = `bold ${fontSize}px 'Comic Sans MS', 'Chalkboard SE', sans-serif`;
    let metrics = targetCtx.measureText(traceText);

    while (metrics.width > CANVAS_WIDTH - 80 && fontSize > 40) {
      fontSize -= 10;
      targetCtx.font = `bold ${fontSize}px 'Comic Sans MS', 'Chalkboard SE', sans-serif`;
      metrics = targetCtx.measureText(traceText);
    }
    const finalFont = `bold ${fontSize}px 'Comic Sans MS', 'Chalkboard SE', sans-serif`;

    targetCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    targetCtx.font = finalFont;
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';
    targetCtx.lineWidth = isWordMode ? 10 : 15;
    targetCtx.lineCap = 'round';
    targetCtx.lineJoin = 'round';
    targetCtx.strokeStyle = '#000';
    if (!gameFinished) {
      targetCtx.strokeText(
        traceText,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2 + (isWordMode ? 10 : 20)
      );
    }

    userCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    userCtx.lineCap = 'round';
    userCtx.lineJoin = 'round';
    userCtx.lineWidth = isWordMode ? 40 : 50;
    userCtx.strokeStyle = '#fbbf24';

    if (!gameFinished) {
      gameState.current.completed = false;
      gameState.current.particles = [];
      setIsCompleted(false);
    }

    let animationId;
    const renderLoop = () => {
      gameState.current.dashOffset -= 1;
      displayCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      if (!gameFinished) {
        displayCtx.save();
        displayCtx.font = finalFont;
        displayCtx.textAlign = 'center';
        displayCtx.textBaseline = 'middle';
        displayCtx.lineWidth = isWordMode ? 12 : 20;
        displayCtx.lineCap = 'round';
        displayCtx.lineJoin = 'round';
        displayCtx.strokeStyle = '#cbd5e1';
        displayCtx.setLineDash(isWordMode ? [15, 15] : [30, 30]);
        displayCtx.lineDashOffset = gameState.current.dashOffset;
        displayCtx.strokeText(
          traceText,
          CANVAS_WIDTH / 2,
          CANVAS_HEIGHT / 2 + (isWordMode ? 10 : 20)
        );
        displayCtx.restore();
      }

      displayCtx.drawImage(userCanvas, 0, 0);

      const particles = gameState.current.particles;
      for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
        p.size *= 0.96;

        if (p.isConfetti) p.vy += 0.4;

        if (p.life <= 0) {
          particles.splice(i, 1);
        } else {
          displayCtx.globalAlpha = p.life;
          displayCtx.fillStyle = p.color;
          displayCtx.beginPath();
          displayCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          displayCtx.fill();
          displayCtx.globalAlpha = 1.0;
        }
      }
      animationId = requestAnimationFrame(renderLoop);
    };

    animationId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animationId);
  }, [currentIndex, gameFinished, mode, isTailwindLoaded]);

  useEffect(() => {
    if (gameFinished) {
      spawnParticles(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 250, true);
      playAudio('You did it! Amazing job!');
    }
  }, [gameFinished]);

  const playAudio = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  const getMousePos = (e) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX = e.clientX;
    let clientY = e.clientY;

    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const spawnParticles = (x, y, count = 3, isConfetti = false) => {
    for (let i = 0; i < count; i++) {
      gameState.current.particles.push({
        x: x,
        y: y,
        vx: isConfetti ? (Math.random() - 0.5) * 40 : (Math.random() - 0.5) * 5,
        vy: isConfetti
          ? (Math.random() - 0.5) * 40 - 15
          : (Math.random() - 0.5) * 5,
        life: 1.0,
        decay: isConfetti ? 0.006 : 0.05,
        size: isConfetti ? Math.random() * 15 + 10 : Math.random() * 8 + 4,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        isConfetti,
      });
    }
  };

  const checkWinCondition = () => {
    if (gameState.current.completed || gameFinished) return;

    const targetCtx = targetCanvasRef.current.getContext('2d');
    const userCtx = userCanvasRef.current.getContext('2d');

    const tgtData = targetCtx.getImageData(
      0,
      0,
      CANVAS_WIDTH,
      CANVAS_HEIGHT
    ).data;
    const usrData = userCtx.getImageData(
      0,
      0,
      CANVAS_WIDTH,
      CANVAS_HEIGHT
    ).data;

    let targetCount = 0;
    let coverCount = 0;

    for (let i = 3; i < tgtData.length; i += 16) {
      if (tgtData[i] > 50) {
        targetCount++;
        if (usrData[i] > 50) {
          coverCount++;
        }
      }
    }

    const threshold = isWordMode ? 0.55 : 0.6;
    if (targetCount > 0 && coverCount / targetCount > threshold) {
      triggerWin();
    }
  };

  const triggerWin = () => {
    gameState.current.completed = true;
    setIsCompleted(true);
    setScore((prev) => prev + 10);

    spawnParticles(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 120, true);

    const winSpeech = isWordMode
      ? `Great job! ${currentWord.label}.`
      : `Excellent! ${currentWord.text} is for ${currentWord.label}.`;

    playAudio(winSpeech);
  };

  const handleStart = (e) => {
    if (gameState.current.completed || gameFinished) return;
    e.preventDefault();
    const { x, y } = getMousePos(e);
    gameState.current.isDrawing = true;

    const userCtx = userCanvasRef.current.getContext('2d');
    userCtx.beginPath();
    userCtx.moveTo(x, y);
    spawnParticles(x, y, 5);
  };

  const handleMove = (e) => {
    if (
      !gameState.current.isDrawing ||
      gameState.current.completed ||
      gameFinished
    )
      return;
    e.preventDefault();
    const { x, y } = getMousePos(e);

    const userCtx = userCanvasRef.current.getContext('2d');
    userCtx.lineTo(x, y);
    userCtx.stroke();

    spawnParticles(x, y, 2);
  };

  const handleEnd = (e) => {
    if (!gameState.current.isDrawing) return;
    e.preventDefault();
    gameState.current.isDrawing = false;
    checkWinCondition();
  };

  const handleClear = () => {
    const userCtx = userCanvasRef.current.getContext('2d');
    userCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  };

  const handleNext = () => {
    if (currentIndex === WORDS.length - 1) {
      setGameFinished(true);
      setIsCompleted(false);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setIsCompleted(false);
    }
  };

  const handleRestart = () => {
    setScore(0);
    setCurrentIndex(0);
    setGameFinished(false);
    setIsCompleted(false);

    if (userCanvasRef.current) {
      const userCtx = userCanvasRef.current.getContext('2d');
      userCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  };

  const handleGoHome = () => {
    handleRestart();
    setMode(null);
  };

  const playWordAudio = () => {
    playAudio(isWordMode ? currentWord.label : currentWord.text);
  };

  const progressPercent = gameFinished
    ? 100
    : (currentIndex / WORDS.length) * 100;

  if (!isTailwindLoaded)
    return (
      <div
        style={{
          display: 'flex',
          height: '100vh',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'sans-serif',
        }}
      >
        Đang tải giao diện...
      </div>
    );

  if (!mode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sky-100 to-indigo-200 flex items-center justify-center p-4 font-sans select-none">
        <div className="max-w-3xl w-full bg-white rounded-[3rem] shadow-2xl p-6 sm:p-12 text-center border-8 border-white outline outline-4 outline-sky-200/50 relative overflow-hidden">
          <div className="absolute -top-10 -left-10 w-40 h-40 bg-yellow-300 rounded-full blur-3xl opacity-30"></div>
          <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-rose-400 rounded-full blur-3xl opacity-20"></div>

          <Star className="w-20 h-20 text-yellow-400 fill-yellow-400 mx-auto mb-4 animate-bounce drop-shadow-md" />
          <h1 className="text-4xl sm:text-6xl font-black text-rose-500 mb-4 drop-shadow-sm uppercase tracking-wide">
            Knight Fight
          </h1>
          <h2 className="text-xl sm:text-3xl font-bold text-sky-500 mb-10">
            Bảng Tô Chữ Kì Diệu
          </h2>

          <div className="flex flex-col sm:flex-row gap-6 justify-center max-w-2xl mx-auto relative z-10">
            <button
              onClick={() => setMode('letters')}
              className="flex-1 group bg-amber-50 hover:bg-amber-100 border-4 border-amber-300 rounded-[2rem] p-6 transition-all active:scale-95 active:translate-y-2 shadow-[0_8px_0_0_#fcd34d] active:shadow-none flex flex-col items-center"
            >
              <div className="bg-amber-200 w-24 h-24 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <span className="text-5xl font-black text-amber-600">A</span>
              </div>
              <span className="text-2xl font-black text-amber-700 block mb-2">
                Tô Chữ Cái
              </span>
              <span className="text-amber-600 font-bold text-sm bg-amber-200 px-4 py-1 rounded-full">
                (K, S, C, H, T)
              </span>
            </button>

            <button
              onClick={() => setMode('words')}
              className="flex-1 group bg-emerald-50 hover:bg-emerald-100 border-4 border-emerald-300 rounded-[2rem] p-6 transition-all active:scale-95 active:translate-y-2 shadow-[0_8px_0_0_#6ee7b7] active:shadow-none flex flex-col items-center"
            >
              <div className="bg-emerald-200 w-24 h-24 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <span className="text-5xl font-black text-emerald-600">Ab</span>
              </div>
              <span className="text-2xl font-black text-emerald-700 block mb-2">
                Tô Từ Vựng
              </span>
              <span className="text-emerald-600 font-bold text-sm bg-emerald-200 px-4 py-1 rounded-full">
                (Knight, Sun...)
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100 to-indigo-200 flex items-center justify-center p-2 sm:p-4 font-sans select-none overflow-hidden relative">
      <div className="max-w-4xl w-full bg-white rounded-2xl sm:rounded-[2rem] shadow-2xl overflow-hidden border-4 sm:border-8 border-white outline outline-4 outline-sky-200/50 flex flex-col max-h-[95vh]">
        <div className="bg-sky-400 p-3 sm:p-5 text-white flex flex-col sm:flex-row sm:justify-between items-center gap-3 relative overflow-hidden flex-shrink-0">
          <div className="absolute -top-4 -left-4 w-16 h-16 sm:w-20 sm:h-20 bg-white/20 rounded-full blur-xl"></div>

          <div className="flex items-center gap-4 relative z-10 w-full sm:w-auto justify-between sm:justify-start">
            <button
              onClick={handleGoHome}
              className="bg-sky-500 hover:bg-sky-600 p-2 sm:p-3 rounded-xl shadow-inner transition-colors active:scale-95"
              title="Về màn hình chính"
            >
              <Home className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            </button>
            <h1 className="text-xl sm:text-3xl font-black tracking-wide drop-shadow-md text-white">
              {isWordMode ? 'Tô Từ Vựng' : 'Tô Chữ Cái'}
            </h1>
          </div>

          <div className="bg-sky-500/80 backdrop-blur-md px-4 py-1.5 sm:px-6 sm:py-2 rounded-2xl font-black text-lg sm:text-xl shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)] border-b-4 border-sky-600 relative z-10 w-full sm:w-auto text-center">
            Điểm: <span className="text-yellow-300 ml-1">{score}</span>
          </div>
        </div>

        <div className="h-3 sm:h-4 bg-slate-100 w-full relative flex-shrink-0">
          <div
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-green-400 to-emerald-400 transition-all duration-700 ease-out rounded-r-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="p-4 sm:p-6 md:p-8 bg-[url('https://www.transparenttextures.com/patterns/notebook.png')] bg-amber-50 relative flex flex-col flex-grow overflow-y-auto">
          <div className="flex flex-col sm:flex-row justify-between items-center sm:items-end mb-4 sm:mb-6 gap-3 sm:gap-4 flex-shrink-0">
            <div className="text-center sm:text-left w-full sm:w-auto">
              <p className="text-sky-600 font-bold mb-1.5 uppercase tracking-wider text-xs sm:text-sm">
                Bé hãy tô theo nét đứt nhé!
              </p>
              <div className="flex items-center justify-center sm:justify-start gap-3 sm:gap-4 bg-white px-4 py-2 sm:px-6 sm:py-3 rounded-2xl shadow-sm border-2 border-slate-100">
                <button
                  onClick={playWordAudio}
                  className="bg-rose-400 hover:bg-rose-500 text-white p-2.5 sm:p-3 rounded-full shadow-[0_4px_0_0_#be123c] active:shadow-none active:translate-y-[4px] transition-all"
                >
                  <PlayCircle className="w-6 h-6 sm:w-8 sm:h-8" />
                </button>
                <div>
                  {isWordMode ? (
                    <h2 className="text-2xl sm:text-4xl font-black text-rose-500 leading-none tracking-wide">
                      {currentWord.label}
                    </h2>
                  ) : (
                    <h2 className="text-2xl sm:text-4xl font-black text-slate-700 leading-none">
                      {currentWord.text}{' '}
                      <span className="text-lg sm:text-3xl font-bold text-slate-400">
                        is for
                      </span>{' '}
                      <span className="text-rose-500">{currentWord.label}</span>
                    </h2>
                  )}
                  <span className="text-slate-400 font-bold text-sm sm:text-lg">
                    ({currentWord.meaning})
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={handleClear}
              className="flex items-center justify-center gap-2 px-4 py-2 sm:px-5 sm:py-3 bg-slate-200 hover:bg-slate-300 text-slate-600 rounded-xl sm:rounded-2xl font-black text-sm sm:text-base shadow-[0_4px_0_0_#94a3b8] active:shadow-none active:translate-y-[4px] transition-all w-full sm:w-auto"
            >
              <RefreshCcw className="w-5 h-5 sm:w-6 sm:h-6" />
              Xóa vẽ lại
            </button>
          </div>

          {/* <div className="relative border-4 border-slate-200 rounded-2xl sm:rounded-3xl bg-white shadow-inner overflow-hidden aspect-video w-full flex-grow min-h-[200px]">
            <canvas
              ref={displayCanvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              className="absolute inset-0 w-full h-full cursor-crosshair touch-none object-cover"
              onMouseDown={handleStart}
              onMouseMove={handleMove}
              onMouseUp={handleEnd}
              onMouseOut={handleEnd}
              onTouchStart={handleStart}
              onTouchMove={handleMove}
              onTouchEnd={handleEnd}
            /> */}

          {/* 1. Xóa 'flex-grow', thêm 'mx-auto' để căn giữa và giữ chuẩn tỷ lệ 16:9 */}
          <div className="relative border-4 border-slate-200 rounded-2xl sm:rounded-3xl bg-white shadow-inner overflow-hidden aspect-video w-full min-h-[200px] mx-auto">
            <canvas
              ref={displayCanvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              {/* 2. Xóa 'object-cover' để tọa độ chuột khớp hoàn toàn 1:1 với điểm vẽ */}
              className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
              onMouseDown={handleStart}
              onMouseMove={handleMove}
              onMouseUp={handleEnd}
              onMouseOut={handleEnd}
              onTouchStart={handleStart}
              onTouchMove={handleMove}
              onTouchEnd={handleEnd}
            />

            {isCompleted && !gameFinished && (
              <div className="absolute inset-0 bg-white/60 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in duration-300 z-10 p-4">
                <div className="bg-white p-6 sm:p-10 rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl border-4 border-yellow-400 text-center transform hover:scale-105 transition-transform max-w-sm w-full mx-auto">
                  <Star className="w-16 h-16 sm:w-24 sm:h-24 text-yellow-400 fill-yellow-400 mx-auto mb-3 sm:mb-4 animate-bounce" />
                  <h2 className="text-3xl sm:text-4xl font-black text-rose-500 mb-1 sm:mb-2 drop-shadow-sm">
                    Tuyệt vời!
                  </h2>
                  <p className="text-lg sm:text-xl font-bold text-slate-500 mb-6 sm:mb-8">
                    {isWordMode ? 'Từ vựng' : 'Chữ'}{' '}
                    <span className="text-sky-500">{traceText}</span> quá đẹp!
                  </p>

                  <button
                    onClick={handleNext}
                    className="flex items-center justify-center gap-2 sm:gap-3 px-6 sm:px-8 py-3 sm:py-4 w-full bg-green-400 hover:bg-green-500 text-white rounded-xl sm:rounded-2xl font-black text-lg sm:text-xl mx-auto shadow-[0_6px_0_0_#16a34a] active:shadow-none active:translate-y-[6px] transition-all"
                  >
                    {currentIndex === WORDS.length - 1
                      ? 'Xem kết quả'
                      : 'Từ tiếp theo'}
                    <ArrowRight className="w-6 h-6 sm:w-7 sm:h-7" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {gameFinished && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-500">
          <div className="bg-gradient-to-b from-yellow-300 to-amber-500 p-8 sm:p-12 rounded-[2rem] sm:rounded-[3rem] shadow-2xl border-4 sm:border-8 border-white text-center transform hover:scale-105 transition-transform max-w-md w-full relative z-10 my-8 animate-in zoom-in duration-300 delay-150">
            <Trophy className="w-24 h-24 sm:w-32 sm:h-32 text-white mx-auto mb-4 sm:mb-6 animate-bounce drop-shadow-lg" />
            <h2 className="text-4xl sm:text-5xl font-black text-white mb-2 drop-shadow-md">
              Hoàn Hảo!
            </h2>
            <p className="text-lg sm:text-xl font-bold text-yellow-900 mb-6 sm:mb-8">
              Bé đã hoàn thành xuất sắc bài tập.
            </p>

            <div className="bg-white rounded-2xl sm:rounded-3xl py-4 sm:py-6 px-6 sm:px-8 mb-6 sm:mb-8 shadow-inner border-b-4 border-yellow-200">
              <p className="text-base sm:text-lg font-black text-slate-400 uppercase tracking-widest mb-1">
                Tổng điểm
              </p>
              <p className="text-6xl sm:text-7xl font-black text-rose-500 drop-shadow-sm">
                {score}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <button
                onClick={handleRestart}
                className="flex items-center justify-center gap-2 sm:gap-3 px-6 sm:px-8 py-3 sm:py-4 w-full bg-white text-yellow-600 hover:bg-yellow-50 rounded-xl sm:rounded-2xl font-black text-xl sm:text-2xl mx-auto shadow-[0_6px_0_0_#fef08a] active:shadow-none active:translate-y-[6px] transition-all"
              >
                <RotateCcw className="w-6 h-6 sm:w-7 sm:h-7" />
                Chơi lại
              </button>
              <button
                onClick={handleGoHome}
                className="flex items-center justify-center gap-2 sm:gap-3 px-6 sm:px-8 py-3 sm:py-4 w-full bg-sky-400 hover:bg-sky-500 text-white rounded-xl sm:rounded-2xl font-black text-xl sm:text-2xl mx-auto shadow-[0_6px_0_0_#0284c7] active:shadow-none active:translate-y-[6px] transition-all mt-2"
              >
                <Home className="w-6 h-6 sm:w-7 sm:h-7" />
                Đổi chế độ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
