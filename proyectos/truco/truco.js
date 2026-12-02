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

const replaySituations = [
  {
    title: 'Elegir cómo abrir una baza',
    context: 'Marcador 1–0 · decisión 8 de 59 · Vale Cuatro',
    score: [1, 0],
    playerLabel: 'Vos · Sensible RA',
    opponentLabel: 'Rival · Adaptativo con farol',
    hand: ['1s', '2c', '6g'],
    opponent: ['1g', '3s', '12g'],
    tricks: [{ label: 'Baza 1', cards: [], result: 'Tu turno' }],
    replayChoice: '1s',
    replayActor: 'Sensible RA',
    replayNote: 'Después de aceptar un Vale Cuatro, Sensible RA abrió con la carta más fuerte.',
    policies: {
      conservador: ['6g', 'Juega la carta más débil disponible y conserva el 1 de espada y el 2 de copa.', ['carta más débil', 'preserva fuerza']],
      agresivo: ['1s', 'Juega siempre la carta de mayor jerarquía para maximizar la presión inmediata.', ['carta más fuerte', 'presión inmediata']],
      sensible: ['1s', 'Al salir con una mano fuerte, la regla sensible abre con la carta de mayor jerarquía.', ['evalúa la mano', 'salida fuerte']],
      adaptativo: ['1s', 'Sin una carta rival sobre la mesa, la regla económica abre con la más fuerte.', ['sólo información pública', 'continuación económica']]
    }
  },
  {
    title: 'Descartar ante una carta invencible',
    context: 'Marcador 1–0 · decisión 9 de 59 · Vale Cuatro',
    score: [1, 0],
    playerLabel: 'Vos · Adaptativo con farol',
    opponentLabel: 'Rival · Sensible RA',
    hand: ['1g', '3s', '12g'],
    opponent: ['2c', '6g'],
    tricks: [{ label: 'Baza 1', cards: [['1s', 'Rival']], result: 'Tu turno' }],
    replayChoice: '12g',
    replayActor: 'Adaptativo con farol',
    replayNote: 'El 1 de espada no puede superarse: el adaptativo descartó su carta más débil.',
    policies: {
      conservador: ['12g', 'Como ninguna carta puede ganar, descarta la de menor jerarquía.', ['baza perdida', 'descarte más débil']],
      agresivo: ['3s', 'Juega la carta más fuerte disponible aunque no pueda superar el 1 de espada.', ['carta más fuerte', 'presión constante']],
      sensible: ['12g', 'Detecta que no existe una respuesta ganadora y preserva sus cartas más fuertes.', ['lee la carta pública', 'descarte más débil']],
      adaptativo: ['12g', 'Sin una carta suficiente para ganar, la regla económica descarta la más débil.', ['sólo información pública', 'preserva recursos']]
    }
  },
  {
    title: 'Ganar gastando lo mínimo',
    context: 'Marcador 1–0 · decisión 11 de 59 · Vale Cuatro',
    score: [1, 0],
    playerLabel: 'Vos · Adaptativo con farol',
    opponentLabel: 'Rival · Sensible RA',
    hand: ['1g', '3s'],
    opponent: ['2c'],
    tricks: [
      { label: 'Baza 1', cards: [['1s', 'Rival'], ['12g', 'Vos']], result: 'Gana el rival' },
      { label: 'Baza 2', cards: [['6g', 'Rival']], result: 'Tu turno' }
    ],
    replayChoice: '1g',
    replayActor: 'Adaptativo con farol',
    replayNote: 'El adaptativo superó el 6 de oro con la carta ganadora de menor jerarquía.',
    policies: {
      conservador: ['1g', 'Juega la carta más débil disponible; en esta situación también alcanza para ganar.', ['carta más débil', 'gana la baza']],
      agresivo: ['3s', 'Responde con la carta más fuerte sin reservarla para la tercera baza.', ['carta más fuerte', 'sin ahorro']],
      sensible: ['1g', 'Como perdió la primera baza, busca ganar ésta con la carta mínima que supera al 6.', ['resultado previo', 'mínima carta ganadora']],
      adaptativo: ['1g', 'La continuación económica elige la carta más barata que todavía gana la baza.', ['información pública', 'mínima carta suficiente']]
    }
  }
];

let replayIndex = 0;
let selectedPolicy = 'sensible';
let selectedCard = null;

const replayRoot = document.querySelector('.replay-lab');
const replayTitle = document.querySelector('[data-replay-title]');
const replayContext = document.querySelector('[data-replay-context]');
const replayCount = document.querySelector('[data-replay-count]');
const opponentHand = document.querySelector('[data-opponent-hand]');
const playerHand = document.querySelector('[data-player-hand]');
const replayTricks = document.querySelector('[data-replay-tricks]');
const policyAction = document.querySelector('[data-policy-action]');
const policyDescription = document.querySelector('[data-policy-description]');
const policySignals = document.querySelector('[data-policy-signals]');
const choiceLabel = document.querySelector('[data-choice-label]');

const cardImage = (code, className = '') => {
  const [name, file] = cardCatalog[code];
  return `<img class="truco-card ${className}" src="../../assets/truco/cards/${file}" alt="${name}" />`;
};

function renderPolicyResult() {
  if (!replayRoot) return;
  const situation = replaySituations[replayIndex];
  const [recommendation, description, signals] = situation.policies[selectedPolicy];
  const recommendationName = cardCatalog[recommendation][0];

  if (!selectedCard) {
    choiceLabel.textContent = 'Tu turno';
    policyAction.textContent = 'Elegí una carta';
    policyDescription.textContent = `Después de elegir, vas a compararla con la recomendación de la política ${selectedPolicy}.`;
    policySignals.innerHTML = '<span>estado real del replay</span><span>información pública</span>';
    replayRoot.dataset.choice = 'pending';
    return;
  }

  const matches = selectedCard === recommendation;
  choiceLabel.textContent = matches ? 'Coincide con la política' : 'La política elegiría otra carta';
  policyAction.textContent = recommendationName;
  policyDescription.textContent = description;
  policySignals.innerHTML = signals.map((signal) => `<span>${signal}</span>`).join('');
  replayRoot.dataset.choice = matches ? 'match' : 'different';
}

function renderReplaySituation() {
  if (!replayRoot) return;
  const situation = replaySituations[replayIndex];
  selectedCard = null;
  replayTitle.textContent = situation.title;
  replayContext.textContent = situation.context;
  replayCount.textContent = `${replayIndex + 1} de ${replaySituations.length}`;
  document.querySelector('[data-score-us]').textContent = situation.score[0];
  document.querySelector('[data-score-them]').textContent = situation.score[1];
  document.querySelector('[data-player-label]').textContent = situation.playerLabel;
  document.querySelector('[data-opponent-label]').textContent = situation.opponentLabel;
  document.querySelector('[data-replay-action]').textContent = `${situation.replayActor} jugó ${cardCatalog[situation.replayChoice][0]}.`;
  document.querySelector('[data-replay-note]').textContent = situation.replayNote;

  opponentHand.innerHTML = situation.opponent.map((code) => cardImage(code, 'replay-card-static')).join('');
  playerHand.innerHTML = situation.hand.map((code) => {
    const [name] = cardCatalog[code];
    return `<button type="button" class="replay-card-choice" data-card-choice="${code}" aria-label="Elegir ${name}">${cardImage(code)}<span>${name}</span></button>`;
  }).join('');
  replayTricks.innerHTML = situation.tricks.map((trick) => `
    <div class="replay-trick">
      <span>${trick.label}</span>
      <div>${trick.cards.length ? trick.cards.map(([code, owner]) => `<figure>${cardImage(code, 'replay-card-played')}<figcaption>${owner}</figcaption></figure>`).join('') : '<em>Sin cartas jugadas</em>'}</div>
      <strong>${trick.result}</strong>
    </div>
  `).join('');

  playerHand.querySelectorAll('[data-card-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      selectedCard = button.dataset.cardChoice;
      playerHand.querySelectorAll('[data-card-choice]').forEach((item) => {
        const selected = item === button;
        item.classList.toggle('is-selected', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
      renderPolicyResult();
    });
  });
  renderPolicyResult();
}

document.querySelectorAll('.replay-lab [data-policy]').forEach((button) => {
  button.addEventListener('click', () => {
    selectedPolicy = button.dataset.policy;
    document.querySelectorAll('.replay-lab [data-policy]').forEach((item) => {
      const selected = item === button;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    renderPolicyResult();
  });
});

document.querySelector('[data-replay-prev]')?.addEventListener('click', () => {
  replayIndex = (replayIndex - 1 + replaySituations.length) % replaySituations.length;
  renderReplaySituation();
});

document.querySelector('[data-replay-next]')?.addEventListener('click', () => {
  replayIndex = (replayIndex + 1) % replaySituations.length;
  renderReplaySituation();
});

renderReplaySituation();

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
