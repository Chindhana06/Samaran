
let context = JSON.parse(localStorage.getItem("context")) || {
  threat: "ROUTINE",
  mission: "None",
  lastAction: "None",
  missions: [],
  logs: [],
  pendingMission: null
};
function saveContext() {
  localStorage.setItem("context", JSON.stringify(context));
}

// HANDLE INPUT
function handleInput() {
  let inputBox = document.getElementById("input");
  let text = inputBox.value;

  if (text.trim() === "") return;

  addMessage("USER: " + text);
  processCommand(text);

  inputBox.value = "";
}

// VOICE
function startVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Use Chrome browser for voice");
    return;
  }

  let recognition = new SpeechRecognition();

  recognition.lang = "en-US";
  recognition.interimResults = false; // ❌ NO partial results
  recognition.continuous = false;

  addMessage("🎤 Listening... Speak full command");

  recognition.start();

  recognition.onresult = function(event) {
    let transcript = event.results[0][0].transcript.toLowerCase().trim();

    addMessage("🎤 Final Command: " + transcript);

    // ✅ ONLY FINAL COMMAND PROCESSED
    processCommand(transcript);
  };

  recognition.onerror = function(event) {
    addMessage("❌ Error: " + event.error);
  };

  recognition.onend = function() {
    addMessage("🎤 Voice input completed.");
  };
}


// PROCESS COMMAND (TEMP)
function processCommand(input) {
    console.log("INPUT RECEIVED:", input);

    if (context.pendingMission && input.trim().toLowerCase() === "yes" && context.pendingMission.suggestedTime) {
      let mission = {
        ...context.pendingMission,
        time: context.pendingMission.suggestedTime
      };

      context.missions.push(mission);
      context.mission = mission.type;
      context.lastAction = "Mission Scheduled";

      addMessage(`✅ Mission Scheduled:
Type: ${mission.type}
Sector: ${mission.sector}
Time: ${mission.time}
Unit: ${mission.unit}`);

      context.pendingMission = null;
      updateUI();
      saveContext();
      return;
    }

    if (context.pendingMission) {

  let timeMatch = input.match(/\d{3,4}/);

  if (timeMatch) {
    let time = timeMatch[0] + " hrs";

    let mission = {
      ...context.pendingMission,
      time: time
    };

    context.missions.push(mission);
    context.mission = mission.type;
    context.lastAction = "Mission Scheduled";

    addMessage(`✅ Mission Scheduled:
Type: ${mission.type}
Sector: ${mission.sector}
Time: ${time}
Unit: ${mission.unit}`);

    context.pendingMission = null;
    updateUI();
    saveContext();
    return;
  } else {
    addMessage("⚠ Please say time like 2200 hours");
    return;
  }
}
  input = input.toLowerCase();

  if (input.includes("schedule") || input.includes("plan") || input.includes("deploy")) {
    missionScheduling(input);
  } else {
    addMessage("SAMARAN AI: Command not recognized.");
  }

  updateUI();
  saveContext();
}
// UI UPDATE
function updateUI() {
  document.getElementById("threat").innerText = context.threat;
  document.getElementById("mission").innerText = context.mission;
  document.getElementById("last").innerText = context.lastAction;

  renderMissions();
  renderLogs();
}

// CHAT
function addMessage(msg) {
  let chat = document.getElementById("chat");
  chat.innerHTML += `<p>${msg}</p>`;
  chat.scrollTop = chat.scrollHeight;
}

// MISSIONS
function renderMissions() {
  let list = document.getElementById("missions");
  list.innerHTML = "";

  context.missions.forEach(m => {
    list.innerHTML += `
      <li>
        <b>${m.type}</b> | ${m.sector} | ${m.time} | ${m.unit}
      </li>
    `;
  });
}

// LOGS
function renderLogs() {
  let logs = document.getElementById("logs");
  logs.innerHTML = "";

  context.logs.forEach(l => {
    logs.innerHTML += `<p>${l}</p>`;
  });
}

function missionScheduling(input) {

  // 1. NORMALIZE INPUT
  input = input.toLowerCase();

  // 2. DETECT MISSION TYPE
  let words = input.split(" ");

let validMissionTypes = ["patrol", "surveillance", "recon", "reconnaissance"];

let missionType = "General Mission";

words.forEach(word => {
  let corrected = getClosestWord(word, validMissionTypes);

  if (validMissionTypes.includes(corrected)) {
    missionType = corrected.charAt(0).toUpperCase() + corrected.slice(1);
  }
});

  

  // 3. EXTRACT SECTOR
  let sectorMatch = input.match(/sector\s\d+/i);
  let sector = sectorMatch ? sectorMatch[0] : "Unspecified Sector";

  // 4. EXTRACT TIME
  let timeMatch = input.match(/\d{3,4}\s?(hrs|hours)/);
  let time = null;

  if (timeMatch) {
    let raw = timeMatch[0].replace("hours", "").replace("hrs", "").trim();
    let corrected = correctTime(raw);

    if (!corrected) {
      addMessage("⚠ Invalid time detected. Please confirm the time.");
      return;
    }

    addMessage(`⚠ Did you mean ${corrected}? Type YES to confirm.`);

    let defaultUnit = "BSF";
    if (missionType.includes("Recon")) defaultUnit = "Recon Unit";
    if (missionType.includes("Surveillance")) defaultUnit = "Drone Unit";

    context.pendingMission = {
      type: missionType,
      sector: sector,
      unit: defaultUnit,
      suggestedTime: corrected
    };

    return;
  }

  if (input.includes("tonight")) time = "Tonight";
  if (input.includes("tomorrow")) time = "Tomorrow";
  if (input.includes("immediate")) time = "Immediate Deployment";

  if (!time) {
    const defaultUnit = "BSF";
    context.pendingMission = {
      type: missionType,
      sector: sector,
      unit: defaultUnit
    };

    addMessage("⚠ Time not specified. What time should I schedule this mission?");
    return;
  }

  // 5. EXTRACT MODIFIERS
  let modifiers = [];

  if (input.includes("night")) modifiers.push("Night Operation");
  if (input.includes("urgent")) modifiers.push("Urgent");
  if (input.includes("high priority")) modifiers.push("High Priority");

  // 6. UNIT ASSIGNMENT
  let unit = "BSF";

  if (missionType.includes("Recon")) unit = "Recon Unit";
  if (missionType.includes("Surveillance")) unit = "Drone Unit";

  // 7. BUILD MISSION OBJECT
  let mission = {
    type: missionType,
    sector: sector,
    time: time,
    unit: unit,
    modifiers: modifiers
  };

  // 8. STORE
  context.missions.push(mission);
  context.mission = missionType;
  context.lastAction = "Mission Scheduled";

  context.logs.push(`Mission scheduled: ${missionType} at ${sector}`);

  // 9. OUTPUT (SMART FORMAT)
  addMessage(`✅ Mission Scheduled:
Type: ${missionType}
Sector: ${sector}
Time: ${time}
Unit: ${unit}
${modifiers.length ? "Modifiers: " + modifiers.join(", ") : ""}`);
}

function getClosestWord(word, validWords) {
  let minDistance = Infinity;
  let closest = word;

  validWords.forEach(valid => {
    let dist = levenshtein(word, valid);
    if (dist < minDistance) {
      minDistance = dist;
      closest = valid;
    }
  });

  return closest;
}

function correctTime(rawTime) {

  let num = parseInt(rawTime);

  // ❌ If too small → likely missing digit
  if (num < 1000) {

    // Example: 200 → assume 2200
    if (num === 200) return "2200 hrs";
    if (num === 300) return "0300 hrs";
    if (num === 400) return "0400 hrs";

    // general fix → multiply by 10
    return (num * 10) + " hrs";
  }

  // ❌ Invalid military time (>2359)
  if (num > 2359) {
    return null;
  }

  return num + " hrs";
}

// Levenshtein Distance Algorithm
function levenshtein(a, b) {
  let matrix = [];

  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}


updateUI();