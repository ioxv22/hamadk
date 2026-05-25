import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, Crown, Zap, AlertTriangle, Check, X, Users, QrCode, 
  Wifi, WifiOff, Copy, RotateCcw, Gamepad2, Sparkles, HelpCircle, 
  User, Send, RefreshCw, Layers, ShieldCheck, Eye, EyeOff, Trophy,
  Play, Volume2, Settings, ArrowLeft, Image as ImageIcon
} from 'lucide-react';
import confetti from 'canvas-confetti';
import Peer from 'peerjs';

// Pre-defined set of funny and creative random targets for "Speed Hunt"
const RANDOM_TARGETS = [
  { 
    name: "شيء لونه أزرق", 
    realHint: "ابحث عن أي شيء في الغرفة يطابق لون السماء الصافية.",
    fakeHints: ["موجود تحت السرير دائماً", "له رائحة مثل الفراولة", "مصنوع من الحديد الثقيل"]
  },
  { 
    name: "مفتاح أو ميدالية", 
    realHint: "شيء صغير مصنوع من المعدن يستخدم لفتح الأقفال أو تعليق المفاتيح.",
    fakeHints: ["موجود داخل الثلاجة", "يصدر صوتاً عند وضعه في الماء", "لونه أخضر فسفوري"]
  },
  { 
    name: "كوب أو فنجان قهوة", 
    realHint: "وعاء ذو يد يُسخدم لشرب السوائل الساخنة مثل الشاي أو القهوة.",
    fakeHints: ["يطير إذا رميته في الهواء", "مصنوع من الورق المقوى فقط", "يوجد دائماً تحت الكنبة"]
  },
  { 
    name: "جوارب (شراب)", 
    realHint: "شيء مصنوع من القماش يرتديه الشخص في قدمه قبل الحذاء.",
    fakeHints: ["يُعلق على المروحة لتبريد الغرفة", "يأكله القطط في الصباح", "يزن أكثر من كيلو جرام"]
  },
  { 
    name: "قلم أو دفتر", 
    realHint: "أداة تستخدم للكتابة أو التدوين على الورق.",
    fakeHints: ["يتحول إلى ذهب عند تعرضه للشمس", "يصدر ضوءاً أحمر في الظلام", "يُخزن في الفريزر"]
  },
  { 
    name: "شاحن هاتف", 
    realHint: "سلك كهربائي يُستخدم لتغذية بطارية الهاتف المحمول بالطاقة.",
    fakeHints: ["مصنوع من الخشب الطبيعي", "يُستخدم كعقد للزينة", "يعمل بطاقة الرياح"]
  }
];

// Pre-defined emojis for "Emoji Game"
const EMOJI_TARGETS = [
  { emoji: "🔑", name: "مفتاح حقيقي", realHint: "شيء يفتح الأبواب المغلقة.", fakeHints: ["تجدونه معلقاً في المطبخ", "يأكله الناس مع التمر"] },
  { emoji: "☕", name: "كوب أو دلة", realHint: "وعاء لشرب القهوة والشاي.", fakeHints: ["ينمو في الحديقة", "يستخدم لتنظيف السيارات"] },
  { emoji: "👟", name: "حذاء أو شبشب", realHint: "يرتديه الناس للمشي وحماية الأقدام.", fakeHints: ["يوضع فوق الطاولة للأكل", "لونه ذهبي ويلمع في الظلام"] },
  { emoji: "👓", name: "نظارة", realHint: "توضع على العينين لتحسين الرؤية أو الحماية من الشمس.", fakeHints: ["مصنوعة من الخبز", "توجد داخل محفظة النقود دائماً"] },
  { emoji: "🍎", name: "فاكهة أو تفاحة", realHint: "شيء يؤكل، طعمه حلو وصحي.", fakeHints: ["يستخدم لفتح قفل الباب", "يعيش في أعماق البحار"] }
];

export default function App() {
  // --- Game Settings & Core State ---
  const [playMode, setPlayMode] = useState(null); // 'online' or 'simulator'
  const [playerName, setPlayerName] = useState('');
  const [playerRole, setPlayerRole] = useState(null); // 'hider', 'seeker1', 'seeker2'
  const [roomCode, setRoomCode] = useState('');
  const [joinedRoomCode, setJoinedRoomCode] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [connectedPlayers, setConnectedPlayers] = useState([]); 
  
  // PeerJS refs & state
  const [peerId, setPeerId] = useState('');
  const [peerError, setPeerError] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected'); 
  const peerRef = useRef(null);
  const connectionsRef = useRef({}); 

  // --- Real-time Game Sync State ---
  const [gameState, setGameState] = useState({
    status: 'lobby', 
    currentGameType: 'classic', 
    hiderName: '',
    seeker1Name: '',
    seeker2Name: '',
    seeker1Points: 0,
    seeker2Points: 0,
    currentTarget: '',
    realHint: '',
    fakeHints: [], 
    revealedHints: [], 
    activeDecoy: null, 
    seeker1Photo: null, 
    seeker2Photo: null,
    seeker1Submitted: false,
    seeker2Submitted: false,
    winner: '', 
    roundWinner: '', 
  });

  // --- Simulator Mode Special State ---
  const [simActiveTab, setSimActiveTab] = useState('hider'); 

  // --- UI Interactive State ---
  const [inputTarget, setInputTarget] = useState('');
  const [inputRealHint, setInputRealHint] = useState('');
  const [inputFakeClue1, setInputFakeClue1] = useState('');
  const [inputFakeClue2, setInputFakeClue2] = useState('');
  
  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [takenPhoto, setTakenPhoto] = useState(null);

  // Shake & flash feedback
  const [triggerShake, setTriggerShake] = useState(false);
  const [triggerRedFlash, setTriggerRedFlash] = useState(false);

  // Sound effect helper
  const playSound = (type) => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      if (type === 'decoy') {
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(320, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(80, audioCtx.currentTime + 0.6);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.6);
      } else if (type === 'point') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
        oscillator.frequency.setValueAtTime(698.46, audioCtx.currentTime + 0.15); // F5
        oscillator.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.3); // A5
        gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.6);
      } else if (type === 'click') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(950, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.06, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.08);
      }
    } catch (e) {
      console.log("Audio contexts blocked or unsupported.");
    }
  };

  // --- Initializing PeerJS ---
  const initPeer = (customId = null) => {
    setConnectionStatus('connecting');
    setPeerError(null);

    const cleanId = customId || `laqta-${Math.floor(1000 + Math.random() * 9000)}`;
    const peer = new Peer(cleanId, { debug: 1 });

    peer.on('open', (id) => {
      setPeerId(id);
      setRoomCode(id);
      setConnectionStatus('connected');
      console.log('Host Peer open with ID:', id);
    });

    peer.on('error', (err) => {
      console.error('Peer error:', err);
      setPeerError(err.type || err.message);
      setConnectionStatus('disconnected');
    });

    peer.on('connection', (conn) => {
      console.log('Connection from client:', conn.peer);
      
      conn.on('open', () => {
        connectionsRef.current[conn.peer] = conn;
        
        conn.on('data', (data) => {
          handleIncomingData(data, conn.peer);
        });

        setConnectedPlayers(prev => {
          const list = [...prev];
          if (!list.find(p => p.peerId === conn.peer)) {
            list.push({ peerId: conn.peer, name: 'جاري الاتصال...', role: null });
          }
          return list;
        });

        conn.send({ type: 'SYNC_STATE', state: gameState });
      });

      conn.on('close', () => {
        console.log('Peer disconnected:', conn.peer);
        delete connectionsRef.current[conn.peer];
        setConnectedPlayers(prev => prev.filter(p => p.peerId !== conn.peer));
      });
    });

    peerRef.current = peer;
  };

  // --- Join PeerJS Room ---
  const joinRoom = (targetCode) => {
    if (!targetCode) return;
    setConnectionStatus('connecting');
    setPeerError(null);

    const clientPeerId = `laqta-seeker-${Math.floor(1000 + Math.random() * 9000)}`;
    const peer = new Peer(clientPeerId, { debug: 1 });

    peer.on('open', (id) => {
      setPeerId(id);
      const conn = peer.connect(targetCode);
      
      conn.on('open', () => {
        connectionsRef.current[targetCode] = conn;
        setConnectionStatus('connected');
        console.log('Connected to host:', targetCode);

        conn.send({ 
          type: 'IDENTIFY', 
          name: playerName || 'لاعب غامض', 
          preferredRole: playerRole 
        });
      });

      conn.on('data', (data) => {
        handleIncomingData(data, targetCode);
      });

      conn.on('close', () => {
        console.log('Closed connection');
        setConnectionStatus('disconnected');
        alert('انقطع الاتصال بـ المُخبئ الرئيسي!');
        setPlayMode(null);
      });
    });

    peer.on('error', (err) => {
      console.error('Client error:', err);
      setPeerError(err.type || err.message);
      setConnectionStatus('disconnected');
    });

    peerRef.current = peer;
  };

  // --- Broadcast Game State ---
  const broadcastState = (newState) => {
    const updatedState = { ...gameState, ...newState };
    setGameState(updatedState);

    Object.values(connectionsRef.current).forEach(conn => {
      if (conn.open) {
        conn.send({ type: 'SYNC_STATE', state: updatedState });
      }
    });
  };

  // --- Send Message to Host ---
  const sendToHost = (data) => {
    const hostConn = Object.values(connectionsRef.current)[0];
    if (hostConn && hostConn.open) {
      hostConn.send(data);
    }
  };

  // --- Handle Socket Packets ---
  const handleIncomingData = (data, senderPeerId) => {
    switch (data.type) {
      case 'SYNC_STATE':
        setGameState(data.state);
        break;
        
      case 'IDENTIFY':
        setConnectedPlayers(prev => {
          let assignedRole = data.preferredRole;
          const currentHider = prev.find(p => p.role === 'hider');
          const currentS1 = prev.find(p => p.role === 'seeker1');
          const currentS2 = prev.find(p => p.role === 'seeker2');

          if (!assignedRole) {
            if (!currentS1) assignedRole = 'seeker1';
            else if (!currentS2) assignedRole = 'seeker2';
            else assignedRole = 'spectator';
          } else {
            if (assignedRole === 'seeker1' && currentS1) assignedRole = 'seeker2';
            else if (assignedRole === 'seeker2' && currentS2) assignedRole = 'seeker1';
          }

          const newList = prev.map(p => {
            if (p.peerId === senderPeerId) {
              return { ...p, name: data.name, role: assignedRole };
            }
            return p;
          });

          const hiderName = isHost ? (playerName || 'المُخبئ') : (newList.find(p => p.role === 'hider')?.name || '');
          const seeker1Obj = newList.find(p => p.role === 'seeker1');
          const seeker2Obj = newList.find(p => p.role === 'seeker2');

          setTimeout(() => {
            broadcastState({
              hiderName: hiderName,
              seeker1Name: seeker1Obj ? seeker1Obj.name : 'الباحث الأول',
              seeker2Name: seeker2Obj ? seeker2Obj.name : 'الباحث الثاني',
            });
          }, 200);

          return newList;
        });
        break;

      case 'SUBMIT_PHOTO':
        if (data.seeker === 'seeker1') {
          broadcastState({
            seeker1Photo: data.photo,
            seeker1Submitted: true,
            status: 'reviewing' 
          });
        } else if (data.seeker === 'seeker2') {
          broadcastState({
            seeker2Photo: data.photo,
            seeker2Submitted: true,
            status: 'reviewing'
          });
        }
        playSound('point');
        break;

      case 'TRIGGER_SHAKE':
        setTriggerShake(true);
        setTriggerRedFlash(true);
        playSound('decoy');
        setTimeout(() => setTriggerShake(false), 800);
        setTimeout(() => setTriggerRedFlash(false), 3000);
        break;

      default:
        break;
    }
  };

  // --- Clean up PeerJS on unmount ---
  useEffect(() => {
    return () => {
      if (peerRef.current) {
        peerRef.current.destroy();
      }
    };
  }, []);

  // --- Smart Camera Controls ---
  const startCamera = async () => {
    playSound('click');
    setCameraActive(true);
    setTakenPhoto(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' }, 
        audio: false 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access blocked:", err);
      alert("لم نتمكن من الوصول لكاميرا الجوال، تم تفعيل خيار التقاط الصورة الافتراضية الذكية للمحاكاة لتتمكن من اللعب بسلاسة!");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const dataUrl = canvas.toDataURL('image/jpeg');
      setTakenPhoto(dataUrl);
      stopCamera();
      playSound('click');
    } else {
      triggerSimulatedPhoto();
    }
  };

  const triggerSimulatedPhoto = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');

    // Drawing a stunning futuristic mockup card
    ctx.fillStyle = '#06070E';
    ctx.fillRect(0, 0, 400, 300);

    // Glowing cyan frame
    ctx.strokeStyle = '#00F5D4';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 380, 280);

    // Dynamic grid overlay
    ctx.strokeStyle = 'rgba(0, 245, 212, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(133, 20); ctx.lineTo(133, 280);
    ctx.moveTo(266, 20); ctx.lineTo(266, 280);
    ctx.moveTo(20, 100); ctx.lineTo(380, 100);
    ctx.moveTo(20, 200); ctx.lineTo(380, 200);
    ctx.stroke();

    // Mock object text
    ctx.fillStyle = '#FFB300';
    ctx.font = 'bold 24px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText("📸 لقطة: " + (gameState.currentTarget || "الشيء المستهدف"), 200, 130);
    
    ctx.fillStyle = '#00F5D4';
    ctx.font = '16px Cairo, sans-serif';
    ctx.fillText("تم التحقق من الصورة بنجاح!", 200, 175);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.font = '11px monospace';
    ctx.fillText("DEC-TRAP-ID: " + Math.floor(100000 + Math.random() * 900000), 200, 220);

    const base64Photo = canvas.toDataURL('image/jpeg');
    setTakenPhoto(base64Photo);
    setCameraActive(false);
    playSound('click');
  };

  // --- Lobby & Game flow triggers ---

  const handleStartLobby = (mode) => {
    playSound('click');
    setPlayMode(mode);

    if (mode === 'simulator') {
      setGameState({
        status: 'lobby',
        currentGameType: 'classic',
        hiderName: 'حمد (المُخبئ) 🎭',
        seeker1Name: 'فيصل (الباحث 1) 🔍',
        seeker2Name: 'خالد (الباحث 2) 🔍',
        seeker1Points: 0,
        seeker2Points: 0,
        currentTarget: '',
        realHint: '',
        fakeHints: [],
        revealedHints: [],
        activeDecoy: null,
        seeker1Photo: null,
        seeker2Photo: null,
        seeker1Submitted: false,
        seeker2Submitted: false,
        winner: '',
        roundWinner: '',
      });
    } else {
      if (isHost) {
        initPeer();
        setGameState(prev => ({
          ...prev,
          hiderName: playerName || 'حمد 🎭'
        }));
      } else {
        joinRoom(joinedRoomCode);
      }
    }
  };

  const startGame = () => {
    playSound('click');
    const freshStart = {
      status: 'setup_challenge',
      seeker1Points: 0,
      seeker2Points: 0,
      winner: ''
    };

    if (playMode === 'simulator') {
      setGameState(prev => ({ ...prev, ...freshStart }));
    } else {
      broadcastState(freshStart);
    }
  };

  const selectGameType = (type) => {
    playSound('click');
    const update = {
      currentGameType: type,
      currentTarget: '',
      realHint: '',
      fakeHints: []
    };

    if (playMode === 'simulator') {
      setGameState(prev => ({ ...prev, ...update }));
    } else {
      broadcastState(update);
    }

    setInputTarget('');
    setInputRealHint('');
    setInputFakeClue1('');
    setInputFakeClue2('');
  };

  const fillRandomChallenge = () => {
    playSound('click');
    if (gameState.currentGameType === 'emoji') {
      const item = EMOJI_TARGETS[Math.floor(Math.random() * EMOJI_TARGETS.length)];
      setInputTarget(item.emoji + " " + item.name);
      setInputRealHint(item.realHint);
      setInputFakeClue1(item.fakeHints[0] || 'تحت الطاولة الخشبية');
      setInputFakeClue2(item.fakeHints[1] || 'معلق عند المروحة');
    } else {
      const item = RANDOM_TARGETS[Math.floor(Math.random() * RANDOM_TARGETS.length)];
      setInputTarget(item.name);
      setInputRealHint(item.realHint);
      setInputFakeClue1(item.fakeHints[0]);
      setInputFakeClue2(item.fakeHints[1]);
    }
  };

  const submitChallenge = () => {
    if (!inputTarget || !inputRealHint) {
      alert("الرجاء تحديد الهدف وكتابة التلميح الحقيقي أولاً!");
      return;
    }

    playSound('click');
    const fClues = [];
    if (inputFakeClue1) fClues.push(inputFakeClue1);
    if (inputFakeClue2) fClues.push(inputFakeClue2);

    const initialRevealed = [
      { text: inputRealHint, isReal: true, id: 'real', timestamp: Date.now() }
    ];

    const challengeState = {
      status: 'searching',
      currentTarget: inputTarget,
      realHint: inputRealHint,
      fakeHints: fClues,
      revealedHints: initialRevealed,
      activeDecoy: null,
      seeker1Submitted: false,
      seeker2Submitted: false,
      seeker1Photo: null,
      seeker2Photo: null,
      roundWinner: ''
    };

    if (playMode === 'simulator') {
      setGameState(prev => ({ ...prev, ...challengeState }));
    } else {
      broadcastState(challengeState);
    }
  };

  const triggerFakeHint = (hintIndex) => {
    const fakeText = gameState.fakeHints[hintIndex];
    if (!fakeText) return;

    playSound('decoy');

    const updatedRevealed = [
      ...gameState.revealedHints,
      { text: fakeText, isReal: false, id: `fake-${hintIndex}-${Date.now()}`, timestamp: Date.now() }
    ];

    if (playMode === 'simulator') {
      setTriggerShake(true);
      setTriggerRedFlash(true);
      setTimeout(() => setTriggerShake(false), 800);
      setTimeout(() => setTriggerRedFlash(false), 3000);

      setGameState(prev => ({
        ...prev,
        revealedHints: updatedRevealed,
        activeDecoy: fakeText
      }));

      setTimeout(() => {
        setGameState(prev => ({ ...prev, activeDecoy: null }));
      }, 3000);
    } else {
      broadcastState({
        revealedHints: updatedRevealed,
        activeDecoy: fakeText
      });

      Object.values(connectionsRef.current).forEach(conn => {
        if (conn.open) {
          conn.send({ type: 'TRIGGER_SHAKE' });
        }
      });

      setTimeout(() => {
        broadcastState({ activeDecoy: null });
      }, 3000);
    }
  };

  const submitPhoto = (seekerRole, photoData) => {
    if (!photoData) return;

    if (playMode === 'simulator') {
      const update = {};
      if (seekerRole === 'seeker1') {
        update.seeker1Photo = photoData;
        update.seeker1Submitted = true;
      } else {
        update.seeker2Photo = photoData;
        update.seeker2Submitted = true;
      }
      
      update.status = 'reviewing';
      setGameState(prev => ({ ...prev, ...update }));
      playSound('point');
    } else {
      sendToHost({
        type: 'SUBMIT_PHOTO',
        seeker: seekerRole,
        photo: photoData
      });
      
      if (seekerRole === 'seeker1') {
        setGameState(prev => ({ ...prev, seeker1Submitted: true, seeker1Photo: photoData }));
      } else {
        setGameState(prev => ({ ...prev, seeker2Submitted: true, seeker2Photo: photoData }));
      }
    }

    setTakenPhoto(null);
  };

  const reviewResult = (seekerRole, approved) => {
    playSound('click');

    if (!approved) {
      const rejectState = {};
      if (seekerRole === 'seeker1') {
        rejectState.seeker1Photo = null;
        rejectState.seeker1Submitted = false;
      } else {
        rejectState.seeker2Photo = null;
        rejectState.seeker2Submitted = false;
      }

      const isS1Active = seekerRole === 'seeker1' ? false : gameState.seeker1Submitted;
      const isS2Active = seekerRole === 'seeker2' ? false : gameState.seeker2Submitted;
      
      if (!isS1Active && !isS2Active) {
        rejectState.status = 'searching';
      }

      if (playMode === 'simulator') {
        setGameState(prev => ({ ...prev, ...rejectState }));
      } else {
        broadcastState(rejectState);
      }
      return;
    }

    let s1Points = gameState.seeker1Points;
    let s2Points = gameState.seeker2Points;

    if (seekerRole === 'seeker1') s1Points += 1;
    else s2Points += 1;

    let winner = '';
    let status = 'setup_challenge';

    if (s1Points >= 5) {
      winner = gameState.seeker1Name || 'الباحث الأول';
      status = 'game_over';
    } else if (s2Points >= 5) {
      winner = gameState.seeker2Name || 'الباحث الثاني';
      status = 'game_over';
    }

    const roundWinnerName = seekerRole === 'seeker1' 
      ? (gameState.seeker1Name || 'الباحث الأول') 
      : (gameState.seeker2Name || 'الباحث الثاني');

    const scoreUpdate = {
      seeker1Points: s1Points,
      seeker2Points: s2Points,
      status: status,
      winner: winner,
      roundWinner: roundWinnerName,
      seeker1Photo: null,
      seeker2Photo: null,
      seeker1Submitted: false,
      seeker2Submitted: false,
    };

    if (playMode === 'simulator') {
      setGameState(prev => ({ ...prev, ...scoreUpdate }));
    } else {
      broadcastState(scoreUpdate);
    }

    playSound('point');
    
    if (status === 'game_over') {
      triggerConfetti();
    }
  };

  const resetGame = () => {
    playSound('click');
    const freshState = {
      status: 'lobby',
      seeker1Points: 0,
      seeker2Points: 0,
      winner: '',
      roundWinner: '',
      currentTarget: '',
      realHint: '',
      fakeHints: [],
      revealedHints: [],
      seeker1Photo: null,
      seeker2Photo: null,
      seeker1Submitted: false,
      seeker2Submitted: false,
    };

    if (playMode === 'simulator') {
      setGameState(prev => ({ ...prev, ...freshState }));
    } else {
      broadcastState(freshState);
    }
  };

  const triggerConfetti = () => {
    confetti({
      particleCount: 160,
      spread: 90,
      origin: { y: 0.55 }
    });
  };

  const exitToMain = () => {
    playSound('click');
    if (peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }
    connectionsRef.current = {};
    setPlayMode(null);
    setConnectionStatus('disconnected');
    setConnectedPlayers([]);
    setIsHost(false);
  };

  // --- Sub-render Leaderboard ---
  const LeaderboardPanel = ({ minimal = false }) => {
    const isS1Leading = gameState.seeker1Points > gameState.seeker2Points;
    const isS2Leading = gameState.seeker2Points > gameState.seeker1Points;

    return (
      <div className={`glass-card p-5 mb-4 relative overflow-hidden border-r-4 border-r-amber-500`}>
        {/* Neon shine lines */}
        <div className="absolute top-0 right-0 w-24 h-1 bg-gradient-to-l from-amber-500 to-transparent" />
        
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-base font-extrabold text-amber-400 flex items-center gap-2">
            <Trophy size={18} className="text-amber-400 animate-pulse" />
            جدول المتنافسين (الهدف: 5 نقاط)
          </h3>
          {!minimal && (
            <span className="text-[10px] bg-slate-900 border border-purple-500/30 text-purple-300 px-3 py-1 rounded-full font-black">
              ⭐ {gameState.currentGameType === 'classic' ? 'تلميح حر' : 
                   gameState.currentGameType === 'speed' ? 'سرعة قصوى' : 
                   gameState.currentGameType === 'emoji' ? 'مطابقة الإيموجي' : 'تقليد وضعية'}
            </span>
          )}
        </div>
        
        <div className="grid grid-cols-3 gap-3 text-center">
          {/* Hider */}
          <div className="bg-slate-950/80 p-3 rounded-2xl border border-purple-500/10 flex flex-col justify-center">
            <span className="text-[10px] text-purple-400 font-extrabold mb-1">المُخبئ 🎭</span>
            <span className="text-xs font-black truncate text-slate-100">
              {gameState.hiderName || 'حمد'}
            </span>
            <span className="text-[9px] text-slate-500 mt-0.5">العقل المدبر</span>
          </div>

          {/* Seeker 1 */}
          <div className={`p-3 rounded-2xl border flex flex-col justify-between relative transition-all ${
            isS1Leading ? 'bg-cyan-950/20 border-cyan-500/40 shadow-lg shadow-cyan-500/5' : 'bg-slate-950/80 border-slate-800'
          }`}>
            {isS1Leading && <Crown size={14} className="text-amber-400 absolute -top-1.5 -right-1 rotate-12 animate-bounce" />}
            <span className="text-[10px] text-cyan-400 font-extrabold mb-1">الباحث 1 🔍</span>
            <span className="text-xs font-black truncate text-slate-100">
              {gameState.seeker1Name || 'فيصل'}
            </span>
            <div className="flex justify-center items-center gap-1.5 mt-2">
              {[...Array(5)].map((_, i) => (
                <div 
                  key={i} 
                  className={`w-2.5 h-2.5 rounded-full border border-cyan-400 transition-all ${
                    i < gameState.seeker1Points ? 'bg-cyan-400 shadow-md shadow-cyan-400' : 'bg-transparent'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Seeker 2 */}
          <div className={`p-3 rounded-2xl border flex flex-col justify-between relative transition-all ${
            isS2Leading ? 'bg-yellow-950/20 border-yellow-500/40 shadow-lg shadow-yellow-500/5' : 'bg-slate-950/80 border-slate-800'
          }`}>
            {isS2Leading && <Crown size={14} className="text-amber-400 absolute -top-1.5 -right-1 rotate-12 animate-bounce" />}
            <span className="text-[10px] text-yellow-400 font-extrabold mb-1">الباحث 2 🔍</span>
            <span className="text-xs font-black truncate text-slate-100">
              {gameState.seeker2Name || 'خالد'}
            </span>
            <div className="flex justify-center items-center gap-1.5 mt-2">
              {[...Array(5)].map((_, i) => (
                <div 
                  key={i} 
                  className={`w-2.5 h-2.5 rounded-full border border-yellow-400 transition-all ${
                    i < gameState.seeker2Points ? 'bg-yellow-400 shadow-md shadow-yellow-400' : 'bg-transparent'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // --- Sub-render HIDER PANEL ---
  const HiderPanel = ({ isSim = false }) => {
    return (
      <div className="flex flex-col gap-4 flex-1">
        {gameState.status === 'setup_challenge' && (
          <div className="glass-card p-5 border border-purple-500/20 flex-1 flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-black text-purple-400 mb-3 flex items-center gap-2">
                <Sparkles size={20} className="text-purple-400" />
                تجهيز تحدي التصوير الجديد!
              </h2>
              
              {/* Game mode selector */}
              <div className="grid grid-cols-4 gap-1.5 mb-4 bg-slate-950 p-1.5 rounded-2xl border border-slate-900">
                {['classic', 'speed', 'emoji', 'mimic'].map((type) => (
                  <button
                    key={type}
                    onClick={() => selectGameType(type)}
                    className={`py-2 px-1 text-[11px] font-black rounded-xl transition-all ${
                      gameState.currentGameType === type 
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20' 
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {type === 'classic' ? 'تلميح حر' :
                     type === 'speed' ? 'سرعة' :
                     type === 'emoji' ? 'إيموجي' : 'وضعية'}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-3">
                <div>
                  <label className="text-xs text-purple-300 block mb-1.5 font-extrabold">1. الشيء المستهدف إخفاؤه 🎯</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="مثال: مفتاح السيارة، نظارة، كوب أحمر..."
                      value={inputTarget}
                      onChange={(e) => setInputTarget(e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    />
                    <button 
                      onClick={fillRandomChallenge}
                      className="bg-slate-900 text-purple-400 px-4 rounded-xl text-xs font-black border border-purple-500/20 hover:bg-slate-850"
                    >
                      تلقائي 🎲
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs text-purple-300 block mb-1.5 font-extrabold">2. التلميح الحقيقي (دليل صادق للوصول) 💡</label>
                  <textarea 
                    placeholder="اكتب دليلاً صحيحاً يقود الباحثين لمكانه في الغرفة..."
                    value={inputRealHint}
                    onChange={(e) => setInputRealHint(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 h-16 resize-none"
                  />
                </div>

                <div>
                  <label className="text-xs text-red-400 block mb-1.5 font-extrabold flex items-center gap-1">
                    <AlertTriangle size={12} />
                    3. التلميحات المضللة (لتأخير الباحثين) 💣
                  </label>
                  <div className="flex flex-col gap-2">
                    <input 
                      type="text" 
                      placeholder="تلميح كاذب 1 (مثال: إنه مخفي خلف الثلاجة)"
                      value={inputFakeClue1}
                      onChange={(e) => setInputFakeClue1(e.target.value)}
                      className="bg-slate-950 border border-red-500/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-red-500"
                    />
                    <input 
                      type="text" 
                      placeholder="تلميح كاذب 2 (مثال: مصنوع بالكامل من الخشب)"
                      value={inputFakeClue2}
                      onChange={(e) => setInputFakeClue2(e.target.value)}
                      className="bg-slate-950 border border-red-500/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button 
              onClick={submitChallenge}
              className="w-full glow-btn-secondary py-3.5 rounded-xl font-black text-xs mt-4"
            >
              إطلاق التحدي وبدء سباق البحث! 🏁
            </button>
          </div>
        )}

        {gameState.status === 'searching' && (
          <div className="glass-card p-5 border border-purple-500/20 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold text-purple-400">بدأ البحث والتسابق!</h3>
                <span className="flex h-2.5 w-2.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
                </span>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl mb-4 text-center border-b-2 border-b-purple-500">
                <span className="text-[10px] text-slate-500 block mb-1">الشيء المطلوب تصويره:</span>
                <span className="text-xl font-black text-amber-400">{gameState.currentTarget}</span>
              </div>

              <div className="mb-4">
                <span className="text-xs text-emerald-400 block mb-2 font-extrabold">التلميح الحقيقي الصادق:</span>
                <div className="bg-emerald-950/20 border border-emerald-500/20 p-3 rounded-xl text-xs text-emerald-300">
                  {gameState.realHint}
                </div>
              </div>

              {gameState.fakeHints.length > 0 && (
                <div>
                  <span className="text-xs text-red-400 block mb-2 font-extrabold flex items-center gap-1">
                    <Zap size={12} /> تفعيل فخاخ التضليل الكاذبة:
                  </span>
                  <div className="flex flex-col gap-2">
                    {gameState.fakeHints.map((hint, idx) => {
                      const isRevealed = gameState.revealedHints.some(h => h.text === hint);
                      return (
                        <button
                          key={idx}
                          disabled={isRevealed}
                          onClick={() => triggerFakeHint(idx)}
                          className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-black border transition-all ${
                            isRevealed 
                              ? 'bg-slate-950/50 border-slate-900 text-slate-600 cursor-not-allowed' 
                              : 'bg-red-950/10 border-red-500/20 text-red-400 hover:bg-red-950/20 hover:border-red-500/40'
                          }`}
                        >
                          <span className="truncate">{hint}</span>
                          <span className="bg-red-600 text-white text-[9px] px-2 py-0.5 rounded font-black flex items-center gap-1 shadow-md shadow-red-500/20">
                            <AlertTriangle size={10} />
                            {isRevealed ? 'فخ نشط 💥' : 'إطلاق 💣'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-slate-950/50 border border-slate-900 p-3 rounded-xl text-center text-[10px] text-slate-400 mt-4 leading-relaxed">
              💡 الباحثون يتنقلون الآن. عند التقاط أي باحث للصورة ستظهر أمامك هنا لمراجعتها فوراً!
            </div>
          </div>
        )}

        {gameState.status === 'reviewing' && (
          <div className="glass-card p-5 border border-yellow-500/20 flex-1 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-black text-amber-500 mb-3 text-center flex items-center justify-center gap-2">
                <Camera size={18} className="animate-pulse" />
                تدقيق اللقطات الملتقطة!
              </h3>

              <div className="flex flex-col gap-4">
                {/* Seeker 1 review card */}
                {gameState.seeker1Submitted && gameState.seeker1Photo && (
                  <div className="bg-slate-950 p-3 rounded-2xl border border-cyan-500/20 shadow-md">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-black text-cyan-400">
                        لقطة {gameState.seeker1Name || 'الباحث الأول'} 📸
                      </span>
                      <span className="text-[9px] bg-cyan-950 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded font-extrabold">مستلمة</span>
                    </div>
                    <img 
                      src={gameState.seeker1Photo} 
                      alt="Seeker 1" 
                      className="w-full aspect-video object-cover rounded-xl mb-2 border border-slate-800" 
                    />
                    <div className="flex gap-2">
                      <button 
                        onClick={() => reviewResult('seeker1', true)}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black py-2.5 rounded-lg flex items-center justify-center gap-1"
                      >
                        <Check size={14} /> موافقة ومنح النقطة
                      </button>
                      <button 
                        onClick={() => reviewResult('seeker1', false)}
                        className="bg-red-650 hover:bg-red-600 text-white text-xs font-black px-4 py-2.5 rounded-lg"
                      >
                        رفض ❌
                      </button>
                    </div>
                  </div>
                )}

                {/* Seeker 2 review card */}
                {gameState.seeker2Submitted && gameState.seeker2Photo && (
                  <div className="bg-slate-950 p-3 rounded-2xl border border-yellow-500/20 shadow-md">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-black text-yellow-400">
                        لقطة {gameState.seeker2Name || 'الباحث الثاني'} 📸
                      </span>
                      <span className="text-[9px] bg-yellow-950 text-yellow-400 border border-yellow-500/20 px-2 py-0.5 rounded font-extrabold">مستلمة</span>
                    </div>
                    <img 
                      src={gameState.seeker2Photo} 
                      alt="Seeker 2" 
                      className="w-full aspect-video object-cover rounded-xl mb-2 border border-slate-800" 
                    />
                    <div className="flex gap-2">
                      <button 
                        onClick={() => reviewResult('seeker2', true)}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black py-2.5 rounded-lg flex items-center justify-center gap-1"
                      >
                        <Check size={14} /> موافقة ومنح النقطة
                      </button>
                      <button 
                        onClick={() => reviewResult('seeker2', false)}
                        className="bg-red-650 hover:bg-red-600 text-white text-xs font-black px-4 py-2.5 rounded-lg"
                      >
                        رفض ❌
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // --- Sub-render SEEKER PANEL ---
  const SeekerPanel = ({ seekerRole }) => {
    const isS1 = seekerRole === 'seeker1';
    const myName = isS1 ? (gameState.seeker1Name || 'الباحث الأول') : (gameState.seeker2Name || 'الباحث الثاني');
    const myPoints = isS1 ? gameState.seeker1Points : gameState.seeker2Points;
    const isSubmitted = isS1 ? gameState.seeker1Submitted : gameState.seeker2Submitted;

    return (
      <div className={`flex flex-col gap-4 flex-1 ${triggerShake ? 'shake-anim' : ''} ${triggerRedFlash ? 'flash-red-anim' : ''}`}>
        {gameState.status === 'setup_challenge' && (
          <div className="glass-card p-5 border border-cyan-500/10 text-center flex-1 flex flex-col justify-center items-center py-10">
            <div className="bg-cyan-950/20 border border-cyan-500/20 p-4 rounded-3xl mb-4 animate-pulse">
              <Gamepad2 size={40} className="text-cyan-400" />
            </div>
            <h3 className="text-base font-extrabold text-slate-100 mb-2">انتظر المُخبئ يضع التحدي!</h3>
            <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
              يقوم {gameState.hiderName || 'حمد'} الآن بابتكار شيء ذكي لكتابته وصنع أفخاخ تضليلية لتعطيلك... كن سريعاً!
            </p>
          </div>
        )}

        {gameState.status === 'searching' && (
          <div className="glass-card p-5 border border-cyan-500/20 flex-1 flex flex-col justify-between">
            <div>
              {/* Alert Trap Banner */}
              {gameState.activeDecoy && (
                <div className="trap-banner mb-3 text-center">
                  <span className="text-[10px] text-red-500 font-extrabold block tracking-wider">
                    🚨 تم تفعيل فخ تضليل مباغت! 🚨
                  </span>
                  <span className="text-xs text-white font-black block mt-1">
                    {gameState.activeDecoy}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-extrabold text-cyan-400">التحدي الفعلي النشط 🎯</span>
                <span className="text-xs font-black bg-cyan-950 text-cyan-400 border border-cyan-500/20 px-2.5 py-0.5 rounded-full">
                  نقاطك: {myPoints}
                </span>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl mb-4 text-center border-b-2 border-cyan-400 shadow-md">
                <span className="text-[10px] text-slate-500 block mb-1">ابحث وصوّر هذا الشيء:</span>
                <span className="text-lg font-black text-amber-400">{gameState.currentTarget}</span>
              </div>

              {/* Clues Timeline */}
              <div className="mb-4">
                <span className="text-xs text-slate-400 block mb-2 font-extrabold">توجيهات اللعب الحالية:</span>
                <div className="flex flex-col gap-2 max-h-[150px] overflow-y-auto pr-1">
                  {gameState.revealedHints.map((hint, idx) => (
                    <div 
                      key={hint.id || idx} 
                      className={`p-3 rounded-xl text-xs flex gap-2 items-start border transition-all ${
                        hint.isReal 
                          ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-300' 
                          : 'bg-red-950/20 border-red-500/20 text-red-300 animate-pulse'
                      }`}
                    >
                      <span className="text-lg leading-none">{hint.isReal ? '💡' : '💣'}</span>
                      <div className="flex-1">
                        <span className="font-black block text-[9px] opacity-85">
                          {hint.isReal ? 'تلميح حقيقي مؤكد' : 'فخ تضليلي تم إطلاقه'}
                        </span>
                        <p className="mt-0.5 font-bold">{hint.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Camera Area */}
              {!isSubmitted ? (
                <div className="flex flex-col gap-3">
                  {!cameraActive && !takenPhoto && (
                    <button 
                      onClick={startCamera}
                      className="w-full glow-btn-cyan py-3.5 rounded-xl font-black text-xs flex items-center justify-center gap-2"
                    >
                      <Camera size={16} />
                      افتح الكاميرا والتقط اللقطة! 📷
                    </button>
                  )}

                  {cameraActive && (
                    <div className="flex flex-col gap-2.5">
                      <div className="camera-box">
                        <video 
                          ref={videoRef} 
                          autoPlay 
                          playsInline 
                          className="w-full h-full object-cover"
                        />
                        <div className="camera-grid" />
                      </div>
                      
                      <div className="flex gap-2">
                        <button 
                          onClick={capturePhoto}
                          className="flex-1 bg-white hover:bg-slate-100 text-slate-900 font-black py-2.5 text-xs rounded-xl flex items-center justify-center gap-1 shadow-md shadow-white/10"
                        >
                          التقاط 📸
                        </button>
                        <button 
                          onClick={triggerSimulatedPhoto}
                          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-3.5 py-2.5 text-xs rounded-xl"
                          title="التقاط صورة افتراضية للمحاكاة"
                        >
                          صورة افتراضية ⚙️
                        </button>
                        <button 
                          onClick={stopCamera}
                          className="bg-slate-800 hover:bg-slate-750 text-white font-bold px-3.5 py-2.5 text-xs rounded-xl"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  )}

                  {takenPhoto && (
                    <div className="bg-slate-950 p-3 rounded-2xl border border-dashed border-cyan-500/30">
                      <span className="text-[10px] text-slate-500 block mb-1">اللقطة الملتقطة بنجاح:</span>
                      <img 
                        src={takenPhoto} 
                        alt="Preview" 
                        className="w-full aspect-video object-cover rounded-xl mb-2 border border-slate-800" 
                      />
                      <div className="flex gap-2">
                        <button 
                          onClick={() => submitPhoto(seekerRole, takenPhoto)}
                          className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black py-3 rounded-lg text-xs"
                        >
                          إرسال الصورة للمراجعة والتقييم 🚀
                        </button>
                        <button 
                          onClick={() => { setTakenPhoto(null); startCamera(); }}
                          className="bg-slate-800 text-slate-300 hover:text-white px-4 rounded-lg text-xs"
                        >
                          إعادة
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-emerald-950/15 border border-emerald-500/20 p-5 rounded-2xl text-center py-8">
                  <div className="animate-bounce mb-3 text-2xl">📥</div>
                  <span className="text-xs font-black text-emerald-400 block">تم إرسال اللقطة بنجاح!</span>
                  <p className="text-[11px] text-slate-400 mt-1 max-w-[200px] mx-auto leading-relaxed">
                    بانتظار مراجعة وقبول المُخبئ {gameState.hiderName || 'حمد'} لمنحك النقطة...
                  </p>
                </div>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" />
          </div>
        )}

        {gameState.status === 'reviewing' && (
          <div className="glass-card p-5 border border-cyan-500/10 text-center flex-1 flex flex-col justify-center items-center py-10">
            <RefreshCw size={36} className="animate-spin text-amber-500 mb-3" />
            <h3 className="text-xs font-black text-slate-200">يتم تقييم الصور ومراجعتها حالياً...</h3>
            <p className="text-[10px] text-slate-500 mt-1 max-w-xs">
              ستحدث نقاط اللعبة تلقائياً بمجرد إصدار التقييم من المُخبئ.
            </p>
          </div>
        )}
      </div>
    );
  };

  // --- MAIN RENDER SCREENS ---

  // 1. Lobby and landing setup page
  if (!playMode) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-6 flex flex-col min-h-screen justify-center relative">
        <header className="text-center mb-8 relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-purple-600/15 rounded-full blur-3xl -z-10 animate-pulse" />
          <h1 className="text-6xl font-black tracking-tight text-white mb-2 flex items-center justify-center gap-2">
            <span className="text-amber-500 drop-shadow-[0_0_20px_rgba(255,179,0,0.6)]">لقطة</span>
            <span className="text-purple-400 font-light">&</span>
            <span className="text-cyan-400 drop-shadow-[0_0_20px_rgba(0,245,212,0.6)]">نقطة</span>
          </h1>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed mt-2 font-bold">
            لعبة التحديات والتصوير التشاركية الحماسية باللغة العربية بالكامل! أحدهم يخبئ مع التلميحات الكاذبة، واثنين يتسابقان بجهازيهما للتصوير والفوز.
          </p>
        </header>

        {/* Action Panel */}
        <section className="glass-card p-6 border border-slate-800">
          <h2 className="text-base font-extrabold text-slate-200 mb-4 text-center flex items-center justify-center gap-1.5">
            <Gamepad2 className="text-amber-500 animate-spin" size={16} />
            اختر طريقة اللعب المفضلة:
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* Multi-Device mode card */}
            <div className="bg-slate-950/60 p-5 rounded-2xl border border-cyan-500/10 hover:border-cyan-500/30 transition-all flex flex-col justify-between">
              <div>
                <span className="bg-cyan-500/10 text-cyan-400 text-[10px] px-2.5 py-0.5 rounded-full font-black uppercase block w-max mb-3">
                  اللعب متعدد الأجهزة 📱
                </span>
                <h3 className="text-sm font-black text-white mb-1.5">كل شخص يلعب من جهازه</h3>
                <p className="text-[11px] text-slate-400 leading-relaxed mb-4">
                  يرتبط اللاعبون الثلاثة فوراً برمز غرفة مشترك دون خوادم. يتم مزامنة الكاميرا والتلميحات الكاذبة لحظياً!
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div>
                  <input 
                    type="text" 
                    placeholder="اسمك الكريم (مثال: حمد)"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
                
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      if(!playerName) { alert('الرجاء كتابة اسمك أولاً للدخول!'); return; }
                      setIsHost(true);
                      setPlayerRole('hider');
                      handleStartLobby('online');
                    }}
                    className="flex-1 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs py-2.5 rounded-xl shadow-md shadow-purple-500/20"
                  >
                    إنشاء غرفة 🎭
                  </button>
                  <button 
                    onClick={() => {
                      if(!playerName) { alert('الرجاء كتابة اسمك أولاً للدخول!'); return; }
                      setIsHost(false);
                      setPlayerRole(null); 
                      const code = prompt("أدخل رمز الغرفة المكون من 4 أرقام المكتوب بجهاز حمد:");
                      if (code) {
                        setJoinedRoomCode(code);
                        handleStartLobby('online');
                      }
                    }}
                    className="flex-1 bg-slate-900 hover:bg-slate-850 text-cyan-400 font-black text-xs py-2.5 rounded-xl border border-cyan-500/25"
                  >
                    انضمام 🔍
                  </button>
                </div>
              </div>
            </div>

            {/* Simulator Mode Card */}
            <div className="bg-slate-950/60 p-5 rounded-2xl border border-purple-500/10 hover:border-purple-500/30 transition-all flex flex-col justify-between">
              <div>
                <span className="bg-purple-500/10 text-purple-400 text-[10px] px-2.5 py-0.5 rounded-full font-black uppercase block w-max mb-3">
                  شاشة واحدة (ديمو) 🖥️
                </span>
                <h3 className="text-sm font-black text-white mb-1.5">طور محاكاة اللعبة التفاعلي</h3>
                <p className="text-[11px] text-slate-400 leading-relaxed mb-4">
                  شاهد الشاشات الثلاث معاً (المُخبئ والباحثين) جنباً إلى جنب على شاشتك. مثالي للاختبار الفوري وحل التحديات دون الحاجة لـ 3 هواتف!
                </p>
              </div>

              <button 
                onClick={() => handleStartLobby('simulator')}
                className="w-full glow-btn-secondary py-3 rounded-xl font-black text-xs"
              >
                دخول طور المحاكاة ثلاثي الشاشات 🚀
              </button>
            </div>
          </div>

          {/* Quick instructions */}
          <footer className="bg-slate-950 border border-slate-900 p-3 rounded-xl text-center">
            <span className="text-[10px] text-slate-400 flex items-center justify-center gap-1.5 font-bold">
              <ShieldCheck size={12} className="text-amber-500 animate-bounce" />
              ألعاب وتحديات متكاملة باللغة العربية ومحسنة للهواتف الذكية.
            </span>
          </footer>
        </section>
      </main>
    );
  }

  // 2. SIMULATOR SCREEN
  if (playMode === 'simulator') {
    return (
      <div className="min-h-screen flex flex-col">
        <header className="bg-slate-950 px-4 py-3 flex justify-between items-center border-b border-slate-900">
          <div className="flex items-center gap-2">
            <span className="text-xl font-black text-amber-500">لقطة & نقطة</span>
            <span className="bg-purple-500/10 text-purple-400 text-[10px] px-2.5 py-0.5 rounded font-black">
              محاكاة الشاشات الثلاث 🖥️
            </span>
          </div>

          <div className="flex gap-2">
            {/* Tab switch for mobile view simulation */}
            <div className="md:hidden flex bg-slate-900 p-0.5 rounded-lg border border-slate-800">
              <button 
                onClick={() => setSimActiveTab('hider')}
                className={`px-3 py-1 text-xs font-bold rounded ${simActiveTab === 'hider' ? 'bg-purple-600 text-white' : 'text-slate-400'}`}
              >
                المُخبئ
              </button>
              <button 
                onClick={() => setSimActiveTab('seeker1')}
                className={`px-3 py-1 text-xs font-bold rounded ${simActiveTab === 'seeker1' ? 'bg-cyan-600 text-white' : 'text-slate-400'}`}
              >
                الباحث 1
              </button>
              <button 
                onClick={() => setSimActiveTab('seeker2')}
                className={`px-3 py-1 text-xs font-bold rounded ${simActiveTab === 'seeker2' ? 'bg-yellow-600 text-white' : 'text-slate-400'}`}
              >
                الباحث 2
              </button>
            </div>
            
            <button 
              onClick={exitToMain}
              className="bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 font-black px-3.5 py-1.5 rounded-xl text-xs flex items-center gap-1"
            >
              <RotateCcw size={12} /> خروج للرئيسية
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 max-w-[1400px] w-full mx-auto flex flex-col justify-between">
          <LeaderboardPanel />

          {/* SIMULATOR SCREEN GRID */}
          {gameState.status === 'lobby' ? (
            <div className="glass-card p-6 border border-slate-800 text-center max-w-xl mx-auto my-auto py-10 shadow-2xl">
              <Users size={44} className="text-amber-500 mb-3 mx-auto animate-bounce" />
              <h2 className="text-2xl font-black text-white mb-2">اللوبي الافتراضي جاهز!</h2>
              <p className="text-xs text-slate-400 leading-relaxed mb-6 max-w-sm mx-auto">
                هذا الوضع يقسم شاشتك لـ 3 هواتف افتراضية متصلة. اكتب بالهاتف الأيسر كـ مُخبئ، وجرب إطلاق الفخاخ والتصوير في الهاتفين الآخرين!
              </p>
              <button 
                onClick={startGame}
                className="glow-btn-primary px-10 py-3 rounded-2xl text-xs font-black shadow-lg"
              >
                ابدأ اللعب والمحاكاة الآن 🎮
              </button>
            </div>
          ) : gameState.status === 'game_over' ? (
            <div className="glass-card p-6 border border-amber-500/20 text-center max-w-xl mx-auto my-auto py-10 shadow-2xl">
              <Crown size={56} className="text-amber-400 mb-3 mx-auto animate-bounce" />
              <h2 className="text-2xl font-black text-white mb-1">انتهى التحدي الكبير! 🏆</h2>
              <p className="text-xs text-amber-300 mb-4 font-bold">تهانينا للباحث الفائز باللقب الأول!</p>
              
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-900 mb-6 max-w-xs mx-auto">
                <span className="text-[10px] text-slate-500 block mb-1">الفائز بالبطولة:</span>
                <span className="text-xl font-black text-white flex items-center justify-center gap-2">
                  🌟 {gameState.winner} 🌟
                </span>
              </div>

              <div className="flex gap-2 justify-center">
                <button 
                  onClick={resetGame}
                  className="glow-btn-primary px-6 py-2.5 rounded-xl text-xs font-black"
                >
                  لعب مرة أخرى 🔄
                </button>
                <button 
                  onClick={exitToMain}
                  className="bg-slate-900 border border-slate-800 hover:bg-slate-850 text-white px-6 py-2.5 rounded-xl text-xs font-black"
                >
                  الرئيسية 🏠
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1 items-stretch mt-2">
              {/* Device 1: Hider */}
              <div className={`sim-viewport ${simActiveTab === 'hider' ? 'flex' : 'hidden md:flex'}`}>
                <div className="sim-phone-header">
                  <div className="sim-phone-notch" />
                  <span className="text-[9px] text-purple-400 font-black absolute right-6">هاتف المُخبئ 🎭</span>
                </div>
                <div className="sim-screen-content">
                  <HiderPanel isSim={true} />
                </div>
              </div>

              {/* Device 2: Seeker 1 */}
              <div className={`sim-viewport ${simActiveTab === 'seeker1' ? 'flex' : 'hidden md:flex'}`}>
                <div className="sim-phone-header">
                  <div className="sim-phone-notch" />
                  <span className="text-[9px] text-cyan-400 font-black absolute right-6">هاتف الباحث 1 🔍</span>
                </div>
                <div className="sim-screen-content">
                  <SeekerPanel seekerRole="seeker1" />
                </div>
              </div>

              {/* Device 3: Seeker 2 */}
              <div className={`sim-viewport ${simActiveTab === 'seeker2' ? 'flex' : 'hidden md:flex'}`}>
                <div className="sim-phone-header">
                  <div className="sim-phone-notch" />
                  <span className="text-[9px] text-yellow-400 font-black absolute right-6">هاتف الباحث 2 🔍</span>
                </div>
                <div className="sim-screen-content">
                  <SeekerPanel seekerRole="seeker2" />
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  // 3. MULTI-DEVICE ONLINE MODE SCREEN
  if (playMode === 'online') {
    return (
      <main className="max-w-2xl mx-auto px-4 py-6 flex flex-col min-h-screen justify-between">
        {/* Network Status Header */}
        <header className="flex justify-between items-center mb-4 bg-slate-950 p-3 rounded-2xl border border-slate-900">
          <div className="flex items-center gap-2">
            <span className="text-base font-black text-amber-500">لقطة & نقطة</span>
            <span className="bg-cyan-500/10 text-cyan-400 text-[10px] px-2.5 py-0.5 rounded font-black">
              أونلاين 📱
            </span>
          </div>

          <div className="flex items-center gap-2">
            {connectionStatus === 'connected' ? (
              <span className="text-[9px] text-emerald-400 bg-emerald-950/20 border border-emerald-500/20 px-2 py-0.5 rounded font-black flex items-center gap-1">
                <Wifi size={10} /> متصل بالشبكة
              </span>
            ) : connectionStatus === 'connecting' ? (
              <span className="text-[9px] text-yellow-400 bg-yellow-950/20 border border-yellow-500/20 px-2 py-0.5 rounded font-black flex items-center gap-1">
                <RefreshCw size={10} className="animate-spin" /> جاري الربط
              </span>
            ) : (
              <span className="text-[9px] text-red-400 bg-red-950/20 border border-red-500/20 px-2 py-0.5 rounded font-black flex items-center gap-1">
                <WifiOff size={10} /> غير متصل
              </span>
            )}

            <button 
              onClick={exitToMain}
              className="bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 px-3 py-1 rounded-xl text-[10px] font-black"
            >
              خروج
            </button>
          </div>
        </header>

        {/* Room Info (Lobby only) */}
        {gameState.status === 'lobby' && (
          <section className="glass-card p-6 border border-slate-800 mb-4">
            {isHost ? (
              <div className="text-center">
                <h2 className="text-lg font-black text-white mb-2">بانتظار انضمام الباحثين... 🚪</h2>
                <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                  أرسل الرمز التالي لأصدقائك ليدخل كل منهم بجهازه الخاص كباحث متنافس:
                </p>

                {/* QR Code / Share room ID */}
                <div className="bg-slate-950 p-4 rounded-2xl border border-purple-500/10 max-w-sm mx-auto mb-4">
                  <div className="flex justify-between items-center gap-2 mb-2 bg-slate-900 p-2.5 rounded-xl border border-slate-850">
                    <span className="text-[10px] text-slate-400 font-extrabold">رمز الغرفة:</span>
                    <span className="text-sm font-black text-amber-400 font-mono tracking-widest">{roomCode}</span>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(roomCode);
                        alert("تم نسخ رمز الغرفة! أرسله لأصدقائك.");
                      }}
                      className="bg-slate-800 hover:bg-slate-755 text-slate-300 p-1.5 rounded-lg"
                      title="نسخ الرمز"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    يقوم الباحثان بفتح التطبيق بجوالاتهم والضغط على "انضمام" وكتابة الرمز للربط!
                  </div>
                </div>

                {/* List of Connected Users */}
                <div className="bg-slate-950/60 p-4 rounded-2xl text-right mb-6 border border-slate-900">
                  <span className="text-xs text-purple-400 font-black block mb-2">قائمة اللاعبين حالياً:</span>
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 bg-purple-950/20 px-3 py-2 rounded-xl text-xs border border-purple-500/20">
                      <span className="text-purple-400">🎭</span>
                      <span className="font-black text-slate-100">{playerName} (أنت - المُخبئ)</span>
                    </div>

                    {connectedPlayers.map((player, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-slate-900 px-3 py-2 rounded-xl text-xs border border-slate-850">
                        <span>🔍</span>
                        <span className="font-black text-slate-200">{player.name}</span>
                        <span className="text-[9px] bg-slate-800 px-2 py-0.5 rounded text-slate-400 mr-auto">
                          {player.role === 'seeker1' ? 'الباحث 1' : player.role === 'seeker2' ? 'الباحث 2' : 'متفرج'}
                        </span>
                      </div>
                    ))}

                    {connectedPlayers.length === 0 && (
                      <div className="text-center text-slate-500 py-3 text-xs font-bold">
                        بانتظار ربط الهواتف الأخرى... ⌛
                      </div>
                    )}
                  </div>
                </div>

                <button 
                  disabled={connectedPlayers.length < 2}
                  onClick={startGame}
                  className={`w-full py-3.5 rounded-2xl font-black text-xs transition-all ${
                    connectedPlayers.length >= 2 
                      ? 'glow-btn-primary' 
                      : 'bg-slate-900 border border-slate-850 text-slate-600 cursor-not-allowed'
                  }`}
                >
                  {connectedPlayers.length >= 2 ? 'ابدأ تحدي البحث والتصوير! 🏁' : 'بانتظار دخول لاعبين اثنين لبدء التحدي'}
                </button>
              </div>
            ) : (
              <div className="text-center py-6">
                <Users size={36} className="text-cyan-400 mb-2 mx-auto animate-bounce" />
                <h3 className="text-base font-extrabold text-white mb-2">تم الاتصال! بانتظار المُخبئ...</h3>
                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                  أنت متصل بالكامل بغرفة المُخبئ ({gameState.hiderName || 'حمد'}). بمجرد ضغطه على زر البدء، سيبدأ التحدي والتسابق فوراً!
                </p>
              </div>
            )}
          </section>
        )}

        {/* Active game state screens (Setup, Search, Review) */}
        {gameState.status !== 'lobby' && gameState.status !== 'game_over' && (
          <section className="flex-1 flex flex-col justify-between">
            <LeaderboardPanel minimal={true} />

            {/* If I am the HIDER / HOST */}
            {playerRole === 'hider' && <HiderPanel isSim={false} />}

            {/* If I am Seeker 1 */}
            {playerRole === 'seeker1' && <SeekerPanel seekerRole="seeker1" />}

            {/* If I am Seeker 2 */}
            {playerRole === 'seeker2' && <SeekerPanel seekerRole="seeker2" />}
            
            {/* If I am a Spectator */}
            {playerRole === 'spectator' && (
              <div className="glass-card p-6 border border-slate-800 text-center py-12">
                <h3 className="text-base font-bold text-slate-200">وضع المتفرج 👀</h3>
                <p className="text-xs text-slate-500 mt-1">
                  اللعبة ممتلئة باللاعبين الثلاثة. يمكنك مرافقتهم ومتابعة النتائج في لوحة الصدارة أعلاه!
                </p>
              </div>
            )}
          </section>
        )}

        {/* Game over celebration screen */}
        {gameState.status === 'game_over' && (
          <section className="glass-card p-8 border border-amber-500/20 text-center my-auto shadow-2xl">
            <Crown size={56} className="text-amber-400 mb-3 mx-auto animate-bounce" />
            <h2 className="text-2xl font-black text-white mb-1">توج البطل الفائز! 👑</h2>
            
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-900 my-4 max-w-xs mx-auto">
              <span className="text-[10px] text-slate-500 block mb-1">صاحب المركز الأول:</span>
              <span className="text-xl font-black text-amber-400">🌟 {gameState.winner} 🌟</span>
            </div>

            {isHost ? (
              <div className="flex gap-2 max-w-xs mx-auto">
                <button 
                  onClick={resetGame}
                  className="flex-1 glow-btn-primary py-2.5 rounded-xl text-xs font-black"
                >
                  بدء لعبة جديدة 🔄
                </button>
                <button 
                  onClick={exitToMain}
                  className="bg-slate-900 border border-slate-800 text-white px-4 py-2.5 rounded-xl text-xs font-black"
                >
                  الرئيسية
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-400 mt-2 font-bold">
                بانتظار قيام المُخبئ ({gameState.hiderName}) بإعادة تشغيل اللعبة لمواصلة التحديات الممتعة...
              </p>
            )}
          </section>
        )}
      </main>
    );
  }

  return null;
}
