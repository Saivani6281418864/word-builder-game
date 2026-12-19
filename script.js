$(function () {
  const puzzles = {
    Easy: [
      { word: "CAT", category: "ANIMALS", hint: "A small pet that says meow." },
      { word: "APPLE", category: "FRUITS", hint: "A crunchy fruit, often red or green." },
      { word: "BLUE", category: "COLORS", hint: "The color of a clear daytime sky." },
      { word: "FROG", category: "ANIMALS", hint: "A green jumper that lives near water." },
      { word: "MANGO", category: "FRUITS", hint: "A sweet tropical fruit." }
    ],
    Medium: [
      { word: "PLANET", category: "SCIENCE", hint: "A large object that orbits a star." },
      { word: "ROCKET", category: "SCIENCE", hint: "A vehicle that travels into space." },
      { word: "GUITAR", category: "MUSIC", hint: "A string instrument you can strum." },
      { word: "ORANGE", category: "FRUITS", hint: "A citrus fruit and also a color." },
      { word: "LAPTOP", category: "TECHNOLOGY", hint: "A portable personal computer." }
    ],
    Hard: [
      { word: "ELEPHANT", category: "ANIMALS", hint: "A very large animal with a trunk." },
      { word: "COMPUTER", category: "TECHNOLOGY", hint: "A machine used to run programs." },
      { word: "UNIVERSE", category: "SCIENCE", hint: "All of space and everything in it." },
      { word: "BUTTERFLY", category: "ANIMALS", hint: "An insect with colorful wings." },
      { word: "PINEAPPLE", category: "FRUITS", hint: "A tropical fruit with a spiky outside." }
    ]
  };

  let level = "Easy", questions = [], index = 0, score = 0, correct = 0;
  let seconds = 30, timerId = null, selected = [], soundOn = true, hintUsed = false;
  const bestKey = "wordWizardBest";

  function bestScore() { return Number(localStorage.getItem(bestKey) || 0); }
  function showScreen(id) {
    $(".screen").removeClass("active");
    $("#" + id).addClass("active");
  }
  function beep(freq = 600, duration = 0.09) {
    if (!soundOn) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.value = freq; gain.gain.value = 0.07;
      osc.start(); gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.stop(ctx.currentTime + duration);
      osc.onended = () => ctx.close();
    } catch (e) { /* Audio is optional; gameplay still works. */ }
  }
  function shuffle(word) {
    let chars = word.split("");
    for (let i = chars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    if (chars.join("") === word) chars.push(chars.shift());
    return chars;
  }
  function startLevel(chosenLevel) {
    level = chosenLevel; questions = puzzles[level]; index = 0; score = 0; correct = 0;
    $("#levelLabel").text(level); $("#score").text(score);
    showScreen("gameScreen"); loadPuzzle();
  }
  function loadPuzzle() {
    clearInterval(timerId);
    if (index >= questions.length) return finishGame();
    const puzzle = questions[index];
    seconds = level === "Easy" ? 30 : level === "Medium" ? 25 : 20;
    selected = []; hintUsed = false;
    $("#category").text(puzzle.category);
    $("#hint").text("Hint: " + puzzle.hint);
    $("#feedback").removeClass("good bad").text("Choose the letters in the correct order.");
    $("#timer").text(seconds);
    $("#progress").text((index + 1) + " / " + questions.length);
    $("#progressBar").css("width", (index / questions.length * 100) + "%");
    renderPuzzle(shuffle(puzzle.word));
    timerId = setInterval(function () {
      seconds--; $("#timer").text(seconds);
      if (seconds <= 0) {
        clearInterval(timerId);
        $("#feedback").removeClass("good").addClass("bad").text("Time's up! The word was " + puzzle.word + ".");
        beep(180, .22);
        setTimeout(nextPuzzle, 1400);
      }
    }, 1000);
  }
  function renderPuzzle(chars) {
    const $tray = $("#letterTray").empty();
    const $slots = $("#answerSlots").empty();
    chars.forEach((char, i) => {
      $("<button>").addClass("letter").attr({"type":"button","draggable":"true","data-index":i}).text(char).appendTo($tray);
    });
    for (let i = 0; i < questions[index].word.length; i++) {
      $("<button>").addClass("slot").attr({"type":"button","data-slot":i,"aria-label":"Empty answer slot"}).text(" ").appendTo($slots);
    }
  }
  function addLetter(letterIndex) {
    if (selected.some(item => item.index === letterIndex)) return;
    const char = $("#letterTray .letter").eq(letterIndex).text();
    selected.push({ index: letterIndex, char: char });
    updateSlots();
    beep(480, .05);
  }
  function updateSlots() {
    $("#letterTray .letter").each(function (i) { $(this).toggleClass("used", selected.some(x => x.index === i)); });
    $("#answerSlots .slot").each(function (i) {
      const item = selected[i];
      $(this).text(item ? item.char : " ").toggleClass("filled", !!item).attr("data-letter-index", item ? item.index : "");
    });
  }
  function clearAnswer() { selected = []; updateSlots(); $("#feedback").removeClass("good bad").text("Letters cleared. Try again!"); }
  function checkAnswer() {
    if (selected.length !== questions[index].word.length) {
      $("#feedback").removeClass("good").addClass("bad").text("Use all the letters before checking."); beep(220); return;
    }
    const answer = selected.map(x => x.char).join("");
    if (answer === questions[index].word) {
      clearInterval(timerId); correct++;
      const earned = 10 + Math.max(0, Math.floor(seconds / 5)) + (hintUsed ? 0 : 2);
      score += earned; $("#score").text(score);
      $("#feedback").removeClass("bad").addClass("good").text("✨ Correct! +" + earned + " points");
      beep(850, .15); setTimeout(nextPuzzle, 1000);
    } else {
      $("#feedback").removeClass("good").addClass("bad").text("Not quite! Try another arrangement."); beep(220, .12);
    }
  }
  function nextPuzzle() { index++; loadPuzzle(); }
  function finishGame() {
    clearInterval(timerId);
    const best = Math.max(score, bestScore());
    localStorage.setItem(bestKey, best);
    $("#finalScore").text(score); $("#correctCount").text(correct);
    $("#completedCount").text(questions.length); $("#bestScore").text(best);
    $("#homeBest").text(best); showScreen("resultScreen"); beep(720, .2);
  }

  $("#homeBest").text(bestScore());
  $("#startBtn").on("click", () => { beep(); showScreen("levelScreen"); });
  $("#howBtn").on("click", () => $("#howPanel").toggleClass("hidden"));
  $(".level-card").on("click", function () { beep(); startLevel($(this).data("level")); });
  $(".back-home, #homeBtn").on("click", () => { clearInterval(timerId); $("#homeBest").text(bestScore()); showScreen("homeScreen"); });
  $("#letterTray").on("click", ".letter", function () { addLetter(Number($(this).data("index"))); });
  $("#answerSlots").on("click", ".slot", function () {
    const slotIndex = $(this).index();
    if (selected[slotIndex]) { selected.splice(slotIndex, 1); updateSlots(); }
  });
  $("#letterTray").on("dragstart", ".letter", function (event) {
    event.originalEvent.dataTransfer.setData("text/plain", $(this).data("index"));
  });
  $("#answerSlots").on("dragover", ".slot", function (event) { event.preventDefault(); });
  $("#answerSlots").on("drop", ".slot", function (event) {
    event.preventDefault(); addLetter(Number(event.originalEvent.dataTransfer.getData("text/plain")));
  });
  $("#clearBtn").on("click", clearAnswer);
  $("#checkBtn").on("click", checkAnswer);
  $("#hintBtn").on("click", function () {
    if (hintUsed) { $("#feedback").text("You've already used a hint for this word."); return; }
    hintUsed = true; score = Math.max(0, score - 2); $("#score").text(score);
    $("#feedback").text("💡 First letter: " + questions[index].word[0] + " · 2 points used.");
    beep(650);
  });
  $("#quitBtn").on("click", () => { clearInterval(timerId); showScreen("levelScreen"); });
  $("#playAgainBtn").on("click", () => showScreen("levelScreen"));
  $("#soundToggle").on("click", function () {
    soundOn = !soundOn; $(this).text(soundOn ? "🔊 Sound On" : "🔇 Sound Off");
    if (soundOn) beep();
  });
});
