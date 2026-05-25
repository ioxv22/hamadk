import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, Crown, Zap, AlertTriangle, Check, X, Users, QrCode, 
  Wifi, WifiOff, Copy, RotateCcw, Gamepad2, Sparkles, HelpCircle, 
  User, Send, RefreshCw, Layers, ShieldCheck, Eye, EyeOff, Trophy,
  Play, Volume2, Settings, ArrowLeft, Image as ImageIcon, MessageSquare,
  Home, Compass, Award, Target, CheckCircle2, UserPlus, Heart, Maximize2,
  Mic, MicOff, VolumeX, Share2, LogOut, CheckSquare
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
    realHint: "وعاء ذو يد يُستخدم لشرب السوائل الساخنة مثل الشاي أو القهوة.",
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
  // --- Navigation & Core Views ---
  const [activeTab, setActiveTab] = useState('home'); // 'home', 'play', 'social', 'gallery', 'achievements'
  
  // --- Game Settings & Core State ---
  const [playMode, setPlayMode] = useState(null); // 'online' (multi-device) or 'simulator' 
  const [playerName, setPlayerName] = useState('حمد الهاجري');
  const [playerRole, setPlayerRole] = useState(null); // 'hider', 'seeker1', 'seeker2'
  const [roomCode, setRoomCode] = useState('');
  const [joinedRoomCode, setJoinedRoomCode] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [connectedPlayers, setConnectedPlayers] = useState([]); 
  
  // User custom profile variables
  const [xp, setXp] = useState(250);
  const [level, setLevel] = useState(3);
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [profileBanner, setProfileBanner] = useState('#7209B7');
  const [userStatus, setUserStatus] = useState('online'); // 'online', 'playing', 'offline'
  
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

  // Reflex Strike Game Mock State
  const [reflexGame, setReflexGame] = useState({
    status: 'idle', // 'idle', 'counting', 'active', 'finished'
    countdown: 3,
    buttonPos: { top: '50%', left: '50%' },
    p1Score: 0,
    p2Score: 0,
    winner: ''
  });

  // Room Chat and Messages
  const [roomChat, setRoomChat] = useState([
    { sender: 'فيصل', text: 'السلام عليكم يا شباب، جاهزين للتحدي؟', time: '16:50' },
    { sender: 'خالد', text: 'وعليكم السلام، ننتظر حمد يفعل الغرفة الصوتية!', time: '16:51' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isMuted, setIsMuted] = useState(false);

  // Private Messages simulation
  const [privateChats, setPrivateChats] = useState({
    'فيصل': [
      { sender: 'فيصل', text: 'حمد، هل بترسل تلميحات كاذبة اليوم؟ ههههه', time: '16:40' },
      { sender: 'أنت', text: 'أكيد، بجهز لكم فخاخ ما تخطر على البال! 🔥', time: '16:42' }
    ],
    'خالد': [
      { sender: 'خالد', text: 'المرة الماضية فزت عليك في لعبة السرعة ⚡', time: '16:15' }
    ]
  });
  const [activePrivateChat, setActivePrivateChat] = useState('فيصل');
  const [privateInput, setPrivateInput] = useState('');

  // Daily Missions
  const [missions, setMissions] = useState([
    { id: 1, text: 'العب تحدياً واحداً اليوم', reward: 50, completed: true },
    { id: 2, text: 'أطلق فخاً تضليلياً كاذباً في لعبة الكاميرا', reward: 100, completed: false },
    { id: 3, text: 'سجل لقطة تأكيد صحيحة', reward: 120, completed: false },
    { id: 4, text: 'فز في تحدي سرعة النقر', reward: 150, completed: false }
  ]);

  // Gallery screenshots list
  const [galleryImages, setGalleryImages] = useState([
    { id: 1, title: 'تحدي كوب القهوة ☕', creator: 'فيصل', likes: 24, url: 'sim-coffey' },
    { id: 2, title: 'التقاطة المفتاح في المجلس 🔑', creator: 'خالد', likes: 18, url: 'sim-key' },
    { id: 3, title: 'تحدي الحذاء الرياضي الأخضر 👟', creator: 'أنت', likes: 32, url: 'sim-shoe' }
  ]);
  const [fullscreenPreview, setFullscreenPreview] = useState(null);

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
        oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); 
        oscillator.frequency.setValueAtTime(698.46, audioCtx.currentTime + 0.15); 
        oscillator.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.3); 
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
      console.log("Audio Context unsupported locally.");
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
        setConnectionStatus('disconnected');
        alert('انقطع الاتصال بالغرفة!');
        setPlayMode(null);
      });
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
          const currentS1 = prev.find(p => p.role === 'seeker1');
          const currentS2 = prev.find(p => p.role === 'seeker2');

          if (!assignedRole) {
            if (!currentS1) assignedRole = 'seeker1';
            else if (!currentS2) assignedRole = 'seeker2';
            else assignedRole = 'spectator';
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
      alert("تعذر الوصول لكاميرا الهاتف الذكي الحقيقية، تم تفعيل خيار التقاط الصورة الافتراضية الذكية للمحاكاة لتتمكن من اللعب بسلاسة!");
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

    ctx.fillStyle = '#05070F';
    ctx.fillRect(0, 0, 400, 300);

    ctx.strokeStyle = '#00F5D4';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 380, 280);

    ctx.strokeStyle = 'rgba(0, 245, 212, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(133, 20); ctx.lineTo(133, 280);
    ctx.moveTo(266, 20); ctx.lineTo(266, 280);
    ctx.moveTo(20, 100); ctx.lineTo(380, 100);
    ctx.moveTo(20, 200); ctx.lineTo(380, 200);
    ctx.stroke();

    ctx.fillStyle = '#FFB300';
    ctx.font = 'bold 22px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText("📸 لقطة: " + (gameState.currentTarget || "الشيء المستهدف"), 200, 130);
    
    ctx.fillStyle = '#00F5D4';
    ctx.font = '16px Cairo, sans-serif';
    ctx.fillText("تم تأكيد اللقطة بنجاح!", 200, 175);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.font = '10px monospace';
    ctx.fillText("GAMER-ROOM-VERIFY: " + Math.floor(100000 + Math.random() * 900000), 200, 220);

    const base64Photo = canvas.toDataURL('image/jpeg');
    setTakenPhoto(base64Photo);
    setCameraActive(false);
    playSound('click');
  };

  // --- Lobby & Game Actions ---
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

      // Grant XP to hider for launching decoy!
      gainXP(30);

      setTimeout(() => {
        setGameState(prev => ({ ...prev, ...updatedRevealed, activeDecoy: null }));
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

    const scoreUpdate = {
      seeker1Points: s1Points,
      seeker2Points: s2Points,
      status: status,
      winner: winner,
      roundWinner: seekerRole === 'seeker1' ? (gameState.seeker1Name || 'الباحث الأول') : (gameState.seeker2Name || 'الباحث الثاني'),
      seeker1Photo: null,
      seeker2Photo: null,
      seeker1Submitted: false,
      seeker2Submitted: false,
    };

    if (playMode === 'simulator') {
      setGameState(prev => ({ ...prev, ...scoreUpdate }));
      gainXP(80); // Gain XP for scoring/winning rounds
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

  // --- XP & Level Up Logic ---
  const gainXP = (amount) => {
    setXp(prevXp => {
      const nextXp = prevXp + amount;
      if (nextXp >= 500) {
        // Level up!
        setLevel(prev => prev + 1);
        triggerConfetti();
        playSound('point');
        alert(`🎉 مبروك! صعدت إلى المستوى ${level + 1}!`);
        return nextXp - 500;
      }
      return nextXp;
    });
  };

  // --- Private Message Simulation ---
  const sendPrivateMessage = () => {
    if (!privateInput.trim()) return;
    playSound('click');
    
    const newMsg = { sender: 'أنت', text: privateInput, time: '17:00' };
    
    setPrivateChats(prev => ({
      ...prev,
      [activePrivateChat]: [...(prev[activePrivateChat] || []), newMsg]
    }));
    setPrivateInput('');

    // Simulate friend reply after 1.5 seconds
    setTimeout(() => {
      const replies = [
        "كفو ههههه أنا جاهز أتحداك في أي لعبة!",
        "يا ولد فخاخك الكاذبة كانت صعبة المرة الماضية 💔",
        "شغل الكاميرا وخلنا ننطلق!",
        "أنا في الطريق للدخول للوبي حالاً 👌"
      ];
      const randomReply = replies[Math.floor(Math.random() * replies.length)];
      const replyMsg = { sender: activePrivateChat, text: randomReply, time: '17:00' };
      
      setPrivateChats(prev => ({
        ...prev,
        [activePrivateChat]: [...(prev[activePrivateChat] || []), replyMsg]
      }));
      playSound('point');
    }, 1500);
  };

  // --- Chat Room message ---
  const sendRoomMessage = () => {
    if (!chatInput.trim()) return;
    playSound('click');
    const newMsg = { sender: 'أنت', text: chatInput, time: '17:01' };
    setRoomChat(prev => [...prev, newMsg]);
    setChatInput('');
  };

  // --- Gallery Likes ---
  const handleLikeGallery = (imgId) => {
    playSound('click');
    setGalleryImages(prev => prev.map(img => {
      if (img.id === imgId) {
        return { ...img, likes: img.likes + 1 };
      }
      return img;
    }));
  };

  // --- Reflex Strike Game logic ---
  const startReflexGame = () => {
    playSound('click');
    setReflexGame({
      status: 'counting',
      countdown: 3,
      buttonPos: { top: '50%', left: '50%' },
      p1Score: 0,
      p2Score: 0,
      winner: ''
    });

    let count = 3;
    const interval = setInterval(() => {
      count -= 1;
      if (count === 0) {
        clearInterval(interval);
        setReflexGame(prev => ({ ...prev, status: 'active' }));
        moveReflexButton();
      } else {
        setReflexGame(prev => ({ ...prev, countdown: count }));
      }
    }, 1000);
  };

  const moveReflexButton = () => {
    const randomTop = Math.floor(20 + Math.random() * 60) + '%';
    const randomLeft = Math.floor(20 + Math.random() * 60) + '%';
    setReflexGame(prev => ({
      ...prev,
      buttonPos: { top: randomTop, left: randomLeft }
    }));
  };

  const handleReflexClick = (player) => {
    playSound('click');
    setReflexGame(prev => {
      const p1S = player === 'seeker1' ? prev.p1Score + 1 : prev.p1Score;
      const p2S = player === 'seeker2' ? prev.p2Score + 1 : prev.p2Score;
      
      let status = prev.status;
      let winner = '';
      if (p1S >= 15) {
        status = 'finished';
        winner = gameState.seeker1Name || 'فيصل';
        setTimeout(() => triggerConfetti(), 100);
      } else if (p2S >= 15) {
        status = 'finished';
        winner = gameState.seeker2Name || 'خالد';
        setTimeout(() => triggerConfetti(), 100);
      } else {
        moveReflexButton();
      }

      return {
        ...prev,
        p1Score: p1S,
        p2Score: p2S,
        status: status,
        winner: winner
      };
    });
  };

  // --- SUB-RENDER LEADERBOARD ---
  const LeaderboardPanel = ({ minimal = false }) => {
    const isS1Leading = gameState.seeker1Points > gameState.seeker2Points;
    const isS2Leading = gameState.seeker2Points > gameState.seeker1Points;

    return (
      <div className={`glass-card p-5 mb-4 relative overflow-hidden border-r-4 border-r-cyan-400`}>
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-sm font-extrabold text-cyan-400 flex items-center gap-2">
            <Trophy size={16} className="text-cyan-400 animate-pulse" />
            لوحة الصدارة المباشرة
          </h3>
          {!minimal && (
            <span className="text-[10px] bg-slate-950 border border-purple-500/20 text-purple-300 px-3 py-1 rounded-full font-black">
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

  // --- Sub-render HIDER & SEEKER PANELS ---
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
                        ? 'bg-purple-600 text-white shadow-md' 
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
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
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
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500 h-16 resize-none"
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
                {gameState.seeker1Submitted && gameState.seeker1Photo && (
                  <div className="bg-slate-950 p-3 rounded-2xl border border-cyan-500/20 shadow-md">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-black text-cyan-400">
                        لقطة {gameState.seeker1Name || 'الباحث الأول'} 📸
                      </span>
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

                {gameState.seeker2Submitted && gameState.seeker2Photo && (
                  <div className="bg-slate-950 p-3 rounded-2xl border border-yellow-500/20 shadow-md">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-black text-yellow-400">
                        لقطة {gameState.seeker2Name || 'الباحث الثاني'} 📸
                      </span>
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

  const SeekerPanel = ({ seekerRole }) => {
    const isS1 = seekerRole === 'seeker1';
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
              يقوم المُخبئ الآن بابتكار شيء ذكي لكتابته وصنع أفخاخ تضليلية لتعطيلك... كن سريعاً!
            </p>
          </div>
        )}

        {gameState.status === 'searching' && (
          <div className="glass-card p-5 border border-cyan-500/20 flex-1 flex flex-col justify-between">
            <div>
              {gameState.activeDecoy && (
                <div className="trap-banner mb-3 text-center">
                  <span className="text-[10px] text-red-500 font-extrabold block tracking-wider">
                    🚨 فخ تضليل مباغت! 🚨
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
                    بانتظار مراجعة وقبول المُخبئ لمنحك النقطة...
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

  // --- CORE SYSTEM RENDERS ---

  return (
    <div className="min-h-screen flex text-white relative">
      {/* Ambient background circles */}
      <div className="ambient-glow-center" />

      {/* DISCORD-LIKE TAB SELECTOR SIDEBAR (Placed on the right due to Arabic RTL) */}
      <nav className="w-16 bg-[#080B15]/90 border-l border-slate-900 flex flex-col items-center py-5 gap-4 z-50">
        <div 
          onClick={() => { playSound('click'); setActiveTab('home'); }}
          className={`sidebar-discord-icon ${activeTab === 'home' ? 'active' : ''}`}
          title="الرئيسية"
        >
          <Home size={22} />
        </div>

        <div 
          onClick={() => { playSound('click'); setActiveTab('play'); }}
          className={`sidebar-discord-icon ${activeTab === 'play' ? 'active' : ''}`}
          title="بوابة الألعاب وغرف اللعب"
        >
          <Gamepad2 size={22} />
        </div>

        <div 
          onClick={() => { playSound('click'); setActiveTab('social'); }}
          className={`sidebar-discord-icon ${activeTab === 'social' ? 'active' : ''}`}
          title="الأصدقاء والدردشة"
        >
          <MessageSquare size={22} />
        </div>

        <div 
          onClick={() => { playSound('click'); setActiveTab('gallery'); }}
          className={`sidebar-discord-icon ${activeTab === 'gallery' ? 'active' : ''}`}
          title="معرض لقطات الألعاب"
        >
          <ImageIcon size={22} />
        </div>

        <div 
          onClick={() => { playSound('click'); setActiveTab('achievements'); }}
          className={`sidebar-discord-icon ${activeTab === 'achievements' ? 'active' : ''}`}
          title="مستواك وإنجازاتك"
        >
          <Award size={22} />
        </div>

        <div className="mt-auto flex flex-col gap-3">
          {/* User Small Profile */}
          <div 
            onClick={() => { playSound('click'); setActiveTab('social'); }}
            className={`w-10 h-10 rounded-xl bg-purple-600 flex items-center justify-center font-bold text-xs border border-purple-400 cursor-pointer hover:scale-105 transition-all avatar-glow-${userStatus}`}
            title="الملف الشخصي"
          >
            {playerName.charAt(0)}
          </div>
        </div>
      </nav>

      {/* MAIN SCREEN CONTAINER */}
      <div className="flex-1 flex flex-col min-h-screen">
        
        {/* TOP STATUS BAR (STEAM STYLE) */}
        <header className="h-14 bg-[#080B15]/85 border-b border-slate-900 px-6 flex justify-between items-center z-40 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="text-xl font-black text-amber-500 tracking-wider">لقطة & نقطة</span>
            <span className="bg-cyan-500/10 text-cyan-400 text-[10px] px-2 py-0.5 rounded font-black border border-cyan-500/20">
              منصة الألعاب الجماعية 🎮
            </span>
          </div>

          {/* User Quick Info */}
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-black text-slate-100">{playerName}</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-500" style={{ width: `${(xp/500)*100}%` }} />
                </div>
                <span className="text-[9px] text-slate-400 font-extrabold">مستوى {level}</span>
              </div>
            </div>
            
            {playMode && (
              <button 
                onClick={exitToMain}
                className="bg-red-950/20 hover:bg-red-900/30 text-red-400 border border-red-500/20 px-3 py-1 rounded-xl text-[10px] font-black flex items-center gap-1"
              >
                <LogOut size={12} /> مغادرة اللعبة
              </button>
            )}
          </div>
        </header>

        {/* ACTIVE TAB CONTENT */}
        <div className="flex-1 p-6 overflow-y-auto max-w-[1280px] w-full mx-auto flex flex-col">
          
          {/* TAB 1: HOME (STEAM NEWS FEED) */}
          {activeTab === 'home' && !playMode && (
            <div className="flex flex-col gap-6">
              
              {/* HERO SECTION */}
              <section className="glass-card p-8 border border-slate-800 text-center relative overflow-hidden flex flex-col items-center justify-center py-14 min-h-[300px]">
                {/* Hero floating particles */}
                <div className="particles-hero-overlay">
                  <div className="particle" style={{ left: '10%', top: '30%' }} />
                  <div className="particle" style={{ left: '80%', top: '10%' }} />
                  <div className="particle" style={{ left: '50%', top: '70%' }} />
                </div>

                <h1 className="text-5xl md:text-6xl font-black text-white mb-2 leading-tight drop-shadow-[0_0_30px_rgba(0,180,216,0.2)]">
                  العبوا معاً <span className="text-cyan-400">Play Together</span>
                </h1>
                <p className="text-sm text-slate-400 max-w-lg mx-auto leading-relaxed mb-6 font-bold">
                  العبوا أروع التحديات التنافسية، نافسوا أصدقاءكم في سباق الزمن والتصوير، وتصدّروا لوحات الصدارة الفاخرة!
                </p>

                <div className="flex gap-3 justify-center">
                  <button 
                    onClick={() => setActiveTab('play')}
                    className="btn-neon-blue px-8 py-3.5 text-xs font-black shadow-lg"
                  >
                    ابدأ اللعب الآن 🎮
                  </button>
                  <button 
                    onClick={() => {
                      playSound('click');
                      alert("شارك الرابط التالي لدعوة أصدقائك للغرفة: " + window.location.href);
                    }}
                    className="bg-slate-900 border border-slate-800 hover:bg-slate-850 text-cyan-400 font-black px-6 py-3.5 rounded-xl text-xs flex items-center gap-1.5"
                  >
                    <Share2 size={14} /> دعوة الأصدقاء
                  </button>
                </div>
              </section>

              {/* TWO COLUMN CONTENT */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left Side: Features and achievements */}
                <div className="lg:col-span-2 flex flex-col gap-6">
                  
                  {/* Features section Grid */}
                  <div>
                    <h2 className="text-lg font-black text-slate-200 mb-3">مميزات المنصة الاجتماعية:</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      
                      <div className="glass-card p-4 border border-cyan-500/10 flex gap-3 items-start card-neon-cyan">
                        <span className="text-2xl">👥</span>
                        <div>
                          <h3 className="text-xs font-black text-white">1. ألعاب جماعية متعددة</h3>
                          <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">العب أونلاين لحظياً مع أصدقائك من أي هاتف أو جهاز كمبيوتر دون الحاجة لأي تطبيق.</p>
                        </div>
                      </div>

                      <div className="glass-card p-4 border border-purple-500/10 flex gap-3 items-start card-neon-purple">
                        <span className="text-2xl">📸</span>
                        <div>
                          <h3 className="text-xs font-black text-white">2. تصوير اللقطات والذكريات</h3>
                          <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">التقط صوراً حية للتحديات واعتمدها، واحفظ اللقطات الممتازة والمضحكة في معرض الأصدقاء.</p>
                        </div>
                      </div>

                      <div className="glass-card p-4 border border-blue-500/10 flex gap-3 items-start card-neon-blue">
                        <span className="text-2xl">💣</span>
                        <div>
                          <h3 className="text-xs font-black text-white">3. فخاخ وتلميحات كاذبة</h3>
                          <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">كن المُخبئ العبقري وأطلق إشعارات تضليلية كاذبة تهتز في أجهزة الباحثين لتأخيرهم!</p>
                        </div>
                      </div>

                      <div className="glass-card p-4 border border-amber-500/10 flex gap-3 items-start card-neon-gold">
                        <span className="text-2xl">⚡</span>
                        <div>
                          <h3 className="text-xs font-black text-white">4. لوحات صدارة فورية</h3>
                          <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">قائمة نقاط الصدارة متزامنة لحظياً، وتتوج البطل الحقيقي بالتاج والألعاب النارية التفاعلية.</p>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Friend Activity Feed */}
                  <div className="glass-card p-5 border border-slate-800">
                    <h3 className="text-sm font-black text-slate-200 mb-3 flex items-center gap-1.5">
                      <Users size={16} className="text-purple-400" />
                      آخر نشاطات الأصدقاء (Steam-like Feed)
                    </h3>
                    <div className="flex flex-col gap-3">
                      <div className="flex gap-3 items-center bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-xs">
                        <div className="w-8 h-8 rounded-full bg-cyan-600 flex items-center justify-center font-bold">ف</div>
                        <div className="flex-1">
                          <span className="font-black text-cyan-400">فيصل</span> يلعب الآن <span className="text-purple-400 font-extrabold">Reflex Strike</span>
                        </div>
                        <span className="text-[10px] text-slate-500">منذ دقيقتين</span>
                      </div>

                      <div className="flex gap-3 items-center bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-xs">
                        <div className="w-8 h-8 rounded-full bg-yellow-600 flex items-center justify-center font-bold">خ</div>
                        <div className="flex-1">
                          <span className="font-black text-yellow-400">خالد</span> حقق إنجازاً ممتازاً: <span className="text-amber-500 font-black">"صائد الثواني الأخيرة" ⏱️</span>
                        </div>
                        <span className="text-[10px] text-slate-500">منذ ساعة</span>
                      </div>

                      <div className="flex gap-3 items-center bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-xs">
                        <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center font-bold">ن</div>
                        <div className="flex-1">
                          <span className="font-black text-purple-400">نواف</span> قام بالإعجاب بلقطة <span className="text-cyan-400">"كوب القهوة"</span> في المعرض
                        </div>
                        <span className="text-[10px] text-slate-500">منذ ٣ ساعات</span>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Right Side: Achievements and Profile widget */}
                <div className="flex flex-col gap-6">
                  
                  {/* Profile Overview Card */}
                  <div className="glass-card p-5 border border-slate-800 relative overflow-hidden text-center">
                    <div 
                      className="absolute top-0 left-0 right-0 h-16 opacity-30" 
                      style={{ backgroundColor: profileBanner }}
                    />
                    <div className="w-16 h-16 rounded-2xl bg-purple-600 flex items-center justify-center font-bold text-lg border-2 border-purple-400 mx-auto mt-6 relative z-10">
                      {playerName.charAt(0)}
                    </div>
                    <h3 className="text-sm font-black text-white mt-3 relative z-10">{playerName}</h3>
                    
                    <div className="flex justify-center items-center gap-1.5 mt-1">
                      <span className="text-[10px] text-slate-400 font-bold">مستوى {level}</span>
                      <span className="text-[9px] bg-slate-900 border border-slate-800 text-amber-500 px-2 py-0.5 rounded-full font-black">محترف ألعاب</span>
                    </div>

                    {/* XP Progress Bar */}
                    <div className="mt-4 text-right">
                      <div className="flex justify-between text-[10px] mb-1">
                        <span className="text-slate-400">التقدم للمستوى التالي:</span>
                        <span className="text-amber-500 font-black">{xp} / 500 XP</span>
                      </div>
                      <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                        <div className="h-full bg-amber-500 transition-all duration-500" style={{ width: `${(xp/500)*100}%` }} />
                      </div>
                    </div>
                  </div>

                  {/* Daily Missions widget */}
                  <div className="glass-card p-5 border border-slate-800">
                    <h3 className="text-sm font-black text-slate-200 mb-3 flex items-center gap-1.5">
                      <Target size={16} className="text-amber-500" />
                      المهام اليومية (Daily Missions)
                    </h3>
                    <div className="flex flex-col gap-3">
                      {missions.map(m => (
                        <div key={m.id} className="flex items-center gap-2 text-xs">
                          <CheckCircle2 size={16} className={m.completed ? "text-emerald-400" : "text-slate-600"} />
                          <span className={`flex-1 ${m.completed ? 'line-through text-slate-500' : 'text-slate-300'}`}>
                            {m.text}
                          </span>
                          <span className="text-[9px] bg-slate-900 px-1.5 py-0.5 rounded text-amber-400 font-bold">
                            +{m.reward} XP
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

              </div>

            </div>
          )}

          {/* TAB 2: PLAY PORTAL & GAME LOBBY */}
          {activeTab === 'play' && !playMode && (
            <div className="flex flex-col gap-6">
              
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-black text-white flex items-center gap-2">
                  <Gamepad2 size={24} className="text-cyan-400" />
                  صالة الألعاب وغرف اللعب الجماعية
                </h2>
                <span className="text-xs bg-slate-900 text-slate-400 border border-slate-800 px-3 py-1 rounded-full font-bold">
                  متصل بـ 3 سيرفرات P2P مجانية
                </span>
              </div>

              {/* GAME ROOM DETAILS PANEL */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left Side: Game Cards */}
                <div className="lg:col-span-2 flex flex-col gap-4">
                  
                  {/* Game 1: Laqta & Noqta */}
                  <div className="glass-card p-5 border border-purple-500/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:scale-[1.01] transition-all duration-300 card-neon-purple">
                    <div className="flex gap-4 items-start">
                      <div className="w-16 h-16 bg-purple-950/40 border border-purple-500/30 rounded-2xl flex items-center justify-center text-3xl">
                        📸
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-black text-white">تحدي الكاميرا: لقطة ونقطة</h3>
                          <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-black uppercase">نشط 🟢</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 max-w-md leading-relaxed">
                          اللعبة الجماعية الأكثر شهرة! أحدهم يضع الشيء المستهدف وتلميحات كاذبة، واثنان يتسابقان بجوالاتهم لالتقاط الصورة الصحيحة والفوز بنقاط السباق.
                        </p>
                        <div className="flex gap-4 mt-2 text-[10px] text-slate-400 font-bold">
                          <span>👥 اللاعبين: 3 لاعبين</span>
                          <span className="text-amber-500">🏆 الهدف: 5 نقاط بالفوز</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 w-full md:w-auto">
                      <button 
                        onClick={() => {
                          setIsHost(true);
                          setPlayerRole('hider');
                          handleStartLobby('simulator');
                        }}
                        className="flex-1 md:flex-initial bg-slate-900 border border-purple-500/20 hover:bg-slate-850 text-purple-400 px-4 py-2.5 rounded-xl text-xs font-black"
                      >
                        تجربة الديمو (3 شاشات) 🖥️
                      </button>
                      
                      <button 
                        onClick={() => {
                          const name = prompt("أدخل اسمك الكريم للدخول كلعب حقيقي:");
                          if (name) {
                            setPlayerName(name);
                            setIsHost(true);
                            setPlayerRole('hider');
                            handleStartLobby('online');
                          }
                        }}
                        className="flex-1 md:flex-initial btn-neon-purple px-5 py-2.5 text-xs font-black shadow-md shadow-purple-500/10"
                      >
                        إنشاء غرفة P2P 📱
                      </button>
                    </div>
                  </div>

                  {/* Game 2: Reflex Strike Click Speed Game */}
                  <div className="glass-card p-5 border border-cyan-500/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:scale-[1.01] transition-all duration-300 card-neon-cyan">
                    <div className="flex gap-4 items-start">
                      <div className="w-16 h-16 bg-cyan-950/40 border border-cyan-500/30 rounded-2xl flex items-center justify-center text-3xl">
                        ⚡
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-black text-white">تحدي ردة الفعل: ضربة النقر (Reflex Strike)</h3>
                          <span className="text-[9px] bg-cyan-950 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded-full font-black uppercase">نشط 🟢</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 max-w-md leading-relaxed">
                          تسابق مع صديقك بالضغط على الزر النيون المتحرك على الشاشة بأقصى سرعة ممكنة. الأسرع بجمع 15 نقرة يفوز بالتحدي فوراً!
                        </p>
                        <div className="flex gap-4 mt-2 text-[10px] text-slate-400 font-bold">
                          <span>👥 اللاعبين: لاعبان اثنان</span>
                          <span className="text-amber-500">🏆 الأسرع للفوز بـ 15 نقطة</span>
                        </div>
                      </div>
                    </div>

                    <button 
                      onClick={() => {
                        playSound('click');
                        setPlayMode('reflex');
                        startReflexGame();
                      }}
                      className="w-full md:w-auto btn-neon-cyan px-5 py-2.5 text-xs font-black"
                    >
                      دخول التحدي 🏁
                    </button>
                  </div>

                </div>

                {/* Right Side: Room Chat & Voice Channels Widget (Discord style) */}
                <div className="flex flex-col gap-6">
                  
                  {/* Active Voice Channel placeholder */}
                  <div className="glass-card p-5 border border-slate-800">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="text-xs font-black text-purple-400 uppercase tracking-widest flex items-center gap-1.5">
                        <Volume2 size={14} />
                        القنوات الصوتية المشتركة
                      </h3>
                      {/* sound wave animation */}
                      {!isMuted && (
                        <div className="voice-wave">
                          <div className="voice-wave-bar" />
                          <div className="voice-wave-bar" />
                          <div className="voice-wave-bar" />
                          <div className="voice-wave-bar" />
                        </div>
                      )}
                    </div>
                    
                    <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-900 mb-4 flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                        <span className="font-bold text-slate-200">صوتية: لوبي الأصدقاء 🔊</span>
                      </div>
                      <div className="flex gap-1">
                        <button 
                          onClick={() => { playSound('click'); setIsMuted(!isMuted); }}
                          className={`p-1.5 rounded-lg border ${isMuted ? 'bg-red-950/40 border-red-500/30 text-red-400' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
                          title={isMuted ? 'تفعيل الصوت' : 'كتم الميكروفون'}
                        >
                          {isMuted ? <MicOff size={12} /> : <Mic size={12} />}
                        </button>
                      </div>
                    </div>

                    {/* Participants List */}
                    <div className="flex flex-col gap-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center font-bold">أ</div>
                          <span className="font-bold text-slate-200">أنت (حمد)</span>
                        </div>
                        <span className="text-[9px] text-slate-500 font-bold">متحدث</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-cyan-600 flex items-center justify-center font-bold">ف</div>
                          <span className="font-bold text-slate-200">فيصل</span>
                        </div>
                        <span className="text-[9px] text-slate-500 font-bold">متحدث</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-yellow-600 flex items-center justify-center font-bold">خ</div>
                          <span className="font-bold text-slate-200">خالد</span>
                        </div>
                        <span className="text-[9px] text-slate-500 font-bold">متحدث</span>
                      </div>
                    </div>
                  </div>

                  {/* Room Chat Widget */}
                  <div className="glass-card p-4 border border-slate-800 flex flex-col justify-between h-[250px]">
                    <div className="flex justify-between items-center border-b border-slate-900 pb-2 mb-2">
                      <span className="text-xs font-black text-slate-200">دردشة الغرفة العامة 💬</span>
                      <span className="text-[9px] bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-bold">3 متصلين</span>
                    </div>

                    {/* Chat Messages List */}
                    <div className="flex-1 overflow-y-auto flex flex-col gap-2.5 pr-1 mb-2">
                      {roomChat.map((msg, idx) => (
                        <div key={idx} className="text-xs bg-slate-950/40 p-2 rounded-xl border border-slate-900">
                          <div className="flex justify-between items-center mb-0.5">
                            <span className={`font-black ${msg.sender === 'أنت' ? 'text-amber-400' : 'text-cyan-400'}`}>{msg.sender}</span>
                            <span className="text-[9px] text-slate-500 font-mono">{msg.time}</span>
                          </div>
                          <p className="text-slate-300 leading-relaxed">{msg.text}</p>
                        </div>
                      ))}
                    </div>

                    {/* Message input */}
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="اكتب رسالة للغرفة..."
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && sendRoomMessage()}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                      />
                      <button 
                        onClick={sendRoomMessage}
                        className="bg-purple-600 hover:bg-purple-500 p-2 rounded-xl text-white"
                      >
                        <Send size={12} />
                      </button>
                    </div>
                  </div>

                </div>

              </div>

            </div>
          )}

          {/* TAB 3: SOCIAL HUB & CHAT */}
          {activeTab === 'social' && !playMode && (
            <div className="flex flex-col gap-6">
              
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <Users size={24} className="text-purple-400" />
                مركز الأصدقاء والملفات الشخصية (Social Hub)
              </h2>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left Side: Friends list and statuses */}
                <div className="glass-card p-5 border border-slate-800 flex flex-col gap-4">
                  <div className="flex justify-between items-center border-b border-slate-900 pb-3">
                    <span className="text-xs font-black text-slate-200">الأصدقاء المقربون (3 متصلين)</span>
                    <button 
                      onClick={() => {
                        playSound('click');
                        const fName = prompt("أدخل اسم الصديق لإضافته:");
                        if(fName) alert("تم إرسال طلب الصداقة لـ " + fName);
                      }}
                      className="bg-slate-900 border border-slate-800 text-cyan-400 hover:bg-slate-850 px-3 py-1 rounded-xl text-[10px] font-black flex items-center gap-1"
                    >
                      <UserPlus size={10} /> إضافة صديق
                    </button>
                  </div>

                  {/* Friends List Status */}
                  <div className="flex flex-col gap-3">
                    
                    <div 
                      onClick={() => { playSound('click'); setActivePrivateChat('فيصل'); }}
                      className={`flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer ${
                        activePrivateChat === 'فيصل' ? 'bg-purple-950/20 border-purple-500/30' : 'bg-slate-950/60 border-slate-900'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-cyan-600 flex items-center justify-center font-bold text-sm border-2 border-cyan-400 avatar-glow-online">ف</div>
                      <div className="flex-1 text-right">
                        <span className="text-xs font-black text-slate-200 block">فيصل الرويس</span>
                        <span className="text-[10px] text-cyan-400 font-extrabold">متصل حالياً 🟢</span>
                      </div>
                    </div>

                    <div 
                      onClick={() => { playSound('click'); setActivePrivateChat('خالد'); }}
                      className={`flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer ${
                        activePrivateChat === 'خالد' ? 'bg-purple-950/20 border-purple-500/30' : 'bg-slate-950/60 border-slate-900'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-yellow-600 flex items-center justify-center font-bold text-sm border-2 border-yellow-400 avatar-glow-playing">خ</div>
                      <div className="flex-1 text-right">
                        <span className="text-xs font-black text-slate-200 block">خالد الحربي</span>
                        <span className="text-[10px] text-purple-400 font-extrabold">يلعب: Reflex Strike 🎮</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-950/30 border border-slate-900 opacity-60">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-sm border border-slate-700 avatar-glow-offline">ن</div>
                      <div className="flex-1 text-right">
                        <span className="text-xs font-black text-slate-300 block">نواف السبيعي</span>
                        <span className="text-[10px] text-slate-500 font-bold">غير متصل (منذ ٣ ساعات) 💤</span>
                      </div>
                    </div>

                  </div>
                </div>

                {/* Right Side: Private messages (Chat box) */}
                <div className="lg:col-span-2 glass-card p-5 border border-slate-800 flex flex-col justify-between min-h-[400px]">
                  
                  {/* Chat Header */}
                  <div className="flex justify-between items-center border-b border-slate-900 pb-3 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center font-bold text-xs border border-slate-800">
                        {activePrivateChat.charAt(0)}
                      </div>
                      <div>
                        <span className="text-xs font-black text-white block">محادثة: {activePrivateChat}</span>
                        <span className="text-[9px] text-emerald-400 font-bold">تواصل مباشر مشفر</span>
                      </div>
                    </div>
                  </div>

                  {/* Private chat area */}
                  <div className="flex-1 overflow-y-auto flex flex-col gap-3 mb-4 pr-1">
                    {privateChats[activePrivateChat]?.map((msg, idx) => (
                      <div 
                        key={idx} 
                        className={`max-w-[80%] p-3 rounded-2xl text-xs flex flex-col gap-1 ${
                          msg.sender === 'أنت' 
                            ? 'bg-purple-600 text-white mr-auto rounded-tl-none text-left' 
                            : 'bg-slate-950 border border-slate-850 text-slate-100 ml-auto rounded-tr-none text-right'
                        }`}
                      >
                        <span className="font-extrabold text-[9px] opacity-75">{msg.sender}</span>
                        <p className="leading-relaxed">{msg.text}</p>
                        <span className="text-[8px] opacity-50 text-left font-mono mt-0.5">{msg.time}</span>
                      </div>
                    ))}
                  </div>

                  {/* Message input */}
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder={`أرسل رسالة لـ ${activePrivateChat}...`}
                      value={privateInput}
                      onChange={(e) => setPrivateInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendPrivateMessage()}
                      className="flex-1 bg-slate-950 border border-slate-850 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    />
                    <button 
                      onClick={sendPrivateMessage}
                      className="bg-purple-600 hover:bg-purple-500 p-3.5 rounded-xl text-white"
                    >
                      <Send size={14} />
                    </button>
                  </div>

                </div>

              </div>

            </div>
          )}

          {/* TAB 4: GALLERY SCREENSHOT CAROUSEL */}
          {activeTab === 'gallery' && !playMode && (
            <div className="flex flex-col gap-6">
              
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-black text-white flex items-center gap-2">
                  <ImageIcon size={24} className="text-cyan-400" />
                  معرض لقطات الألعاب والذكريات المشتركة
                </h2>
                
                {/* Upload screenshot */}
                <button 
                  onClick={() => {
                    playSound('click');
                    const title = prompt("أدخل عنواناً للقطة الجديدة:");
                    if (title) {
                      const newImg = { 
                        id: Date.now(), 
                        title: title, 
                        creator: 'أنت', 
                        likes: 1, 
                        url: 'sim-new' 
                      };
                      setGalleryImages(prev => [newImg, ...prev]);
                      gainXP(40);
                    }
                  }}
                  className="btn-neon-cyan px-4 py-2.5 text-xs font-black flex items-center gap-1 shadow-md"
                >
                  <Camera size={14} /> رفع لقطة شاشة 📸
                </button>
              </div>

              {/* GALLERY SCREENSHOTS CAROUSEL GRID */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {galleryImages.map(img => (
                  <div key={img.id} className="glass-card overflow-hidden border border-slate-800 hover:scale-[1.03] transition-all duration-300 relative group">
                    
                    {/* Simulated image canvas rendering */}
                    <div className="w-full aspect-video bg-slate-950 flex flex-col items-center justify-center border-b border-slate-900 relative">
                      <div className="absolute top-2.5 right-2.5 bg-slate-900/80 border border-slate-800 text-slate-300 text-[9px] px-2 py-0.5 rounded font-black">
                        بواسطة: {img.creator}
                      </div>

                      {img.url === 'sim-coffey' && (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-purple-950/20 text-center p-4">
                          <span className="text-4xl mb-1">☕</span>
                          <span className="text-xs font-black text-amber-500">تم التقاط: كوب القهوة ذو المقبض</span>
                          <span className="text-[10px] text-slate-500 mt-0.5">زمن البحث: ٣٢ ثانية</span>
                        </div>
                      )}

                      {img.url === 'sim-key' && (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-cyan-950/20 text-center p-4">
                          <span className="text-4xl mb-1">🔑</span>
                          <span className="text-xs font-black text-cyan-400">تم التقاط: ميدالية المفتاح الذهبي</span>
                          <span className="text-[10px] text-slate-500 mt-0.5">زمن البحث: ٤٥ ثانية</span>
                        </div>
                      )}

                      {img.url === 'sim-shoe' && (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-center p-4">
                          <span className="text-4xl mb-1">👟</span>
                          <span className="text-xs font-black text-purple-400">تم التقاط: الحذاء الرياضي الحقيقي</span>
                          <span className="text-[10px] text-slate-500 mt-0.5">زمن البحث: ١٥ ثانية (سرعة قياسية!)</span>
                        </div>
                      )}

                      {img.url === 'sim-new' && (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-emerald-950/20 text-center p-4">
                          <span className="text-4xl mb-1">🎮</span>
                          <span className="text-xs font-black text-emerald-400">تم التقاط التحدي الجديد بنجاح</span>
                          <span className="text-[10px] text-slate-400 mt-0.5">تم الرفع بواسطة معرض الأصدقاء</span>
                        </div>
                      )}

                      {/* Fullscreen icon hover overlay */}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-3">
                        <button 
                          onClick={() => { playSound('click'); setFullscreenPreview(img); }}
                          className="bg-white text-slate-900 p-2.5 rounded-full hover:scale-115 transition-all"
                          title="تكبير ومعاينة"
                        >
                          <Maximize2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="p-4 flex justify-between items-center">
                      <span className="text-xs font-black text-slate-100">{img.title}</span>
                      <button 
                        onClick={() => handleLikeGallery(img.id)}
                        className="bg-slate-900 border border-slate-800 text-slate-300 hover:text-red-400 px-3 py-1.5 rounded-xl text-[10px] font-black flex items-center gap-1"
                      >
                        <Heart size={12} className="text-red-500 fill-red-500 animate-pulse" />
                        {img.likes} إعجاب
                      </button>
                    </div>

                  </div>
                ))}
              </div>

            </div>
          )}

          {/* TAB 5: ACHIEVEMENTS & LEVELS PROGRESS */}
          {activeTab === 'achievements' && !playMode && (
            <div className="flex flex-col gap-6">
              
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <Award size={24} className="text-amber-500" />
                سجل شارات المتصدرين والإنجازات (Achievements)
              </h2>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Level Up progress column */}
                <div className="glass-card p-6 border border-slate-800 text-center flex flex-col items-center justify-center">
                  <div className="w-24 h-24 rounded-full bg-slate-950 border-4 border-amber-500 flex items-center justify-center font-extrabold text-2xl shadow-lg shadow-amber-500/20 mb-4 animate-pulse">
                    🏆 {level}
                  </div>
                  <h3 className="text-sm font-black text-slate-200 mb-1">المستوى الحالي {level}</h3>
                  <p className="text-[10px] text-slate-500 mb-4">اجمع الـ XP عن طريق الفوز بالألعاب لإشعال الألعاب النارية وفتح رتب جديدة!</p>
                  
                  {/* XP circle stats */}
                  <div className="w-full text-right bg-slate-950/60 p-4 rounded-2xl border border-slate-900 text-xs flex flex-col gap-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold">الـ XP المتبقي:</span>
                      <span className="text-amber-400 font-black">{500 - xp} XP</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold">مجموع نقاط الـ XP:</span>
                      <span className="text-cyan-400 font-black">{level * 500 + xp} XP</span>
                    </div>
                  </div>
                </div>

                {/* Achievements List columns */}
                <div className="lg:col-span-2 glass-card p-5 border border-slate-800">
                  <h3 className="text-sm font-black text-slate-200 mb-4 flex items-center gap-1.5">
                    <Trophy size={16} className="text-amber-400" />
                    الشارات والإنجازات المفتوحة (3 شارات مفتوحة)
                  </h3>

                  <div className="flex flex-col gap-3">
                    
                    <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-900 flex gap-3 items-center text-xs">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-xl">
                        🏅
                      </div>
                      <div className="flex-1">
                        <span className="font-black text-white block">صائد اللقطة الأولى (First Shot)</span>
                        <p className="text-[10px] text-slate-500 mt-0.5">تم الفتح بعد التقاط وتأكيد أول صورة صحيحة في اللعبة.</p>
                      </div>
                      <span className="text-[9px] bg-slate-900 px-2 py-0.5 rounded text-emerald-400 font-bold">تم الإنجاز ✅</span>
                    </div>

                    <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-900 flex gap-3 items-center text-xs">
                      <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-xl">
                        🎭
                      </div>
                      <div className="flex-1">
                        <span className="font-black text-white block">المضلل العبقري (Decoy Expert)</span>
                        <p className="text-[10px] text-slate-500 mt-0.5">تم الفتح بعد إطلاق تلميح كاذب بنجاح وتشتيت الباحثين.</p>
                      </div>
                      <span className="text-[9px] bg-slate-900 px-2 py-0.5 rounded text-emerald-400 font-bold">تم الإنجاز ✅</span>
                    </div>

                    <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-900 flex gap-3 items-center text-xs">
                      <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-xl">
                        ⚡
                      </div>
                      <div className="flex-1">
                        <span className="font-black text-white block">مسرّع الزمن (Speed clicker)</span>
                        <p className="text-[10px] text-slate-500 mt-0.5">تم الفتح بعد هزيمة الباحث الثاني في لعبة سرعة النقر.</p>
                      </div>
                      <span className="text-[9px] bg-slate-900 px-2 py-0.5 rounded text-emerald-400 font-bold">تم الإنجاز ✅</span>
                    </div>

                    <div className="bg-slate-950/30 p-3 rounded-2xl border border-slate-900 flex gap-3 items-center text-xs opacity-50">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xl">
                        👑
                      </div>
                      <div className="flex-1">
                        <span className="font-black text-slate-300 block">ملك صائد الصور (Treasure King)</span>
                        <p className="text-[10px] text-slate-600 mt-0.5">قم بجمع ٥ نقاط في لعبة الكاميرا ثلاث مرات متتالية.</p>
                      </div>
                      <span className="text-[9px] bg-slate-900 px-2 py-0.5 rounded text-slate-600 font-bold">مغلق 🔒</span>
                    </div>

                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ACTIVE MULTIPLAYER PLAY VIEW: LAQTA & NOQTA */}
          {playMode && playMode !== 'reflex' && (
            <div className="flex-1 flex flex-col justify-between">
              
              {/* BACK BUTTON TO EXIT PLAY MODE */}
              <div className="flex justify-between items-center mb-3">
                <button 
                  onClick={exitToMain}
                  className="bg-slate-900 hover:bg-slate-850 border border-slate-850 text-slate-300 px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1 shadow"
                >
                  <ArrowLeft size={14} /> خروج للرئيسية
                </button>
                <span className="text-xs bg-purple-950 text-purple-300 border border-purple-500/20 px-3 py-1 rounded-full font-black">
                  لعبة لقطة ونقطة 📸
                </span>
              </div>

              {playMode === 'simulator' ? (
                // Simulator split viewport setup
                <div className="flex-1 flex flex-col justify-between">
                  <LeaderboardPanel />
                  
                  {gameState.status === 'lobby' ? (
                    <div className="glass-card p-6 border border-slate-800 text-center max-w-xl mx-auto my-auto py-10 shadow-2xl">
                      <Users size={44} className="text-amber-500 mb-3 mx-auto animate-bounce" />
                      <h2 className="text-2xl font-black text-white mb-2">لوبي ألعاب الأصدقاء الافتراضي جاهز!</h2>
                      <p className="text-xs text-slate-400 leading-relaxed mb-6 max-w-sm mx-auto">
                        هذا هو محاكاة ديسكورد اللاسلكية! اكتب بالهاتف الأيسر كـ مُخبئ، وجرب إطلاق الفخاخ والتصوير في الهاتفين الآخرين باليمين.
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
                </div>
              ) : (
                // Real Multi-Device online page layout
                <div className="flex-1 flex flex-col justify-between">
                  <LeaderboardPanel minimal={true} />
                  
                  {gameState.status === 'lobby' && (
                    <div className="glass-card p-6 border border-slate-800 text-center max-w-xl mx-auto my-auto">
                      {isHost ? (
                        <div>
                          <h2 className="text-lg font-black text-white mb-2">غرفتك المشتركة جاهزة! 🚪</h2>
                          <p className="text-xs text-slate-400 mb-4">شارك هذا الرمز مع الباحثين الآخرين بجوالاتهم للربط الفوري:</p>
                          
                          <div className="bg-slate-950 p-4 rounded-2xl border border-purple-500/10 max-w-sm mx-auto mb-4">
                            <div className="flex justify-between items-center gap-2 mb-2 bg-slate-900 p-2.5 rounded-xl border border-slate-850">
                              <span className="text-[10px] text-slate-400 font-extrabold">رمز الغرفة:</span>
                              <span className="text-sm font-black text-amber-400 font-mono tracking-widest">{roomCode}</span>
                              <button 
                                onClick={() => {
                                  navigator.clipboard.writeText(roomCode);
                                  alert("تم نسخ رمز الغرفة!");
                                }}
                                className="bg-slate-800 hover:bg-slate-755 text-slate-300 p-1.5 rounded-lg"
                              >
                                <Copy size={14} />
                              </button>
                            </div>
                          </div>

                          {/* list players */}
                          <div className="bg-slate-950/60 p-4 rounded-2xl text-right mb-6 border border-slate-900">
                            <span className="text-xs text-purple-400 font-black block mb-2">اللاعبين المتصلين حالياً:</span>
                            <div className="flex flex-col gap-2">
                              <div className="flex items-center gap-2 bg-purple-950/20 px-3 py-2 rounded-xl text-xs border border-purple-500/20">
                                <span>🎭</span>
                                <span className="font-black text-slate-100">{playerName} (أنت)</span>
                              </div>
                              {connectedPlayers.map((player, idx) => (
                                <div key={idx} className="flex items-center gap-2 bg-slate-900 px-3 py-2 rounded-xl text-xs border border-slate-850">
                                  <span>🔍</span>
                                  <span className="font-black text-slate-200">{player.name}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <button 
                            disabled={connectedPlayers.length < 2}
                            onClick={startGame}
                            className={`w-full py-3.5 rounded-2xl font-black text-xs ${
                              connectedPlayers.length >= 2 ? 'glow-btn-primary' : 'bg-slate-900 text-slate-600 border border-slate-850 cursor-not-allowed'
                            }`}
                          >
                            {connectedPlayers.length >= 2 ? 'ابدأ اللعب الآن! 🏁' : 'بانتظار انضمام لاعبين اثنين لبدء التحدي'}
                          </button>
                        </div>
                      ) : (
                        <div>
                          <Users size={36} className="text-cyan-400 mb-2 mx-auto animate-bounce" />
                          <h3 className="text-base font-extrabold text-white mb-2">تم الربط والربط بنجاح!</h3>
                          <p className="text-xs text-slate-400 max-w-xs mx-auto">
                            أنت مسجل حالياً كباحث في غرفة المُخبئ. بمجرد قيام المضيف ببدء اللعب ستتلقى التحديات هنا تلقائياً!
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {gameState.status !== 'lobby' && gameState.status !== 'game_over' && (
                    <div className="flex-grow flex flex-col justify-between mt-2">
                      {playerRole === 'hider' && <HiderPanel isSim={false} />}
                      {playerRole === 'seeker1' && <SeekerPanel seekerRole="seeker1" />}
                      {playerRole === 'seeker2' && <SeekerPanel seekerRole="seeker2" />}
                    </div>
                  )}

                  {gameState.status === 'game_over' && (
                    <div className="glass-card p-8 border border-amber-500/20 text-center my-auto shadow-2xl">
                      <Crown size={56} className="text-amber-400 mb-3 mx-auto animate-bounce" />
                      <h2 className="text-2xl font-black text-white mb-1">توج البطل الفائز! 👑</h2>
                      <div className="bg-slate-950 p-4 rounded-2xl border border-slate-900 my-4 max-w-xs mx-auto">
                        <span className="text-xl font-black text-amber-400">🌟 {gameState.winner} 🌟</span>
                      </div>
                      {isHost ? (
                        <button 
                          onClick={resetGame}
                          className="glow-btn-primary px-8 py-3 rounded-2xl text-xs font-black shadow-lg"
                        >
                          لعب مرة أخرى 🔄
                        </button>
                      ) : (
                        <p className="text-xs text-slate-400 font-bold">بانتظار قيام المُخبئ بإعادة اللعب...</p>
                      )}
                    </div>
                  )}
                </div>
              )}

            </div>
          )}

          {/* ACTIVE GAME: REFLEX STRIKE CLICK SPEED */}
          {playMode === 'reflex' && (
            <div className="flex-grow flex flex-col justify-between">
              
              <div className="flex justify-between items-center mb-3">
                <button 
                  onClick={exitToMain}
                  className="bg-slate-900 border border-slate-800 text-slate-300 px-4 py-2 rounded-xl text-xs font-black"
                >
                  <ArrowLeft size={14} /> خروج للرئيسية
                </button>
                <span className="text-xs bg-cyan-950 text-cyan-300 border border-cyan-500/20 px-3 py-1 rounded-full font-black">
                  تحدي ضربة النقر السريعة ⚡
                </span>
              </div>

              <div className="glass-card p-6 border border-cyan-500/20 flex-grow flex flex-col items-center justify-between min-h-[400px] relative">
                
                {/* Score panel */}
                <div className="flex justify-between w-full max-w-md bg-slate-950 p-4 rounded-2xl border border-slate-900 text-center mb-4 z-10">
                  <div className="text-cyan-400">
                    <span className="text-[10px] font-extrabold block">الباحث 1 🔍</span>
                    <span className="text-2xl font-black">{reflexGame.p1Score}</span>
                  </div>
                  
                  <div className="flex items-center text-slate-500 text-xs font-black">
                    VS
                  </div>

                  <div className="text-yellow-400">
                    <span className="text-[10px] font-extrabold block">الباحث 2 🔍</span>
                    <span className="text-2xl font-black">{reflexGame.p2Score}</span>
                  </div>
                </div>

                {/* Game HUD viewport */}
                <div className="flex-1 w-full bg-slate-950/80 rounded-2xl border border-slate-900 relative overflow-hidden min-h-[300px]">
                  
                  {reflexGame.status === 'counting' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-20">
                      <div className="text-center animate-bounce">
                        <span className="text-[10px] text-cyan-400 font-extrabold block">يبدأ التحدي بعد:</span>
                        <span className="text-6xl font-black text-white">{reflexGame.countdown}</span>
                      </div>
                    </div>
                  )}

                  {reflexGame.status === 'active' && (
                    // The Reflex Target Button
                    <button
                      onClick={() => handleReflexClick(Math.random() > 0.5 ? 'seeker1' : 'seeker2')}
                      className="absolute btn-neon-cyan px-6 py-4 text-xs font-black shadow-lg shadow-cyan-400/40 rounded-2xl transition-all duration-100 active:scale-95 z-20 animate-pulse"
                      style={{ 
                        top: reflexGame.buttonPos.top, 
                        left: reflexGame.buttonPos.left,
                        transform: 'translate(-50%, -50%)'
                      }}
                    >
                      اضغطني بسرعة! ⚡
                    </button>
                  )}

                  {reflexGame.status === 'finished' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20 text-center p-6">
                      <div>
                        <Crown size={48} className="text-amber-400 mb-2 mx-auto animate-bounce" />
                        <h3 className="text-2xl font-black text-white mb-2">توج بطل السرعة!</h3>
                        <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl mb-4 text-xs font-bold text-cyan-300">
                          الفائز بالسرعة القصوى: {reflexGame.winner}
                        </div>
                        <button 
                          onClick={startReflexGame}
                          className="glow-btn-primary px-8 py-2.5 rounded-xl text-xs font-black"
                        >
                          لعب مرة أخرى 🔄
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Aesthetic laser grid in reflex strike */}
                  <div className="absolute inset-0 border border-dashed border-cyan-500/5 pointer-events-none" />
                </div>

                <div className="text-center text-[10px] text-slate-500 leading-relaxed mt-4">
                  💡 تظهر الأزرار عشوائياً. يمثل هذا التحدي محاكاة لسرعة النقر والمزامنة اللاسلكية اللحظية بين الباحثين.
                </div>

              </div>

            </div>
          )}

        </div>

      </div>

      {/* FULLSCREEN GALLERY LIGHTBOX PREVIEW */}
      {fullscreenPreview && (
        <div 
          className="fixed inset-0 bg-black/95 z-55 flex items-center justify-center p-6"
          onClick={() => setFullscreenPreview(null)}
        >
          <div className="relative max-w-3xl w-full bg-[#05060B] border border-slate-800 rounded-3xl p-4 flex flex-col gap-4" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => setFullscreenPreview(null)}
              className="absolute top-4 left-4 bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white p-2 rounded-full z-10"
            >
              <X size={18} />
            </button>

            <div className="w-full aspect-video bg-slate-950 rounded-2xl flex items-center justify-center border border-slate-900 overflow-hidden relative">
              {fullscreenPreview.url === 'sim-coffey' && <span className="text-8xl">☕</span>}
              {fullscreenPreview.url === 'sim-key' && <span className="text-8xl">🔑</span>}
              {fullscreenPreview.url === 'sim-shoe' && <span className="text-8xl">👟</span>}
              {fullscreenPreview.url === 'sim-new' && <span className="text-8xl">🎮</span>}
              <div className="absolute bottom-4 right-4 bg-slate-950/80 border border-slate-800 text-slate-300 text-xs px-3 py-1 rounded-full font-black">
                بواسطة: {fullscreenPreview.creator}
              </div>
            </div>

            <div className="flex justify-between items-center px-2">
              <div>
                <h3 className="text-base font-extrabold text-white">{fullscreenPreview.title}</h3>
                <p className="text-[10px] text-slate-500">تم التقاطها وتأكيدها بواسطة محاكي اللقطات</p>
              </div>
              
              <button 
                onClick={() => { handleLikeGallery(fullscreenPreview.id); setFullscreenPreview(prev => ({ ...prev, likes: prev.likes + 1 })); }}
                className="bg-slate-900 border border-slate-800 text-slate-300 hover:text-red-400 px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
              >
                <Heart size={14} className="text-red-500 fill-red-500" />
                {fullscreenPreview.likes} إعجاب
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
