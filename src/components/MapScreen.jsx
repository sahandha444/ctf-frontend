import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Lock, Unlock, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import ChallengeModal from './ChallengeModal';

export default function MapScreen({ onUpdateLeaderboard }) {
  const { user, token, logout, setUser } = useAuth();
  const [challenges, setChallenges] = useState([]);
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [loading, setLoading] = useState(false);
  const [gameState, setGameState] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState('00:00:00');
  const [showVictory, setShowVictory] = useState(false);
  const [showDefeat, setShowDefeat] = useState(false);

  const [previouslyUnlockedNodes, setPreviouslyUnlockedNodes] = useState([]);

  // Winding path layout for the 15 parts
  const mapNodes = [
    { id: 1, name: "Bloodline", x: 10, y: 80 },
    { id: 2, name: "Archive", x: 25, y: 70 },
    { id: 3, name: "Cipher", x: 40, y: 80 },
    { id: 4, name: "Relic", x: 55, y: 70 },
    { id: 5, name: "Desync", x: 70, y: 80 },
    { id: 6, name: "Fragment", x: 85, y: 65 },
    { id: 7, name: "Vision", x: 80, y: 45 },
    { id: 8, name: "Memory", x: 60, y: 50 },
    { id: 9, name: "Synchronization", x: 40, y: 45 },
    { id: 10, name: "Brotherhood", x: 20, y: 50 },
    { id: 11, name: "Templar", x: 15, y: 30 },
    { id: 12, name: "Isu", x: 35, y: 20 },
    { id: 13, name: "Artifact", x: 55, y: 30 },
    { id: 14, name: "Nexus", x: 75, y: 20 },
    { id: 15, name: "Apple of Eden", x: 90, y: 30, physical: true }
  ];

  const isNodeUnlocked = (index, currentChallenges) => {
    // All nodes are accessible as long as the game has started
    return !!gameState?.isStarted;
  };

  const fetchChallenges = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/challenges`, {
        headers: { 'Authorization': `Bearer ${token}` },
        cache: 'no-store'
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setChallenges(data.challenges);

      const currentUnlocked = mapNodes.filter((node, index) => isNodeUnlocked(index, data.challenges)).map(n => n.name);

      if (previouslyUnlockedNodes.length > 0) {
        currentUnlocked.forEach(nodeName => {
          if (!previouslyUnlockedNodes.includes(nodeName)) {
            toast.success(`🔓 ACCESS GRANTED: SECTOR '${nodeName.toUpperCase()}' UNLOCKED!`, {
              duration: 6000,
              icon: '🔓'
            });
          }
        });
      }
      setPreviouslyUnlockedNodes(currentUnlocked);
    } catch (err) {
      toast.error(err.message || 'Failed to retrieve challenges.');
    } finally {
      setLoading(false);
    }
  };

  const fetchGameState = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/game-state`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      setGameState(data);
    } catch (err) { }
  };

  React.useEffect(() => {
    fetchChallenges();
    fetchGameState();
    const interval = setInterval(fetchGameState, 30000);
    return () => clearInterval(interval);
  }, []);

  React.useEffect(() => {
    if (!gameState) return;
    if (!gameState.isStarted || !gameState.startTime) {
      setTimeRemaining('00:00:00');
      return;
    }

    const interval = setInterval(() => {
      const start = new Date(gameState.startTime).getTime();
      const end = start + (gameState.durationMinutes * 60 * 1000);
      const now = new Date().getTime();
      const diff = end - now;

      if (diff <= 0) {
        setTimeRemaining('00:00:00');
        clearInterval(interval);

        const totalChallengesCount = 14; // We have 14 digital challenges
        const solvedCount = challenges.filter(c => c.isSolved).length;
        if (solvedCount < totalChallengesCount || (gameState.teamRank && gameState.teamRank > 15)) {
          setShowDefeat(true);
        }
      } else {
        const h = Math.floor((diff / (1000 * 60 * 60)) % 24).toString().padStart(2, '0');
        const m = Math.floor((diff / 1000 / 60) % 60).toString().padStart(2, '0');
        const s = Math.floor((diff / 1000) % 60).toString().padStart(2, '0');
        setTimeRemaining(`${h}:${m}:${s}`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState, challenges]);

  React.useEffect(() => {
    if (challenges.length > 0 && gameState?.isStarted) {
      const totalChallengesCount = 14;
      const solvedCount = challenges.filter(c => c.isSolved).length;
      if (solvedCount === totalChallengesCount) {
        if (gameState.teamRank && gameState.teamRank <= 15) {
          setShowVictory(true);
        } else if (gameState.teamRank && gameState.teamRank > 15) {
          setShowDefeat(true);
        }
      }
    }
  }, [challenges, gameState]);

  const handleSolveUpdate = (challengeId, earnedPoints, newTotalScore) => {
    setChallenges(prev => prev.map(c => {
      if (c.id === challengeId) return { ...c, isSolved: true, solvesCount: c.solvesCount + 1 };
      return c;
    }));
    const updatedUser = { ...user, score: newTotalScore, solvedChallenges: [...user.solvedChallenges, challengeId] };
    localStorage.setItem('ctf_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
    onUpdateLeaderboard();

    setTimeout(() => {
      fetchChallenges();
    }, 500);
  };

  const getChallengeNode = (categoryName) => {
    const found = challenges.find(c => c.category === categoryName);
    if (!found) {
      // Fallback if challenge is not found (should not happen with proper DB seed)
      return {
        id: `fallback-${categoryName}`,
        title: `Unknown System`,
        points: 0,
        difficulty: "Unknown",
        isPlaceholder: true,
        category: categoryName,
        hints: [],
        isLocked: false
      };
    }
    return found;
  };

  const handleNodeClick = (node, index) => {
    if (!gameState?.isStarted) {
      toast.error("Game has not started yet. Please wait.", { icon: '⏳' });
      return;
    }

    if (node.physical) {
      toast("DIGITAL ACCESS DENIED.\\nThis sector requires physical interaction at the target location.", {
        icon: '🍎',
        style: {
          borderRadius: '10px',
          background: '#09090b',
          color: '#ef4444',
          border: '1px solid #ef4444',
        },
      });
      return;
    }

    const isUnlocked = isNodeUnlocked(index, challenges);

    if (!isUnlocked) {
      toast.error("Game has not started yet. Please wait.", { icon: '⏳' });
      return;
    }

    const challengeData = getChallengeNode(node.name);
    setSelectedChallenge(challengeData);
  };

  return (
    <div className="relative w-full h-[78vh] bg-[#050505] rounded border border-zinc-900 overflow-hidden flex flex-col justify-between select-none shadow-[inset_0_0_150px_rgba(0,0,0,0.9)]">

      {/* High-tech Grid Background */}
      <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none"
        style={{ backgroundImage: 'linear-gradient(#ef4444 1px, transparent 1px), linear-gradient(90deg, #ef4444 1px, transparent 1px)', backgroundSize: '30px 30px' }}>
      </div>

      {/* Animus Network Visualization */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="unlockedPath" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#fca5a5" />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="wide-glow">
              <feGaussianBlur stdDeviation="12" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <radialGradient id="appleGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#854d0e" />
            </radialGradient>
          </defs>

          {/* Ambient radial glow behind solved/unlocked nodes */}
          {mapNodes.map((node, index) => {
            const unlocked = isNodeUnlocked(index, challenges);
            const solved = !node.physical && challenges.find(c => c.category === node.name)?.isSolved;
            if (!unlocked) return null;
            return (
              <circle
                key={`amb-${index}`}
                cx={`${node.x}%`}
                cy={`${node.y}%`}
                r={solved ? "8%" : "4%"}
                fill={node.physical ? "rgba(251,191,36,0.06)" : solved ? "rgba(16,185,129,0.05)" : "rgba(239,68,68,0.04)"}
                filter="url(#wide-glow)"
              />
            );
          })}

          {/* Connection paths */}
          {mapNodes.map((node, index) => {
            if (index === 0) return null;
            const prevNode = mapNodes[index - 1];
            const isUnlocked = isNodeUnlocked(index, challenges);
            const prevSolved = challenges.find(c => c.category === prevNode.name)?.isSolved;
            
            return (
              <g key={`path-${index}`}>
                {/* Wide ambient glow for unlocked paths */}
                {isUnlocked && (
                  <line
                    x1={`${prevNode.x}%`} y1={`${prevNode.y}%`}
                    x2={`${node.x}%`} y2={`${node.y}%`}
                    stroke="#ef4444"
                    strokeWidth="10"
                    opacity="0.08"
                    filter="url(#glow)"
                  />
                )}
                {/* Main path line */}
                <line
                  x1={`${prevNode.x}%`} y1={`${prevNode.y}%`}
                  x2={`${node.x}%`} y2={`${node.y}%`}
                  stroke={isUnlocked ? "#ef4444" : "#18181b"}
                  strokeWidth={isUnlocked ? "2.5" : "1.5"}
                  strokeDasharray={isUnlocked ? "none" : "4,8"}
                  opacity={isUnlocked ? "0.9" : "0.3"}
                  className="transition-all duration-1000"
                />
                {/* Animated data-stream particles flowing along unlocked paths */}
                {isUnlocked && prevSolved && (
                  <line
                    x1={`${prevNode.x}%`} y1={`${prevNode.y}%`}
                    x2={`${node.x}%`} y2={`${node.y}%`}
                    stroke="#fca5a5"
                    strokeWidth="2"
                    strokeDasharray="4,40"
                    opacity="0.7"
                  >
                    <animate attributeName="stroke-dashoffset" from="0" to="-44" dur="1.5s" repeatCount="indefinite" />
                  </line>
                )}
              </g>
            );
          })}

          {/* Concentric pulse rings around each unlocked node */}
          {mapNodes.map((node, index) => {
            const unlocked = isNodeUnlocked(index, challenges);
            const solved = !node.physical && challenges.find(c => c.category === node.name)?.isSolved;
            if (!unlocked || node.physical) return null;
            
            const color = solved ? "rgba(16,185,129," : "rgba(239,68,68,";
            return (
              <g key={`ring-${index}`}>
                {/* Static outer ring */}
                <circle cx={`${node.x}%`} cy={`${node.y}%`} r="18" fill="none" stroke={`${color}0.15)`} strokeWidth="1" strokeDasharray="4,4" />
                {/* Expanding pulse ring */}
                {!solved && (
                  <circle cx={`${node.x}%`} cy={`${node.y}%`} r="14" fill="none" stroke={`${color}0.5)`} strokeWidth="1.5">
                    <animate attributeName="r" values="14;28;14" dur="3s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.5;0;0.5" dur="3s" repeatCount="indefinite" />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Central glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-3/4 bg-red-900/5 rounded-full blur-[100px] pointer-events-none z-0"></div>

      {/* Timer Node */}
      <div className="absolute top-6 right-6 z-40 bg-zinc-950/80 backdrop-blur-md border-l-4 border-l-red-500 border-t border-r border-b border-zinc-800 rounded p-4 shadow-[0_0_25px_rgba(239,68,68,0.2)]">
        <p className="text-[10px] text-zinc-400 uppercase tracking-widest text-center mb-1">Synchronization Time</p>
        <p className="text-2xl font-bold font-mono text-red-500 animate-pulse drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]">{timeRemaining}</p>
      </div>

      {/* Interactive node elements */}
      <div className="relative w-full h-full z-10">
        {mapNodes.map((node, index) => {
          const unlocked = isNodeUnlocked(index, challenges);
          const solved = !node.physical && challenges.find(c => c.category === node.name)?.isSolved;

          return (
            <div
              key={node.id}
              style={{
                position: 'absolute',
                left: `${node.x}%`,
                top: `${node.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="z-30 flex flex-col items-center group"
            >
              <button
                onClick={() => handleNodeClick(node, index)}
                className={`flex flex-col items-center gap-2 group transition-all duration-300 ${unlocked ? 'hover:scale-110' : ''}`}
              >
                {/* Node Target UI */}
                <div className="relative flex items-center justify-center">
                  {/* Outer spinning ring for active/unlocked nodes */}
                  {unlocked && !solved && !node.physical && (
                    <div className="absolute inset-[-8px] border-[1px] border-red-500/30 rounded-full animate-[spin_4s_linear_infinite] border-t-red-500 border-r-transparent border-b-red-500 border-l-transparent"></div>
                  )}

                  <div className={`relative ${node.physical ? 'w-14 h-14' : 'w-12 h-12'} rounded-full flex items-center justify-center border-2 transition-all duration-500 z-10 ${node.physical ? 'bg-amber-950/80 border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.6)] backdrop-blur-sm' :
                      solved ? 'bg-emerald-950/80 border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.4)] backdrop-blur-sm' :
                        unlocked ? 'bg-zinc-950 border-red-500 shadow-[0_0_25px_rgba(239,68,68,0.6)] backdrop-blur-md' :
                          'bg-zinc-950 border-zinc-800 opacity-60'
                    }`}>

                    {/* Inner glowing core for unlocked */}
                    {unlocked && !solved && !node.physical && (
                      <div className="absolute inset-1 bg-red-500/20 rounded-full blur-[2px] animate-pulse"></div>
                    )}

                    {node.physical ? (
                      <svg viewBox="0 0 100 100" className="w-10 h-10 drop-shadow-[0_0_10px_rgba(251,191,36,0.8)] animate-bounce z-20">
                        <circle cx="50" cy="50" r="45" fill="url(#appleGlow)" stroke="#fef08a" strokeWidth="2" />
                        <path d="M 50 5 C 70 30 70 70 50 95 C 30 70 30 30 50 5" fill="none" stroke="#fef3c7" strokeWidth="2" opacity="0.8" />
                        <path d="M 5 50 C 30 70 70 70 95 50 C 70 30 30 30 5 50" fill="none" stroke="#fef3c7" strokeWidth="2" opacity="0.8" />
                        <circle cx="50" cy="50" r="10" fill="#fef3c7" />
                      </svg>
                    ) : solved ? (
                      <Unlock className="w-5 h-5 text-emerald-400 drop-shadow-[0_0_5px_rgba(16,185,129,0.8)]" />
                    ) : unlocked ? (
                      <span className="font-mono text-white text-sm font-bold tracking-widest">{node.id}</span>
                    ) : (
                      <Lock className="w-5 h-5 text-zinc-600" />
                    )}
                  </div>
                </div>

                {/* Node Label */}
                <div className={`px-3 py-1 rounded bg-zinc-950/90 border backdrop-blur-md transition-all duration-300 ${node.physical ? 'text-amber-400 border-amber-500/60 shadow-[0_4px_15px_rgba(251,191,36,0.2)]' :
                    solved ? 'text-emerald-400 border-emerald-500/50 shadow-[0_4px_15px_rgba(16,185,129,0.1)]' :
                      unlocked ? 'text-white border-red-500/60 shadow-[0_4px_15px_rgba(239,68,68,0.3)] font-bold' :
                        'text-zinc-500 border-zinc-800/80'
                  }`}>
                  <span className="text-[11px] font-mono tracking-widest uppercase">{node.name}</span>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Victory Modal */}
      {showVictory && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-zinc-950 border border-emerald-500 p-10 rounded-xl shadow-[0_0_80px_rgba(16,185,129,0.4)] max-w-lg w-full text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-emerald-500/5 animate-pulse"></div>
            <h2 className="text-4xl font-bold text-emerald-500 uppercase tracking-widest mb-6 drop-shadow-[0_0_10px_rgba(16,185,129,0.8)]">Extract Point Located</h2>
            <div className="w-16 h-1 mx-auto bg-emerald-500 mb-6"></div>
            <p className="text-sm text-zinc-300 mb-8 font-mono leading-relaxed">
              Target coordinates secured and validated.<br /><br />
              Proceed immediately to:<br />
              <span className="text-emerald-400 font-bold text-xl drop-shadow-md">University of Ruhuna, Sri Lanka</span><br /><br />
              Your synchronization rank: <span className="text-emerald-400 font-bold">#{gameState?.teamRank || 'Top 15'}</span>
            </p>
            <button onClick={() => setShowVictory(false)} className="relative z-10 bg-emerald-600 hover:bg-emerald-500 text-black font-bold uppercase tracking-widest px-10 py-4 rounded transition-all hover:scale-105 shadow-[0_0_20px_rgba(16,185,129,0.4)]">
              Acknowledge & Extract
            </button>
          </div>
        </div>
      )}

      {/* Defeat Modal */}
      {showDefeat && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-zinc-950 border border-red-600 p-10 rounded-xl shadow-[0_0_80px_rgba(220,38,38,0.5)] max-w-lg w-full text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-red-600/5 animate-pulse"></div>
            <h2 className="text-4xl font-bold text-red-500 uppercase tracking-widest mb-6 drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]">System Compromised</h2>
            <div className="w-16 h-1 mx-auto bg-red-600 mb-6"></div>
            <p className="text-sm text-red-300 mb-8 font-mono leading-relaxed">
              YOU LOOSE.<br /><br />
              The Templars have intercepted your signal. Your presence is no longer masked. Disconnect immediately.
            </p>
            <button onClick={() => setShowDefeat(false)} className="relative z-10 bg-red-700 hover:bg-red-600 text-white font-bold uppercase tracking-widest px-10 py-4 rounded transition-all hover:scale-105 shadow-[0_0_20px_rgba(220,38,38,0.5)]">
              Force Disconnect
            </button>
          </div>
        </div>
      )}

      {selectedChallenge && (
        <ChallengeModal
          challenge={selectedChallenge}
          token={token}
          onClose={() => setSelectedChallenge(null)}
          onSolveUpdate={handleSolveUpdate}
        />
      )}
    </div>
  );
}
