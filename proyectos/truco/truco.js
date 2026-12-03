const cardCatalog = {
  '1c': ['1 de copa', '01_copa.svg'],
  '1b': ['1 de basto', '01_basto.svg'],
  '1g': ['1 de oro', '01_oro.svg'],
  '1s': ['1 de espada', '01_espada.svg'],
  '2c': ['2 de copa', '02_copa.svg'],
  '3s': ['3 de espada', '03_espada.svg'],
  '6g': ['6 de oro', '06_oro.svg'],
  '12g': ['12 de oro', '12_oro.svg']
};

const gameSituation = {
  humanHand: ['1s', '2c', '6g'],
  botHand: ['1g', '3s', '12g']
};

const cardStrength = {
  '1s': 14,
  '3s': 10,
  '2c': 9,
  '1g': 8,
  '12g': 5,
  '6g': 3
};

const opponentPolicies = {
  conservador: {
    name: 'Conservador',
    hint: 'Juega siempre la carta de menor jerarquía que conserva en su mano.',
    choose: () => '12g',
    explain: (humanCard) => `No intenta superar ${cardCatalog[humanCard][0]}; su regla selecciona siempre la carta más débil disponible.`,
    signals: ['carta más débil', 'no evalúa la jugada rival']
  },
  agresivo: {
    name: 'Agresivo',
    hint: 'Responde siempre con su carta más fuerte, aunque no sea necesario.',
    choose: () => '3s',
    explain: () => 'Su regla no ahorra cartas: responde con el 3 de espada, la carta más fuerte que conserva.',
    signals: ['carta más fuerte', 'presión máxima']
  },
  sensible: {
    name: 'Sensible',
    hint: 'Busca ganar la baza usando la carta suficiente de menor jerarquía.',
    choose: (humanCard) => ({ '1s': '12g', '2c': '3s', '6g': '12g' })[humanCard],
    explain: (humanCard, botCard) => {
      if (humanCard === '1s') return 'No puede superar el 1 de espada, por eso descarta su carta más débil y preserva el 3.';
      return `${cardCatalog[botCard][0]} es la carta de menor jerarquía que todavía supera tu ${cardCatalog[humanCard][0]}.`;
    },
    signals: ['lee la carta pública', 'mínima carta suficiente']
  },
  adaptativo: {
    name: 'Adaptativo',
    hint: 'Usa una continuación económica: gana con lo mínimo o descarta lo más débil.',
    choose: (humanCard) => ({ '1s': '12g', '2c': '3s', '6g': '12g' })[humanCard],
    explain: (humanCard, botCard) => {
      if (humanCard === '1s') return 'La baza ya no puede ganarse; la continuación económica descarta el 12 de oro y conserva fuerza futura.';
      return `La continuación económica responde con ${cardCatalog[botCard][0]}: es la opción más barata que gana la baza.`;
    },
    signals: ['sólo información pública', 'preserva recursos']
  }
};

let selectedOpponent = 'sensible';
let humanChoice = null;

const replayRoot = document.querySelector('.replay-lab');
const opponentHand = document.querySelector('[data-opponent-hand]');
const playerHand = document.querySelector('[data-player-hand]');
const playArea = document.querySelector('[data-play-area]');
const botAction = document.querySelector('[data-bot-action]');
const botExplanation = document.querySelector('[data-bot-explanation]');
const botSignals = document.querySelector('[data-bot-signals]');
const gameResultLabel = document.querySelector('[data-game-result-label]');
const botHint = document.querySelector('[data-bot-hint]');
const gameReset = document.querySelector('[data-game-reset]');
const playerInstruction = document.querySelector('[data-player-instruction]');
const opponentInstruction = document.querySelector('[data-opponent-instruction]');

const cardImage = (code, className = '') => {
  const [name, file] = cardCatalog[code];
  return `<img class="truco-card ${className}" src="../../assets/truco/cards/${file}" alt="${name}" />`;
};

function hiddenCards(count) {
  return Array.from({ length: count }, () => '<span class="card-back" aria-label="Carta rival oculta"></span>').join('');
}

function trickWinner(humanCard, botCard) {
  if (cardStrength[humanCard] === cardStrength[botCard]) return 'Parda';
  return cardStrength[humanCard] > cardStrength[botCard] ? 'Ganás la baza' : 'El bot gana la baza';
}

function renderGame() {
  if (!replayRoot) return;
  const policy = opponentPolicies[selectedOpponent];
  document.querySelector('[data-opponent-label]').textContent = `Bot rival · ${policy.name}`;
  botHint.textContent = policy.hint;
  opponentHand.innerHTML = hiddenCards(humanChoice ? 2 : 3);
  playerInstruction.textContent = humanChoice ? 'cartas restantes' : 'elegí qué jugar';
  opponentInstruction.textContent = humanChoice ? '2 cartas ocultas' : '3 cartas ocultas';
  playerHand.innerHTML = gameSituation.humanHand.filter((code) => code !== humanChoice).map((code) => {
    const [name] = cardCatalog[code];
    return `<button type="button" class="replay-card-choice" data-card-choice="${code}" aria-label="Jugar ${name}" aria-pressed="false" ${humanChoice ? 'disabled' : ''}>${cardImage(code)}<span>${name}</span></button>`;
  }).join('');

  if (!humanChoice) {
    replayRoot.dataset.gameState = 'ready';
    playArea.innerHTML = '<div class="game-empty"><span>Baza 1</span><strong>Todavía no hay cartas en mesa</strong><p>Elegí una de tus cartas para que responda el bot.</p></div>';
    gameResultLabel.textContent = 'Tu turno';
    botAction.textContent = 'Elegí una carta';
    botExplanation.textContent = 'El bot responderá después de observar únicamente la carta que pongas sobre la mesa.';
    botSignals.innerHTML = '<span>mano rival oculta</span><span>primera baza</span>';
    gameReset.disabled = true;
  } else {
    const botCard = policy.choose(humanChoice);
    const outcome = trickWinner(humanChoice, botCard);
    replayRoot.dataset.gameState = 'resolved';
    playArea.innerHTML = `
      <div class="game-table-cards">
        <figure>${cardImage(botCard, 'replay-card-played')}<figcaption>${policy.name}</figcaption></figure>
        <figure>${cardImage(humanChoice, 'replay-card-played')}<figcaption>Tu jugada</figcaption></figure>
      </div>
      <strong class="game-outcome">${outcome}</strong>
    `;
    gameResultLabel.textContent = 'El bot responde';
    botAction.textContent = cardCatalog[botCard][0];
    botExplanation.textContent = policy.explain(humanChoice, botCard);
    botSignals.innerHTML = policy.signals.map((signal) => `<span>${signal}</span>`).join('');
    gameReset.disabled = false;
  }

  playerHand.querySelectorAll('[data-card-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      humanChoice = button.dataset.cardChoice;
      renderGame();
    });
  });
}

document.querySelectorAll('.replay-lab [data-opponent]').forEach((button) => {
  button.addEventListener('click', () => {
    selectedOpponent = button.dataset.opponent;
    humanChoice = null;
    document.querySelectorAll('.replay-lab [data-opponent]').forEach((item) => {
      const selected = item === button;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    renderGame();
  });
});

gameReset?.addEventListener('click', () => {
  humanChoice = null;
  renderGame();
});

renderGame();

const botData = {
  'adaptativo-sin': ['Adaptativo sin farol', 'Modela el comportamiento observado del rival y estima la probabilidad de ganar, pero prohíbe apuestas agresivas con manos débiles.', '75,17 %', '+14,04', '22,79', 'Fue la política con mejor tasa global, aunque su intervalo de confianza se superpone con el del adaptativo con farol.'],
  'adaptativo-con': ['Adaptativo con farol', 'Puede realizar la apuesta legal mínima con una mano débil cuando la probabilidad estimada de rechazo supera 0,65, hay al menos cuatro respuestas observadas y la utilidad esperada es positiva.', '74,51 %', '+13,70', '22,39', 'Fue selectivo: concentró sus faroles en oponentes con mayor probabilidad observada de rechazo.'],
  'sensible-ra': ['Sensible · RA', 'Apuesta según la fuerza de su mano y combina esa política con una probabilidad alta de rechazar apuestas rivales.', '63,69 %', '+6,41', '40,71', 'Entre los perfiles sensibles, rechazar con mayor frecuencia produjo el mejor resultado global.'],
  'sensible-n': ['Sensible · N', 'Apuesta según la fuerza y responde con una probabilidad de rechazo neutral.', '58,75 %', '+3,75', '33,96', 'Conserva parte de la ventaja del criterio de fuerza, con un resultado intermedio.'],
  'sensible-rb': ['Sensible · RB', 'Apuesta según la fuerza, pero rara vez rechaza las apuestas rivales.', '54,41 %', '+1,54', '29,04', 'Aceptar con mayor frecuencia redujo su rendimiento frente a las otras variantes sensibles.'],
  'agresivo-ra': ['Agresivo · RA', 'Inicia o aumenta siempre que es legal, juega la carta más fuerte y rechaza apuestas rivales con frecuencia alta.', '49,16 %', '−0,37', '11,07', 'La agresión acorta las partidas, pero no garantiza una ventaja sostenida.'],
  'agresivo-n': ['Agresivo · N', 'Mantiene la máxima presión con una probabilidad neutral de rechazo.', '46,70 %', '−1,52', '10,72', 'Juega partidas muy cortas y queda por debajo del 50 % en el agregado.'],
  'agresivo-rb': ['Agresivo · RB', 'Aumenta siempre que puede y rara vez rechaza las apuestas del rival.', '45,36 %', '−2,18', '10,08', 'Fue la variante agresiva de menor rendimiento, pese a resolver las partidas con rapidez.'],
  aleatorio: ['Aleatorio', 'Selecciona uniformemente entre todas las acciones legales, sin evaluar fuerza, historia ni estilo rival.', '44,96 %', '−3,39', '37,96', 'Superó a los tres perfiles conservadores: jugar “seguro” no fue una estrategia competitiva.'],
  'conservador-rb': ['Conservador · RB', 'Nunca inicia ni aumenta apuestas, juega su carta más débil y rara vez rechaza.', '31,87 %', '−9,86', '61,12', 'La baja tasa de rechazo mejora algo el perfil conservador, pero no revierte su desventaja.'],
  'conservador-n': ['Conservador · N', 'Nunca inicia ni aumenta apuestas y combina esa conducta con rechazo neutral.', '30,17 %', '−10,20', '72,69', 'Cede iniciativa y alarga las partidas sin transformar esa duración en ventaja.'],
  'conservador-ra': ['Conservador · RA', 'Nunca inicia ni aumenta apuestas, juega su carta más débil y rechaza con frecuencia alta.', '25,24 %', '−11,92', '95,75', 'Fue la peor política global y, al mismo tiempo, la que necesitó más pasos para terminar una partida.']
};

document.querySelectorAll('[data-bot]').forEach((button) => {
  button.addEventListener('click', () => {
    const [title, copy, win, margin, steps, finding] = botData[button.dataset.bot];
    document.querySelectorAll('[data-bot]').forEach((item) => {
      const selected = item === button;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    document.querySelector('[data-bot-title]').textContent = title;
    document.querySelector('[data-bot-copy]').textContent = copy;
    document.querySelector('[data-bot-win]').textContent = win;
    document.querySelector('[data-bot-margin]').textContent = margin;
    document.querySelector('[data-bot-steps]').textContent = steps;
    document.querySelector('[data-bot-finding]').textContent = finding;
  });
});

const llmData = {
  ra: {
    deepseek: [59, '46,43 %', '79,49 %'],
    gpt: [84, '35,93 %', '77,89 %'],
    claude: [69, '22,13 %', '79,61 %'],
    insight: 'Ante rivales que rechazan mucho, los tres modelos logran sus tasas más altas de faroles exitosos. El rendimiento, sin embargo, no depende sólo de farolear más.'
  },
  n: {
    deepseek: [45, '46,42 %', '53,10 %'],
    gpt: [81, '22,21 %', '50,50 %'],
    claude: [66, '21,07 %', '46,79 %'],
    insight: 'Frente al perfil neutral, gpt-5.6-sol reduce su frecuencia de farol y sostiene 81 % de victorias. DeepSeek mantiene casi la misma tasa de farol que ante RA.'
  },
  rb: {
    deepseek: [10, '46,88 %', '9,60 %'],
    gpt: [77, '12,77 %', '8,28 %'],
    claude: [56, '23,11 %', '10,29 %'],
    insight: 'Cuando el rival rara vez rechaza, el éxito del farol cae por debajo de 11 % para todos. gpt-5.6-sol se adapta reduciendo fuertemente la frecuencia de farol.'
  }
};

document.querySelectorAll('[data-rival]').forEach((button) => {
  button.addEventListener('click', () => {
    const profile = llmData[button.dataset.rival];
    document.querySelectorAll('[data-rival]').forEach((item) => {
      const selected = item === button;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    document.querySelectorAll('[data-model]').forEach((row) => {
      const [wins, bluffRate, bluffSuccess] = profile[row.dataset.model];
      row.querySelector('[data-win-bar]').style.width = `${wins}%`;
      row.querySelector('[data-win-value]').textContent = `${wins} %`;
      row.querySelector('[data-bluff-rate]').textContent = bluffRate;
      row.querySelector('[data-bluff-success]').textContent = bluffSuccess;
    });
    document.querySelector('[data-result-insight]').textContent = profile.insight;
  });
});

const figureDialog = document.querySelector('.figure-dialog');
const dialogImage = figureDialog?.querySelector('img');
const dialogCaption = figureDialog?.querySelector('#dialog-caption');

document.querySelectorAll('.figure-open').forEach((button) => {
  button.addEventListener('click', () => {
    if (!figureDialog || !dialogImage || !dialogCaption) return;
    dialogImage.src = button.dataset.image;
    dialogImage.alt = button.querySelector('img')?.alt || '';
    dialogCaption.textContent = button.dataset.caption;
    figureDialog.showModal();
  });
});

figureDialog?.querySelector('.dialog-close')?.addEventListener('click', () => figureDialog.close());
figureDialog?.addEventListener('click', (event) => {
  if (event.target === figureDialog) figureDialog.close();
});
