import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

export default function AdminDashboard({ token, onLogout }) {
  const [activeTab, setActiveTab] = useState('teams');
  const [gameDuration, setGameDuration] = useState(60);
  const [gameState, setGameState] = useState(null);
  const [selectedChallengeIds, setSelectedChallengeIds] = useState([]);
  const [isChallengeDeleteModalOpen, setIsChallengeDeleteModalOpen] = useState(false);
  const [challengeDeletePassword, setChallengeDeletePassword] = useState('');

  // Team generation state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [generatedTeam, setGeneratedTeam] = useState(null);

  // Challenge manager state
  const [categories] = useState(["Bloodline", "Archive", "Cipher", "Relic", "Desync", "Fragment", "Vision", "Memory", "Synchronization", "Brotherhood", "Templar", "Isu", "Artifact", "Nexus"]);
  const [selectedCategory, setSelectedCategory] = useState("Bloodline");
  const [selectedDifficulty, setSelectedDifficulty] = useState("Easy");
  const [challenges, setChallenges] = useState([]);
  
  // Current challenge edit state
  const [hint1, setHint1] = useState('');
  const [hint2, setHint2] = useState('');
  const [hint3, setHint3] = useState('');
  const [description, setDescription] = useState('');
  const [decryptionAsset, setDecryptionAsset] = useState('');
  const [interceptedSignal, setInterceptedSignal] = useState('');
  const [flag, setFlag] = useState('');
  const [allTeams, setAllTeams] = useState([]);

  // Challenge Viewer states
  const [viewerDifficultyFilter, setViewerDifficultyFilter] = useState('All');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingChallengeId, setEditingChallengeId] = useState(null);

  // Delete Team states
  const [teamToDelete, setTeamToDelete] = useState(null);
  const [deleteAdminPassword, setDeleteAdminPassword] = useState('');
  
  // Team search
  const [teamSearchQuery, setTeamSearchQuery] = useState('');
  
  // Challenge search
  const [challengeSearchQuery, setChallengeSearchQuery] = useState('');

  // Pagination states
  const [teamPage, setTeamPage] = useState(1);
  const [challengePage, setChallengePage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const fetchGameState = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/game-state`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      setGameState(data);
      if (data.durationMinutes) setGameDuration(data.durationMinutes);
    } catch(err) {}
  };

  useEffect(() => {
    fetchGameState();
  }, []);
  
  useEffect(() => { setTeamPage(1); }, [teamSearchQuery]);
  useEffect(() => { setChallengePage(1); }, [viewerDifficultyFilter, challengeSearchQuery]);

  useEffect(() => {
    if (activeTab === 'team_viewer') {
      fetch(`${import.meta.env.VITE_API_URL}/admin/teams`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => setAllTeams(data.teams || []))
      .catch(err => console.error(err));
    }
  }, [activeTab, token]);

  // Fetch all challenges to populate the editor
  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/admin/challenges`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => setChallenges(data.challenges || []))
    .catch(err => console.error("Error fetching challenges:", err));
  }, [token]);

  useEffect(() => {
    // When selected category/difficulty changes, update the inputs
    const activeChallenge = challenges.find(c => c.category === selectedCategory && c.difficulty === selectedDifficulty);
    if (activeChallenge) {
      setHint1(activeChallenge.hints?.[0]?.text || '');
      setHint2(activeChallenge.hints?.[1]?.text || '');
      setHint3(activeChallenge.hints?.[2]?.text || '');
      setDescription(activeChallenge.description || '');
      setDecryptionAsset(activeChallenge.decryptionAsset || '');
      setInterceptedSignal(activeChallenge.interceptedSignal || '');
      setFlag('');
    } else {
      setHint1(''); setHint2(''); setHint3('');
      setDescription(''); setDecryptionAsset(''); setInterceptedSignal(''); setFlag('');
    }
  }, [selectedCategory, selectedDifficulty, challenges]);

  const handleUpdateGameState = async (isStarted, durationMinutes) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/game-state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ isStarted, durationMinutes })
      });
      if (res.ok) fetchGameState();
    } catch(err) { toast.error(err.message); }
  };

  const handleDeleteChallenges = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/challenges/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ ids: selectedChallengeIds, password: challengeDeletePassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Uploaded details cleared successfully");
      setIsChallengeDeleteModalOpen(false);
      setChallengeDeletePassword('');
      setSelectedChallengeIds([]);
      fetchChallenges();
    } catch(err) { toast.error(err.message); }
  };

  const handleGenerateTeam = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/teams`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ firstName, lastName, teamName })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setGeneratedTeam(data.team);
      toast.success("Team generated successfully");
      setFirstName(''); setLastName(''); setTeamName('');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUpdateChallenge = async (e) => {
    e.preventDefault();
    const activeChallenge = challenges.find(c => c.category === selectedCategory && c.difficulty === selectedDifficulty);
    if (!activeChallenge) return toast.error("Challenge not found");

    const hints = activeChallenge.hints.map((h, i) => {
      let text = h.text;
      if (i === 0) text = hint1;
      if (i === 1) text = hint2;
      if (i === 2) text = hint3;
      return { ...h, text };
    });

    const bodyParams = { hints, description, decryptionAsset, interceptedSignal };
    if (flag) bodyParams.flag = flag;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/challenges/${activeChallenge.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(bodyParams)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success("Challenge updated!");
      // Update local state
      setChallenges(prev => prev.map(c => c.id === activeChallenge.id ? data.challenge : c));
      setIsEditModalOpen(false);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleOpenEditModal = (challenge) => {
    setSelectedCategory(challenge.category);
    setSelectedDifficulty(challenge.difficulty);
    setEditingChallengeId(challenge.id);
    
    // Explicitly set the inputs so the boxes always get backend details immediately
    setHint1(challenge.hints?.[0]?.text || '');
    setHint2(challenge.hints?.[1]?.text || '');
    setHint3(challenge.hints?.[2]?.text || '');
    setDescription(challenge.description || '');
    setDecryptionAsset(challenge.decryptionAsset || '');
    setInterceptedSignal(challenge.interceptedSignal || '');
    setFlag('');

    setIsEditModalOpen(true);
  };

  const handleDeleteTeam = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/teams/${teamToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ password: deleteAdminPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success("Team deleted successfully");
      setAllTeams(prev => prev.filter(t => t.id !== teamToDelete.id));
      setTeamToDelete(null);
      setDeleteAdminPassword('');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white font-mono flex flex-col">
      <header className="bg-zinc-950 border-b border-red-500/30 p-6 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-red-500 uppercase tracking-widest">Admin Override Panel</h1>
          <p className="text-xs text-zinc-500 mt-1">System level management</p>
        </div>
        <button onClick={onLogout} className="px-4 py-2 border border-zinc-800 hover:border-red-500 text-xs rounded transition-colors uppercase tracking-widest">
          Disconnect
        </button>
      </header>

      <div className="flex flex-1">
        <aside className="w-64 bg-zinc-950 border-r border-zinc-900 p-4">
          <nav className="space-y-2">
            <button
              onClick={() => setActiveTab('teams')}
              className={`w-full text-left px-4 py-3 text-xs uppercase tracking-widest rounded ${activeTab === 'teams' ? 'bg-red-500/10 text-red-500 border-l-2 border-red-500' : 'text-zinc-400 hover:text-white'}`}
            >
              Team Generator
            </button>
            <button
              onClick={() => setActiveTab('challenges')}
              className={`w-full text-left px-4 py-3 text-xs uppercase tracking-widest rounded ${activeTab === 'challenges' ? 'bg-red-500/10 text-red-500 border-l-2 border-red-500' : 'text-zinc-400 hover:text-white'}`}
            >
              Challenge Editor
            </button>
            <button
              onClick={() => setActiveTab('game_controls')}
              className={`w-full text-left px-4 py-3 text-xs uppercase tracking-widest rounded ${activeTab === 'game_controls' ? 'bg-red-500/10 text-red-500 border-l-2 border-red-500' : 'text-zinc-400 hover:text-white'}`}
            >
              Game Controls
            </button>
            <button
              onClick={() => setActiveTab('team_viewer')}
              className={`w-full text-left px-4 py-3 text-xs uppercase tracking-widest rounded ${activeTab === 'team_viewer' ? 'bg-red-500/10 text-red-500 border-l-2 border-red-500' : 'text-zinc-400 hover:text-white'}`}
            >
              Team Viewer
            </button>
            <button
              onClick={() => setActiveTab('challenge_viewer')}
              className={`w-full text-left px-4 py-3 text-xs uppercase tracking-widest rounded ${activeTab === 'challenge_viewer' ? 'bg-red-500/10 text-red-500 border-l-2 border-red-500' : 'text-zinc-400 hover:text-white'}`}
            >
              Challenge Viewer
            </button>
          </nav>
        </aside>

        <main className="flex-1 p-8 overflow-y-auto">
          {activeTab === 'teams' && (
            <div className="max-w-2xl bg-zinc-900/50 border border-zinc-800 rounded p-6">
              <h2 className="text-lg font-bold mb-6 text-red-500 uppercase tracking-widest">Generate Team Access</h2>
              <form onSubmit={handleGenerateTeam} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">First Name</label>
                    <input type="text" value={firstName} onChange={e=>setFirstName(e.target.value)} required className="w-full bg-black border border-zinc-800 rounded p-2 text-sm focus:border-red-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Last Name</label>
                    <input type="text" value={lastName} onChange={e=>setLastName(e.target.value)} required className="w-full bg-black border border-zinc-800 rounded p-2 text-sm focus:border-red-500 outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Team Name</label>
                  <input type="text" value={teamName} onChange={e=>setTeamName(e.target.value)} required className="w-full bg-black border border-zinc-800 rounded p-2 text-sm focus:border-red-500 outline-none" />
                </div>
                <button type="submit" className="w-full bg-red-600 hover:bg-red-500 text-black font-bold py-3 mt-4 rounded uppercase tracking-widest">Generate Hash Token</button>
              </form>

              {generatedTeam && (
                <div className="mt-8 p-4 border border-emerald-500/50 bg-emerald-500/10 rounded">
                  <h3 className="text-emerald-500 font-bold mb-2 uppercase tracking-widest">Credentials Generated</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="text-zinc-500">Username:</span> {generatedTeam.username}</p>
                    <p className="break-all"><span className="text-zinc-500">Hash Token:</span> <span className="text-emerald-400">{generatedTeam.token}</span></p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'team_viewer' && (
            <div className="max-w-3xl bg-zinc-900/50 border border-zinc-800 rounded p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-red-500 uppercase tracking-widest">Registered Teams & Tokens</h2>
                <div className="w-64">
                  <input 
                    type="text" 
                    placeholder="Search by team name..." 
                    value={teamSearchQuery}
                    onChange={(e) => setTeamSearchQuery(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500 text-white"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-800 text-xs text-zinc-500 uppercase">
                      <th className="p-2">Team Name</th>
                      <th className="p-2">Token</th>
                      <th className="p-2">Score</th>
                      <th className="p-2 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const filteredTeams = allTeams.filter(t => t.username.toLowerCase().includes(teamSearchQuery.toLowerCase()));
                      const totalTeamPages = Math.ceil(filteredTeams.length / ITEMS_PER_PAGE);
                      const displayedTeams = filteredTeams.slice((teamPage - 1) * ITEMS_PER_PAGE, teamPage * ITEMS_PER_PAGE);
                      
                      return (
                        <>
                          {displayedTeams.map(t => (
                            <tr key={t.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/20 text-sm">
                              <td className="p-2 text-white">{t.username}</td>
                              <td className="p-2 text-emerald-400 break-all">{t.token}</td>
                              <td className="p-2 text-zinc-300">{t.score}</td>
                              <td className="p-2 text-center">
                                <button onClick={() => setTeamToDelete(t)} className="text-red-500 hover:text-red-400 text-lg" title="Delete Team">
                                  &#128465;
                                </button>
                              </td>
                            </tr>
                          ))}
                        </>
                      );
                    })()}
                  </tbody>
                </table>
              </div>
              {/* Team Pagination */}
              {(() => {
                const filteredTeams = allTeams.filter(t => t.username.toLowerCase().includes(teamSearchQuery.toLowerCase()));
                const totalTeamPages = Math.ceil(filteredTeams.length / ITEMS_PER_PAGE) || 1;
                return (
                  <div className="flex justify-between items-center mt-4">
                    <button 
                      disabled={teamPage === 1} 
                      onClick={() => setTeamPage(prev => Math.max(prev - 1, 1))}
                      className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white px-3 py-1 rounded text-xs uppercase tracking-widest"
                    >
                      Previous
                    </button>
                    <span className="text-xs text-zinc-500">Page {teamPage} of {totalTeamPages}</span>
                    <button 
                      disabled={teamPage === totalTeamPages} 
                      onClick={() => setTeamPage(prev => Math.min(prev + 1, totalTeamPages))}
                      className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white px-3 py-1 rounded text-xs uppercase tracking-widest"
                    >
                      Next
                    </button>
                  </div>
                );
              })()}
            </div>
          )}

          {activeTab === 'game_controls' && (
            <div className="max-w-2xl bg-zinc-900/50 border border-zinc-800 rounded p-6">
              <h2 className="text-lg font-bold mb-6 text-red-500 uppercase tracking-widest">Game Controls</h2>
              
              <div className="mb-6 p-4 border border-zinc-800 bg-black rounded">
                <p className="text-xs text-zinc-500 uppercase tracking-widest mb-1">Current Status</p>
                <div className="text-sm">
                  {gameState?.isStarted ? (
                    <span className="text-emerald-500 font-bold">● ACTIVE (Started at {new Date(gameState.startTime).toLocaleTimeString()})</span>
                  ) : (
                    <span className="text-red-500 font-bold">● STOPPED</span>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-zinc-500 mb-2 uppercase tracking-widest">Game Duration (Minutes)</label>
                  <input 
                    type="number" 
                    value={gameDuration} 
                    onChange={e => setGameDuration(Number(e.target.value))} 
                    className="w-full bg-black border border-zinc-800 rounded p-2 text-sm focus:border-red-500 outline-none" 
                  />
                </div>
                
                <div className="flex gap-4 mt-6">
                  <button 
                    onClick={() => handleUpdateGameState(true, gameDuration)}
                    disabled={gameState?.isStarted}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-black font-bold py-3 rounded uppercase tracking-widest"
                  >
                    Start Game
                  </button>
                  <button 
                    onClick={() => handleUpdateGameState(false, gameDuration)}
                    disabled={!gameState?.isStarted}
                    className="flex-1 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-black font-bold py-3 rounded uppercase tracking-widest"
                  >
                    Stop Game
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'challenge_viewer' && (
            <div className="max-w-5xl bg-zinc-900/50 border border-zinc-800 rounded p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-red-500 uppercase tracking-widest">All Challenges Summary</h2>
                <div className="flex items-center gap-4">
                  <div className="w-64">
                    <input 
                      type="text" 
                      placeholder="Search by category..." 
                      value={challengeSearchQuery}
                      onChange={(e) => setChallengeSearchQuery(e.target.value)}
                      className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-500 mr-2 uppercase tracking-widest">Level Filter:</label>
                    <select value={viewerDifficultyFilter} onChange={e=>setViewerDifficultyFilter(e.target.value)} className="bg-black border border-zinc-800 rounded p-2 text-sm outline-none text-white">
                      <option value="All">All</option>
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800 text-xs text-zinc-500 uppercase">
                      <th className="p-2 w-8">
                        <input 
                          type="checkbox" 
                          onChange={(e) => {
                            const filteredChallenges = challenges
                              .filter(c => viewerDifficultyFilter === 'All' || c.difficulty === viewerDifficultyFilter)
                              .filter(c => c.category.toLowerCase().includes(challengeSearchQuery.toLowerCase()));
                            if (e.target.checked) {
                              setSelectedChallengeIds(filteredChallenges.map(c => c.id));
                            } else {
                              setSelectedChallengeIds([]);
                            }
                          }}
                          checked={selectedChallengeIds.length > 0 && selectedChallengeIds.length === challenges.filter(c => viewerDifficultyFilter === 'All' || c.difficulty === viewerDifficultyFilter).filter(c => c.category.toLowerCase().includes(challengeSearchQuery.toLowerCase())).length}
                        />
                      </th>
                      <th className="p-2">Category</th>
                      <th className="p-2">Diff</th>
                      <th className="p-2">Decryption Asset</th>
                      <th className="p-2">Intercepted Signal</th>
                      <th className="p-2">Flag (Hash)</th>
                      <th className="p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const filteredChallenges = challenges
                        .filter(c => viewerDifficultyFilter === 'All' || c.difficulty === viewerDifficultyFilter)
                        .filter(c => c.category.toLowerCase().includes(challengeSearchQuery.toLowerCase()));
                      const totalChallengePages = Math.ceil(filteredChallenges.length / ITEMS_PER_PAGE);
                      const displayedChallenges = filteredChallenges.slice((challengePage - 1) * ITEMS_PER_PAGE, challengePage * ITEMS_PER_PAGE);

                      return (
                        <>
                          {displayedChallenges.map(c => (
                            <tr key={c.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/20">
                              <td className="p-2">
                                <input 
                                  type="checkbox" 
                                  checked={selectedChallengeIds.includes(c.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) setSelectedChallengeIds(prev => [...prev, c.id]);
                                    else setSelectedChallengeIds(prev => prev.filter(id => id !== c.id));
                                  }}
                                />
                              </td>
                              <td className="p-2 text-white">{c.category}</td>
                              <td className="p-2 text-zinc-300">{c.difficulty}</td>
                              <td className="p-2 text-emerald-400 break-all truncate max-w-[150px]">{c.decryptionAsset || '-'}</td>
                              <td className="p-2 text-emerald-400 break-all truncate max-w-[200px]">{c.interceptedSignal || '-'}</td>
                              <td className="p-2 text-red-400 break-all truncate max-w-[150px]">{c.flag ? c.flag.substring(0, 15) + '...' : '-'}</td>
                              <td className="p-2 text-center flex justify-center gap-2">
                                <button onClick={() => handleOpenEditModal(c)} className="text-blue-500 hover:text-blue-400 text-xl" title="Edit Details">
                                  &#9998;
                                </button>
                                <button onClick={() => { setSelectedChallengeIds([c.id]); setIsChallengeDeleteModalOpen(true); }} className="text-red-500 hover:text-red-400 text-lg" title="Clear Uploaded Details">
                                  &#128465;
                                </button>
                              </td>
                            </tr>
                          ))}
                        </>
                      );
                    })()}
                  </tbody>
                </table>
              </div>
              {/* Challenge Pagination */}
              {(() => {
                const filteredChallenges = challenges
                  .filter(c => viewerDifficultyFilter === 'All' || c.difficulty === viewerDifficultyFilter)
                  .filter(c => c.category.toLowerCase().includes(challengeSearchQuery.toLowerCase()));
                const totalChallengePages = Math.ceil(filteredChallenges.length / ITEMS_PER_PAGE) || 1;
                return (
                  <div className="flex justify-between items-center mt-4">
                    <button 
                      disabled={challengePage === 1} 
                      onClick={() => setChallengePage(prev => Math.max(prev - 1, 1))}
                      className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white px-3 py-1 rounded text-xs uppercase tracking-widest"
                    >
                      Previous
                    </button>
                    <span className="text-xs text-zinc-500">Page {challengePage} of {totalChallengePages}</span>
                    <button 
                      disabled={challengePage === totalChallengePages} 
                      onClick={() => setChallengePage(prev => Math.min(prev + 1, totalChallengePages))}
                      className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white px-3 py-1 rounded text-xs uppercase tracking-widest"
                    >
                      Next
                    </button>
                  </div>
                );
              })()}

              {selectedChallengeIds.length > 0 && (
                <div className="mt-4 p-4 bg-red-500/10 border border-red-500 rounded flex justify-between items-center">
                  <span className="text-sm text-red-500 font-bold">{selectedChallengeIds.length} challenges selected</span>
                  <button 
                    onClick={() => setIsChallengeDeleteModalOpen(true)}
                    className="bg-red-600 hover:bg-red-500 text-black px-4 py-2 font-bold uppercase tracking-widest text-xs rounded"
                  >
                    Clear Selected Details
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'challenges' && (
            <div className="max-w-3xl bg-zinc-900/50 border border-zinc-800 rounded p-6">
              <h2 className="text-lg font-bold mb-6 text-red-500 uppercase tracking-widest">Edit Challenge Data</h2>
              
              <div className="flex gap-4 mb-8">
                <div className="flex-1">
                  <label className="block text-xs text-zinc-500 mb-1 uppercase tracking-widest">Sector</label>
                  <select value={selectedCategory} onChange={e=>setSelectedCategory(e.target.value)} className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none text-white">
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-xs text-zinc-500 mb-1 uppercase tracking-widest">Difficulty</label>
                  <select value={selectedDifficulty} onChange={e=>setSelectedDifficulty(e.target.value)} className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none text-white">
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <form onSubmit={handleUpdateChallenge} className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-sm font-bold border-b border-zinc-800 pb-2">Hints</h3>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Hint 1</label>
                    <input type="text" value={hint1} onChange={e=>setHint1(e.target.value)} className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500" />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Hint 2</label>
                    <input type="text" value={hint2} onChange={e=>setHint2(e.target.value)} className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500" />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Hint 3</label>
                    <input type="text" value={hint3} onChange={e=>setHint3(e.target.value)} className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500" />
                  </div>
                </div>

                <div className="space-y-4 pt-4">
                  <h3 className="text-sm font-bold border-b border-zinc-800 pb-2">Primary Content</h3>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Description (Main Intercepted Signal text)</label>
                    <textarea value={description} onChange={e=>setDescription(e.target.value)} rows="4" required className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500"></textarea>
                  </div>
                </div>

                <div className="space-y-4 pt-4">
                  <h3 className="text-sm font-bold border-b border-zinc-800 pb-2">Extra Assets</h3>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Decryption Asset (URL/Link)</label>
                    <input type="text" value={decryptionAsset} onChange={e=>setDecryptionAsset(e.target.value)} placeholder="https://example.com/image.png" className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500" />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Intercepted Signal (Text details)</label>
                    <textarea value={interceptedSignal} onChange={e=>setInterceptedSignal(e.target.value)} rows="4" className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500"></textarea>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Flag (Will be securely hashed)</label>
                    <input type="text" value={flag} onChange={e=>setFlag(e.target.value)} placeholder="Leave blank to keep current flag" className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500" />
                  </div>
                </div>

                <button type="submit" className="w-full bg-red-600 hover:bg-red-500 text-black font-bold py-3 mt-4 rounded uppercase tracking-widest">Deploy Updates</button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Edit Modal Popup */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-zinc-950 border border-zinc-800 p-6 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-red-500 uppercase tracking-widest">Update Challenge Details</h2>
              <button onClick={() => setIsEditModalOpen(false)} className="text-zinc-500 hover:text-white text-2xl">&times;</button>
            </div>
            <div className="mb-4 text-zinc-400 text-sm">
              Editing: <span className="text-white font-bold">{selectedCategory} - {selectedDifficulty}</span>
            </div>
            <form onSubmit={handleUpdateChallenge} className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-sm font-bold border-b border-zinc-800 pb-2">Hints</h3>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Hint 1</label>
                  <input type="text" value={hint1} onChange={e=>setHint1(e.target.value)} className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Hint 2</label>
                  <input type="text" value={hint2} onChange={e=>setHint2(e.target.value)} className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Hint 3</label>
                  <input type="text" value={hint3} onChange={e=>setHint3(e.target.value)} className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500" />
                </div>
              </div>

              <div className="space-y-4 pt-4">
                <h3 className="text-sm font-bold border-b border-zinc-800 pb-2">Primary Content</h3>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Description (Main Intercepted Signal text)</label>
                  <textarea value={description} onChange={e=>setDescription(e.target.value)} rows="4" required className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500"></textarea>
                </div>
              </div>

              <div className="space-y-4 pt-4">
                <h3 className="text-sm font-bold border-b border-zinc-800 pb-2">Extra Assets</h3>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Decryption Asset (URL/Link)</label>
                  <input type="text" value={decryptionAsset} onChange={e=>setDecryptionAsset(e.target.value)} placeholder="https://example.com/image.png" className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Intercepted Signal (Text details)</label>
                  <textarea value={interceptedSignal} onChange={e=>setInterceptedSignal(e.target.value)} rows="4" className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500"></textarea>
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Flag (Will be securely hashed)</label>
                  <input type="text" value={flag} onChange={e=>setFlag(e.target.value)} placeholder="Leave blank to keep current flag" className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500" />
                </div>
              </div>

              <div className="flex gap-4 mt-6">
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded uppercase tracking-widest text-sm">Cancel</button>
                <button type="submit" className="flex-1 bg-red-600 hover:bg-red-500 text-black font-bold py-3 rounded uppercase tracking-widest text-sm">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Team Modal Popup */}
      {teamToDelete && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-zinc-950 border border-zinc-800 p-6 rounded-lg w-full max-w-sm">
            <h2 className="text-xl font-bold text-red-500 uppercase tracking-widest mb-4">Confirm Deletion</h2>
            <p className="text-zinc-400 text-sm mb-6">
              Are you sure you want to delete the team <strong className="text-white">{teamToDelete.username}</strong>? This action cannot be undone.
            </p>
            <form onSubmit={handleDeleteTeam}>
              <div className="mb-6">
                <label className="block text-xs text-zinc-500 mb-1">Admin Password Required</label>
                <input 
                  type="password" 
                  value={deleteAdminPassword} 
                  onChange={e => setDeleteAdminPassword(e.target.value)} 
                  required 
                  className="w-full bg-black border border-zinc-800 rounded p-2 text-sm outline-none focus:border-red-500" 
                />
              </div>
              <div className="flex gap-4">
                <button type="button" onClick={() => { setTeamToDelete(null); setDeleteAdminPassword(''); }} className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white py-2 rounded uppercase tracking-widest text-sm">Cancel</button>
                <button type="submit" className="flex-1 bg-red-600 hover:bg-red-500 text-black font-bold py-2 rounded uppercase tracking-widest text-sm">Delete</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isChallengeDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-950 border border-red-500 p-6 rounded shadow-2xl max-w-sm w-full">
            <h3 className="text-xl font-bold mb-4 uppercase tracking-widest text-red-500">Confirm Clearing Details</h3>
            <p className="text-sm mb-6 text-zinc-400">
              You are about to clear the uploaded details (Decryption Asset, Intercepted Signal) for {selectedChallengeIds.length} challenge(s). This action cannot be undone. Enter admin passphrase to confirm.
            </p>
            <form onSubmit={handleDeleteChallenges}>
              <input
                type="password"
                required
                value={challengeDeletePassword}
                onChange={e => setChallengeDeletePassword(e.target.value)}
                placeholder="Admin Passphrase"
                className="w-full bg-black border border-zinc-800 rounded p-2 text-sm focus:border-red-500 outline-none mb-6 text-center tracking-widest"
              />
              <div className="flex gap-4">
                <button type="button" onClick={() => { setIsChallengeDeleteModalOpen(false); setChallengeDeletePassword(''); setSelectedChallengeIds([]); }} className="flex-1 border border-zinc-700 hover:bg-zinc-800 py-2 rounded text-xs uppercase tracking-widest text-zinc-300">
                  Cancel
                </button>
                <button type="submit" className="flex-1 bg-red-600 hover:bg-red-500 text-black font-bold py-2 rounded text-xs uppercase tracking-widest">
                  Clear Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
