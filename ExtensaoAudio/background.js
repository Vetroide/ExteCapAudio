// Armazena os áudios detectados, separados por ID de aba
let audioData = {};

// Intercepta as requisições de mídia
browser.webRequest.onCompleted.addListener(
  (details) => {
    if (details.tabId >= 0) {
      let contentType = "";
      
      // Busca o Content-Type nos cabeçalhos de resposta
      if (details.responseHeaders) {
        for (let header of details.responseHeaders) {
          if (header.name.toLowerCase() === "content-type") {
            contentType = header.value.toLowerCase();
            break;
          }
        }
      }

      // Verifica se o tipo de conteúdo é áudio
      if (contentType.startsWith("audio/") || contentType === "application/ogg") {
        addAudio(details.tabId, details.url, contentType);
      }
    }
  },
  { urls:["<all_urls>"], types: ["media", "xmlhttprequest"] },
  ["responseHeaders"]
);

// Função para processar e armazenar o áudio encontrado
function addAudio(tabId, url, type, duration = null) {
  if (!audioData[tabId]) {
    audioData[tabId] =[];
  }
  
  // Evitar duplicatas
  if (!audioData[tabId].some(a => a.url === url)) {
    try {
      let urlObj = new URL(url);
      let filename = urlObj.pathname.split('/').pop() || "audio_desconhecido";
      let rawFormat = type.split('/')[1] || "unknown";
      
      // Mapeamento e normalização dos formatos
      let format = "DESCONHECIDO";
      if (rawFormat.includes("mpeg") || rawFormat.includes("mp3") || url.endsWith(".mp3")) format = "MP3";
      else if (rawFormat.includes("wav")) format = "WAV";
      else if (rawFormat.includes("ogg")) format = "OGG";
      else if (rawFormat.includes("aac")) format = "AAC";
      else if (rawFormat.includes("webm")) format = "WEBM";
      else format = rawFormat.toUpperCase();
      
      audioData[tabId].push({
        url: url,
        name: filename,
        format: format,
        duration: duration
      });
    } catch (e) {
      console.error("Erro ao processar URL de áudio:", e);
    }
  }
}

// Comunicação com o Content Script e o Popup
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "getAudios") {
    // Retorna a lista de áudios da aba solicitada
    let tabId = message.tabId;
    sendResponse({ audios: audioData[tabId] ||[] });
  } else if (message.action === "addAudioFromDOM") {
    // Adiciona áudios capturados via tag HTML pelo content.js
    if (sender && sender.tab) {
      addAudio(sender.tab.id, message.url, message.type, message.duration);
    }
  }
});

// Limpeza de memória quando a aba é fechada ou recarregada
browser.tabs.onRemoved.addListener((tabId) => {
  delete audioData[tabId];
});

browser.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') {
    audioData[tabId] =[];
  }
});