const firebaseConfig = {
  apiKey: "AIzaSyCCiDECMA8UmTCs7VE82_dYtsY1R8I9nHg",
  authDomain: "aduj-33dec.firebaseapp.com",
  projectId: "aduj-33dec",
  storageBucket: "aduj-33dec.firebasestorage.app",
  messagingSenderId: "572472265472",
  appId: "1:572472265472:web:bc156259407649787a01e5",
  measurementId: "G-H9TMSZS40L",
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const questionsRef = db.collection("questions");

const container = document.getElementById("questionsContainer");
const searchInput = document.getElementById("searchInput");
const counterSpan = document.getElementById("questionCounter");

let allQuestions = [];

function escapeHtml(unsafe) {
  if (unsafe === null || unsafe === undefined) return "";
  const str = String(unsafe);
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function renderQuestions(filterText = "") {
  const filterLower = filterText.toLowerCase().trim();
  let filtered = allQuestions;
  if (filterLower) {
    filtered = allQuestions.filter(
      (q) =>
        (q.question && q.question.toLowerCase().includes(filterLower)) ||
        (q.answer && q.answer.toLowerCase().includes(filterLower)) ||
        (q.bookPage && q.bookPage.toLowerCase().includes(filterLower)) ||
        (q.chapter && q.chapter.toLowerCase().includes(filterLower)) ||
        (q.qnNo && q.qnNo.toLowerCase().includes(filterLower)) ||
        (q.code && q.code.toLowerCase().includes(filterLower))         // also search inside code
    );
  }

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state"><i class="far fa-folder-open"></i> no questions match</div>`;
    counterSpan.innerText = "0 entries";
    return;
  }

  let html = "";
  filtered.forEach((item) => {
    let metaHtml = '<div class="qa-metadata">';
    if (item.bookPage)
      metaHtml += `<span class="meta-item"><i class="fas fa-book"></i> p.${escapeHtml(item.bookPage)}</span>`;
    if (item.chapter)
      metaHtml += `<span class="meta-item"><i class="fas fa-layer-group"></i> ch.${escapeHtml(item.chapter)}</span>`;
    if (item.qnNo)
      metaHtml += `<span class="meta-item"><i class="fas fa-hashtag"></i> Q${escapeHtml(item.qnNo)}</span>`;
    if (item.rating) {
      metaHtml += `<span class="meta-item"><i class="fas fa-star"></i> ${escapeHtml(item.rating)}/5</span>`;
    }
    metaHtml += "</div>";

    // Code block (if present)
    let codeHtml = '';
    if (item.code) {
      // Use highlight.js auto-detection: we'll wrap in <pre><code> and call hljs after rendering
      codeHtml = `<pre><code class="hljs">${escapeHtml(item.code)}</code></pre>`;
    }

    html += `
      <div class="qa-card">
        ${metaHtml}
        <div class="question-text">${escapeHtml(item.question)}</div>
        <div class="answer-text">${escapeHtml(item.answer)}</div>
        ${codeHtml}
      </div>
    `;
  });
  container.innerHTML = html;
  counterSpan.innerText = `${filtered.length} entr${filtered.length === 1 ? "y" : "ies"}`;

  // Apply syntax highlighting to all code blocks
  document.querySelectorAll('pre code').forEach((block) => {
    hljs.highlightElement(block);
  });
}

questionsRef.orderBy("createdAt", "desc").onSnapshot(
  (snapshot) => {
    allQuestions = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      allQuestions.push({
        question: data.question || "",
        answer: data.answer || "",
        bookPage: data.bookPage || "",
        chapter: data.chapter || "",
        qnNo: data.qnNo || "",
        rating: data.rating || null,
        code: data.code || null,                                      // new field
      });
    });
    renderQuestions(searchInput.value);
  },
  (error) => {
    container.innerHTML = `<div class="empty-state" style="color:#b33;">⚠️ error: ${error.message}</div>`;
  },
);

searchInput.addEventListener("input", (e) => {
  renderQuestions(e.target.value);
});