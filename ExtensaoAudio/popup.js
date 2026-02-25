document.addEventListener('DOMContentLoaded', () => {
  const listContainer = document.getElementById('audio-list');

  // Encontra a aba atualmente ativa
  browser.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
    let activeTab = tabs[0];
    
    // Solicita a lista de áudios para o Background Script
    browser.runtime.sendMessage({ 
      action: "getAudios", 
      tabId: activeTab.id 
    }).then((response) => {
      const audios = response.audios ||[];
      
      listContainer.innerHTML = ''; // Limpa a mensagem de "Carregando..."
      
      if (audios.length === 0) {
        listContainer.innerHTML = '<div class="empty">Nenhum áudio detectado nesta página. Reproduza um áudio e abra a extensão novamente.</div>';
        return;
      }

      // Renderiza cada áudio na lista
      audios.forEach((audio) => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'audio-item';

        // Nome do arquivo (decodificado para leitura melhor)
        const nameEl = document.createElement('div');
        nameEl.className = 'audio-name';
        let displayName = decodeURIComponent(audio.name);
        
        // Limita o tamanho do nome na interface
        nameEl.title = displayName;
        nameEl.textContent = displayName.length > 35 ? displayName.substring(0, 32) + '...' : displayName;

        // Metadados (Formato e Duração)
        const metaEl = document.createElement('div');
        metaEl.className = 'audio-meta';
        let durationText = audio.duration ? formatDuration(audio.duration) : 'Desconhecida';
        metaEl.textContent = `Formato: ${audio.format} | Duração: ${durationText}`;

        // Botão de Download
        const downloadBtn = document.createElement('button');
        downloadBtn.className = 'download-btn';
        downloadBtn.textContent = 'Baixar Áudio';
        
        downloadBtn.addEventListener('click', () => {
          // Obtém a extensão correta baseada no formato detectado
          let ext = getExtension(audio.format, audio.url);
          
          // Prepara um nome de arquivo limpo (removendo parâmetros da URL como ?v=...)
          let safeName = displayName.split('?')[0]; 
          if (!safeName.toLowerCase().endsWith(`.${ext}`)) {
            safeName += `.${ext}`; // Adiciona a extensão correta se faltar
          }

          // Inicia o download nativo do Firefox
          browser.downloads.download({
            url: audio.url,
            filename: safeName,
            saveAs: true // Pergunta onde o usuário deseja salvar
          }).catch(err => console.error("Erro ao iniciar download:", err));
        });

        itemDiv.appendChild(nameEl);
        itemDiv.appendChild(metaEl);
        itemDiv.appendChild(downloadBtn);
        
        listContainer.appendChild(itemDiv);
      });
    }).catch(err => {
      listContainer.innerHTML = '<div class="empty">Erro ao comunicar com a extensão.</div>';
      console.error("Erro de comunicação:", err);
    });
  });
});

// --- Funções Auxiliares ---

// Formata segundos em MM:SS
function formatDuration(seconds) {
  if (isNaN(seconds) || seconds === Infinity || seconds === 0) return 'Desconhecida';
  let m = Math.floor(seconds / 60);
  let s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// Extrai ou força uma extensão baseada no formato detectado
function getExtension(format, url) {
  if (format && format !== "DESCONHECIDO") {
    // Retorna direto se for um formato limpo
    if(!format.includes("/")) return format.toLowerCase(); 
  }
  
  // Tenta puxar a extensão pelo final do caminho da URL
  try {
    let urlPath = new URL(url).pathname;
    let parts = urlPath.split('.');
    if (parts.length > 1) {
      let ext = parts.pop().toLowerCase();
      // Valida se a extensão final é razoável (3 a 4 letras)
      if(ext.length <= 4) return ext;
    }
  } catch(e) {}
  
  return 'mp3'; // Fallback padrão
}