// Custom Playlist extracted from songs.txt
const playlist = [
  { id: 'q4NVp-aFZSw', defaultTitle: 'Tumhein Dillagi Bhool Jani Paray Gi' },
  { id: 'fMQTxR8bBeM', defaultTitle: 'Sochta Hoon Ke Woh Kitne Masoom The' },
  { id: 'FIzjqBtb_xo', defaultTitle: 'Yeh Jo Halka Halka Suroor Hai (Jukebox)' },
  { id: 'FIzjqBtb_xo', defaultTitle: 'Akhiyan Udeek Diyan (Jukebox)' }, // Repeated ID in source
  { id: '9usH5ddAgXU', defaultTitle: 'Afreen Afreen (Jukebox)' }
];

let player;
let currentTrackIndex = 0;
let isPlaying = false;
let progressInterval;
let isDraggingProgress = false;
let isDraggingVolume = false;

// DOM Elements
const playBtn = document.getElementById('btn-play');
const prevBtn = document.getElementById('btn-prev');
const nextBtn = document.getElementById('btn-next');
const playIcon = document.getElementById('play-icon');
const currentTitleEl = document.getElementById('current-title');
const currentArtistEl = document.getElementById('current-artist');
const progressBarFill = document.getElementById('progress-bar');
const progressContainer = document.getElementById('progress-container');
const timeCurrentEl = document.getElementById('time-current');
const timeTotalEl = document.getElementById('time-total');
const volumeBarFill = document.getElementById('volume-bar');
const volumeContainer = document.getElementById('volume-container');
const muteIcon = document.getElementById('mute-icon');
const clockEl = document.getElementById('clock');
const btnMute = document.getElementById('btn-mute');

// Clock Update
function updateClock() {
  const now = new Date();
  let hours = now.getHours();
  let minutes = now.getMinutes();
  const ampm = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  minutes = minutes < 10 ? '0' + minutes : minutes;
  clockEl.innerText = `${hours}:${minutes} ${ampm}`;
}
setInterval(updateClock, 1000);
updateClock();

// Live Listener Simulation
const listenerCountEl = document.getElementById('listener-count');
let currentListeners = Math.floor(Math.random() * 200) + 250; // Random start between 250-450

function simulateLiveListeners() {
  if (!listenerCountEl) return;
  listenerCountEl.innerText = currentListeners;
  
  // Schedule next update between 3s and 8s
  const nextDelay = 3000 + Math.random() * 5000; 
  setTimeout(() => {
    // Fluctuate by -2 to +3 people
    const change = Math.floor(Math.random() * 6) - 2; 
    currentListeners += change;
    
    // Soft bounds
    if (currentListeners < 150) currentListeners += 15;
    if (currentListeners > 800) currentListeners -= 15;
    
    simulateLiveListeners();
  }, nextDelay);
}
simulateLiveListeners();

// Format time in M:SS
function formatTime(seconds) {
  if (isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// YouTube API Ready Callback
window.onYouTubeIframeAPIReady = function() {
  player = new YT.Player('player', {
    height: '100',
    width: '100',
    videoId: playlist[currentTrackIndex].id,
    playerVars: {
      'playsinline': 1,
      'controls': 0,
      'disablekb': 1,
      'fs': 0,
      'rel': 0,
      'modestbranding': 1
    },
    events: {
      'onReady': onPlayerReady,
      'onStateChange': onPlayerStateChange,
      'onError': onPlayerError
    }
  });
};

function onPlayerReady(event) {
  setupEventListeners();
  // Set initial volume
  player.setVolume(100);
  if(volumeBarFill) volumeBarFill.style.width = '100%';
  
  currentTitleEl.innerText = playlist[currentTrackIndex].defaultTitle;
}

function updateTrackInfo() {
  if (player && player.getVideoData) {
    const data = player.getVideoData();
    if (data && data.title) {
      let title = data.title;
      title = title.replace(/\(Official.*?\)/i, '').replace(/\[.*?\]/g, '').trim();
      currentTitleEl.innerText = title;
    } else {
      currentTitleEl.innerText = playlist[currentTrackIndex].defaultTitle;
    }
  }
}

function onPlayerStateChange(event) {
  if (event.data === YT.PlayerState.PLAYING) {
    isPlaying = true;
    document.body.classList.add('is-playing');
    if(playIcon) playIcon.className = 'fas fa-pause';
    
    // Fade out sound prompt if it exists
    const soundPrompt = document.getElementById('sound-on-prompt');
    if (soundPrompt) {
      soundPrompt.style.opacity = '0';
      setTimeout(() => soundPrompt.style.display = 'none', 1000);
    }
    
    updateTrackInfo();
    
    // Start progress interval
    clearInterval(progressInterval);
    progressInterval = setInterval(updateProgress, 500);
    
    // Ensure duration is updated
    const duration = player.getDuration();
    if (duration) timeTotalEl.innerText = formatTime(duration);
    
  } else {
    isPlaying = false;
    document.body.classList.remove('is-playing');
    if(playIcon) playIcon.className = 'fas fa-play';
    clearInterval(progressInterval);
    
    if (event.data === YT.PlayerState.ENDED) {
      playNext();
    }
  }
  
  // If buffering, update info too
  if (event.data === YT.PlayerState.BUFFERING || event.data === YT.PlayerState.UNSTARTED) {
    updateTrackInfo();
  }
}

function onPlayerError(event) {
  console.error("YouTube Player Error", event.data);
  setTimeout(playNext, 1000);
}

function playTrack(index) {
  if (index < 0 || index >= playlist.length) return;
  currentTrackIndex = index;
  
  if (player && player.loadVideoById) {
    player.loadVideoById(playlist[currentTrackIndex].id);
    currentTitleEl.innerText = playlist[currentTrackIndex].defaultTitle;
    
    // Reset progress visually
    if (progressBarFill) progressBarFill.style.width = '0%';
    if (timeCurrentEl) timeCurrentEl.innerText = '0:00';
    if (timeTotalEl) timeTotalEl.innerText = '0:00';
  }
}

function togglePlay() {
  if (!player || !player.getPlayerState) return;
  const state = player.getPlayerState();
  if (state === YT.PlayerState.PLAYING || state === YT.PlayerState.BUFFERING) {
    player.pauseVideo();
  } else {
    player.playVideo();
  }
}

function playNext() {
  let nextIndex = currentTrackIndex + 1;
  if (nextIndex >= playlist.length) nextIndex = 0; // Loop back
  playTrack(nextIndex);
}

function playPrev() {
  let prevIndex = currentTrackIndex - 1;
  if (prevIndex < 0) prevIndex = playlist.length - 1;
  playTrack(prevIndex);
}

function updateProgress() {
  if (!player || !player.getCurrentTime || isDraggingProgress) return;
  const current = player.getCurrentTime();
  const total = player.getDuration();
  
  if (total > 0) {
    const percent = (current / total) * 100;
    progressBarFill.style.width = `${percent}%`;
    timeCurrentEl.innerText = formatTime(current);
  }
}

function setProgress(e) {
  if (!player || !player.getDuration) return;
  const rect = progressContainer.getBoundingClientRect();
  let pos = (e.clientX - rect.left) / rect.width;
  pos = Math.max(0, Math.min(1, pos));
  
  const total = player.getDuration();
  const newTime = pos * total;
  
  player.seekTo(newTime, true);
  progressBarFill.style.width = `${pos * 100}%`;
  timeCurrentEl.innerText = formatTime(newTime);
}

function setVolume(e) {
  if (!player || !player.setVolume) return;
  const rect = volumeContainer.getBoundingClientRect();
  let pos = (e.clientX - rect.left) / rect.width;
  pos = Math.max(0, Math.min(1, pos));
  
  player.setVolume(pos * 100);
  volumeBarFill.style.width = `${pos * 100}%`;
  
  if (pos === 0) {
    muteIcon.className = 'fas fa-volume-mute volume-icon';
  } else if (pos < 0.5) {
    muteIcon.className = 'fas fa-volume-down volume-icon';
  } else {
    muteIcon.className = 'fas fa-volume-up volume-icon';
  }
}

function toggleMute() {
  if (!player || !player.isMuted) return;
  if (player.isMuted()) {
    player.unMute();
    const currentVol = player.getVolume();
    if(volumeBarFill) volumeBarFill.style.width = `${currentVol}%`;
    if(muteIcon) muteIcon.className = currentVol > 50 ? 'fas fa-volume-up volume-icon' : 'fas fa-volume-down volume-icon';
  } else {
    player.mute();
    if(volumeBarFill) volumeBarFill.style.width = `0%`;
    if(muteIcon) muteIcon.className = 'fas fa-volume-mute volume-icon';
  }
}

function setupEventListeners() {
  if(playBtn) playBtn.addEventListener('click', togglePlay);
  if(nextBtn) nextBtn.addEventListener('click', playNext);
  if(prevBtn) prevBtn.addEventListener('click', playPrev);
  
  if(btnMute) btnMute.addEventListener('click', toggleMute);
  
  // Progress Bar Drag
  if(progressContainer) {
    progressContainer.addEventListener('mousedown', (e) => {
      isDraggingProgress = true;
      setProgress(e);
    });
  }
  
  document.addEventListener('mousemove', (e) => {
    if (isDraggingProgress) setProgress(e);
    if (isDraggingVolume) setVolume(e);
  });
  
  document.addEventListener('mouseup', () => {
    isDraggingProgress = false;
    isDraggingVolume = false;
  });
  
  // Volume Bar Drag
  if(volumeContainer) {
    volumeContainer.addEventListener('mousedown', (e) => {
      isDraggingVolume = true;
      setVolume(e);
    });
  }
}
