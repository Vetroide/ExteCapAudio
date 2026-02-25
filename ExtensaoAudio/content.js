function scanForAudio() {
  const mediaElements = document.querySelectorAll('audio, video');
  
  mediaElements.forEach(media => {
    if (media.src && media.src.startsWith('http')) {
      browser.runtime.sendMessage({
        action: "addAudioFromDOM",
        url: media.src,
        type: "audio/unknown", 
        duration: media.duration && !isNaN(media.duration) ? media.duration : null
      });
    }
  });
}

// Executa ao carregar a página
scanForAudio();

// Utiliza MutationObserver para detectar players gerados dinamicamente via JS
const observer = new MutationObserver((mutations) => {
  let shouldScan = false;
  for (let mutation of mutations) {
    if (mutation.addedNodes.length > 0) {
      shouldScan = true;
      break;
    }
  }
  if (shouldScan) scanForAudio();
});

observer.observe(document.body, { childList: true, subtree: true });