(() => {
  const stage        = document.querySelector('.stage');
  const micBtn       = document.getElementById('micBtn');
  const micLabel     = document.getElementById('micLabel');
  const statusLine   = document.getElementById('statusLine');
  const bubble       = document.getElementById('bubble');
  const bubbleSpeaker= document.getElementById('bubbleSpeaker');
  const bubbleText   = document.getElementById('bubbleText');
  const typeForm     = document.getElementById('typeForm');
  const typeInput    = document.getElementById('typeInput');
  const logEl        = document.getElementById('log');
  const clearLogBtn  = document.getElementById('clearLog');
  const langBtns     = document.querySelectorAll('.lang-btn');
  const aurora       = document.getElementById('aurora');

  let currentLang = 'en-US';
  let state = 'idle'; // idle | listening | speaking
  let voicesCache = [];

  /* ---------- helpers ---------- */

  function setState(next){
    state = next;
    stage.classList.toggle('is-listening', state === 'listening');
    stage.classList.toggle('is-speaking', state === 'speaking');
    micBtn.setAttribute('aria-pressed', state === 'listening' ? 'true' : 'false');
    micLabel.textContent =
      state === 'listening' ? 'Listening… tap to stop' :
      state === 'speaking'  ? 'Echo is talking…' :
      'Tap to talk';
  }

  function setStatus(msg, isError = false){
    statusLine.textContent = msg || '';
    statusLine.classList.toggle('is-error', !!isError);
  }

  function setBubble(speaker, text){
    bubbleSpeaker.textContent = speaker;
    bubbleText.textContent = text;
  }

  function pulseAurora(amount = 1.8, duration = 160){
    aurora.style.setProperty('--amp', amount);
    clearTimeout(pulseAurora._t);
    pulseAurora._t = setTimeout(() => {
      aurora.style.setProperty('--amp', 1);
    }, duration);
  }

  function addLogEntry(who, text){
    const empty = logEl.querySelector('.log-empty');
    if (empty) empty.remove();
    const li = document.createElement('li');
    li.className = `log-entry ${who}`;
    const label = who === 'you' ? 'You' : 'Echo';
    li.innerHTML = `<span class="who">${label}:</span><span class="what"></span>`;
    li.querySelector('.what').textContent = text;
    logEl.prepend(li);
  }

  function resetLogPlaceholder(){
    logEl.innerHTML = '<li class="log-empty">nothing yet — say something and Echo will repeat it here.</li>';
  }

  /* ---------- voices ---------- */

  function refreshVoices(){
    voicesCache = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  }
  if ('speechSynthesis' in window){
    refreshVoices();
    window.speechSynthesis.onvoiceschanged = refreshVoices;
  }

  function pickVoice(lang){
    const prefix = lang.split('-')[0];
    return (
      voicesCache.find(v => v.lang === lang) ||
      voicesCache.find(v => v.lang && v.lang.startsWith(prefix)) ||
      null
    );
  }

  /* ---------- speak (Echo copies the text back) ---------- */

  function speak(text){
    if (!('speechSynthesis' in window)){
      setStatus("This browser can't make Echo talk out loud, but here's the transcript.", true);
      addLogEntry('echo', text);
      setBubble('Echo', text);
      setState('idle');
      return;
    }

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = currentLang;
    utter.pitch = 1.25;
    utter.rate = 1.02;
    const voice = pickVoice(currentLang);
    if (voice) utter.voice = voice;

    utter.onstart = () => {
      setState('speaking');
      setBubble('Echo', text);
      setStatus('');
    };
    utter.onboundary = () => pulseAurora(1.9, 150);
    utter.onend = () => {
      addLogEntry('echo', text);
      setState('idle');
      setBubble('Echo', 'Tap the mic and say something.');
    };
    utter.onerror = () => {
      setState('idle');
      setStatus("Echo's voice hiccuped — try again.", true);
    };

    window.speechSynthesis.speak(utter);
  }

  function handleFinalTranscript(text){
    text = text.trim();
    if (!text) return;
    addLogEntry('you', text);
    setBubble('You', text);
    speak(text);
  }

  /* ---------- speech recognition (listening to the user) ---------- */

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let finalPending = '';

  if (SR){
    recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = currentLang;

    recognition.onstart = () => {
      finalPending = '';
      setState('listening');
      setBubble('You', 'Listening…');
      setStatus('');
    };

    recognition.onresult = (event) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++){
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += chunk;
        else interim += chunk;
      }
      if (final){
        finalPending = final;
      } else if (interim){
        setBubble('You', interim);
        pulseAurora(1.5, 120);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed'){
        setStatus('Microphone access was blocked — allow it in your browser, or type instead.', true);
      } else if (event.error === 'no-speech'){
        setStatus("Didn't catch that — tap the mic and try again.", true);
      } else {
        setStatus('Something went wrong with the mic — try typing instead.', true);
      }
    };

    recognition.onend = () => {
      setState('idle');
      if (finalPending){
        handleFinalTranscript(finalPending);
        finalPending = '';
      } else {
        setBubble('Echo', 'Tap the mic and say something.');
      }
    };
  } else {
    micBtn.disabled = true;
    micBtn.style.opacity = '.5';
    micBtn.style.cursor = 'not-allowed';
    setStatus('Voice input isn\u2019t supported in this browser — try Chrome, or type below.', true);
  }

  micBtn.addEventListener('click', () => {
    if (!recognition) return;
    if (state === 'listening'){
      recognition.stop();
    } else if (state === 'idle'){
      window.speechSynthesis && window.speechSynthesis.cancel();
      try {
        recognition.start();
      } catch (err) {
        // start() throws if called twice in a row too quickly
      }
    }
  });

  /* ---------- type-instead fallback ---------- */

  typeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = typeInput.value;
    if (!val.trim()) return;
    handleFinalTranscript(val);
    typeInput.value = '';
  });

  /* ---------- transcript log controls ---------- */

  clearLogBtn.addEventListener('click', () => {
    resetLogPlaceholder();
  });
  resetLogPlaceholder();

  /* ---------- language toggle ---------- */

  langBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      langBtns.forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      currentLang = btn.dataset.lang;
      if (recognition) recognition.lang = currentLang;
    });
  });

  /* ---------- init ---------- */
  setState('idle');
})();
