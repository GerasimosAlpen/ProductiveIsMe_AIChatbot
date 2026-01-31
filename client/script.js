const form = document.getElementById("chat-form");
const input = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");
let conversationHistory = [];
form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  appendMessage("user", userMessage);
  conversationHistory.push({ role: "user", text: userMessage });
  input.value = "";

  const thinkingMessage = appendMessage("bot", "Gemini is thinking...");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        conversation: conversationHistory,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to get response from server.");
    }

    const data = await response.json();

    if (data && data.result) {
      thinkingMessage.innerHTML = renderMarkdownToHTML(data.result);
      conversationHistory.push({ role: "model", text: data.result });
    } else {
      thinkingMessage.textContent = "Sorry, no response received.";
      // Remove the thinking message from history if it was empty
      conversationHistory.pop();
    }
  } catch (error) {
    console.error("Error fetching chat response:", error);
    thinkingMessage.textContent = "Failed to get response from server.";
    // Remove the thinking message from history on error
    conversationHistory.pop();
  }
});

function appendMessage(sender, text) {
  const msg = document.createElement("div");
  msg.classList.add("message", sender);
  msg.textContent = text;
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg;
}

function renderMarkdownToHTML(text) {
  // Process inline styles like bold and italic
  let processedText = text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>");

  const lines = processedText.split("\n");
  let html = "";
  let inList = false;
  let paragraphBuffer = [];

  const flushParagraph = () => {
    if (paragraphBuffer.length > 0) {
      html += `<p>${paragraphBuffer.join("<br>")}</p>`;
      paragraphBuffer = [];
    }
  };

  lines.forEach((line) => {
    if (line.trim().startsWith("* ")) {
      flushParagraph();
      if (!inList) {
        html += "<ul>";
        inList = true;
      }
      html += `<li>${line.trim().substring(2)}</li>`;
    } else {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      if (line.trim()) {
        paragraphBuffer.push(line);
      }
    }
  });

  flushParagraph();
  if (inList) html += "</ul>";

  return html;
}
