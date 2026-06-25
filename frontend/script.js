
let tamilVoice = null;
const animalTamilMap = {
  cattle: "மாடு",
  buffalo: "எருமை",
  goat: "ஆடு",
  poultry: "கோழி",
  dog: "நாய்",
  cat: "பூனை"
};

speechSynthesis.onvoiceschanged = () => {
  const voices = speechSynthesis.getVoices();
  tamilVoice = voices.find(v => v.lang.includes("ta"));
};
const chatBox = document.getElementById("chat-box");
const textInput = document.getElementById("textInput"); 
 
function welcomeMessage() {
  setTimeout(() => {
    speak("விலங்கு வகையை தேர்ந்தெடுக்கவும்");
  }, 1000);
}

function selectAnimal(animal) {

  document.getElementById("animal-selector").classList.add("hidden");
  document.getElementById("chat-section").classList.remove("hidden");

  // 🔥 Convert to Tamil
  const tamilAnimal = animalTamilMap[animal] || animal;

  document.getElementById("chat-title").innerText =
    "தேர்ந்தெடுத்த விலங்கு: " + tamilAnimal;

  // Optional voice
  speak("நீங்கள் தேர்ந்தெடுத்த விலங்கு " + tamilAnimal);

  localStorage.setItem("selectedAnimal", animal);
}
function goBack() {
  document.getElementById("chat-section").classList.add("hidden");
  document.getElementById("animal-selector").classList.remove("hidden");
  chatBox.innerHTML = "";
}
function addMessage(text, sender="ai") {
  const div = document.createElement("div");
  div.className = sender;
  div.innerText = text;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

// Google Translate Tamil TTS speak function
function speak(text) {
  return new Promise(resolve => {
    if (!text) return resolve();

    const chunkSize = 200; // Break long text
    let index = 0;

    function playNext() {
      if (index >= text.length) return resolve();

      let chunk = text.substring(index, index + chunkSize);
      index += chunkSize;

      const audio = new Audio(
        "https://translate.google.com/translate_tts?ie=UTF-8&tl=ta&client=tw-ob&q=" 
        + encodeURIComponent(chunk)
      );

      audio.play();
      audio.onended = playNext;
    }

    playNext();
  });
}
const questions = [
  "இனம் என்ன?",
  "வயது என்ன?",
  "ஆண் அல்லது பெண்?",
  "அறிகுறி ஒன்று சொல்லுங்கள்.",
  "அறிகுறி இரண்டு சொல்லுங்கள்.",
  "அறிகுறி மூன்று சொல்லுங்கள்."
];

let step = 0;
let answers = [];

const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
recognition.lang = "ta-IN";
recognition.continuous = false;
recognition.interimResults = false;

recognition.onresult = function(event) {
  const text = event.results[0][0].transcript;
  processAnswer(text);
};

function processAnswer(text) {
  addMessage("👨‍🌾 " + text, "user");
  answers.push(text);
  step++;

  if (step < questions.length) {
    askQuestion();
  } else {
    finishConversation();
  }
}

async function askQuestion() {

  const q = questions[step];

  // Show question in chat
  addMessage("🤖 " + q, "ai");

  // Speak question fully
  await speak(q);

  // Small delay (natural feel)
  setTimeout(() => {
    recognition.start();
  }, 500);
}
function startConversation() {
  step = 0;
  answers = [];
  chatBox.innerHTML = "";

  addMessage("🤖 வணக்கம். நான் உங்கள் கால்நடை உதவியாளர்.", "ai");

  setTimeout(() => {
    speak("வணக்கம். நான் உங்கள் கால்நடை உதவியாளர்.")
      .then(() => askQuestion());
  }, 500);
}

function stopConversation() {
  recognition.stop();
  speechSynthesis.cancel();
  speak("உரையாடல் நிறுத்தப்பட்டது.");
}

function submitText() {
  const text = textInput.value.trim();
  if (!text) return;
  textInput.value = "";
  processAnswer(text);
}

async function finishConversation() {

  await speak("தகவல் சேகரிக்கப்பட்டது. தயவு செய்து காத்திருக்கவும்.");

  const payload = {
    breed: answers[0],
    age: answers[1],
    gender: answers[2],
    symptom1: answers[3],
    symptom2: answers[4],
    symptom3: answers[5]
  };

  fetch("https://animal-ai-xrnv.onrender.com/predict/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
  .then(res => res.json())
  .then(async (data) => {

    addMessage("🗣 நீங்கள் சொன்னது: " + data.tamil_input, "ai");
    await speak("நீங்கள் சொன்னது " + data.tamil_input);

    addMessage("🌎 English Translation: " + data.english_translated, "ai");
    await speak("இதன் ஆங்கில மொழிபெயர்ப்பு " + data.english_translated);

    addMessage("🧠 Prediction Result:", "ai");
    addMessage(data.english_result, "ai");

    addMessage("🤖 இறுதி முடிவு:", "ai");
    addMessage(data.tamil_output, "ai");
    await speak(data.tamil_output);

})
  .catch(() => {
    speak("சர்வர் பிழை. மீண்டும் முயற்சிக்கவும்.");
  });
} 