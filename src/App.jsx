import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, Crown, Zap, AlertTriangle, Check, X, Users, QrCode, 
  Wifi, WifiOff, Copy, RotateCcw, Gamepad2, Sparkles, HelpCircle, 
  User, Send, RefreshCw, Layers, ShieldCheck, Eye, EyeOff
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
  // --- Game Settings & Core State ---
  const [playMode, setPlayMode] = useState(null); // 'online' (multi-device) or 'simulator' (three screens on one device)
  const [playerName, setPlayerName] = useState('');
  const [playerRole, setPlayerRole] = useState(null); // 'hider', 'seeker1', 'seeker2'
  const [roomCode, setRoomCode] = useState('');
  const [joinedRoomCode, setJoinedRoomCode] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [connectedPlayers, setConnectedPlayers] = useState([]); // List of connected peers
  
  // PeerJS refs & state
  const [peerId, setPeerId] = useState('');
  const [peerError, setPeerError] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected'); // 'disconnected', 'connecting', 'connected'
  const peerRef = useRef(null);
  const connectionsRef = useRef({}); // Store active DataConnections

  // --- Real-time Game Sync State (For both Multi-Device and Simulator) ---
  const [gameState, setGameState] = useState({
    status: 'lobby', // 'lobby', 'setup_challenge', 'searching', 'reviewing', 'game_over'
    currentGameType: 'classic', // 'classic', 'speed', 'emoji', 'mimic'
    hiderName: '',
    seeker1Name: '',
    seeker2Name: '',
    seeker1Points: 0,
    seeker2Points: 0,
    currentTarget: '',
    realHint: '',
    fakeHints: [], // Array of fake clues
    revealedHints: [], // Hints currently shown to seekers
    activeDecoy: null, // If a fake hint trap is currently triggered on seeker screen
    seeker1Photo: null, // Submitted base64 photo
    seeker2Photo: null,
    seeker1Submitted: false,
    seeker2Submitted: false,
    winner: '', // Overall game winner
    roundWinner: '', // Winner of the current round
  });

  // --- Simulator Mode Special State (Stores state for all 3 panels locally) ---
  // In simulator mode, we render 3 separate phone screens inside a grid.
  // We manage their UI views and actions via a centralized local state.
  const [simActiveTab, setSimActiveTab] = useState('hider'); // Which screen to highlight on mobile simulator

  // --- UI Interactive State ---
  const [inputTarget, setInputTarget] = useState('');
  const [inputRealHint, setInputRealHint] = useState('');
  const [inputFakeClue1, setInputFakeClue1] = useState('');
  const [inputFakeClue2, setInputFakeClue2] = useState('');
  const [customPhotoInput, setCustomPhotoInput] = useState(null);
  
  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [takenPhoto, setTakenPhoto] = useState(null);

  // Sound/Alert vibration trigger
  const [triggerShake, setTriggerShake] = useState(false);
  const [triggerRedFlash, setTriggerRedFlash] = useState(false);

  // Trigger sound effect mock
  const playSound = (type) => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      if (type === 'decoy') {
        // High to low buzzer sound
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(300, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.5);
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.5);
      } else if (type === 'point') {
        // Level up ding
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
        oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.15); // E5
        oscillator.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.3); // G5
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.6);
      } else if (type === 'click') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.1);
      }
    } catch (e) {
      console.log("Audio not allowed yet or unsupported");
    }
  };

  // --- Initializing P2P (PeerJS) ---
  const initPeer = (customId = null) => {
    setConnectionStatus('connecting');
    setPeerError(null);

    // Generate random 4-digit code if customId is not provided
    const cleanId = customId || `laqta-${Math.floor(1000 + Math.random() * 9000)}`;
    
    // We initialize PeerJS with public cloud server
    const peer = new Peer(cleanId, {
      debug: 1
    });

    peer.on('open', (id) => {
      setPeerId(id);
      setRoomCode(id);
      setConnectionStatus('connected');
      console.log('Peer connected with ID:', id);
    });

    peer.on('error', (err) => {
      console.error('PeerJS error:', err);
      setPeerError(err.type || err.message);
      setConnectionStatus('disconnected');
    });

    peer.on('connection', (conn) => {
      // Host receives client connection
      console.log('Incoming connection from:', conn.peer);
      
      conn.on('open', () => {
        connectionsRef.current[conn.peer] = conn;
        
        // Listen for data
        conn.on('data', (data) => {
          handleIncomingData(data, conn.peer);
        });

        // Add player to room list
        setConnectedPlayers(prev => {
          const list = [...prev];
          if (!list.find(p => p.peerId === conn.peer)) {
            list.push({ peerId: conn.peer, name: 'جاري الاتصال...', role: null });
          }
          return list;
        });

        // Send current game state
        conn.send({ type: 'SYNC_STATE', state: gameState });
      });

      conn.on('close', () => {
        console.log('Connection closed:', conn.peer);
        delete connectionsRef.current[conn.peer];
        setConnectedPlayers(prev => prev.filter(p => p.peerId !== conn.peer));
      });
    });

    peerRef.current = peer;
  };

  // --- Joining P2P Room ---
  const joinRoom = (targetCode) => {
    if (!targetCode) return;
    setConnectionStatus('connecting');
    setPeerError(null);

    const clientPeerId = `laqta-seeker-${Math.floor(1000 + Math.random() * 9000)}`;
    const peer = new Peer(clientPeerId, { debug: 1 });

    peer.on('open', (id) => {
      setPeerId(id);
      console.log('Client Peer initialized:', id);

      // Connect to the host
      const conn = peer.connect(targetCode);
      
      conn.on('open', () => {
        connectionsRef.current[targetCode] = conn;
        setConnectionStatus('connected');
        console.log('Connected to host:', targetCode);

        // Identify ourselves
        conn.send({ 
          type: 'IDENTIFY', 
          name: playerName || 'لاعب غامض', 
          preferredRole: playerRole // 'seeker1' or 'seeker2'
        });
      });

      conn.on('data', (data) => {
        handleIncomingData(data, targetCode);
      });

      conn.on('close', () => {
        console.log('Connection to host closed');
        setConnectionStatus('disconnected');
        alert('انقطع الاتصال بالغرفة!');
        setPlayMode(null);
      });
    });

    peer.on('error', (err) => {
      console.error('Client PeerJS error:', err);
      setPeerError(err.type || err.message);
      setConnectionStatus('disconnected');
    });

    peerRef.current = peer;
  };

  // --- Broadcast State to all peers (Only host calls this) ---
  const broadcastState = (newState) => {
    const updatedState = { ...gameState, ...newState };
    setGameState(updatedState);

    // Send to all connected clients
    Object.values(connectionsRef.current).forEach(conn => {
      if (conn.open) {
        conn.send({ type: 'SYNC_STATE', state: updatedState });
      }
    });
  };

  // --- Send message to host (Only client calls this) ---
  const sendToHost = (data) => {
    const hostConn = Object.values(connectionsRef.current)[0];
    if (hostConn && hostConn.open) {
      hostConn.send(data);
    }
  };

  // --- Handle Real-time Networking Data ---
  const handleIncomingData = (data, senderPeerId) => {
    console.log('Received message:', data.type, 'from:', senderPeerId);

    switch (data.type) {
      case 'SYNC_STATE':
        setGameState(data.state);
        break;
        
      case 'IDENTIFY':
        // Host side: Update connected players details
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
            // Check if role is taken, if so, reassign
            if (assignedRole === 'seeker1' && currentS1) assignedRole = 'seeker2';
            else if (assignedRole === 'seeker2' && currentS2) assignedRole = 'seeker1';
          }

          const newList = prev.map(p => {
            if (p.peerId === senderPeerId) {
              return { ...p, name: data.name, role: assignedRole };
            }
            return p;
          });

          // Sync player names to game state
          const hiderName = isHost ? (playerName || 'المُخبئ') : (newList.find(p => p.role === 'hider')?.name || '');
          const seeker1Obj = newList.find(p => p.role === 'seeker1');
          const seeker2Obj = newList.find(p => p.role === 'seeker2');

          // Broadcast state with new names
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
        // Host side: Seeker has submitted a photo
        if (data.seeker === 'seeker1') {
          broadcastState({
            seeker1Photo: data.photo,
            seeker1Submitted: true,
            status: 'reviewing' // Trigger review mode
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
        // Client side: Decoy trap activated!
        setTriggerShake(true);
        setTriggerRedFlash(true);
        playSound('decoy');
        setTimeout(() => {
          setTriggerShake(false);
        }, 800);
        setTimeout(() => {
          setTriggerRedFlash(false);
        }, 3000);
        break;

      default:
        break;
    }
  };

  // --- Clean up Peer connections on unmount ---
  useEffect(() => {
    return () => {
      if (peerRef.current) {
        peerRef.current.destroy();
      }
    };
  }, []);

  // --- Camera Access Logic ---
  const startCamera = async () => {
    playSound('click');
    setCameraActive(true);
    setTakenPhoto(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' }, // Rear camera by default
        audio: false 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("تعذر تشغيل الكاميرا الحقيقية. يمكنك استخدام الكاميرا الافتراضية الذكية للمحاكاة!");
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
      
      // Mirror if front camera, but environment facing is not mirrored
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const dataUrl = canvas.toDataURL('image/jpeg');
      setTakenPhoto(dataUrl);
      stopCamera();
      playSound('click');
    } else {
      // Fake camera fallback
      triggerSimulatedPhoto();
    }
  };

  // Generate a mock photo if camera is unavailable or for testing
  const triggerSimulatedPhoto = () => {
    // We draw a beautiful mock image using HTML5 Canvas representing the target
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');

    // Draw background
    ctx.fillStyle = '#06070E';
    ctx.fillRect(0, 0, 400, 300);

    // Draw colorful neon frame
    ctx.strokeStyle = '#00F5D4';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 380, 280);

    // Draw target indicator
    ctx.fillStyle = 'rgba(0, 245, 212, 0.15)';
    ctx.fillRect(20, 20, 360, 260);

    // Draw camera viewfinder grid
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(133, 20); ctx.lineTo(133, 280);
    ctx.moveTo(266, 20); ctx.lineTo(266, 280);
    ctx.moveTo(20, 100); ctx.lineTo(380, 100);
    ctx.moveTo(20, 200); ctx.lineTo(380, 200);
    ctx.stroke();

    // Draw target name in the middle
    ctx.fillStyle = '#FFB300';
    ctx.font = 'bold 24px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText("📸 لقطة تأكيد: " + (gameState.currentTarget || "الشيء المخفي"), 200, 130);
    
    ctx.fillStyle = '#00F5D4';
    ctx.font = '16px Cairo, sans-serif';
    ctx.fillText("تم التقاطها بنجاح!", 200, 170);

    ctx.fillStyle = '#F8F9FA';
    ctx.font = '12px Cairo, sans-serif';
    ctx.fillText("رقم المعرّف: " + Math.floor(100000 + Math.random() * 900000), 200, 210);

    const base64Photo = canvas.toDataURL('image/jpeg');
    setTakenPhoto(base64Photo);
    setCameraActive(false);
    playSound('click');
  };

  // --- Game Flow Actions (Core logic supporting local simulation + real WebRTC) ---

  const handleStartLobby = (mode) => {
    playSound('click');
    setPlayMode(mode);

    if (mode === 'simulator') {
      // In simulator, we pre-fill beautiful default names
      setGameState({
        status: 'lobby',
        currentGameType: 'classic',
        hiderName: 'حمد (المُخبئ)',
        seeker1Name: 'فيصل (الباحث 1)',
        seeker2Name: 'خالد (الباحث 2)',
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
      // Online multi-device mode
      if (isHost) {
        initPeer();
        setGameState(prev => ({
          ...prev,
          hiderName: playerName || 'حمد (المُخبئ)'
        }));
      } else {
        joinRoom(joinedRoomCode);
      }
    }
  };

  // Start the actual game from lobby
  const startGame = () => {
    playSound('click');
    if (playMode === 'simulator') {
      setGameState(prev => ({
        ...prev,
        status: 'setup_challenge',
        seeker1Points: 0,
        seeker2Points: 0,
        winner: ''
      }));
    } else {
      // Host starts game
      broadcastState({
        status: 'setup_challenge',
        seeker1Points: 0,
        seeker2Points: 0,
        winner: ''
      });
    }
  };

  // Change active game type
  const selectGameType = (type) => {
    playSound('click');
    if (playMode === 'simulator') {
      setGameState(prev => ({
        ...prev,
        currentGameType: type,
        // Reset inputs
        currentTarget: '',
        realHint: '',
        fakeHints: []
      }));
    } else {
      broadcastState({
        currentGameType: type,
        currentTarget: '',
        realHint: '',
        fakeHints: []
      });
    }

    // Reset temporary state fields
    setInputTarget('');
    setInputRealHint('');
    setInputFakeClue1('');
    setInputFakeClue2('');
  };

  // Auto fill randomly for testing or quick play
  const fillRandomChallenge = () => {
    playSound('click');
    if (gameState.currentGameType === 'emoji') {
      const item = EMOJI_TARGETS[Math.floor(Math.random() * EMOJI_TARGETS.length)];
      setInputTarget(item.emoji + " " + item.name);
      setInputRealHint(item.realHint);
      setInputFakeClue1(item.fakeHints[0] || 'تلميح كاذب تلقائي 1');
      setInputFakeClue2(item.fakeHints[1] || 'تلميح كاذب تلقائي 2');
    } else {
      const item = RANDOM_TARGETS[Math.floor(Math.random() * RANDOM_TARGETS.length)];
      setInputTarget(item.name);
      setInputRealHint(item.realHint);
      setInputFakeClue1(item.fakeHints[0]);
      setInputFakeClue2(item.fakeHints[1]);
    }
  };

  // Submit challenge (from Hider to Seekers)
  const submitChallenge = () => {
    if (!inputTarget || !inputRealHint) {
      alert("الرجاء كتابة الشيء المستهدف والتلميح الحقيقي أولاً!");
      return;
    }

    playSound('click');
    const fClues = [];
    if (inputFakeClue1) fClues.push(inputFakeClue1);
    if (inputFakeClue2) fClues.push(inputFakeClue2);

    // Initial revealed hints only contain the real hint
    // Fake hints can be triggered later by the Hider!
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
      setGameState(prev => ({
        ...prev,
        ...challengeState
      }));
    } else {
      broadcastState(challengeState);
    }
  };

  // Trigger Fake Hint / Decoy Trap
  const triggerFakeHint = (hintIndex) => {
    const fakeText = gameState.fakeHints[hintIndex];
    if (!fakeText) return;

    playSound('decoy');

    // Create a new list of revealed hints adding the fake hint
    const updatedRevealed = [
      ...gameState.revealedHints,
      { text: fakeText, isReal: false, id: `fake-${hintIndex}-${Date.now()}`, timestamp: Date.now() }
    ];

    if (playMode === 'simulator') {
      // Visual feedback in simulator
      setTriggerShake(true);
      setTriggerRedFlash(true);
      setTimeout(() => setTriggerShake(false), 800);
      setTimeout(() => setTriggerRedFlash(false), 3000);

      setGameState(prev => ({
        ...prev,
        revealedHints: updatedRevealed,
        activeDecoy: fakeText
      }));

      // Auto hide the active decoy notification after 3 seconds
      setTimeout(() => {
        setGameState(prev => ({ ...prev, activeDecoy: null }));
      }, 3000);
    } else {
      // Online mode: Host broadcasts new hints + triggers shake on client
      broadcastState({
        revealedHints: updatedRevealed,
        activeDecoy: fakeText
      });

      // Send trigger shake to clients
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

  // Submit Photo (From Seeker 1 or Seeker 2)
  const submitPhoto = (seekerRole, photoData) => {
    if (!photoData) {
      alert("الرجاء التقاط صورة للشيء أولاً!");
      return;
    }

    if (playMode === 'simulator') {
      const update = {};
      if (seekerRole === 'seeker1') {
        update.seeker1Photo = photoData;
        update.seeker1Submitted = true;
      } else {
        update.seeker2Photo = photoData;
        update.seeker2Submitted = true;
      }
      
      // Go to review screen immediately
      update.status = 'reviewing';
      setGameState(prev => ({
        ...prev,
        ...update
      }));
      playSound('point');
    } else {
      // Online mode: send to host
      sendToHost({
        type: 'SUBMIT_PHOTO',
        seeker: seekerRole,
        photo: photoData
      });
      
      // Locally show submitted pending
      if (seekerRole === 'seeker1') {
        setGameState(prev => ({ ...prev, seeker1Submitted: true, seeker1Photo: photoData }));
      } else {
        setGameState(prev => ({ ...prev, seeker2Submitted: true, seeker2Photo: photoData }));
      }
    }

    setTakenPhoto(null);
  };

  // Review & Approve / Reject photo (Called by Hider)
  const reviewResult = (seekerRole, approved) => {
    playSound('click');

    if (!approved) {
      // Photo rejected, search continues
      const rejectState = {};
      if (seekerRole === 'seeker1') {
        rejectState.seeker1Photo = null;
        rejectState.seeker1Submitted = false;
      } else {
        rejectState.seeker2Photo = null;
        rejectState.seeker2Submitted = false;
      }

      // If both were submitted and one gets rejected, stay in review if the other is there, or go back to searching
      const isS1Active = seekerRole === 'seeker1' ? false : gameState.seeker1Submitted;
      const isS2Active = seekerRole === 'seeker2' ? false : gameState.seeker2Submitted;
      
      if (!isS1Active && !isS2Active) {
        rejectState.status = 'searching';
      }

      if (playMode === 'simulator') {
        setGameState(prev => ({
          ...prev,
          ...rejectState
        }));
      } else {
        broadcastState(rejectState);
      }
      alert("تم رفض الصورة! يستمر البحث...");
      return;
    }

    // Photo approved! Award point!
    let s1Points = gameState.seeker1Points;
    let s2Points = gameState.seeker2Points;

    if (seekerRole === 'seeker1') {
      s1Points += 1;
    } else {
      s2Points += 1;
    }

    // Check if game over (First to reach 5 points)
    let winner = '';
    let status = 'setup_challenge'; // Go back to setting up a new challenge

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
      setGameState(prev => ({
        ...prev,
        ...scoreUpdate
      }));
    } else {
      broadcastState(scoreUpdate);
    }

    playSound('point');
    
    if (status === 'game_over') {
      triggerConfetti();
    } else {
      alert(`مبروك! حصل ${roundWinnerName} على نقطة! لنبدأ التحدي التالي.`);
    }
  };

  // Start new round / game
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
      setGameState(prev => ({
        ...prev,
        ...freshState
      }));
    } else {
      broadcastState(freshState);
    }
  };

  const triggerConfetti = () => {
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 }
    });
  };

  // Exit back to main screen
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

  // --- Sub-render Components & Panels ---

  // Renders the leaderboard in standard premium glass format
  const LeaderboardPanel = ({ minimal = false }) => {
    return (
      <div className={`glass-card p-4 mb-4 border-l-4 border-l-amber-500`}>
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-lg font-extrabold text-amber-500 flex items-center gap-2">
            <Crown size={20} className="animate-bounce" />
            لوحة الصدارة (الهدف: 5 نقاط)
          </h3>
          {!minimal && (
            <span className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded-full font-bold">
              تحدي: {gameState.currentGameType === 'classic' ? 'صيد الكنز' : 
                     gameState.currentGameType === 'speed' ? 'سرعة قصوى' : 
                     gameState.currentGameType === 'emoji' ? 'مطابقة الإيموجي' : 'تقليد الوضعية'}
            </span>
          )}
        </div>
        
        <div className="grid grid-cols-3 gap-2 text-center">
          {/* Hider Panel */}
          <div className="bg-slate-900/60 p-2 rounded-xl border border-purple-500/20">
            <span className="text-xs text-purple-400 block font-semibold">المُخبئ 🎭</span>
            <span className="text-sm font-bold block truncate text-slate-200">
              {gameState.hiderName || 'حمد'}
            </span>
            <span className="text-[10px] text-slate-400">متحكم بالتحدي</span>
          </div>

          {/* Seeker 1 */}
          <div className="bg-slate-900/60 p-2 rounded-xl border border-cyan-500/30 relative">
            <span className="text-xs text-cyan-400 block font-semibold">الباحث 1 🔍</span>
            <span className="text-sm font-bold block truncate text-slate-100">
              {gameState.seeker1Name || 'فيصل'}
            </span>
            <div className="flex justify-center items-center gap-1 mt-1">
              {[...Array(5)].map((_, i) => (
                <div 
                  key={i} 
                  className={`w-3 h-3 rounded-full border border-cyan-400 transition-all ${
                    i < gameState.seeker1Points ? 'bg-cyan-400 shadow-md shadow-cyan-500/50' : 'bg-transparent'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Seeker 2 */}
          <div className="bg-slate-900/60 p-2 rounded-xl border border-yellow-500/30 relative">
            <span className="text-xs text-yellow-400 block font-semibold">الباحث 2 🔍</span>
            <span className="text-sm font-bold block truncate text-slate-100">
              {gameState.seeker2Name || 'خالد'}
            </span>
            <div className="flex justify-center items-center gap-1 mt-1">
              {[...Array(5)].map((_, i) => (
                <div 
                  key={i} 
                  className={`w-3 h-3 rounded-full border border-yellow-400 transition-all ${
                    i < gameState.seeker2Points ? 'bg-yellow-400 shadow-md shadow-yellow-500/50' : 'bg-transparent'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // HIDER CONTROL PANEL (Write hints & trigger traps)
  const HiderPanel = ({ isSim = false }) => {
    return (
      <div className="flex flex-col gap-4 flex-1">
        {gameState.status === 'setup_challenge' && (
          <div className="glass-card p-4 border border-purple-500/30 flex-1 flex flex-col">
            <h2 className="text-xl font-black text-purple-400 mb-3 flex items-center gap-2">
              <Sparkles size={22} />
              تجهيز التحدي الجديد!
            </h2>
            
            {/* Game mode selector */}
            <div className="grid grid-cols-4 gap-1 mb-4 bg-slate-950 p-1 rounded-xl">
              {['classic', 'speed', 'emoji', 'mimic'].map((type) => (
                <button
                  key={type}
                  onClick={() => selectGameType(type)}
                  className={`py-1.5 px-1 text-xs font-bold rounded-lg transition-all ${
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

            <div className="flex flex-col gap-3 flex-1">
              <div>
                <label className="text-xs text-purple-300 block mb-1 font-bold">1. الشيء المستهدف إخفاؤه 🎯</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="مثال: ساعة اليد، كوب القهوة..."
                    value={inputTarget}
                    onChange={(e) => setInputTarget(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
                  />
                  <button 
                    onClick={fillRandomChallenge}
                    className="bg-slate-800 text-purple-400 px-3 rounded-xl text-xs font-bold border border-purple-500/30 hover:bg-slate-700"
                  >
                    تلقائي 🎲
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs text-purple-300 block mb-1 font-bold">2. التلميح الحقيقي (يقود للحل) 💡</label>
                <textarea 
                  placeholder="اكتب دليلاً صادقاً يساعد في العثور عليه..."
                  value={inputRealHint}
                  onChange={(e) => setInputRealHint(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500 h-16 resize-none"
                />
              </div>

              <div>
                <label className="text-xs text-red-400 block mb-1 font-bold">
                  3. الفخاخ والتلميحات الكاذبة (لتأخير الباحثين) 💣
                </label>
                <div className="flex flex-col gap-2">
                  <input 
                    type="text" 
                    placeholder="تلميح مضلل 1 (مثال: ابحث قرب الثلاجة)"
                    value={inputFakeClue1}
                    onChange={(e) => setInputFakeClue1(e.target.value)}
                    className="bg-slate-900 border border-red-500/20 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                  <input 
                    type="text" 
                    placeholder="تلميح مضلل 2 (مثال: إنه مصنوع من البلاستيك)"
                    value={inputFakeClue2}
                    onChange={(e) => setInputFakeClue2(e.target.value)}
                    className="bg-slate-900 border border-red-500/20 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <button 
                onClick={submitChallenge}
                className="w-full glow-btn-secondary py-3 rounded-xl font-extrabold text-sm mt-auto"
              >
                أرسل التحدي وابدأ السباق! 🏁
              </button>
            </div>
          </div>
        )}

        {gameState.status === 'searching' && (
          <div className="glass-card p-4 border border-purple-500/30 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-extrabold text-purple-400">الباحثون يبحثون الآن...</h3>
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
                </span>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl mb-4 text-center">
                <span className="text-xs text-slate-400 block mb-1">الشيء المستهدف:</span>
                <span className="text-xl font-black text-amber-400">{gameState.currentTarget}</span>
              </div>

              <div className="mb-4">
                <span className="text-xs text-purple-300 block mb-2 font-bold">التلميح الحقيقي النشط:</span>
                <div className="bg-emerald-950/40 border border-emerald-500/30 p-2.5 rounded-xl text-xs text-emerald-200">
                  {gameState.realHint}
                </div>
              </div>

              {gameState.fakeHints.length > 0 && (
                <div>
                  <span className="text-xs text-red-400 block mb-2 font-bold">
                    لوحة التحكم بالفخاخ (اضغط لتفعيل التضليل):
                  </span>
                  <div className="flex flex-col gap-2">
                    {gameState.fakeHints.map((hint, idx) => {
                      const isRevealed = gameState.revealedHints.some(h => h.text === hint);
                      return (
                        <button
                          key={idx}
                          disabled={isRevealed}
                          onClick={() => triggerFakeHint(idx)}
                          className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                            isRevealed 
                              ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed' 
                              : 'bg-red-950/20 border-red-500/30 text-red-400 hover:bg-red-950/40 hover:border-red-500'
                          }`}
                        >
                          <span className="truncate">{hint}</span>
                          <span className="bg-red-600 text-white text-[9px] px-1.5 py-0.5 rounded font-black flex items-center gap-1">
                            <AlertTriangle size={10} />
                            {isRevealed ? 'مفعّل 💥' : 'إطلاق 💣'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-slate-900/60 p-3 rounded-xl text-center text-xs text-slate-400 mt-4">
              💡 انتظر حتى يقوم أحد الباحثين بالتقاط الصورة وإرسالها للمراجعة.
            </div>
          </div>
        )}

        {gameState.status === 'reviewing' && (
          <div className="glass-card p-4 border border-yellow-500/30 flex-1 flex flex-col">
            <h3 className="text-lg font-black text-amber-500 mb-3 text-center flex items-center justify-center gap-2">
              <Camera size={20} className="animate-pulse" />
              مراجعة لقطات الباحثين!
            </h3>

            <div className="flex-1 flex flex-col gap-4">
              {/* Seeker 1 Review Section */}
              {gameState.seeker1Submitted && gameState.seeker1Photo && (
                <div className="bg-slate-950 p-3 rounded-xl border border-cyan-500/30">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-cyan-400">
                      لقطة {gameState.seeker1Name || 'الباحث الأول'} 📸
                    </span>
                    <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-300">مرفقة</span>
                  </div>
                  <img 
                    src={gameState.seeker1Photo} 
                    alt="Seeker 1 submission" 
                    className="w-full aspect-video object-cover rounded-lg mb-2 border border-slate-700" 
                  />
                  <div className="flex gap-2">
                    <button 
                      onClick={() => reviewResult('seeker1', true)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1"
                    >
                      <Check size={14} /> موافقة وجائزة نقطة
                    </button>
                    <button 
                      onClick={() => reviewResult('seeker1', false)}
                      className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-3 py-2 rounded-lg"
                    >
                      رفض ❌
                    </button>
                  </div>
                </div>
              )}

              {/* Seeker 2 Review Section */}
              {gameState.seeker2Submitted && gameState.seeker2Photo && (
                <div className="bg-slate-950 p-3 rounded-xl border border-yellow-500/30">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-yellow-400">
                      لقطة {gameState.seeker2Name || 'الباحث الثاني'} 📸
                    </span>
                    <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-300">مرفقة</span>
                  </div>
                  <img 
                    src={gameState.seeker2Photo} 
                    alt="Seeker 2 submission" 
                    className="w-full aspect-video object-cover rounded-lg mb-2 border border-slate-700" 
                  />
                  <div className="flex gap-2">
                    <button 
                      onClick={() => reviewResult('seeker2', true)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1"
                    >
                      <Check size={14} /> موافقة وجائزة نقطة
                    </button>
                    <button 
                      onClick={() => reviewResult('seeker2', false)}
                      className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-3 py-2 rounded-lg"
                    >
                      رفض ❌
                    </button>
                  </div>
                </div>
              )}

              {!gameState.seeker1Submitted && !gameState.seeker2Submitted && (
                <div className="text-center text-slate-400 py-10 text-xs">
                  لا توجد صور بانتظار المراجعة حالياً.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  // SEEKERS PLAY PANEL (Take camera photos and view real/fake clues)
  const SeekerPanel = ({ seekerRole }) => {
    const isS1 = seekerRole === 'seeker1';
    const myName = isS1 ? (gameState.seeker1Name || 'الباحث الأول') : (gameState.seeker2Name || 'الباحث الثاني');
    const myPoints = isS1 ? gameState.seeker1Points : gameState.seeker2Points;
    const isSubmitted = isS1 ? gameState.seeker1Submitted : gameState.seeker2Submitted;

    return (
      <div className={`flex flex-col gap-4 flex-1 ${triggerShake ? 'shake-anim' : ''} ${triggerRedFlash ? 'flash-red-anim' : ''}`}>
        {gameState.status === 'setup_challenge' && (
          <div className="glass-card p-4 border border-cyan-500/20 text-center flex-1 flex flex-col justify-center items-center">
            <Gamepad2 size={48} className="text-cyan-400 mb-3 animate-pulse" />
            <h3 className="text-lg font-extrabold text-white mb-2">انتظر المُخبئ يضع الشيء المستهدف!</h3>
            <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
              حمد يجهز لك فخاخاً وتلميحات كاذبة الآن... كن مستعداً بكاميرا هاتفك للركض والتقاط الصورة فوراً!
            </p>
          </div>
        )}

        {gameState.status === 'searching' && (
          <div className="glass-card p-4 border border-cyan-500/30 flex-1 flex flex-col justify-between">
            <div>
              {/* Alert Trap Banner */}
              {gameState.activeDecoy && (
                <div className="trap-banner mb-3 text-center">
                  <span className="text-[10px] text-red-500 font-extrabold block uppercase tracking-widest">
                    🚨 فخ تضليل مفعّل! 🚨
                  </span>
                  <span className="text-xs text-white font-bold block mt-1">
                    {gameState.activeDecoy}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-extrabold text-cyan-400">المهمة الحالية 🗺️</span>
                <span className="text-xs font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">
                  نقاطك: {myPoints}
                </span>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl mb-4 text-center border-b-2 border-cyan-400">
                <span className="text-xs text-slate-400 block mb-1">ابحث وسجل لقطة لـ:</span>
                <span className="text-lg font-black text-amber-400">{gameState.currentTarget}</span>
              </div>

              {/* Clues Timeline */}
              <div className="mb-4">
                <span className="text-xs text-slate-400 block mb-2 font-bold">الدلائل المتوفرة:</span>
                <div className="flex flex-col gap-2 max-h-[140px] overflow-y-auto">
                  {gameState.revealedHints.map((hint, idx) => (
                    <div 
                      key={hint.id || idx} 
                      className={`p-2.5 rounded-xl text-xs flex gap-2 items-start border transition-all ${
                        hint.isReal 
                          ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-300' 
                          : 'bg-red-950/25 border-red-500/20 text-red-300 animate-pulse'
                      }`}
                    >
                      <span className="text-lg leading-none">{hint.isReal ? '💡' : '💣'}</span>
                      <div className="flex-1">
                        <span className="font-extrabold block text-[10px] opacity-80">
                          {hint.isReal ? 'تلميح حقيقي مؤكد' : 'فخ تضليلي تم إطلاقه'}
                        </span>
                        <p className="mt-0.5">{hint.text}</p>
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
                      className="w-full glow-btn-cyan py-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2"
                    >
                      <Camera size={18} />
                      افتح الكاميرا وصوّر! 📷
                    </button>
                  )}

                  {cameraActive && (
                    <div className="flex flex-col gap-2">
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
                          className="flex-1 bg-white hover:bg-slate-100 text-slate-900 font-extrabold py-2 text-xs rounded-xl flex items-center justify-center gap-1"
                        >
                          التقاط 📸
                        </button>
                        <button 
                          onClick={triggerSimulatedPhoto}
                          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-3 py-2 text-xs rounded-xl"
                          title="التقاط صورة افتراضية للمحاكاة"
                        >
                          صورة افتراضية ⚙️
                        </button>
                        <button 
                          onClick={stopCamera}
                          className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-3 py-2 text-xs rounded-xl"
                        >
                          إلغاء ❌
                        </button>
                      </div>
                    </div>
                  )}

                  {takenPhoto && (
                    <div className="bg-slate-950 p-2.5 rounded-xl border border-dashed border-cyan-500/40">
                      <span className="text-[10px] text-slate-400 block mb-1">معاينة الصورة الملتقطة:</span>
                      <img 
                        src={takenPhoto} 
                        alt="Captured draft" 
                        className="w-full aspect-video object-cover rounded-lg mb-2 border border-slate-800" 
                      />
                      <div className="flex gap-2">
                        <button 
                          onClick={() => submitPhoto(seekerRole, takenPhoto)}
                          className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black py-2.5 rounded-lg text-xs"
                        >
                          إرسال اللقطة للمراجعة 🚀
                        </button>
                        <button 
                          onClick={() => { setTakenPhoto(null); startCamera(); }}
                          className="bg-slate-800 text-white px-3 rounded-lg text-xs"
                        >
                          إعادة 🔄
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-emerald-950/20 border border-emerald-500/20 p-4 rounded-xl text-center py-6">
                  <div className="animate-bounce mb-2">📥</div>
                  <span className="text-xs font-bold text-emerald-400 block">تم إرسال لقطتك بنجاح!</span>
                  <p className="text-[11px] text-slate-400 mt-1">
                    بانتظار موافقة أو رفض المُخبئ {gameState.hiderName || 'حمد'} على الصورة...
                  </p>
                </div>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" />
          </div>
        )}

        {gameState.status === 'reviewing' && (
          <div className="glass-card p-4 border border-cyan-500/20 text-center flex-1 flex flex-col justify-center items-center py-8">
            <RefreshCw size={40} className="animate-spin text-amber-500 mb-3" />
            <h3 className="text-sm font-bold text-slate-200">المُخبئ يراجع الصور المقدمة الآن...</h3>
            <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
              ستظهر نقاط لوحة الصدارة وتتحدث تلقائياً بمجرد إعطاء التقييم.
            </p>
          </div>
        )}
      </div>
    );
  };

  // --- RENDERING SCREENS ---

  // 1. Lobby and landing setup page
  if (!playMode) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-8 flex flex-col min-h-screen justify-center">
        <header className="text-center mb-8 relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-purple-600/10 rounded-full blur-3xl -z-10" />
          <h1 className="text-5xl font-black tracking-tight text-white mb-2 flex items-center justify-center gap-3">
            <span className="text-amber-500 drop-shadow-[0_0_15px_rgba(255,179,0,0.5)]">لقطة</span>
            <span className="text-purple-400 font-light">&</span>
            <span className="text-cyan-400 drop-shadow-[0_0_15px_rgba(0,245,212,0.5)]">نقطة</span>
          </h1>
          <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
            لعبة التحديات والتصوير التشاركية الحماسية باللغة العربية! أحدهم يخبئ مع التلميحات الكاذبة، واثنين يتسابقان بجهازيهما للتصوير والفوز بالنقاط.
          </p>
        </header>

        {/* Action Panel */}
        <section className="glass-card p-6 border border-slate-800">
          <h2 className="text-lg font-extrabold text-slate-200 mb-4 text-center">اختر طريقة اللعب:</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* Multi-Device mode card */}
            <div className="bg-slate-950/60 p-5 rounded-2xl border border-cyan-500/20 hover:border-cyan-500/40 transition-all flex flex-col justify-between">
              <div>
                <span className="bg-cyan-500/10 text-cyan-400 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase block w-max mb-2">
                  اتصال حقيقي 📱
                </span>
                <h3 className="text-base font-extrabold text-white mb-1">اللعب عبر عدة أجهزة</h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  كل لاعب يشارك من هاتفه الخاص برمز غرفة مشترك. يتم نقل التلميحات والصور مباشرة!
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div>
                  <input 
                    type="text" 
                    placeholder="اسمك الكريم (مثال: حمد)"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                
                {/* Lobby Host Options */}
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      if(!playerName) { alert('الرجاء كتابة اسمك أولاً!'); return; }
                      setIsHost(true);
                      setPlayerRole('hider');
                      handleStartLobby('online');
                    }}
                    className="flex-1 bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs py-2.5 rounded-xl"
                  >
                    إنشاء غرفة 🎭
                  </button>
                  <button 
                    onClick={() => {
                      if(!playerName) { alert('الرجاء كتابة اسمك أولاً!'); return; }
                      setIsHost(false);
                      setPlayerRole(null); // Will be assigned on join
                      const code = prompt("أدخل رمز الغرفة المؤلف من 4 أرقام (مثال: laqta-1234):");
                      if (code) {
                        setJoinedRoomCode(code);
                        handleStartLobby('online');
                      }
                    }}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-cyan-400 font-extrabold text-xs py-2.5 rounded-xl border border-cyan-500/20"
                  >
                    انضمام للعب 🔍
                  </button>
                </div>
              </div>
            </div>

            {/* Simulator Mode Card */}
            <div className="bg-slate-950/60 p-5 rounded-2xl border border-purple-500/20 hover:border-purple-500/40 transition-all flex flex-col justify-between">
              <div>
                <span className="bg-purple-500/10 text-purple-400 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase block w-max mb-2">
                  شاشة واحدة 🖥️
                </span>
                <h3 className="text-base font-extrabold text-white mb-1">طور محاكاة اللعبة (ديمو)</h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  شاهد الشاشات الثلاث معاً (المُخبئ والباحثين) جنباً إلى جنب على شاشتك. مثالي للتجربة والاختبار الفوري وحل التحديات دون الحاجة لـ 3 هواتف!
                </p>
              </div>

              <button 
                onClick={() => handleStartLobby('simulator')}
                className="w-full glow-btn-secondary py-3 rounded-xl font-extrabold text-xs"
              >
                دخول طور المحاكاة التفاعلية 🚀
              </button>
            </div>
          </div>

          {/* Quick instructions */}
          <footer className="bg-slate-900/40 p-3 rounded-xl text-center border border-slate-800">
            <span className="text-[10px] text-slate-400 flex items-center justify-center gap-1.5 font-semibold">
              <ShieldCheck size={12} className="text-amber-500" />
              لعبة عربية آمنة 100% تعمل على متصفحات الهواتف والكمبيوتر.
            </span>
          </footer>
        </section>
      </main>
    );
  }

  // 2. SIMULATOR SCREEN (Split UI with Hider on left, Seekers on right)
  if (playMode === 'simulator') {
    return (
      <div className="min-h-screen flex flex-col">
        {/* Header bar */}
        <header className="bg-slate-950 px-4 py-3 flex justify-between items-center border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xl font-black text-amber-500">لقطة & نقطة</span>
            <span className="bg-purple-500/10 text-purple-400 text-[10px] px-2 py-0.5 rounded font-black">
              طور المحاكاة النشط 🖥️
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
              className="bg-slate-850 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1"
            >
              <RotateCcw size={12} /> خروج للمباشر
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 max-w-[1400px] w-full mx-auto flex flex-col justify-between">
          <LeaderboardPanel />

          {/* SIMULATOR SCREEN GRID */}
          {gameState.status === 'lobby' ? (
            <div className="glass-card p-8 border border-slate-800 text-center max-w-xl mx-auto my-auto">
              <Users size={48} className="text-amber-500 mb-4 mx-auto animate-bounce" />
              <h2 className="text-2xl font-black text-white mb-2">لوبي المحاكاة التفاعلية جاهز!</h2>
              <p className="text-xs text-slate-400 leading-relaxed mb-6">
                هذا الوضع يحاكي 3 أجهزة هواتف متصلة بالشبكة أمامك على شاشة واحدة. يمكنك الكتابة بالهاتف الأيسر كـ "مُخبئ" وتجربة التضليل وإرسال الكاميرا بالهاتفين الآخرين كـ "باحثين"!
              </p>
              <button 
                onClick={startGame}
                className="glow-btn-primary px-8 py-3 rounded-2xl text-sm font-extrabold"
              >
                ابدأ اللعب الآن 🎮
              </button>
            </div>
          ) : gameState.status === 'game_over' ? (
            <div className="glass-card p-8 border border-amber-500/30 text-center max-w-xl mx-auto my-auto">
              <Crown size={64} className="text-amber-400 mb-4 mx-auto animate-bounce" />
              <h2 className="text-3xl font-black text-white mb-1">انتهى التحدي الكبير! 🏆</h2>
              <p className="text-sm text-amber-300 mb-4">لقد توج الباحث الفائز باللقب!</p>
              
              <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 mb-6">
                <span className="text-xs text-slate-400 block mb-1">الفائز بالمركز الأول:</span>
                <span className="text-2xl font-black text-white flex items-center justify-center gap-2">
                  🌟 {gameState.winner} 🌟
                </span>
              </div>

              <div className="flex gap-2 justify-center">
                <button 
                  onClick={resetGame}
                  className="glow-btn-primary px-6 py-2.5 rounded-xl text-xs font-bold"
                >
                  لعب مرة أخرى 🔄
                </button>
                <button 
                  onClick={exitToMain}
                  className="bg-slate-800 hover:bg-slate-700 text-white px-6 py-2.5 rounded-xl text-xs font-bold"
                >
                  الرئيسية 🏠
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1 items-stretch mt-2">
              {/* Device 1: Hider (Purple accent) */}
              <div className={`sim-viewport ${simActiveTab === 'hider' ? 'flex' : 'hidden md:flex'}`}>
                <div className="sim-phone-header">
                  <div className="sim-phone-notch" />
                  <span className="text-[10px] text-purple-400 font-extrabold absolute right-6">هاتف المُخبئ 🎭</span>
                </div>
                <div className="sim-screen-content">
                  <HiderPanel isSim={true} />
                </div>
              </div>

              {/* Device 2: Seeker 1 (Cyan accent) */}
              <div className={`sim-viewport ${simActiveTab === 'seeker1' ? 'flex' : 'hidden md:flex'}`}>
                <div className="sim-phone-header">
                  <div className="sim-phone-notch" />
                  <span className="text-[10px] text-cyan-400 font-extrabold absolute right-6">هاتف الباحث 1 🔍</span>
                </div>
                <div className="sim-screen-content">
                  <SeekerPanel seekerRole="seeker1" />
                </div>
              </div>

              {/* Device 3: Seeker 2 (Gold/Yellow accent) */}
              <div className={`sim-viewport ${simActiveTab === 'seeker2' ? 'flex' : 'hidden md:flex'}`}>
                <div className="sim-phone-header">
                  <div className="sim-phone-notch" />
                  <span className="text-[10px] text-yellow-400 font-extrabold absolute right-6">هاتف الباحث 2 🔍</span>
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
        <header className="flex justify-between items-center mb-4 bg-slate-950 p-3 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-base font-black text-amber-500">لقطة & نقطة</span>
            <span className="bg-cyan-500/10 text-cyan-400 text-[10px] px-2 py-0.5 rounded font-black">
              طور الأجهزة المتعددة 📱
            </span>
          </div>

          <div className="flex items-center gap-2">
            {connectionStatus === 'connected' ? (
              <span className="text-[10px] text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded font-extrabold flex items-center gap-1">
                <Wifi size={12} /> متصل
              </span>
            ) : connectionStatus === 'connecting' ? (
              <span className="text-[10px] text-yellow-400 bg-yellow-950/40 border border-yellow-500/30 px-2 py-0.5 rounded font-extrabold flex items-center gap-1">
                <RefreshCw size={12} className="animate-spin" /> جاري الربط
              </span>
            ) : (
              <span className="text-[10px] text-red-400 bg-red-950/40 border border-red-500/30 px-2 py-0.5 rounded font-extrabold flex items-center gap-1">
                <WifiOff size={12} /> منقطع
              </span>
            )}

            <button 
              onClick={exitToMain}
              className="bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 px-2.5 py-1 rounded-xl text-[10px] font-bold"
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
                <h2 className="text-lg font-black text-white mb-2">غرفتك جاهزة بانتظار الباحثين! 🚪</h2>
                <p className="text-xs text-slate-400 mb-4">
                  شارك الرمز التالي مع اللاعبين الآخرين ليدخل كل منهم من هاتفه كباحث:
                </p>

                {/* QR Code / Share room ID */}
                <div className="bg-slate-950 p-4 rounded-2xl border border-purple-500/20 max-w-sm mx-auto mb-4">
                  <div className="flex justify-between items-center gap-2 mb-2 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-bold">رمز الغرفة:</span>
                    <span className="text-sm font-black text-amber-400 font-mono tracking-widest">{roomCode}</span>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(roomCode);
                        alert("تم نسخ رمز الغرفة للمشاركه!");
                      }}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-1.5 rounded-lg"
                      title="نسخ الرمز"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    يمكن للمشاركين كتابة الرمز للربط واللعب معك فوراً!
                  </div>
                </div>

                {/* List of Connected Users */}
                <div className="bg-slate-950/60 p-4 rounded-xl text-right mb-6 border border-slate-900">
                  <span className="text-xs text-purple-400 font-bold block mb-2">اللاعبون المتصلون:</span>
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 bg-purple-950/20 px-3 py-2 rounded-lg text-xs border border-purple-500/20">
                      <span className="text-purple-400">🎭</span>
                      <span className="font-bold text-slate-100">{playerName} (أنت - المُخبئ)</span>
                    </div>

                    {connectedPlayers.map((player, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-slate-900 px-3 py-2 rounded-lg text-xs border border-slate-800">
                        <span>🔍</span>
                        <span className="font-bold text-slate-200">{player.name}</span>
                        <span className="text-[9px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400 mr-auto">
                          {player.role === 'seeker1' ? 'الباحث 1' : player.role === 'seeker2' ? 'الباحث 2' : 'متفرج'}
                        </span>
                      </div>
                    ))}

                    {connectedPlayers.length === 0 && (
                      <div className="text-center text-slate-500 py-3 text-xs">
                        بانتظار انضمام لاعبين اثنين... ⌛
                      </div>
                    )}
                  </div>
                </div>

                <button 
                  disabled={connectedPlayers.length < 2}
                  onClick={startGame}
                  className={`w-full py-3 rounded-2xl font-black text-sm transition-all ${
                    connectedPlayers.length >= 2 
                      ? 'glow-btn-primary' 
                      : 'bg-slate-900 border border-slate-800 text-slate-600 cursor-not-allowed'
                  }`}
                >
                  {connectedPlayers.length >= 2 ? 'ابدأ اللعب الآن! 🏁' : 'بانتظار دخول لاعبين اثنين للبدء'}
                </button>
              </div>
            ) : (
              <div className="text-center py-6">
                <Users size={36} className="text-cyan-400 mb-2 mx-auto animate-bounce" />
                <h3 className="text-base font-extrabold text-white mb-2">تم الربط بنجاح! بانتظار البدء...</h3>
                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                  أنت متصل الآن بغرفة المُخبئ ({gameState.hiderName || 'حمد'}). بمجرد ضغطه على زر البدء، سيبدأ التحدي والتسابق فوراً!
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
            
            {/* If I am a Spectator (joined after room is full) */}
            {playerRole === 'spectator' && (
              <div className="glass-card p-6 border border-slate-800 text-center py-12">
                <h3 className="text-base font-bold text-slate-200">أنت متفرج الآن 👀</h3>
                <p className="text-xs text-slate-500 mt-1">
                  اللعبة ممتلئة باللاعبين الثلاثة. يمكنك مرافقتهم ومتابعة النتائج في لوحة الصدارة أعلاه!
                </p>
              </div>
            )}
          </section>
        )}

        {/* Game over celebration screen */}
        {gameState.status === 'game_over' && (
          <section className="glass-card p-8 border border-amber-500/30 text-center my-auto">
            <Crown size={56} className="text-amber-400 mb-3 mx-auto animate-bounce" />
            <h2 className="text-2xl font-black text-white mb-1">توج البطل الفائز! 👑</h2>
            
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 my-4">
              <span className="text-xs text-slate-400 block mb-1">صاحب المركز الأول:</span>
              <span className="text-xl font-black text-amber-400">🌟 {gameState.winner} 🌟</span>
            </div>

            {isHost ? (
              <div className="flex gap-2">
                <button 
                  onClick={resetGame}
                  className="flex-1 glow-btn-primary py-2.5 rounded-xl text-xs font-bold"
                >
                  بدء لعبة جديدة 🔄
                </button>
                <button 
                  onClick={exitToMain}
                  className="bg-slate-900 border border-slate-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold"
                >
                  الرئيسية
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-400 mt-2">
                انتظر قيام المُخبئ ({gameState.hiderName}) بإعادة تشغيل اللعبة لمواصلة التحديات...
              </p>
            )}
          </section>
        )}
      </main>
    );
  }

  return null;
}
