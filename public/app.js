const taskInput = document.querySelector("#task");
const runButton = document.querySelector("#run");
const charcount = document.querySelector("#charcount");
const result = document.querySelector("#result");
const reply = document.querySelector("#reply");
const actions = document.querySelector("#actions");
const resultState = document.querySelector("#result-state");
const providerSelect = document.querySelector("#provider");
const providerStatus = document.querySelector("#provider-status");
const savedProvider = localStorage.getItem("autopilot-provider");
if (savedProvider === "gemini" || savedProvider === "groq") {
  providerSelect.value = savedProvider;
}

providerSelect.addEventListener("change", () => {
  localStorage.setItem("autopilot-provider", providerSelect.value);
  updateProviderStatus();
});

let providerConfiguration = null;
fetch("/api/health")
  .then(response => {
    if (!response.ok) throw new Error("Could not check provider configuration.");
    return response.json();
  })
  .then(data => {
    providerConfiguration = data.providers;
    updateProviderStatus();
  })
  .catch(() => {
    providerStatus.textContent = "Provider configuration is unavailable.";
  });

function updateProviderStatus() {
  if (!providerConfiguration) return;
  const providerName = providerSelect.value === "groq" ? "Groq" : "Gemini";
  const isConfigured = providerConfiguration[providerSelect.value]?.configured;
  providerStatus.textContent = isConfigured
    ? `${providerName} API key configured on this server.`
    : `${providerName} API key not configured. Add it to the server .env file.`;
}

taskInput.addEventListener("input", () => {
  charcount.textContent = `${taskInput.value.length} / 2000`;
});

document.querySelectorAll(".chip").forEach(button => {
  button.addEventListener("click", () => {
    taskInput.value = button.dataset.task;
    taskInput.dispatchEvent(new Event("input"));
    taskInput.focus();
  });
});

runButton.addEventListener("click", runTask);
taskInput.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") runTask();
});

async function runTask() {
  const task = taskInput.value.trim();
  if (!task) {
    taskInput.focus();
    return;
  }

  runButton.disabled = true;
  runButton.textContent = "Working…";
  result.hidden = false;
  resultState.textContent = "Running";
  resultState.style.color = "#f3d49a";
  reply.textContent = "The agent is planning and performing the permitted actions…";
  actions.replaceChildren();

  try {
    const response = await fetch("/api/task", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task, provider: providerSelect.value })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed.");

    reply.textContent = data.reply;
    resultState.textContent = "Finished";
    resultState.style.color = "#8ee1bb";

    for (const item of (data.actions || [])) {
      const li = document.createElement("li");
      li.textContent = `${item.ok ? "✓" : "!"} ${item.tool}: ${item.summary}`;
      actions.append(li);
    }
    if (!data.actions?.length) {
      const li = document.createElement("li");
      li.textContent = "No computer actions were needed.";
      actions.append(li);
    }
  } catch (error) {
    reply.textContent = error.message;
    resultState.textContent = "Needs attention";
    resultState.style.color = "#ffb2a8";
  } finally {
    runButton.disabled = false;
    runButton.innerHTML = 'Run task <span aria-hidden="true">→</span>';
  }
}
